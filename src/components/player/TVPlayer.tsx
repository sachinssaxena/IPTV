import React, { useCallback, useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Pressable, Platform } from 'react-native';
import { useVideoPlayer, VideoView, AudioTrack, SubtitleTrack, VideoTrack } from 'expo-video';
import { usePlaylistStore } from '@/stores/playlistStore';
import { TrackSelectorModal } from '@/components/player/TrackSelectorModal';
import { QualitySelectorModal, QualityOption } from '@/components/player/QualitySelectorModal';
import { TVFocusGuideView } from '@/utils/tv';

export interface TVPlayerRef {
  triggerPlayPause: (action?: 'play' | 'pause' | 'toggle') => void;
  isPlaying: () => boolean;
}

interface TVPlayerProps {
  isFullscreen?: boolean;
  onEnterFullscreen?: () => void;
  onExitFullscreen?: () => void;
  onModalVisibilityChange?: (visible: boolean) => void;
  onOSDVisibilityChange?: (visible: boolean) => void;
  onOSDPillFocus?: (pill: 'channels' | 'quality' | 'audio' | 'subs') => void;
  osdTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

const MAX_AUTO_RETRIES = 3;
const RETRY_BACKOFF_BASE_MS = 1500;
const STALL_WATCHDOG_TIMEOUT_MS = 12000;

export const TVPlayer = forwardRef<TVPlayerRef, TVPlayerProps>(function TVPlayer(
  {
    isFullscreen = false,
    onEnterFullscreen,
    onExitFullscreen,
    onModalVisibilityChange,
    onOSDVisibilityChange,
    onOSDPillFocus,
    osdTriggerRef,
  }: TVPlayerProps,
  ref
) {
  const activeChannel = usePlaylistStore((state) => state.activeChannel);
  const switchChannel = usePlaylistStore((state) => state.switchChannel);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [showOSD, setShowOSD] = useState(true);
  const osdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stream Resilience & Auto-Recovery State
  const [reconnectingState, setReconnectingState] = useState<{
    isReconnecting: boolean;
    attempt: number;
    max: number;
  }>({ isReconnecting: false, attempt: 0, max: MAX_AUTO_RETRIES });

  const retryCountRef = useRef<number>(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeChannelRef = useRef(activeChannel);
  useEffect(() => {
    activeChannelRef.current = activeChannel;
  }, [activeChannel]);

  // User Pause & Media Transport State
  const isUserPausedRef = useRef<boolean>(false);
  const pausedAtTimeRef = useRef<number>(0);
  const [playbackBadge, setPlaybackBadge] = useState<'paused' | 'playing' | null>(null);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearRecoveryTimers = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (stallTimerRef.current) {
      clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearRecoveryTimers();
    };
  }, [clearRecoveryTimers]);

  // Audio & Subtitle Tracks
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>([]);
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrack[]>([]);
  const [currentAudio, setCurrentAudio] = useState<AudioTrack | null>(null);
  const [currentSubtitle, setCurrentSubtitle] = useState<SubtitleTrack | null>(null);
  const [trackModalType, setTrackModalType] = useState<'audio' | 'subtitle' | null>(null);

  // Video Quality Tracks & Presets
  const [videoTracks, setVideoTracks] = useState<VideoTrack[]>([]);
  const [currentVideo, setCurrentVideo] = useState<VideoTrack | null>(null);
  const [selectedQualityId, setSelectedQualityId] = useState<string>('auto');
  const [selectedQualityLabel, setSelectedQualityLabel] = useState<string>('Auto');
  const [showQualityModal, setShowQualityModal] = useState<boolean>(false);

  const isModalOpen = trackModalType !== null || showQualityModal;
  const isModalOpenRef = useRef(isModalOpen);

  useEffect(() => {
    isModalOpenRef.current = isModalOpen;
    onModalVisibilityChange?.(isModalOpen);
  }, [isModalOpen, onModalVisibilityChange]);

  useEffect(() => {
    onOSDVisibilityChange?.(showOSD);
  }, [showOSD, onOSDVisibilityChange]);

  const triggerOSD = useCallback(() => {
    setShowOSD(true);
    if (osdTimerRef.current) clearTimeout(osdTimerRef.current);
    osdTimerRef.current = setTimeout(() => {
      if (!isModalOpenRef.current) {
        setShowOSD(false);
      }
    }, 5000);
  }, []);

  useEffect(() => {
    if (osdTriggerRef) {
      osdTriggerRef.current = triggerOSD;
    }
    return () => {
      if (osdTriggerRef) {
        osdTriggerRef.current = null;
      }
    };
  }, [osdTriggerRef, triggerOSD]);

  const player = useVideoPlayer(activeChannel?.url || '', (p) => {
    p.loop = true;
    p.addListener('statusChange', (payload) => {
      if (payload.status === 'loading') {
        setIsBuffering(true);
        setHasError(false);

        // Reset stall watchdog
        if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
        stallTimerRef.current = setTimeout(() => {
          if (isUserPausedRef.current) return;
          const currentTarget = activeChannelRef.current;
          if (retryCountRef.current < MAX_AUTO_RETRIES && currentTarget?.url) {
            console.log('Stream buffer stall detected, soft reloading:', currentTarget.name);
            retryCountRef.current += 1;
            const attempt = retryCountRef.current;
            setReconnectingState({ isReconnecting: true, attempt, max: MAX_AUTO_RETRIES });
            try {
              p.replace(currentTarget.url);
              p.play();
            } catch (e) {
              console.warn('Stall recovery error:', e);
            }
          }
        }, STALL_WATCHDOG_TIMEOUT_MS);
      } else if (payload.status === 'readyToPlay') {
        clearRecoveryTimers();
        retryCountRef.current = 0;
        setReconnectingState({ isReconnecting: false, attempt: 0, max: MAX_AUTO_RETRIES });
        setIsBuffering(false);
        setHasError(false);
        p.play();
        setAudioTracks(p.availableAudioTracks || []);
        setSubtitleTracks(p.availableSubtitleTracks || []);
        setVideoTracks(p.availableVideoTracks || []);
        setCurrentAudio(p.audioTrack);
        setCurrentSubtitle(p.subtitleTrack);
        setCurrentVideo(p.videoTrack);
      } else if (payload.status === 'error') {
        if (isUserPausedRef.current) return;
        const currentTarget = activeChannelRef.current;
        if (retryCountRef.current < MAX_AUTO_RETRIES && currentTarget?.url) {
          retryCountRef.current += 1;
          const attempt = retryCountRef.current;
          const backoffDelay = RETRY_BACKOFF_BASE_MS * attempt;
          setReconnectingState({ isReconnecting: true, attempt, max: MAX_AUTO_RETRIES });
          setIsBuffering(true);
          setHasError(false);

          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            try {
              const retryTarget = activeChannelRef.current;
              if (retryTarget?.url) {
                console.log('Auto-retrying stream:', retryTarget.name, 'attempt', attempt);
                p.replace(retryTarget.url);
                p.play();
              }
            } catch (e) {
              console.warn('Auto-retry error:', e);
            }
          }, backoffDelay);
        } else {
          clearRecoveryTimers();
          setReconnectingState({ isReconnecting: false, attempt: 0, max: MAX_AUTO_RETRIES });
          setIsBuffering(false);
          setHasError(true);
        }
      }
    });

    p.addListener('availableAudioTracksChange', (payload) => {
      setAudioTracks(payload.availableAudioTracks || []);
    });
    p.addListener('audioTrackChange', (payload) => {
      setCurrentAudio(payload.audioTrack);
    });
    p.addListener('availableSubtitleTracksChange', (payload) => {
      setSubtitleTracks(payload.availableSubtitleTracks || []);
    });
    p.addListener('subtitleTrackChange', (payload) => {
      setCurrentSubtitle(payload.subtitleTrack);
    });
    p.addListener('sourceLoad', (payload) => {
      setVideoTracks(payload.availableVideoTracks || []);
      setAudioTracks(payload.availableAudioTracks || []);
      setSubtitleTracks(payload.availableSubtitleTracks || []);
    });
    p.addListener('videoTrackChange', (payload) => {
      setCurrentVideo(payload.videoTrack);
    });
  });

  // When active channel changes, replace stream source
  useEffect(() => {
    clearRecoveryTimers();
    retryCountRef.current = 0;
    setReconnectingState({ isReconnecting: false, attempt: 0, max: MAX_AUTO_RETRIES });
    isUserPausedRef.current = false;
    pausedAtTimeRef.current = 0;
    setPlaybackBadge(null);

    if (activeChannel?.url) {
      setHasError(false);
      setIsBuffering(true);
      setSelectedQualityId('auto');
      setSelectedQualityLabel('Auto');
      try {
        player.replace(activeChannel.url);
        player.play();
      } catch (e) {
        console.warn('Error loading channel URL', e);
      }
      triggerOSD();
    }
  }, [activeChannel?.id]);

  // Imperative Play/Pause Toggle with Living Room HUD & Drift Catch-Up
  const triggerPlayPause = useCallback(
    (action?: 'play' | 'pause' | 'toggle') => {
      if (!player) return;
      const isCurrentlyPaused = isUserPausedRef.current || !player.playing;
      const shouldPause =
        action === 'pause' ? true : action === 'play' ? false : !isCurrentlyPaused;

      if (shouldPause) {
        player.pause();
        isUserPausedRef.current = true;
        pausedAtTimeRef.current = Date.now();
        if (stallTimerRef.current) {
          clearTimeout(stallTimerRef.current);
          stallTimerRef.current = null;
        }
        setPlaybackBadge('paused');
      } else {
        isUserPausedRef.current = false;
        const pauseDurationMs =
          pausedAtTimeRef.current > 0 ? Date.now() - pausedAtTimeRef.current : 0;
        pausedAtTimeRef.current = 0;

        // Extended live drift recovery: if paused > 30s on live stream, reload source to catch up to live edge
        if (pauseDurationMs > 30000 && activeChannelRef.current?.url) {
          try {
            console.log('Catching up to live edge after extended pause (', pauseDurationMs, 'ms)...');
            player.replace(activeChannelRef.current.url);
          } catch (e) {
            console.warn('Live catch-up error:', e);
          }
        }
        player.play();
        setPlaybackBadge('playing');
      }

      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
      badgeTimerRef.current = setTimeout(() => {
        setPlaybackBadge(null);
      }, 1500);
    },
    [player]
  );

  useImperativeHandle(
    ref,
    () => ({
      triggerPlayPause,
      isPlaying: () => player?.playing ?? false,
    }),
    [player, triggerPlayPause]
  );

  // Show OSD briefly when toggling fullscreen
  useEffect(() => {
    const t = setTimeout(() => {
      triggerOSD();
    }, 0);
    return () => clearTimeout(t);
  }, [isFullscreen, triggerOSD]);

  const lastTapRef = useRef<number>(0);
  const handlePressPlayer = () => {
    if (isModalOpen) return;
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      // Double tap toggles fullscreen on touch/tablet
      if (isFullscreen) {
        onExitFullscreen?.();
      } else {
        onEnterFullscreen?.();
      }
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    if (showOSD) {
      setShowOSD(false);
    } else {
      triggerOSD();
    }
  };

  const handleSelectQuality = (option: QualityOption) => {
    setSelectedQualityId(option.id);
    setSelectedQualityLabel(option.badge || option.label);
    if (option.resolution === null) {
      player.maxResolution = null;
    } else {
      player.maxResolution = option.resolution;
    }
  };

  const formatResolutionBadge = () => {
    if (currentVideo?.size && currentVideo.size.height > 0) {
      return `${currentVideo.size.height}p`;
    }
    return selectedQualityLabel;
  };

  const content = (
    <>
      {activeChannel?.url ? (
        <View style={styles.videoWrapper}>
          <VideoView
            player={player}
            style={styles.videoView}
            contentFit="contain"
            nativeControls={false}
          />
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No channel selected</Text>
        </View>
      )}

      {/* Non-blocking Auto-Reconnecting HUD */}
      {reconnectingState.isReconnecting && (
        <View style={styles.reconnectingPill} pointerEvents="none">
          <ActivityIndicator size="small" color="#38BDF8" style={{ marginRight: 8 }} />
          <Text style={styles.reconnectingText}>
            Reconnecting stream ({reconnectingState.attempt}/{reconnectingState.max})...
          </Text>
        </View>
      )}

      {/* Buffering Indicator */}
      {isBuffering && !reconnectingState.isReconnecting && (
        <View style={styles.centerOverlay} pointerEvents="none">
          <View style={styles.spinnerCard}>
            <ActivityIndicator size="small" color="#38BDF8" />
            <Text style={styles.spinnerText}>Buffering...</Text>
          </View>
        </View>
      )}

      {/* Error State */}
      {hasError && (
        <View style={styles.centerOverlay}>
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Stream Unavailable</Text>
            <Text style={styles.errorSubtitle}>
              Unable to play "{activeChannel?.name}". Stream may be offline or geoblocked.
            </Text>
            <View style={styles.actionRow}>
              <Pressable
                hasTVPreferredFocus
                style={({ focused }) => [
                  styles.actionButton,
                  styles.primaryActionButton,
                  focused && styles.actionButtonFocused,
                ]}
                onPress={() => {
                  clearRecoveryTimers();
                  retryCountRef.current = 0;
                  setReconnectingState({ isReconnecting: false, attempt: 0, max: MAX_AUTO_RETRIES });
                  setHasError(false);
                  setIsBuffering(true);
                  const currentTarget = activeChannelRef.current || activeChannel;
                  if (currentTarget?.url) {
                    player.replace(currentTarget.url);
                    player.play();
                  }
                }}
              >
                <Text style={styles.actionButtonText}>Retry</Text>
              </Pressable>
              <Pressable
                style={({ focused }) => [styles.actionButton, focused && styles.actionButtonFocused]}
                onPress={() => switchChannel('next')}
              >
                <Text style={styles.actionButtonText}>Next Channel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {/* Focus anchor in Fullscreen when OSD is hidden so Center/OK always brings OSD up */}
      {isFullscreen && !showOSD && !isModalOpen && (
        <Pressable
          hasTVPreferredFocus
          style={styles.fullscreenCaptureLayer}
          onPress={triggerOSD}
        />
      )}

      {/* Compact On-Screen Display (OSD) Overlay */}
      {showOSD && activeChannel && (
        <View
          style={[styles.osdContainer, !isFullscreen && styles.osdContainerPreview]}
          pointerEvents={isFullscreen ? 'box-none' : 'none'}
        >
          {isFullscreen && (
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setShowOSD(false)}
            />
          )}
          <View style={styles.osdTopBar}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
            <Text style={styles.groupBadge}>{activeChannel.group}</Text>
            {!isFullscreen && (
              <Text style={styles.previewHintBadge}>▶ or OK×2 Fullscreen</Text>
            )}
          </View>

          {isFullscreen ? (
            <View style={styles.osdBottomBar}>
              <View style={styles.channelMeta}>
                <Text style={styles.channelName} numberOfLines={1}>
                  {activeChannel.name}
                </Text>
                <Text style={styles.channelInfo} numberOfLines={1}>
                  {activeChannel.tvgName || activeChannel.group} • ◀ Channels • ▲▼ Switch • OK×2 Exit
                </Text>
              </View>

              {/* Fullscreen OSD Focusable Controls */}
              <TVFocusGuideView autoFocus trapFocusUp trapFocusDown style={styles.trackButtonsRow}>
                {onExitFullscreen && (
                  <Pressable
                    hasTVPreferredFocus
                    style={({ focused }) => [styles.trackPill, focused && styles.trackPillFocused]}
                    onFocus={() => onOSDPillFocus?.('channels')}
                    onPress={onExitFullscreen}
                  >
                    <Text style={styles.trackPillText}>☰ Channels</Text>
                  </Pressable>
                )}

                <Pressable
                  style={({ focused }) => [styles.trackPill, focused && styles.trackPillFocused]}
                  onFocus={() => onOSDPillFocus?.('quality')}
                  onPress={() => setShowQualityModal(true)}
                >
                  <Text style={styles.trackPillText}>⚙️ {formatResolutionBadge()}</Text>
                </Pressable>

                <Pressable
                  style={({ focused }) => [styles.trackPill, focused && styles.trackPillFocused]}
                  onFocus={() => onOSDPillFocus?.('audio')}
                  onPress={() => setTrackModalType('audio')}
                >
                  <Text style={styles.trackPillText}>
                    🔊 Audio {audioTracks.length > 1 ? `(${audioTracks.length})` : ''}
                  </Text>
                </Pressable>

                <Pressable
                  style={({ focused }) => [styles.trackPill, focused && styles.trackPillFocused]}
                  onFocus={() => onOSDPillFocus?.('subs')}
                  onPress={() => setTrackModalType('subtitle')}
                >
                  <Text style={styles.trackPillText}>
                    💬 Subs{' '}
                    {currentSubtitle
                      ? `[${currentSubtitle.language.toUpperCase()}]`
                      : subtitleTracks.length > 0
                        ? `(${subtitleTracks.length})`
                        : ''}
                  </Text>
                </Pressable>
              </TVFocusGuideView>
            </View>
          ) : (
            <View style={styles.previewBottomBar}>
              <Text style={styles.previewChannelName} numberOfLines={1}>
                {activeChannel.name}
              </Text>
              <Text style={styles.previewResolution}>{formatResolutionBadge()}</Text>
            </View>
          )}
        </View>
      )}

      {/* Upper-Third Transient Play/Pause HUD Badge */}
      {playbackBadge && (
        <View style={styles.playbackHUD} pointerEvents="none">
          <Text style={styles.playbackHUDText}>
            {playbackBadge === 'paused' ? '⏸ Paused' : '▶ Playing'}
          </Text>
        </View>
      )}

      {/* Audio / Subtitle Track Selector Modal */}
      <TrackSelectorModal
        visible={trackModalType !== null}
        type={trackModalType || 'audio'}
        onClose={() => setTrackModalType(null)}
        audioTracks={audioTracks}
        currentAudioTrack={currentAudio}
        onSelectAudioTrack={(t) => {
          player.audioTrack = t;
          setCurrentAudio(t);
        }}
        subtitleTracks={subtitleTracks}
        currentSubtitleTrack={currentSubtitle}
        onSelectSubtitleTrack={(s) => {
          player.subtitleTrack = s;
          setCurrentSubtitle(s);
        }}
      />

      {/* Video Quality Selector Modal */}
      <QualitySelectorModal
        visible={showQualityModal}
        onClose={() => setShowQualityModal(false)}
        availableTracks={videoTracks}
        currentTrack={currentVideo}
        selectedQualityId={selectedQualityId}
        onSelectQuality={handleSelectQuality}
      />
    </>
  );

  // On TV, keep outer container non-focusable so it never traps D-pad focus away from channel list
  if (Platform.isTV) {
    return <View style={styles.container}>{content}</View>;
  }

  return (
    <Pressable
      style={styles.container}
      onPress={handlePressPlayer}
      onLongPress={isFullscreen ? onExitFullscreen : onEnterFullscreen}
    >
      {content}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  fullscreenCaptureLayer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  videoWrapper: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  videoView: {
    width: '100%',
    height: '100%',
    maxWidth: '100%',
    maxHeight: '100%',
    backgroundColor: '#000000',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '500',
  },
  centerOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(5, 8, 17, 0.45)',
  },
  reconnectingPill: {
    position: 'absolute',
    top: 24,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.5)',
    zIndex: 99,
  },
  reconnectingText: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '600',
  },
  spinnerCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  spinnerText: {
    color: '#F8FAFC',
    marginTop: 8,
    fontSize: 13,
    fontWeight: '600',
  },
  errorCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
    maxWidth: 420,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  errorTitle: {
    color: '#EF4444',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  errorSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 14,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#334155',
  },
  primaryActionButton: {
    borderColor: '#38BDF8',
  },
  actionButtonFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  actionButtonText: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 12,
  },
  osdContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  osdContainerPreview: {
    padding: 12,
    backgroundColor: 'transparent',
  },
  osdTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    gap: 5,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  liveText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  groupBadge: {
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    color: '#38BDF8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    fontSize: 11,
    fontWeight: '600',
  },
  previewHintBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    color: '#CBD5E1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    fontSize: 10,
    fontWeight: '600',
  },
  osdBottomBar: {
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    padding: 12,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    gap: 12,
  },
  previewBottomBar: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    gap: 8,
  },
  previewChannelName: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  previewResolution: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
  },
  channelMeta: {
    flex: 1,
  },
  channelName: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  channelInfo: {
    color: '#94A3B8',
    fontSize: 11,
  },
  trackButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trackPill: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  trackPillFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    transform: [{ scale: 1.04 }],
  },
  trackPillText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  playbackHUD: {
    position: 'absolute',
    top: 80,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.6)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 100,
  },
  playbackHUDText: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Pressable } from 'react-native';
import Hls from 'hls.js';
import { AudioTrack, SubtitleTrack, VideoTrack } from 'expo-video';
import { usePlaylistStore } from '@/stores/playlistStore';
import { TrackSelectorModal } from '@/components/player/TrackSelectorModal';
import { QualitySelectorModal, QualityOption } from '@/components/player/QualitySelectorModal';

interface TVPlayerProps {
  onToggleSidebar?: () => void;
}

export function TVPlayer({ onToggleSidebar }: TVPlayerProps) {
  const activeChannel = usePlaylistStore((state) => state.activeChannel);
  const switchChannel = usePlaylistStore((state) => state.switchChannel);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isBuffering, setIsBuffering] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showOSD, setShowOSD] = useState(true);
  const osdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Audio, Subtitle & Video Quality Tracks
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>([]);
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrack[]>([]);
  const [videoTracks, setVideoTracks] = useState<VideoTrack[]>([]);
  const [currentAudio, setCurrentAudio] = useState<AudioTrack | null>(null);
  const [currentSubtitle, setCurrentSubtitle] = useState<SubtitleTrack | null>(null);
  const [currentVideo, setCurrentVideo] = useState<VideoTrack | null>(null);

  const [trackModalType, setTrackModalType] = useState<'audio' | 'subtitle' | null>(null);
  const [selectedQualityId, setSelectedQualityId] = useState<string>('auto');
  const [selectedQualityLabel, setSelectedQualityLabel] = useState<string>('Auto');
  const [showQualityModal, setShowQualityModal] = useState<boolean>(false);

  // Initialize and load stream whenever activeChannel changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeChannel?.url) return;

    const streamUrl = activeChannel.url.trim();

    setHasError(false);
    setIsBuffering(true);
    setSelectedQualityId('auto');
    setSelectedQualityLabel('Auto');
    setAudioTracks([]);
    setSubtitleTracks([]);
    setVideoTracks([]);
    setCurrentAudio(null);
    setCurrentSubtitle(null);
    setCurrentVideo(null);

    // Clean up any existing HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHlsStream =
      streamUrl.includes('.m3u8') ||
      streamUrl.includes('playlist') ||
      streamUrl.includes('playouts') ||
      streamUrl.includes('live') ||
      streamUrl.includes('/hls');

    if (Hls.isSupported() && isHlsStream) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
      });
      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        setIsBuffering(false);
        setHasError(false);
        video.play().catch(() => {
          // Autoplay policy: try muted if unmuted fails
          video.muted = true;
          video.play().catch((e) => console.warn('Autoplay error', e));
        });

        // Parse video quality levels from manifest
        if (data.levels && data.levels.length > 0) {
          const tracks: VideoTrack[] = data.levels.map((lvl, idx) => ({
            id: `level-${idx}`,
            size: { width: lvl.width || 0, height: lvl.height || 0 },
            mimeType: 'video/mp4',
            bitrate: lvl.bitrate || 0,
            peakBitrate: lvl.bitrate || null,
            averageBitrate: lvl.bitrate || null,
            frameRate: lvl.frameRate || null,
            videoRange: 'sdr',
            isSupported: true,
            url: null,
          }));
          setVideoTracks(tracks);
        }
      });

      // Track levels and current playing level
      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        const lvl = hls.levels[data.level];
        if (lvl) {
          setCurrentVideo({
            id: `level-${data.level}`,
            size: { width: lvl.width || 0, height: lvl.height || 0 },
            mimeType: 'video/mp4',
            bitrate: lvl.bitrate || 0,
            peakBitrate: lvl.bitrate || null,
            averageBitrate: lvl.bitrate || null,
            frameRate: lvl.frameRate || null,
            videoRange: 'sdr',
            isSupported: true,
            url: null,
          });
        }
      });

      // Audio tracks
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_, data) => {
        const tracks: AudioTrack[] = (data.audioTracks || []).map((t, idx) => ({
          id: String(t.id ?? idx),
          label: t.name || `Audio ${idx + 1}`,
          language: t.lang || '',
          isDefault: t.default,
        }));
        setAudioTracks(tracks);
        if (tracks.length > 0) {
          const currentIdx = hls.audioTrack;
          setCurrentAudio(tracks[currentIdx] || tracks[0]);
        }
      });

      hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_, data) => {
        if (audioTracks[data.id]) {
          setCurrentAudio(audioTracks[data.id]);
        }
      });

      // Subtitle tracks
      hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_, data) => {
        const tracks: SubtitleTrack[] = (data.subtitleTracks || []).map((t, idx) => ({
          id: String(t.id ?? idx),
          label: t.name || `Subtitle ${idx + 1}`,
          language: t.lang || '',
          isDefault: t.default,
        }));
        setSubtitleTracks(tracks);
      });

      // Error handler with automatic recovery
      hls.on(Hls.Events.ERROR, (_, data) => {
        console.warn('HLS stream error', data.type, data.details);
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.log('HLS: Attempting network error recovery...');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log('HLS: Attempting media error recovery...');
              hls.recoverMediaError();
              break;
            default:
              setIsBuffering(false);
              setHasError(true);
              hls.destroy();
              break;
          }
        }
      });
    } else {
      // Direct video playback (Safari native HLS or direct MP4/WebM)
      video.src = streamUrl;
      video.load();
      video.play().catch(() => {
        video.muted = true;
        video.play().catch((e) => console.warn('Video play error', e));
      });
    }

    triggerOSD();

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeChannel?.id]);

  const triggerOSD = () => {
    setShowOSD(true);
    if (osdTimerRef.current) clearTimeout(osdTimerRef.current);
    osdTimerRef.current = setTimeout(() => {
      if (trackModalType === null && !showQualityModal) {
        setShowOSD(false);
      }
    }, 5000);
  };

  const handlePressPlayer = () => {
    if (trackModalType !== null || showQualityModal) return;
    if (showOSD) {
      setShowOSD(false);
    } else {
      triggerOSD();
    }
  };

  // Quality Selection Handler
  const handleSelectQuality = (option: QualityOption) => {
    setSelectedQualityId(option.id);
    setSelectedQualityLabel(option.badge || option.label);

    const hls = hlsRef.current;
    if (hls) {
      if (option.id === 'auto') {
        hls.currentLevel = -1; // Auto ABR in hls.js
      } else {
        const levelIdx = hls.levels.findIndex(
          (lvl) =>
            lvl.height === option.resolution?.height && lvl.width === option.resolution?.width
        );
        if (levelIdx !== -1) {
          hls.currentLevel = levelIdx;
        }
      }
    }
  };

  // Audio Track Selection Handler
  const handleSelectAudioTrack = (track: AudioTrack) => {
    setCurrentAudio(track);
    const hls = hlsRef.current;
    if (hls && audioTracks.length > 0) {
      const idx = audioTracks.findIndex((t) => t.id === track.id || t.label === track.label);
      if (idx !== -1) {
        hls.audioTrack = idx;
      }
    }
  };

  // Subtitle Track Selection Handler
  const handleSelectSubtitleTrack = (track: SubtitleTrack | null) => {
    setCurrentSubtitle(track);
    const hls = hlsRef.current;
    if (hls) {
      if (track === null) {
        hls.subtitleTrack = -1; // Disable subtitles
      } else {
        const idx = subtitleTracks.findIndex((t) => t.id === track.id || t.label === track.label);
        if (idx !== -1) {
          hls.subtitleTrack = idx;
        }
      }
    }
  };

  const formatResolutionBadge = () => {
    if (currentVideo?.size && currentVideo.size.height > 0) {
      return `${currentVideo.size.height}p`;
    }
    return selectedQualityLabel;
  };

  return (
    <Pressable style={styles.container} onPress={handlePressPlayer}>
      {activeChannel?.url ? (
        <View style={styles.videoWrapper}>
          <video
            ref={videoRef}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              backgroundColor: '#000000',
              border: 'none',
              outline: 'none',
            }}
            playsInline
            controls={false}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => {
              setIsBuffering(false);
              setHasError(false);
            }}
            onError={() => {
              setIsBuffering(false);
              setHasError(true);
            }}
          />
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No channel selected</Text>
        </View>
      )}

      {/* Buffering Indicator */}
      {isBuffering && (
        <View style={styles.centerOverlay}>
          <View style={styles.spinnerCard}>
            <ActivityIndicator size="large" color="#38BDF8" />
            <Text style={styles.spinnerText}>Buffering stream...</Text>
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
                style={({ focused }) => [styles.actionButton, focused && styles.actionButtonFocused]}
                onPress={() => switchChannel('next')}
              >
                <Text style={styles.actionButtonText}>Next Channel (Down)</Text>
              </Pressable>
              <Pressable
                style={({ focused }) => [styles.actionButton, focused && styles.actionButtonFocused]}
                onPress={() => {
                  setHasError(false);
                  setIsBuffering(true);
                  if (activeChannel?.url && videoRef.current) {
                    if (hlsRef.current) {
                      hlsRef.current.loadSource(activeChannel.url);
                    } else {
                      videoRef.current.src = activeChannel.url;
                      videoRef.current.play();
                    }
                  }
                }}
              >
                <Text style={styles.actionButtonText}>Retry</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {/* TiVimate-Style On-Screen Display (OSD) Overlay */}
      {showOSD && activeChannel && (
        <View style={styles.osdContainer}>
          <View style={styles.osdTopBar}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
            <Text style={styles.groupBadge}>{activeChannel.group}</Text>
          </View>

          <View style={styles.osdBottomBar}>
            <View style={styles.channelMeta}>
              <Text style={styles.channelName} numberOfLines={1}>
                {activeChannel.name}
              </Text>
              <Text style={styles.channelInfo} numberOfLines={1}>
                {activeChannel.tvgName || activeChannel.group} • Live Stream
              </Text>
            </View>

            {/* Quality, Audio & Subtitle Selector Buttons */}
            <View style={styles.trackButtonsRow}>
              {/* Quality Button */}
              <Pressable
                style={({ focused }) => [styles.trackPill, focused && styles.trackPillFocused]}
                onPress={() => setShowQualityModal(true)}
              >
                <Text style={styles.trackPillText}>
                  ⚙️ {formatResolutionBadge()}
                </Text>
              </Pressable>

              {/* Audio Track Button */}
              <Pressable
                style={({ focused }) => [styles.trackPill, focused && styles.trackPillFocused]}
                onPress={() => setTrackModalType('audio')}
              >
                <Text style={styles.trackPillText}>
                  🔊 Audio {audioTracks.length > 1 ? `(${audioTracks.length})` : ''}
                </Text>
              </Pressable>

              {/* Subtitle Button */}
              <Pressable
                style={({ focused }) => [styles.trackPill, focused && styles.trackPillFocused]}
                onPress={() => setTrackModalType('subtitle')}
              >
                <Text style={styles.trackPillText}>
                  💬 Subs {currentSubtitle ? `[${currentSubtitle.language.toUpperCase()}]` : subtitleTracks.length > 0 ? `(${subtitleTracks.length})` : ''}
                </Text>
              </Pressable>
            </View>

            <View style={styles.hintContainer}>
              <Text style={styles.hintText}>◀ Menu   ▲ Next   ▼ Prev   OK OSD</Text>
            </View>
          </View>
        </View>
      )}

      {/* Audio / Subtitle Track Selector Modal */}
      <TrackSelectorModal
        visible={trackModalType !== null}
        type={trackModalType || 'audio'}
        onClose={() => setTrackModalType(null)}
        audioTracks={audioTracks}
        currentAudioTrack={currentAudio}
        onSelectAudioTrack={handleSelectAudioTrack}
        subtitleTracks={subtitleTracks}
        currentSubtitleTrack={currentSubtitle}
        onSelectSubtitleTrack={handleSelectSubtitleTrack}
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
    </Pressable>
  );
}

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
  videoWrapper: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 20,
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
  spinnerCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    paddingHorizontal: 28,
    paddingVertical: 20,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  spinnerText: {
    color: '#F8FAFC',
    marginTop: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  errorCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    padding: 28,
    borderRadius: 16,
    alignItems: 'center',
    maxWidth: 500,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  errorTitle: {
    color: '#EF4444',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorSubtitle: {
    color: '#94A3B8',
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  actionButtonFocused: {
    backgroundColor: '#38BDF8',
    borderColor: '#38BDF8',
  },
  actionButtonText: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 14,
  },
  osdContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'space-between',
    padding: 32,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  osdTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  liveText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  groupBadge: {
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    color: '#38BDF8',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  osdBottomBar: {
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    gap: 16,
  },
  channelMeta: {
    flex: 1,
  },
  channelName: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  channelInfo: {
    color: '#94A3B8',
    fontSize: 13,
  },
  trackButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trackPill: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  trackPillFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  trackPillText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  hintContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  hintText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '500',
  },
});

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, Pressable, BackHandler, Platform, Image, useWindowDimensions } from 'react-native';
import { TVDrawer, TVDrawerRef } from '@/components/tv/TVDrawer';
import { TVChannelList, TVChannelListRef } from '@/components/tv/TVChannelList';
import { TVPlayer, TVPlayerRef } from '@/components/player/TVPlayer';
import { TVMiniGuide, TVMiniGuideRef } from '@/components/tv/TVMiniGuide';
import { PlaylistModal } from '@/components/tv/PlaylistModal';
import { SearchModal } from '@/components/tv/SearchModal';
import { usePlaylistStore } from '@/stores/playlistStore';
import { useTVEventHandler, TVHWEvent } from '@/utils/tv';
import { Channel } from '@/types/iptv';

interface TVLayoutProps {
  onOpenOnboarding: () => void;
}

type FocusedPanel = 'drawer' | 'channels' | 'player';
type OSDPill = 'channels' | 'quality' | 'audio' | 'subs' | null;

const DOUBLE_SELECT_WINDOW_MS = 450;
const ZAPPING_DEBOUNCE_MS = 750;
const NUMBER_COMMIT_MS = 1500;

export function TVLayout({ onOpenOnboarding }: TVLayoutProps) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const searchQuery = usePlaylistStore((state) => state.searchQuery);
  const setSearchQuery = usePlaylistStore((state) => state.setSearchQuery);
  const switchChannel = usePlaylistStore((state) => state.switchChannel);
  const activeChannel = usePlaylistStore((state) => state.activeChannel);
  const selectChannel = usePlaylistStore((state) => state.selectChannel);
  const getFilteredChannels = usePlaylistStore((state) => state.getFilteredChannels);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showMiniGuide, setShowMiniGuide] = useState(false);
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [isOSDVisible, setIsOSDVisible] = useState(false);

  // Debounced Zapping State
  const [zappingTarget, setZappingTarget] = useState<{ channel: Channel; index: number; stepBadge?: string | null } | null>(null);
  const zappingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zappingTargetRef = useRef<{ channel: Channel; index: number; stepBadge?: string | null } | null>(null);

  // Direct Number Input State
  const [numberEntry, setNumberEntry] = useState<string>('');
  const numberTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const numberBufferRef = useRef<string>('');

  const drawerRef = useRef<TVDrawerRef>(null);
  const channelListRef = useRef<TVChannelListRef>(null);
  const playerRef = useRef<TVPlayerRef>(null);
  const miniGuideRef = useRef<TVMiniGuideRef>(null);
  const focusedPanelRef = useRef<FocusedPanel>('channels');
  const lastChannelsFocusTimeRef = useRef<number>(0);
  const focusedOSDPillRef = useRef<{ pill: OSDPill; since: number }>({ pill: null, since: 0 });
  const lastSelectPressRef = useRef<number>(0);
  const osdTriggerRef = useRef<(() => void) | null>(null);

  const anyModalOpen = showPlaylistModal || showSearchModal || isPlayerModalOpen;

  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    setShowMiniGuide(false);
    focusedPanelRef.current = 'player';
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    setShowMiniGuide(false);
    focusedPanelRef.current = 'channels';
    focusedOSDPillRef.current = { pill: null, since: 0 };
  }, []);

  const handleOSDPillFocus = useCallback((pill: 'channels' | 'quality' | 'audio' | 'subs') => {
    focusedOSDPillRef.current = { pill, since: Date.now() };
  }, []);

  // --- Zapping Debounce Logic ---
  const commitZapping = useCallback(() => {
    if (zappingTimerRef.current) {
      clearTimeout(zappingTimerRef.current);
      zappingTimerRef.current = null;
    }
    const target = zappingTargetRef.current;
    if (target) {
      selectChannel(target.channel);
      setTimeout(() => {
        setZappingTarget(null);
        zappingTargetRef.current = null;
      }, 1000);
    }
  }, [selectChannel]);

  const cancelZapping = useCallback(() => {
    if (zappingTimerRef.current) {
      clearTimeout(zappingTimerRef.current);
      zappingTimerRef.current = null;
    }
    setZappingTarget(null);
    zappingTargetRef.current = null;
  }, []);

  const stepZapping = useCallback(
    (direction: 'next' | 'prev', stepCount: number = 1) => {
      const channels = getFilteredChannels();
      if (channels.length === 0) return;

      let currentIndex = -1;
      if (zappingTargetRef.current) {
        currentIndex = zappingTargetRef.current.index;
      } else {
        currentIndex = channels.findIndex(
          (c) => c.id === activeChannel?.id || (Boolean(c.url) && c.url === activeChannel?.url)
        );
      }

      let nextIndex: number;
      if (stepCount === 1) {
        if (direction === 'next') {
          nextIndex = currentIndex === -1 || currentIndex >= channels.length - 1 ? 0 : currentIndex + 1;
        } else {
          nextIndex = currentIndex <= 0 ? channels.length - 1 : currentIndex - 1;
        }
      } else {
        // Page Leap (±10 channels): clamp strictly to [0, channels.length - 1] without wrapping
        if (direction === 'next') {
          nextIndex = Math.min(channels.length - 1, (currentIndex === -1 ? 0 : currentIndex) + stepCount);
        } else {
          nextIndex = Math.max(0, (currentIndex === -1 ? 0 : currentIndex) - stepCount);
        }
      }

      const nextChannel = channels[nextIndex];
      const target = {
        channel: nextChannel,
        index: nextIndex,
        stepBadge: stepCount > 1 ? (direction === 'next' ? `+${stepCount}` : `-${stepCount}`) : null,
      };
      zappingTargetRef.current = target;
      setZappingTarget(target);

      if (zappingTimerRef.current) clearTimeout(zappingTimerRef.current);
      zappingTimerRef.current = setTimeout(() => {
        commitZapping();
      }, ZAPPING_DEBOUNCE_MS);
    },
    [activeChannel?.id, activeChannel?.url, commitZapping, getFilteredChannels]
  );

  // --- Direct Numeric Input Logic (0-9) ---
  const commitNumberEntry = useCallback(() => {
    if (numberTimerRef.current) {
      clearTimeout(numberTimerRef.current);
      numberTimerRef.current = null;
    }
    const digits = numberBufferRef.current;
    if (digits) {
      const targetNum = parseInt(digits, 10);
      const channels = getFilteredChannels();
      if (targetNum > 0 && targetNum <= channels.length) {
        selectChannel(channels[targetNum - 1]);
      }
    }
    setNumberEntry('');
    numberBufferRef.current = '';
  }, [getFilteredChannels, selectChannel]);

  const cancelNumberEntry = useCallback(() => {
    if (numberTimerRef.current) {
      clearTimeout(numberTimerRef.current);
      numberTimerRef.current = null;
    }
    setNumberEntry('');
    numberBufferRef.current = '';
  }, []);

  const handleNumberInput = useCallback(
    (digit: string) => {
      if (numberTimerRef.current) clearTimeout(numberTimerRef.current);
      const next = numberBufferRef.current + digit;
      if (next.length > 4) return;
      numberBufferRef.current = next;
      setNumberEntry(next);

      numberTimerRef.current = setTimeout(() => {
        commitNumberEntry();
      }, NUMBER_COMMIT_MS);
    },
    [commitNumberEntry]
  );

  // Android TV / Fire TV hardware Back button handling with priority stack
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (numberBufferRef.current) {
        cancelNumberEntry();
        return true;
      }
      if (zappingTargetRef.current) {
        cancelZapping();
        return true;
      }
      if (showMiniGuide) {
        setShowMiniGuide(false);
        return true;
      }
      if (showSearchModal) {
        setShowSearchModal(false);
        return true;
      }
      if (showPlaylistModal) {
        setShowPlaylistModal(false);
        return true;
      }
      if (isPlayerModalOpen) {
        return false;
      }
      if (isFullscreen) {
        exitFullscreen();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [
    cancelNumberEntry,
    cancelZapping,
    showMiniGuide,
    showSearchModal,
    showPlaylistModal,
    isPlayerModalOpen,
    isFullscreen,
    exitFullscreen,
  ]);

  // Global TV Remote & Keyboard D-pad handling
  const handleTVEvent = useCallback(
    (evt: TVHWEvent) => {
      if (anyModalOpen) return;

      const keyAction =
        evt.eventKeyAction === undefined ? undefined : Number(evt.eventKeyAction);
      const isTrigger = keyAction === undefined || keyAction === 1;
      if (!isTrigger) return;

      // Check numeric inputs (0-9)
      const rawEvent: any = evt;
      let numDigit: string | null = null;
      if (typeof evt.eventType === 'string' && /^[0-9]$/.test(evt.eventType)) {
        numDigit = evt.eventType;
      } else if (typeof rawEvent.keyCode === 'number' && rawEvent.keyCode >= 7 && rawEvent.keyCode <= 16) {
        numDigit = String(rawEvent.keyCode - 7);
      }
      if (numDigit !== null) {
        handleNumberInput(numDigit);
        return;
      }

      // Handle Fire TV Remote Hardware Media Keys (Play/Pause: 85, 126, 127)
      if (
        evt.eventType === 'playPause' ||
        rawEvent.keyCode === 85 ||
        rawEvent.keyCode === 126 ||
        rawEvent.keyCode === 127
      ) {
        if (rawEvent.keyCode === 126) {
          playerRef.current?.triggerPlayPause('play');
        } else if (rawEvent.keyCode === 127) {
          playerRef.current?.triggerPlayPause('pause');
        } else {
          playerRef.current?.triggerPlayPause();
        }
        return;
      }

      // Handle Fire TV Remote Hardware Media Keys (Rewind: 89 / Fast-Forward: 90) -> Page Leap (±10 channels)
      if (
        evt.eventType === 'rewind' ||
        rawEvent.keyCode === 89 ||
        evt.eventType === 'fastForward' ||
        rawEvent.keyCode === 90
      ) {
        const isFwd = evt.eventType === 'fastForward' || rawEvent.keyCode === 90;
        if (isFullscreen) {
          if (showMiniGuide) {
            miniGuideRef.current?.pageLeap(isFwd ? 'forward' : 'backward', 10);
          } else {
            stepZapping(isFwd ? 'next' : 'prev', 10);
          }
        } else {
          channelListRef.current?.pageLeap(isFwd ? 'forward' : 'backward', 10);
        }
        return;
      }

      switch (evt.eventType) {
        case 'right':
          if (showMiniGuide) {
            setShowMiniGuide(false);
            return;
          }
          if (!isFullscreen) {
            if (focusedPanelRef.current === 'drawer') {
              focusedPanelRef.current = 'channels';
              lastChannelsFocusTimeRef.current = Date.now();
              return;
            }
            if (focusedPanelRef.current === 'channels') {
              // If focus just arrived in the channels panel (e.g. from drawer spatial navigation),
              // ignore this right key event to prevent premature entry into fullscreen.
              if (Date.now() - lastChannelsFocusTimeRef.current < 350) {
                return;
              }
              enterFullscreen();
              return;
            }
          } else if (isFullscreen && !isOSDVisible) {
            osdTriggerRef.current?.();
          }
          return;

        case 'left':
          if (isFullscreen) {
            if (showMiniGuide) {
              return;
            }
            // In fullscreen, pressing Left opens the Mini-Guide without exiting playback
            const { pill, since } = focusedOSDPillRef.current;
            if (!isOSDVisible || (pill === 'channels' && Date.now() - since > 200)) {
              setShowMiniGuide(true);
            }
          } else if (focusedPanelRef.current === 'channels') {
            focusedPanelRef.current = 'drawer';
            drawerRef.current?.focusActiveCategory();
          } else {
            focusedPanelRef.current = 'drawer';
          }
          return;

        case 'up':
          if (showMiniGuide) return;
          if (isFullscreen) {
            stepZapping('next');
          }
          return;

        case 'down':
          if (showMiniGuide) return;
          if (isFullscreen) {
            stepZapping('prev');
          }
          return;

        case 'channelUp':
          if (isFullscreen) {
            stepZapping('next');
          } else {
            switchChannel('next');
          }
          return;

        case 'channelDown':
          if (isFullscreen) {
            stepZapping('prev');
          } else {
            switchChannel('prev');
          }
          return;

        case 'info':
          osdTriggerRef.current?.();
          return;

        case 'menu':
          if (isFullscreen) {
            setShowMiniGuide((prev) => !prev);
          } else {
            enterFullscreen();
          }
          return;

        case 'select': {
          if (numberBufferRef.current) {
            commitNumberEntry();
            return;
          }
          if (zappingTargetRef.current) {
            commitZapping();
            return;
          }

          const now = Date.now();
          const delta = now - lastSelectPressRef.current;

          if (isFullscreen) {
            if (showMiniGuide) return;

            if (delta > 0 && delta < DOUBLE_SELECT_WINDOW_MS) {
              lastSelectPressRef.current = 0;
              exitFullscreen();
            } else {
              lastSelectPressRef.current = now;
              if (!isOSDVisible) {
                osdTriggerRef.current?.();
              }
            }
          } else if (focusedPanelRef.current === 'player') {
            if (delta > 0 && delta < DOUBLE_SELECT_WINDOW_MS) {
              lastSelectPressRef.current = 0;
              enterFullscreen();
            } else {
              lastSelectPressRef.current = now;
            }
          }
          return;
        }
      }
    },
    [
      anyModalOpen,
      handleNumberInput,
      showMiniGuide,
      isFullscreen,
      isOSDVisible,
      stepZapping,
      switchChannel,
      commitNumberEntry,
      commitZapping,
      enterFullscreen,
      exitFullscreen,
    ]
  );

  useTVEventHandler(handleTVEvent);

  return (
    <View style={styles.container}>
      {/* Category / Playlist Drawer */}
      {!isFullscreen && (
        <TVDrawer
          ref={drawerRef}
          onOpenPlaylistModal={() => setShowPlaylistModal(true)}
          onOpenSearch={() => setShowSearchModal(true)}
          onFocusPanel={() => {
            focusedPanelRef.current = 'drawer';
          }}
        />
      )}

      {/* Channel List */}
      {!isFullscreen && (
        <TVChannelList
          ref={channelListRef}
          preferInitialFocus
          onEnterFullscreen={enterFullscreen}
          onOpenSearch={() => setShowSearchModal(true)}
          onFocusPanel={() => {
            focusedPanelRef.current = 'channels';
            lastChannelsFocusTimeRef.current = Date.now();
          }}
        />
      )}

      {/* Video Player */}
      <View style={styles.playerContainer}>
        {/* Floating toggle pill shown only on Web/non-TV (TV uses Right / Center×2 / OSD Channels pill) */}
        {!Platform.isTV && (
          <View style={styles.controlHeader}>
            <Pressable
              style={({ focused }) => [styles.pillButton, focused && styles.pillFocused]}
              onPress={() => (isFullscreen ? exitFullscreen() : enterFullscreen())}
            >
              <Text style={styles.pillText}>
                {isFullscreen ? '☰ Show Channels' : '⛶ Fullscreen'}
              </Text>
            </Pressable>
          </View>
        )}

        <TVPlayer
          ref={playerRef}
          isFullscreen={isFullscreen}
          onEnterFullscreen={enterFullscreen}
          onExitFullscreen={exitFullscreen}
          onModalVisibilityChange={setIsPlayerModalOpen}
          onOSDVisibilityChange={setIsOSDVisible}
          onOSDPillFocus={handleOSDPillFocus}
          osdTriggerRef={osdTriggerRef}
        />

        {/* Fullscreen Translucent Mini-Guide */}
        {isFullscreen && (
          <TVMiniGuide
            ref={miniGuideRef}
            visible={showMiniGuide}
            onClose={() => setShowMiniGuide(false)}
            onSelectChannel={(channel) => {
              selectChannel(channel);
              setShowMiniGuide(false);
              osdTriggerRef.current?.();
            }}
          />
        )}

        {/* Debounced Zapping HUD Overlay */}
        {isFullscreen && zappingTarget && (
          <View style={styles.zappingOverlay} pointerEvents="none">
            <View style={styles.zappingCard}>
              <View style={styles.zappingDirectionRow}>
                <Text style={styles.zappingDirectionText}>
                  {zappingTarget.stepBadge ? `⏩ Leap (${zappingTarget.stepBadge})` : '▲▼ Zapping'}
                </Text>
                <Text style={styles.zappingTimerPill}>Switching...</Text>
              </View>
              <View style={styles.zappingBodyRow}>
                <Text style={styles.zappingNumber}>#{zappingTarget.index + 1}</Text>
                {zappingTarget.channel.logo ? (
                  <Image
                    source={{ uri: zappingTarget.channel.logo }}
                    style={styles.zappingLogo}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.zappingLogoFallback}>
                    <Text style={styles.zappingLogoText}>
                      {zappingTarget.channel.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.zappingInfoCol}>
                  <Text style={styles.zappingName} numberOfLines={1}>
                    {zappingTarget.channel.name}
                  </Text>
                  <Text style={styles.zappingGroup} numberOfLines={1}>
                    {zappingTarget.channel.group}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Direct Number Input Overlay */}
        {isFullscreen && Boolean(numberEntry) && (
          <View style={styles.numberEntryOverlay} pointerEvents="none">
            <Text style={styles.numberEntryLabel}>Channel</Text>
            <Text style={styles.numberEntryDigits}>{numberEntry}</Text>
          </View>
        )}
      </View>

      {/* Playlist Management Modal */}
      <PlaylistModal
        visible={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        onOpenOnboarding={onOpenOnboarding}
      />

      {/* Channel Search Modal */}
      <SearchModal
        visible={showSearchModal}
        initialQuery={searchQuery}
        onApply={setSearchQuery}
        onClose={() => setShowSearchModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#000000',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  playerContainer: {
    flex: 1,
    position: 'relative',
    height: '100%',
    maxHeight: '100%',
    backgroundColor: '#000000',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlHeader: {
    position: 'absolute',
    top: 12,
    right: 14,
    zIndex: 10,
  },
  pillButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  pillFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  pillText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '600',
  },
  zappingOverlay: {
    position: 'absolute',
    top: 24,
    alignSelf: 'center',
    zIndex: 95,
  },
  zappingCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    minWidth: 260,
    maxWidth: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  zappingDirectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  zappingDirectionText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  zappingTimerPill: {
    color: '#94A3B8',
    fontSize: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  zappingBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  zappingNumber: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '700',
    minWidth: 32,
  },
  zappingLogo: {
    width: 26,
    height: 26,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  zappingLogoFallback: {
    width: 26,
    height: 26,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  zappingLogoText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  zappingInfoCol: {
    flex: 1,
  },
  zappingName: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
  zappingGroup: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 1,
  },
  numberEntryOverlay: {
    position: 'absolute',
    top: 24,
    right: 32,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#38BDF8',
    alignItems: 'center',
    minWidth: 80,
    zIndex: 96,
  },
  numberEntryLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  numberEntryDigits: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 2,
  },
});

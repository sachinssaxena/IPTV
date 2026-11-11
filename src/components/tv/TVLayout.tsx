import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, Pressable, BackHandler, Platform } from 'react-native';
import { TVDrawer } from '@/components/tv/TVDrawer';
import { TVChannelList } from '@/components/tv/TVChannelList';
import { TVPlayer } from '@/components/player/TVPlayer';
import { PlaylistModal } from '@/components/tv/PlaylistModal';
import { SearchModal } from '@/components/tv/SearchModal';
import { usePlaylistStore } from '@/stores/playlistStore';
import { useTVEventHandler, TVHWEvent } from '@/utils/tv';

interface TVLayoutProps {
  onOpenOnboarding: () => void;
}

type FocusedPanel = 'drawer' | 'channels' | 'player';
type OSDPill = 'channels' | 'quality' | 'audio' | 'subs' | null;

const DOUBLE_SELECT_WINDOW_MS = 450;

export function TVLayout({ onOpenOnboarding }: TVLayoutProps) {
  const searchQuery = usePlaylistStore((state) => state.searchQuery);
  const setSearchQuery = usePlaylistStore((state) => state.setSearchQuery);
  const switchChannel = usePlaylistStore((state) => state.switchChannel);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [isOSDVisible, setIsOSDVisible] = useState(false);

  const focusedPanelRef = useRef<FocusedPanel>('channels');
  const focusedOSDPillRef = useRef<{ pill: OSDPill; since: number }>({ pill: null, since: 0 });
  const lastSelectPressRef = useRef<number>(0);
  const osdTriggerRef = useRef<(() => void) | null>(null);

  const anyModalOpen = showPlaylistModal || showSearchModal || isPlayerModalOpen;

  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    focusedPanelRef.current = 'player';
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    focusedPanelRef.current = 'channels';
    focusedOSDPillRef.current = { pill: null, since: 0 };
  }, []);

  const handleOSDPillFocus = useCallback((pill: 'channels' | 'quality' | 'audio' | 'subs') => {
    focusedOSDPillRef.current = { pill, since: Date.now() };
  }, []);

  // Android TV / Fire TV hardware Back button handling
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showSearchModal) {
        setShowSearchModal(false);
        return true;
      }
      if (showPlaylistModal) {
        setShowPlaylistModal(false);
        return true;
      }
      if (isPlayerModalOpen) {
        return false; // Let player modal handle onRequestClose
      }
      if (isFullscreen) {
        exitFullscreen();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [showSearchModal, showPlaylistModal, isPlayerModalOpen, isFullscreen, exitFullscreen]);

  // Global TV Remote & Keyboard D-pad handling
  // Note: Android ReactAndroidHWInputDeviceHelper only dispatches eventKeyAction === 1 (ACTION_UP)
  const handleTVEvent = useCallback(
    (evt: TVHWEvent) => {
      if (anyModalOpen) return;

      const keyAction =
        evt.eventKeyAction === undefined ? undefined : Number(evt.eventKeyAction);
      const isTrigger = keyAction === undefined || keyAction === 1;
      if (!isTrigger) return;

      switch (evt.eventType) {
        case 'right':
          if (!isFullscreen && focusedPanelRef.current === 'channels') {
            enterFullscreen();
          } else if (isFullscreen && !isOSDVisible) {
            osdTriggerRef.current?.();
          }
          return;

        case 'left':
          if (isFullscreen) {
            // Exit fullscreen if OSD is hidden, or if already resting on leftmost 'channels' pill
            const { pill, since } = focusedOSDPillRef.current;
            if (!isOSDVisible || (pill === 'channels' && Date.now() - since > 200)) {
              exitFullscreen();
            }
          }
          return;

        case 'up':
          if (isFullscreen) {
            switchChannel('next');
            osdTriggerRef.current?.();
          }
          return;

        case 'down':
          if (isFullscreen) {
            if (!isOSDVisible) {
              osdTriggerRef.current?.();
            } else {
              switchChannel('prev');
              osdTriggerRef.current?.();
            }
          }
          return;

        case 'channelUp':
          switchChannel('next');
          osdTriggerRef.current?.();
          return;

        case 'channelDown':
          switchChannel('prev');
          osdTriggerRef.current?.();
          return;

        case 'info':
          osdTriggerRef.current?.();
          return;

        case 'menu':
          if (isFullscreen) {
            exitFullscreen();
          } else {
            enterFullscreen();
          }
          return;

        case 'select': {
          const now = Date.now();
          const delta = now - lastSelectPressRef.current;

          if (isFullscreen) {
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
    [anyModalOpen, isFullscreen, isOSDVisible, enterFullscreen, exitFullscreen, switchChannel]
  );

  useTVEventHandler(handleTVEvent);

  return (
    <View style={styles.container}>
      {/* Category / Playlist Drawer */}
      {!isFullscreen && (
        <TVDrawer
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
          preferInitialFocus
          onEnterFullscreen={enterFullscreen}
          onOpenSearch={() => setShowSearchModal(true)}
          onFocusPanel={() => {
            focusedPanelRef.current = 'channels';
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
          isFullscreen={isFullscreen}
          onEnterFullscreen={enterFullscreen}
          onExitFullscreen={exitFullscreen}
          onModalVisibilityChange={setIsPlayerModalOpen}
          onOSDVisibilityChange={setIsOSDVisible}
          onOSDPillFocus={handleOSDPillFocus}
          osdTriggerRef={osdTriggerRef}
        />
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
    width: '100%',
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
});

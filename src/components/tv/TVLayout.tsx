import React, { useState } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { TVDrawer } from '@/components/tv/TVDrawer';
import { TVChannelList } from '@/components/tv/TVChannelList';
import { TVPlayer } from '@/components/player/TVPlayer';
import { PlaylistModal } from '@/components/tv/PlaylistModal';

interface TVLayoutProps {
  onOpenOnboarding: () => void;
}

export function TVLayout({ onOpenOnboarding }: TVLayoutProps) {
  const [showDrawer, setShowDrawer] = useState(true);
  const [showChannelList, setShowChannelList] = useState(true);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);

  return (
    <View style={styles.container}>
      {/* Category / Playlist Drawer */}
      {showDrawer && (
        <TVDrawer
          onOpenPlaylistModal={() => setShowPlaylistModal(true)}
          onOpenSearch={() => {}}
        />
      )}

      {/* Channel List */}
      {showChannelList && <TVChannelList />}

      {/* Video Player */}
      <View style={styles.playerContainer}>
        {/* Toggle Overlays Bar */}
        <View style={styles.controlHeader}>
          <Pressable
            style={({ focused }) => [styles.pillButton, focused && styles.pillFocused]}
            onPress={() => {
              setShowDrawer((prev) => !prev);
              setShowChannelList((prev) => !prev);
            }}
          >
            <Text style={styles.pillText}>
              {showDrawer || showChannelList ? '⛶ Fullscreen Player' : '☰ Show Channels'}
            </Text>
          </Pressable>
        </View>

        <TVPlayer onToggleSidebar={() => setShowDrawer((prev) => !prev)} />
      </View>

      {/* Playlist Management Modal */}
      <PlaylistModal
        visible={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        onOpenOnboarding={onOpenOnboarding}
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
    top: 16,
    right: 20,
    zIndex: 10,
  },
  pillButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  pillFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  pillText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
});

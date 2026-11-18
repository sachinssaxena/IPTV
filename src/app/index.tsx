import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { usePlaylistStore } from '@/stores/playlistStore';
import { OnboardingScreen } from '@/components/onboarding/OnboardingScreen';
import { TVLayout } from '@/components/tv/TVLayout';

export default function AppEntry() {
  const init = usePlaylistStore((state) => state.init);
  const activePlaylist = usePlaylistStore((state) => state.activePlaylist);
  const playlists = usePlaylistStore((state) => state.playlists);
  const isLoading = usePlaylistStore((state) => state.isLoading);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    async function setup() {
      await init();
      setHasInitialized(true);
    }
    setup();
  }, []);

  // Initial App Loading Screen
  if (!hasInitialized && isLoading) {
    return (
      <View style={styles.splashContainer}>
        <Text style={styles.splashTitle}>
          IP<Text style={styles.splashAccent}>Tv</Text>
        </Text>
        <ActivityIndicator size="large" color="#38BDF8" style={styles.splashSpinner} />
        <Text style={styles.splashSubtitle}>Loading your TV experience...</Text>
      </View>
    );
  }

  // If user opened onboarding explicitly or no playlists exist, show Onboarding
  if (!activePlaylist || showOnboarding || playlists.length === 0) {
    return (
      <OnboardingScreen
        onPlaylistLoaded={() => setShowOnboarding(false)}
        onCancel={() => setShowOnboarding(false)}
        showCancel={playlists.length > 0}
      />
    );
  }

  // Main 10-foot TV Layout
  return (
    <View style={styles.rootFill}>
      <TVLayout onOpenOnboarding={() => setShowOnboarding(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  rootFill: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  splashContainer: {
    flex: 1,
    backgroundColor: '#050811',
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashTitle: {
    color: '#F8FAFC',
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: -1,
  },
  splashAccent: {
    color: '#38BDF8',
  },
  splashSpinner: {
    marginTop: 24,
    marginBottom: 16,
  },
  splashSubtitle: {
    color: '#64748B',
    fontSize: 16,
  },
});

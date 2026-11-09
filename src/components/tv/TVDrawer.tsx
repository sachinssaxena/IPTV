import React from 'react';
import { StyleSheet, View, Text, FlatList, Pressable } from 'react-native';
import { usePlaylistStore, FAVORITES_CATEGORY } from '@/stores/playlistStore';

interface TVDrawerProps {
  onOpenPlaylistModal: () => void;
  onOpenSearch: () => void;
}

export function TVDrawer({ onOpenPlaylistModal, onOpenSearch }: TVDrawerProps) {
  const activePlaylist = usePlaylistStore((state) => state.activePlaylist);
  const categories = usePlaylistStore((state) => state.categories);
  const selectedCategory = usePlaylistStore((state) => state.selectedCategory);
  const selectCategory = usePlaylistStore((state) => state.selectCategory);

  return (
    <View style={styles.container}>
      {/* App Branding & Active Playlist Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.appTitle}>IP<Text style={styles.appAccent}>Tv</Text></Text>
          <View style={styles.tvBadge}>
            <Text style={styles.tvBadgeText}>TV</Text>
          </View>
        </View>
        <Text style={styles.playlistName} numberOfLines={1}>
          {activePlaylist?.name || 'No Playlist'}
        </Text>
      </View>

      {/* Quick Action Buttons */}
      <View style={styles.actionRow}>
        <Pressable
          style={({ focused }) => [styles.actionButton, focused && styles.actionButtonFocused]}
          onPress={onOpenSearch}
        >
          <Text style={styles.actionText}>🔍 Search</Text>
        </Pressable>
        <Pressable
          style={({ focused }) => [styles.actionButton, focused && styles.actionButtonFocused]}
          onPress={onOpenPlaylistModal}
        >
          <Text style={styles.actionText}>📂 Playlists</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionHeader}>CATEGORIES</Text>

      {/* Category List */}
      <FlatList
        data={categories}
        keyExtractor={(item) => item}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const isSelected = selectedCategory === item;
          const isFav = item === FAVORITES_CATEGORY;

          return (
            <Pressable
              style={({ focused }) => [
                styles.categoryItem,
                isSelected && styles.categoryItemSelected,
                focused && styles.categoryItemFocused,
              ]}
              onPress={() => selectCategory(item)}
            >
              <Text
                style={[
                  styles.categoryText,
                  isSelected && styles.categoryTextSelected,
                  isFav && styles.favText,
                ]}
                numberOfLines={1}
              >
                {item}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 280,
    height: '100%',
    backgroundColor: '#0A0F1D',
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 24,
    paddingHorizontal: 16,
  },
  header: {
    marginBottom: 18,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  appTitle: {
    color: '#F8FAFC',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  appAccent: {
    color: '#38BDF8',
  },
  tvBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  tvBadgeText: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '800',
  },
  playlistName: {
    color: '#94A3B8',
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#1E293B',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  actionButtonFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  actionText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 10,
  },
  listContent: {
    paddingBottom: 24,
  },
  categoryItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 4,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryItemSelected: {
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  categoryItemFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    transform: [{ scale: 1.02 }],
  },
  categoryText: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '600',
  },
  categoryTextSelected: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  favText: {
    color: '#FBBF24',
  },
});

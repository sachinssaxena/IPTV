import React from 'react';
import { StyleSheet, View, Text, FlatList, Pressable, Platform, useWindowDimensions, Dimensions } from 'react-native';
import { usePlaylistStore, FAVORITES_CATEGORY } from '@/stores/playlistStore';

interface TVDrawerProps {
  onOpenPlaylistModal: () => void;
  onOpenSearch: () => void;
  onFocusPanel?: () => void;
}

export function TVDrawer({ onOpenPlaylistModal, onOpenSearch, onFocusPanel }: TVDrawerProps) {
  const { height: windowHeight } = useWindowDimensions();
  const screenHeight = Dimensions.get('window').height;
  const effectiveHeight = windowHeight && windowHeight > 200 ? windowHeight : (screenHeight > 200 ? screenHeight : 720);
  const activePlaylist = usePlaylistStore((state) => state.activePlaylist);
  const categories = usePlaylistStore((state) => state.categories);
  const favoriteChannels = usePlaylistStore((state) => state.favoriteChannels);
  const selectedCategory = usePlaylistStore((state) => state.selectedCategory);
  const selectCategory = usePlaylistStore((state) => state.selectCategory);

  return (
    <View onFocus={onFocusPanel} style={[styles.container, { height: effectiveHeight }]}>
      {/* Compact App Branding & Active Playlist Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.appTitle}>
            IP<Text style={styles.appAccent}>Tv</Text>
          </Text>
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
          <Text style={styles.actionText}>📂 Lists</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionHeader}>CATEGORIES</Text>

      {/* Category List */}
      <FlatList
        data={categories}
        keyExtractor={(item) => item}
        style={[styles.flatList, { height: effectiveHeight - 140, flexGrow: 1, flexShrink: 1 }]}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
        initialNumToRender={20}
        maxToRenderPerBatch={15}
        windowSize={7}
        contentContainerStyle={styles.listContent}
        {...(Platform.isTV
          ? {
              snapToAlignment: 'start' as const,
            }
          : {})}
        renderItem={({ item }) => {
          const isSelected = selectedCategory === item;
          const isFav = item === FAVORITES_CATEGORY;

          return (
            <Pressable
              {...(Platform.isTV ? { scrollSnapAlign: 'center' as const } : {})}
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
                {isFav && favoriteChannels.length > 0 ? `★ Favs (${favoriteChannels.length})` : item}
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
    width: 160,
    minWidth: 160,
    maxWidth: 160,
    flexShrink: 0,
    backgroundColor: '#0A0F1D',
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 12,
    paddingHorizontal: 8,
    paddingBottom: 12,
  },
  flatList: {
    flex: 1,
    width: '100%',
  },
  header: {
    marginBottom: 10,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  appTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  appAccent: {
    color: '#38BDF8',
  },
  tvBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  tvBadgeText: {
    color: '#38BDF8',
    fontSize: 9,
    fontWeight: '800',
  },
  playlistName: {
    color: '#94A3B8',
    fontSize: 11,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#1E293B',
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#334155',
  },
  actionButtonFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  actionText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeader: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  listContent: {
    paddingBottom: 30,
  },
  categoryItem: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryItemSelected: {
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
  },
  categoryItemFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    transform: [{ scale: 1.02 }],
  },
  categoryText: {
    color: '#CBD5E1',
    fontSize: 12,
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

import React, { useMemo } from 'react';
import { StyleSheet, View, Text, FlatList, TextInput, Pressable } from 'react-native';
import { usePlaylistStore, ALL_CHANNELS_CATEGORY, FAVORITES_CATEGORY } from '@/stores/playlistStore';
import { TVChannelCard } from '@/components/tv/TVChannelCard';

export function TVChannelList() {
  const channels = usePlaylistStore((state) => state.channels);
  const selectedCategory = usePlaylistStore((state) => state.selectedCategory);
  const activeChannel = usePlaylistStore((state) => state.activeChannel);
  const favorites = usePlaylistStore((state) => state.favorites);
  const selectChannel = usePlaylistStore((state) => state.selectChannel);
  const toggleFavorite = usePlaylistStore((state) => state.toggleFavorite);
  const searchQuery = usePlaylistStore((state) => state.searchQuery);
  const setSearchQuery = usePlaylistStore((state) => state.setSearchQuery);

  // Compute filtered channels safely with useMemo
  const filteredChannels = useMemo(() => {
    let result = channels || [];

    // Filter by category
    if (selectedCategory === FAVORITES_CATEGORY) {
      const favSet = new Set(favorites || []);
      result = result.filter((c) => c && favSet.has(c.id));
    } else if (selectedCategory && selectedCategory !== ALL_CHANNELS_CATEGORY) {
      const targetCategory = (selectedCategory || '').toLowerCase();
      result = result.filter(
        (c) => c && (c.group || 'General').toLowerCase() === targetCategory
      );
    }

    // Filter by search query
    const cleanQuery = (searchQuery || '').toLowerCase().trim();
    if (cleanQuery) {
      result = result.filter((c) => {
        if (!c) return false;
        const nameMatch = (c.name || '').toLowerCase().includes(cleanQuery);
        const groupMatch = (c.group || '').toLowerCase().includes(cleanQuery);
        const tvgNameMatch = (c.tvgName || '').toLowerCase().includes(cleanQuery);
        return nameMatch || groupMatch || tvgNameMatch;
      });
    }

    return result;
  }, [channels, selectedCategory, favorites, searchQuery]);

  return (
    <View style={styles.container}>
      {/* Category Title & Channel Count */}
      <View style={styles.header}>
        <View>
          <Text style={styles.categoryTitle} numberOfLines={1}>
            {selectedCategory}
          </Text>
          <Text style={styles.channelCount}>
            {filteredChannels.length} {filteredChannels.length === 1 ? 'channel' : 'channels'}
          </Text>
        </View>

        {/* Search input filter with clear button */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Filter channels..."
            placeholderTextColor="#64748B"
            value={searchQuery || ''}
            onChangeText={(text) => setSearchQuery(text || '')}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {Boolean(searchQuery) && (
            <Pressable
              style={styles.clearSearchBtn}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.clearSearchText}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Channel List */}
      {filteredChannels.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No channels found</Text>
          <Text style={styles.emptySubtitle}>
            {searchQuery
              ? `No matches for "${searchQuery}"`
              : 'This category does not contain any channels'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredChannels}
          keyExtractor={(item, index) => `${item?.id || 'channel'}-${index}`}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={5}
          renderItem={({ item, index }) => (
            <TVChannelCard
              channel={item}
              index={index}
              isActive={activeChannel?.id === item.id}
              isFavorite={(favorites || []).includes(item.id)}
              onSelect={selectChannel}
              onToggleFavorite={toggleFavorite}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 380,
    height: '100%',
    backgroundColor: '#0F172A',
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 24,
    paddingHorizontal: 16,
  },
  header: {
    marginBottom: 16,
    gap: 12,
  },
  categoryTitle: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
  },
  channelCount: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 2,
  },
  searchContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  searchInput: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingRight: 36,
    paddingVertical: 10,
    color: '#F8FAFC',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  clearSearchBtn: {
    position: 'absolute',
    right: 10,
    padding: 6,
  },
  clearSearchText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
  },
  listContent: {
    paddingBottom: 40,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyTitle: {
    color: '#94A3B8',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  emptySubtitle: {
    color: '#64748B',
    fontSize: 14,
    textAlign: 'center',
  },
});

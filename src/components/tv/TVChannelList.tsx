import React from 'react';
import { StyleSheet, View, Text, FlatList, TextInput } from 'react-native';
import { usePlaylistStore } from '@/stores/playlistStore';
import { TVChannelCard } from '@/components/tv/TVChannelCard';
import { Channel } from '@/types/iptv';

export function TVChannelList() {
  const filteredChannels = usePlaylistStore((state) => state.getFilteredChannels());
  const selectedCategory = usePlaylistStore((state) => state.selectedCategory);
  const activeChannel = usePlaylistStore((state) => state.activeChannel);
  const favorites = usePlaylistStore((state) => state.favorites);
  const selectChannel = usePlaylistStore((state) => state.selectChannel);
  const toggleFavorite = usePlaylistStore((state) => state.toggleFavorite);
  const searchQuery = usePlaylistStore((state) => state.searchQuery);
  const setSearchQuery = usePlaylistStore((state) => state.setSearchQuery);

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

        {/* Search input filter */}
        <TextInput
          style={styles.searchInput}
          placeholder="Filter channels..."
          placeholderTextColor="#64748B"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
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
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          renderItem={({ item, index }) => (
            <TVChannelCard
              channel={item}
              index={index}
              isActive={activeChannel?.id === item.id}
              isFavorite={favorites.includes(item.id)}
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
  searchInput: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#F8FAFC',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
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

import React, { useCallback, useMemo, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, View, Text, FlatList, Pressable, Platform, useWindowDimensions, Dimensions } from 'react-native';
// @ts-ignore
import { Commands } from 'react-native/Libraries/Components/View/ViewNativeComponent';
import { usePlaylistStore, ALL_CHANNELS_CATEGORY, FAVORITES_CATEGORY } from '@/stores/playlistStore';
import { TVChannelCard, CHANNEL_ITEM_STRIDE } from '@/components/tv/TVChannelCard';
import { Channel } from '@/types/iptv';

export interface TVChannelListRef {
  pageLeap: (direction: 'forward' | 'backward', step?: number) => void;
}

export interface TVChannelListProps {
  onEnterFullscreen?: () => void;
  onOpenSearch?: () => void;
  onFocusPanel?: () => void;
  preferInitialFocus?: boolean;
}

export const TVChannelList = forwardRef<TVChannelListRef, TVChannelListProps>(function TVChannelList(
  {
    onEnterFullscreen,
    onOpenSearch,
    onFocusPanel,
    preferInitialFocus = true,
  }: TVChannelListProps,
  ref
) {
  const { height: windowHeight } = useWindowDimensions();
  const screenHeight = Dimensions.get('window').height;
  const effectiveHeight = windowHeight && windowHeight > 200 ? windowHeight : (screenHeight > 200 ? screenHeight : 720);
  const channels = usePlaylistStore((state) => state.channels);
  const favoriteChannels = usePlaylistStore((state) => state.favoriteChannels);
  const selectedCategory = usePlaylistStore((state) => state.selectedCategory);
  const activeChannel = usePlaylistStore((state) => state.activeChannel);
  const favorites = usePlaylistStore((state) => state.favorites);
  const selectChannel = usePlaylistStore((state) => state.selectChannel);
  const toggleFavorite = usePlaylistStore((state) => state.toggleFavorite);
  const searchQuery = usePlaylistStore((state) => state.searchQuery);
  const setSearchQuery = usePlaylistStore((state) => state.setSearchQuery);

  const flatListRef = useRef<FlatList<Channel> | null>(null);
  const itemRefs = useRef<Record<number, any>>({});
  const currentFocusedIndexRef = useRef<number>(0);

  const favoriteSet = useMemo(() => new Set(favorites || []), [favorites]);

  // Compute filtered channels safely with useMemo
  const filteredChannels = useMemo(() => {
    let result: Channel[] = [];

    // Filter by category: favorites is completely independent of the active playlist!
    if (selectedCategory === FAVORITES_CATEGORY) {
      result = favoriteChannels || [];
    } else if (selectedCategory && selectedCategory !== ALL_CHANNELS_CATEGORY) {
      const targetCategory = (selectedCategory || '').toLowerCase();
      result = (channels || []).filter(
        (c) => c && (c.group || 'General').toLowerCase() === targetCategory
      );
    } else {
      result = channels || [];
    }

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
  }, [channels, favoriteChannels, selectedCategory, searchQuery]);

  const activeIndex = useMemo(() => {
    if (!activeChannel) return -1;
    return filteredChannels.findIndex((c) => c.id === activeChannel.id);
  }, [filteredChannels, activeChannel]);

  const activeIndexRef = useRef(activeIndex);
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Scroll to active channel when list mounts / category or search changes
  useEffect(() => {
    const idx = activeIndexRef.current;
    if (idx > 0 && flatListRef.current) {
      const timer = setTimeout(() => {
        try {
          flatListRef.current?.scrollToIndex({
            index: idx,
            animated: false,
            viewPosition: 0.4,
          });
        } catch {
          // ignore out-of-range during rapid switching
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [selectedCategory, searchQuery]);

  const handleSelectChannel = useCallback(
    (channel: Channel) => {
      if (activeChannel?.id === channel.id) {
        // Pressing Center/OK again on the already-playing channel enters Fullscreen
        onEnterFullscreen?.();
      } else {
        selectChannel(channel);
      }
    },
    [activeChannel?.id, onEnterFullscreen, selectChannel]
  );

  useImperativeHandle(
    ref,
    () => ({
      pageLeap: (direction: 'forward' | 'backward', step: number = 10) => {
        if (filteredChannels.length === 0) return;
        const currentIdx = currentFocusedIndexRef.current >= 0 ? currentFocusedIndexRef.current : 0;
        let targetIdx = direction === 'forward' ? currentIdx + step : currentIdx - step;
        if (targetIdx < 0) targetIdx = 0;
        if (targetIdx >= filteredChannels.length) targetIdx = filteredChannels.length - 1;

        currentFocusedIndexRef.current = targetIdx;

        try {
          flatListRef.current?.scrollToIndex({
            index: targetIdx,
            animated: true,
            viewPosition: 0.3,
          });
        } catch {
          // ignore unmeasured layout fallback
        }

        const targetNode = itemRefs.current[targetIdx];
        if (targetNode) {
          try {
            Commands.requestTVFocus(targetNode);
          } catch (e) {
            console.warn('TVChannelList requestTVFocus error:', e);
          }
        }
      },
    }),
    [filteredChannels.length]
  );

  const keyExtractor = useCallback((item: Channel, index: number) => `${item?.id || 'channel'}-${index}`, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<Channel> | null | undefined, index: number) => ({
      length: CHANNEL_ITEM_STRIDE,
      offset: CHANNEL_ITEM_STRIDE * index,
      index,
    }),
    []
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Channel; index: number }) => {
      const isActive = activeChannel?.id === item.id;
      const shouldPreferFocus =
        preferInitialFocus && (activeIndex >= 0 ? isActive : index === 0);
      const isFav = favoriteSet.has(item.id) || (Boolean(item.url) && favoriteSet.has(item.url));

      return (
        <TVChannelCard
          cardRef={(instance) => {
            if (instance) {
              itemRefs.current[index] = instance;
            } else {
              delete itemRefs.current[index];
            }
          }}
          channel={item}
          index={index}
          isActive={isActive}
          isFavorite={isFav}
          hasTVPreferredFocus={shouldPreferFocus}
          onSelect={handleSelectChannel}
          onToggleFavorite={toggleFavorite}
          onFocus={() => {
            currentFocusedIndexRef.current = index;
            onFocusPanel?.();
          }}
        />
      );
    },
    [activeChannel?.id, activeIndex, favoriteSet, handleSelectChannel, onFocusPanel, preferInitialFocus, toggleFavorite]
  );

  return (
    <View onFocus={onFocusPanel} style={styles.container}>
      {/* Compact Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.categoryTitle} numberOfLines={1}>
              {selectedCategory}
            </Text>
            <Text style={styles.channelCount}>
              {filteredChannels.length} {filteredChannels.length === 1 ? 'ch' : 'chs'} • OK×2 Full
            </Text>
          </View>
          {onOpenSearch && (
            <Pressable
              style={({ focused }) => [styles.searchIconBtn, focused && styles.btnFocused]}
              onPress={onOpenSearch}
            >
              <Text style={styles.searchIconText}>🔍</Text>
            </Pressable>
          )}
        </View>

        {/* Active Search Filter Pill (only visible when filtering) */}
        {Boolean(searchQuery) && (
          <Pressable
            style={({ focused }) => [styles.activeFilterPill, focused && styles.btnFocused]}
            onPress={() => setSearchQuery('')}
          >
            <Text style={styles.activeFilterText} numberOfLines={1}>
              Filter: &quot;{searchQuery}&quot;
            </Text>
            <Text style={styles.clearFilterIcon}>✕</Text>
          </Pressable>
        )}
      </View>

      {/* Channel List wrapped in flex: 1 View */}
      {filteredChannels.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>
            {selectedCategory === FAVORITES_CATEGORY ? 'No favorites yet' : 'No channels found'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {searchQuery
              ? `No matches for "${searchQuery}"`
              : selectedCategory === FAVORITES_CATEGORY
              ? 'Long press OK on any channel across any playlist to add it to favorites.'
              : 'This category does not contain any channels'}
          </Text>
        </View>
      ) : (
        <View style={styles.listWrapper}>
          <FlatList
            ref={flatListRef}
            data={filteredChannels}
            keyExtractor={keyExtractor}
            style={styles.flatList}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
            initialNumToRender={15}
            maxToRenderPerBatch={10}
            updateCellsBatchingPeriod={30}
            windowSize={5}
            getItemLayout={getItemLayout}
            onScrollToIndexFailed={() => {}}
            renderItem={renderItem}
          />
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: 290,
    minWidth: 290,
    maxWidth: 290,
    height: '100%',
    flexShrink: 0,
    backgroundColor: '#0F172A',
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 12,
    paddingHorizontal: 10,
    paddingBottom: 12,
  },
  listWrapper: {
    flex: 1,
    width: '100%',
  },
  flatList: {
    width: '100%',
    height: '100%',
  },
  header: {
    marginBottom: 8,
    gap: 6,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTitleCol: {
    flex: 1,
  },
  categoryTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },
  channelCount: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 1,
  },
  searchIconBtn: {
    backgroundColor: '#1E293B',
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#334155',
  },
  searchIconText: {
    fontSize: 13,
  },
  activeFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    gap: 6,
  },
  activeFilterText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  clearFilterIcon: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
  btnFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  emptyTitle: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtitle: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
  },
});

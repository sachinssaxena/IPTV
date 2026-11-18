import React, { useRef, useEffect, useCallback, forwardRef, useImperativeHandle, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  Pressable,
  Platform,
  useWindowDimensions,
  Dimensions,
  TVFocusGuideView,
} from 'react-native';
// @ts-ignore
import { Commands } from 'react-native/Libraries/Components/View/ViewNativeComponent';
import { usePlaylistStore, FAVORITES_CATEGORY } from '@/stores/playlistStore';

export interface TVDrawerRef {
  focusActiveCategory: () => void;
}

export interface TVDrawerProps {
  onOpenPlaylistModal: () => void;
  onOpenSearch: () => void;
  onFocusPanel?: () => void;
}

const CATEGORY_ITEM_STRIDE = 34;

export const TVDrawer = forwardRef<TVDrawerRef, TVDrawerProps>(function TVDrawer(
  { onOpenPlaylistModal, onOpenSearch, onFocusPanel },
  ref
) {
  const activePlaylist = usePlaylistStore((state) => state.activePlaylist);
  const categories = usePlaylistStore((state) => state.categories);
  const favoriteChannels = usePlaylistStore((state) => state.favoriteChannels);
  const selectedCategory = usePlaylistStore((state) => state.selectedCategory);
  const selectCategory = usePlaylistStore((state) => state.selectCategory);

  const flatListRef = useRef<FlatList<string>>(null);
  const activeItemRef = useRef<any>(null);
  const [activeDestination, setActiveDestination] = useState<any>(null);
  const selectedIndex = categories.findIndex((c) => c === selectedCategory);

  useImperativeHandle(
    ref,
    () => ({
      focusActiveCategory: () => {
        const targetIndex = selectedIndex >= 0 ? selectedIndex : 0;
        if (flatListRef.current) {
          try {
            flatListRef.current.scrollToIndex({
              index: targetIndex,
              animated: false,
              viewPosition: 0.3,
            });
          } catch {}
        }
        setTimeout(() => {
          if (activeItemRef.current) {
            try {
              Commands.requestTVFocus(activeItemRef.current);
            } catch (e) {
              console.warn('Commands.requestTVFocus error:', e);
            }
            try {
              Commands.focus(activeItemRef.current);
            } catch {}
          }
        }, 50);
      },
    }),
    [selectedIndex]
  );

  useEffect(() => {
    if (selectedIndex >= 0 && flatListRef.current) {
      const timer = setTimeout(() => {
        try {
          flatListRef.current?.scrollToIndex({
            index: selectedIndex,
            animated: false,
            viewPosition: 0.3,
          });
        } catch {
          // ignore layout timing races during initial load
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [selectedIndex]);

  const getItemLayout = useCallback(
    (_: ArrayLike<string> | null | undefined, index: number) => ({
      length: CATEGORY_ITEM_STRIDE,
      offset: CATEGORY_ITEM_STRIDE * index,
      index,
    }),
    []
  );

  return (
    <View onFocus={onFocusPanel} style={styles.container}>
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
          onFocus={onFocusPanel}
          style={({ focused }) => [styles.actionButton, focused && styles.actionButtonFocused]}
          onPress={onOpenSearch}
        >
          <Text style={styles.actionText}>🔍 Search</Text>
        </Pressable>
        <Pressable
          onFocus={onFocusPanel}
          style={({ focused }) => [styles.actionButton, focused && styles.actionButtonFocused]}
          onPress={onOpenPlaylistModal}
        >
          <Text style={styles.actionText}>📂 Lists</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionHeader}>CATEGORIES</Text>

      {/* Category List wrapped in TVFocusGuideView with active destination */}
      <TVFocusGuideView
        destinations={activeDestination ? [activeDestination] : undefined}
        style={styles.listWrapper}
      >
        <FlatList
          ref={flatListRef}
          data={categories}
          keyExtractor={(item) => item}
          style={styles.flatList}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
          initialNumToRender={20}
          maxToRenderPerBatch={15}
          windowSize={7}
          getItemLayout={getItemLayout}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isSelected = selectedCategory === item;
            const isFav = item === FAVORITES_CATEGORY;

            return (
              <Pressable
                onFocus={onFocusPanel}
                ref={(instance) => {
                  if (isSelected && instance) {
                    activeItemRef.current = instance;
                    if (activeDestination !== instance) {
                      setActiveDestination(instance);
                    }
                  }
                }}
                hasTVPreferredFocus={isSelected}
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
      </TVFocusGuideView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: 160,
    minWidth: 160,
    maxWidth: 160,
    height: '100%',
    flexShrink: 0,
    backgroundColor: '#0A0F1D',
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 12,
    paddingHorizontal: 8,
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
    flexGrow: 1,
    paddingBottom: 24,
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

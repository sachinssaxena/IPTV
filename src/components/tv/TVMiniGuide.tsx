import React, { useCallback, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  Platform,
  useWindowDimensions,
  Dimensions,
} from 'react-native';
// @ts-ignore
import { Commands } from 'react-native/Libraries/Components/View/ViewNativeComponent';
import { Channel } from '@/types/iptv';
import { usePlaylistStore } from '@/stores/playlistStore';

export interface TVMiniGuideRef {
  pageLeap: (direction: 'forward' | 'backward', step?: number) => void;
}

export interface TVMiniGuideProps {
  visible: boolean;
  onClose: () => void;
  onSelectChannel: (channel: Channel) => void;
}

const ITEM_HEIGHT = 48;
const ITEM_MARGIN = 4;
const ITEM_STRIDE = ITEM_HEIGHT + ITEM_MARGIN;

export const TVMiniGuide = forwardRef<TVMiniGuideRef, TVMiniGuideProps>(function TVMiniGuide(
  { visible, onClose, onSelectChannel }: TVMiniGuideProps,
  ref
) {
  const { height: windowHeight } = useWindowDimensions();
  const effectiveHeight =
    windowHeight && windowHeight > 200
      ? windowHeight
      : Dimensions.get('window').height || 720;
  const activeChannel = usePlaylistStore((state) => state.activeChannel);
  const selectedCategory = usePlaylistStore((state) => state.selectedCategory);
  const getFilteredChannels = usePlaylistStore((state) => state.getFilteredChannels);

  const channels = getFilteredChannels();
  const flatListRef = useRef<FlatList<Channel>>(null);
  const itemRefs = useRef<Record<number, any>>({});
  const currentFocusedIndexRef = useRef<number>(0);

  const activeIndex = channels.findIndex(
    (c) => c.id === activeChannel?.id || (Boolean(c.url) && c.url === activeChannel?.url)
  );

  // Auto-scroll to active channel when mini-guide opens
  useEffect(() => {
    if (visible && activeIndex >= 0 && flatListRef.current) {
      currentFocusedIndexRef.current = activeIndex;
      const timer = setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: activeIndex,
          animated: false,
          viewPosition: 0.3,
        });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [visible, activeIndex]);

  useImperativeHandle(
    ref,
    () => ({
      pageLeap: (direction: 'forward' | 'backward', step: number = 10) => {
        if (channels.length === 0) return;
        const currentIdx = currentFocusedIndexRef.current >= 0 ? currentFocusedIndexRef.current : 0;
        let targetIdx = direction === 'forward' ? currentIdx + step : currentIdx - step;
        if (targetIdx < 0) targetIdx = 0;
        if (targetIdx >= channels.length) targetIdx = channels.length - 1;

        currentFocusedIndexRef.current = targetIdx;

        try {
          flatListRef.current?.scrollToIndex({
            index: targetIdx,
            animated: true,
            viewPosition: 0.3,
          });
        } catch {
          // ignore unmeasured layout
        }

        const targetNode = itemRefs.current[targetIdx];
        if (targetNode) {
          try {
            Commands.requestTVFocus(targetNode);
          } catch (e) {
            console.warn('TVMiniGuide requestTVFocus error:', e);
          }
        }
      },
    }),
    [channels.length]
  );

  const keyExtractor = useCallback(
    (item: Channel, index: number) => `miniguide-${item?.id || index}-${index}`,
    []
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<Channel> | null | undefined, index: number) => ({
      length: ITEM_STRIDE,
      offset: ITEM_STRIDE * index,
      index,
    }),
    []
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Channel; index: number }) => {
      const isActive =
        item.id === activeChannel?.id ||
        (Boolean(item.url) && item.url === activeChannel?.url);
      const isInitialFocus = activeIndex >= 0 ? isActive : index === 0;

      return (
        <Pressable
          ref={(node) => {
            if (node) {
              itemRefs.current[index] = node;
            } else {
              delete itemRefs.current[index];
            }
          }}
          hasTVPreferredFocus={visible && isInitialFocus}
          style={({ focused }) => [
            styles.channelRow,
            isActive && styles.channelRowActive,
            focused && styles.channelRowFocused,
          ]}
          onFocus={() => {
            currentFocusedIndexRef.current = index;
          }}
          onPress={() => onSelectChannel(item)}
        >
          <Text style={[styles.channelNumber, isActive && styles.channelNumberActive]}>
            {index + 1}
          </Text>

          {item.logo ? (
            <Image
              source={{ uri: item.logo }}
              style={styles.channelLogo}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.channelLogoFallback}>
              <Text style={styles.logoFallbackText}>
                {item.name ? item.name.charAt(0).toUpperCase() : '•'}
              </Text>
            </View>
          )}

          <View style={styles.channelInfoCol}>
            <Text
              style={[styles.channelName, isActive && styles.channelNameActive]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            {item.group && (
              <Text style={styles.channelGroup} numberOfLines={1}>
                {item.group}
              </Text>
            )}
          </View>

          {isActive && (
            <View style={styles.playingBadge}>
              <View style={styles.playingDot} />
            </View>
          )}
        </Pressable>
      );
    },
    [activeChannel?.id, activeChannel?.url, activeIndex, onSelectChannel, visible]
  );

  if (!visible) return null;

  return (
    <View style={[styles.container, { height: effectiveHeight }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {selectedCategory || 'Channels'}
          </Text>
          <Pressable
            style={({ focused }) => [styles.closeBtn, focused && styles.closeBtnFocused]}
            onPress={onClose}
          >
            <Text style={styles.closeBtnText}>✕</Text>
          </Pressable>
        </View>
        <Text style={styles.headerSubtitle}>
          {channels.length} channels • ▶/Back Close
        </Text>
      </View>

      {/* Virtualized Channel List wrapped in flex: 1 View */}
      <View style={styles.listWrapper}>
        <FlatList
          ref={flatListRef}
          data={channels}
          keyExtractor={keyExtractor}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          getItemLayout={getItemLayout}
          initialNumToRender={12}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={30}
          windowSize={Platform.isTV ? 4 : 7}
          removeClippedSubviews={false}
          showsVerticalScrollIndicator={false}
          onScrollToIndexFailed={() => {}}
          renderItem={renderItem}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 320,
    height: '100%',
    maxHeight: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    zIndex: 90,
    paddingTop: 16,
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  listWrapper: {
    flex: 1,
    width: '100%',
  },
  list: {
    width: '100%',
    height: '100%',
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  header: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnFocused: {
    backgroundColor: '#0284C7',
    transform: [{ scale: 1.08 }],
  },
  closeBtnText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },

  channelRow: {
    height: ITEM_HEIGHT,
    marginBottom: ITEM_MARGIN,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  channelRowActive: {
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  channelRowFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    transform: [{ scale: 1.02 }],
  },
  channelNumber: {
    width: 26,
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  channelNumberActive: {
    color: '#38BDF8',
  },
  channelLogo: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    marginHorizontal: 8,
  },
  channelLogoFallback: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  logoFallbackText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  channelInfoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  channelName: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  channelNameActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  channelGroup: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 1,
  },
  playingBadge: {
    paddingLeft: 6,
  },
  playingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },
});

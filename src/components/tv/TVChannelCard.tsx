import React from 'react';
import { StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Channel } from '@/types/iptv';

export const CHANNEL_CARD_HEIGHT = 50;
export const CHANNEL_CARD_MARGIN = 4;
export const CHANNEL_ITEM_STRIDE = CHANNEL_CARD_HEIGHT + CHANNEL_CARD_MARGIN;

interface TVChannelCardProps {
  channel: Channel;
  index: number;
  isActive: boolean;
  isFavorite: boolean;
  hasTVPreferredFocus?: boolean;
  onSelect: (channel: Channel) => void;
  onToggleFavorite: (channel: Channel) => void;
  onFocus?: () => void;
  cardRef?: (instance: any) => void;
}

export const TVChannelCard = React.memo(function TVChannelCard({
  channel,
  index,
  isActive,
  isFavorite,
  hasTVPreferredFocus,
  onSelect,
  onToggleFavorite,
  onFocus,
  cardRef,
}: TVChannelCardProps) {
  return (
    <Pressable
      ref={cardRef}
      onFocus={onFocus}
      hasTVPreferredFocus={hasTVPreferredFocus}
      style={({ focused }) => [
        styles.card,
        isActive && styles.cardActive,
        focused && styles.cardFocused,
      ]}
      onPress={() => onSelect(channel)}
      onLongPress={() => onToggleFavorite(channel)}
    >
      {/* Channel Number */}
      <View style={styles.numberContainer}>
        <Text style={styles.numberText}>{index + 1}</Text>
      </View>

      {/* Logo or Fallback Initials */}
      <View style={styles.logoContainer}>
        {channel.logo ? (
          <Image
            source={{ uri: channel.logo }}
            recyclingKey={channel.id}
            cachePolicy="memory-disk"
            style={styles.logo}
            contentFit="contain"
            transition={0}
          />
        ) : (
          <View style={styles.fallbackLogo}>
            <Text style={styles.fallbackText}>
              {(channel.name || 'CH').slice(0, 2).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      {/* Channel Name & Meta */}
      <View style={styles.infoContainer}>
        <Text style={styles.name} numberOfLines={1}>
          {channel.name || `Channel ${index + 1}`}
        </Text>
        <Text style={styles.group} numberOfLines={1}>
          {channel.group || 'General'}
        </Text>
      </View>

      {/* Status Badges */}
      <View style={styles.badgeRow}>
        {isFavorite && <Text style={styles.favBadge}>★</Text>}
        {isActive && (
          <View style={styles.playingIndicator}>
            <Text style={styles.playingText}>NOW</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    height: CHANNEL_CARD_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: CHANNEL_CARD_MARGIN,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardActive: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    borderColor: 'rgba(56, 189, 248, 0.55)',
  },
  cardFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  numberContainer: {
    width: 26,
    alignItems: 'center',
    marginRight: 6,
  },
  numberText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  logoContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginRight: 8,
  },
  logo: {
    width: 32,
    height: 32,
  },
  fallbackLogo: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  infoContainer: {
    flex: 1,
    marginRight: 6,
  },
  name: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 17,
  },
  group: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  favBadge: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '700',
  },
  playingIndicator: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  playingText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});

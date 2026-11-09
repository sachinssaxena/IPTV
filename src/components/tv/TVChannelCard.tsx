import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Channel } from '@/types/iptv';

interface TVChannelCardProps {
  channel: Channel;
  index: number;
  isActive: boolean;
  isFavorite: boolean;
  onSelect: (channel: Channel) => void;
  onToggleFavorite: (channelId: string) => void;
}

export function TVChannelCard({
  channel,
  index,
  isActive,
  isFavorite,
  onSelect,
  onToggleFavorite,
}: TVChannelCardProps) {
  return (
    <Pressable
      style={({ focused }) => [
        styles.card,
        isActive && styles.cardActive,
        focused && styles.cardFocused,
      ]}
      onPress={() => onSelect(channel)}
      onLongPress={() => onToggleFavorite(channel.id)}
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
            style={styles.logo}
            contentFit="contain"
            transition={200}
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
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardActive: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    borderColor: 'rgba(56, 189, 248, 0.6)',
  },
  cardFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    transform: [{ scale: 1.02 }],
  },
  numberContainer: {
    width: 36,
    alignItems: 'center',
    marginRight: 10,
  },
  numberText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
  },
  logoContainer: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginRight: 14,
  },
  logo: {
    width: 40,
    height: 40,
  },
  fallbackLogo: {
    width: 44,
    height: 44,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
  },
  infoContainer: {
    flex: 1,
    marginRight: 8,
  },
  name: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  group: {
    color: '#94A3B8',
    fontSize: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  favBadge: {
    color: '#FBBF24',
    fontSize: 16,
    fontWeight: '700',
  },
  playingIndicator: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  playingText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});

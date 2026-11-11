import React from 'react';
import { StyleSheet, View, Text, Modal, Pressable, FlatList } from 'react-native';
import { VideoTrack, VideoSize } from 'expo-video';
import { TVFocusGuideView } from '@/utils/tv';

export interface QualityOption {
  id: string;
  label: string;
  resolution: VideoSize | null;
  badge?: string;
  bitrate?: number | null;
  frameRate?: number | null;
}

interface QualitySelectorModalProps {
  visible: boolean;
  onClose: () => void;
  availableTracks: VideoTrack[];
  currentTrack: VideoTrack | null;
  selectedQualityId: string;
  onSelectQuality: (option: QualityOption) => void;
}

export function QualitySelectorModal({
  visible,
  onClose,
  availableTracks,
  currentTrack,
  selectedQualityId,
  onSelectQuality,
}: QualitySelectorModalProps) {
  // Only build options that are genuinely supported by the stream
  const hasStreamTracks = availableTracks && availableTracks.length > 0;

  // Sort available tracks from highest resolution down to lowest
  const sortedTracks = hasStreamTracks
    ? [...availableTracks].sort((a, b) => {
        const heightA = a.size?.height || 0;
        const heightB = b.size?.height || 0;
        if (heightB !== heightA) return heightB - heightA;
        return (b.bitrate || 0) - (a.bitrate || 0);
      })
    : [];

  const streamQualityOptions: QualityOption[] = [];

  if (sortedTracks.length > 1) {
    // If stream provides multiple adaptive tracks, offer Auto (ABR) + each track
    streamQualityOptions.push({
      id: 'auto',
      label: 'Auto (Adaptive Bitrate - Stream Recommended)',
      resolution: null,
      badge: 'AUTO',
    });

    sortedTracks.forEach((track, idx) => {
      const height = track.size?.height || 0;
      const width = track.size?.width || 0;
      const resLabel = height > 0 ? `${height}p (${width}×${height})` : `Stream Profile ${idx + 1}`;
      const fps = track.frameRate ? ` • ${Math.round(track.frameRate)}fps` : '';
      const mbps = track.bitrate ? ` • ${(track.bitrate / 1000000).toFixed(1)} Mbps` : '';

      streamQualityOptions.push({
        id: track.id || `track-${idx}-${height}`,
        label: `${resLabel}${fps}${mbps}`,
        resolution: width > 0 && height > 0 ? { width, height } : null,
        badge: height >= 2160 ? '4K' : height >= 1080 ? 'FHD' : height >= 720 ? 'HD' : height > 0 ? `${height}p` : 'SD',
        bitrate: track.bitrate,
        frameRate: track.frameRate,
      });
    });
  } else if (sortedTracks.length === 1) {
    // Exactly one track supplied
    const track = sortedTracks[0];
    const height = track.size?.height || 0;
    const width = track.size?.width || 0;
    const resLabel = height > 0 ? `${height}p (${width}×${height})` : 'Single Stream Profile';
    const fps = track.frameRate ? ` • ${Math.round(track.frameRate)}fps` : '';

    streamQualityOptions.push({
      id: track.id || 'single-track',
      label: `${resLabel}${fps}`,
      resolution: width > 0 && height > 0 ? { width, height } : null,
      badge: height > 0 ? `${height}p` : 'DEFAULT',
      bitrate: track.bitrate,
      frameRate: track.frameRate,
    });
  } else if (currentTrack?.size && currentTrack.size.height > 0) {
    // Track from currently playing metadata
    const height = currentTrack.size.height;
    const width = currentTrack.size.width;
    streamQualityOptions.push({
      id: 'current',
      label: `${height}p (${width}×${height}) • Direct Stream Source`,
      resolution: { width, height },
      badge: height >= 1080 ? 'FHD' : height >= 720 ? 'HD' : `${height}p`,
    });
  } else {
    // Default fallback when metadata is still being probed
    streamQualityOptions.push({
      id: 'auto',
      label: 'Default Stream Quality (Original Broadcast)',
      resolution: null,
      badge: 'LIVE',
    });
  }

  const isSingleQuality = streamQualityOptions.length === 1;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TVFocusGuideView autoFocus trapFocusUp trapFocusDown trapFocusLeft trapFocusRight style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>⚙️ Stream Video Quality</Text>
              <Text style={styles.subtitle}>
                {isSingleQuality
                  ? 'This channel broadcasts at a single fixed stream resolution'
                  : `${sortedTracks.length} quality profiles supplied by stream`}
              </Text>
            </View>
            <Pressable
              hasTVPreferredFocus
              style={({ focused }) => [styles.closeBtn, focused && styles.btnFocused]}
              onPress={onClose}
            >
              <Text style={styles.closeText}>✕ Close</Text>
            </Pressable>
          </View>

          {/* Current track indicator */}
          {currentTrack?.size && currentTrack.size.height > 0 && (
            <View style={styles.currentInfoBox}>
              <Text style={styles.currentInfoText}>
                Active Resolution:{' '}
                <Text style={styles.currentInfoHighlight}>
                  {currentTrack.size.height}p ({currentTrack.size.width}×{currentTrack.size.height})
                  {currentTrack.frameRate ? ` @ ${Math.round(currentTrack.frameRate)}fps` : ''}
                </Text>
              </Text>
            </View>
          )}

          {/* Quality Options List - Strictly from Stream */}
          <FlatList
            data={streamQualityOptions}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isSelected = isSingleQuality || selectedQualityId === item.id;

              return (
                <Pressable
                  style={({ focused }) => [
                    styles.qualityRow,
                    isSelected && styles.qualityRowActive,
                    focused && styles.btnFocused,
                  ]}
                  onPress={() => {
                    onSelectQuality(item);
                    onClose();
                  }}
                >
                  <View style={styles.qualityInfo}>
                    {item.badge && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{item.badge}</Text>
                      </View>
                    )}
                    <Text style={styles.qualityLabel}>{item.label}</Text>
                  </View>
                  {isSelected && <Text style={styles.checkmark}>✓ ACTIVE</Text>}
                </Pressable>
              );
            }}
          />
        </TVFocusGuideView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 17, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#0F172A',
    width: '90%',
    maxWidth: 600,
    maxHeight: '80%',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  closeText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  currentInfoBox: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  currentInfoText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  currentInfoHighlight: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  listContent: {
    paddingVertical: 4,
  },
  qualityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  qualityRowActive: {
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
    borderColor: '#0284C7',
  },
  qualityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  badge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
  },
  qualityLabel: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '600',
  },
  checkmark: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '700',
  },
  btnFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    borderWidth: 2,
  },
});

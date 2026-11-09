import React from 'react';
import { StyleSheet, View, Text, Modal, Pressable, FlatList } from 'react-native';
import { VideoTrack, VideoSize } from 'expo-video';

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

const PRESET_QUALITIES: QualityOption[] = [
  { id: 'auto', label: 'Auto (Recommended - Adaptive)', resolution: null, badge: 'AUTO' },
  { id: '2160p', label: '4K Ultra HD (2160p)', resolution: { width: 3840, height: 2160 }, badge: '4K' },
  { id: '1080p', label: 'Full HD (1080p)', resolution: { width: 1920, height: 1080 }, badge: '1080p' },
  { id: '720p', label: 'HD (720p)', resolution: { width: 1280, height: 720 }, badge: '720p' },
  { id: '480p', label: 'Standard (480p)', resolution: { width: 854, height: 480 }, badge: '480p' },
  { id: '360p', label: 'Low (360p)', resolution: { width: 640, height: 360 }, badge: '360p' },
];

export function QualitySelectorModal({
  visible,
  onClose,
  availableTracks,
  currentTrack,
  selectedQualityId,
  onSelectQuality,
}: QualitySelectorModalProps) {
  // Build dynamic options list:
  // If the stream supplied distinct video tracks with known resolutions, show them!
  const hasStreamTracks = availableTracks && availableTracks.length > 0;

  const dynamicTracks: QualityOption[] = hasStreamTracks
    ? availableTracks.map((track, idx) => {
        const height = track.size?.height || 0;
        const width = track.size?.width || 0;
        const label = height > 0 ? `${height}p (${width}×${height})` : `Stream Profile ${idx + 1}`;
        const fps = track.frameRate ? ` • ${Math.round(track.frameRate)}fps` : '';
        const mbps = track.bitrate ? ` • ${(track.bitrate / 1000000).toFixed(1)} Mbps` : '';

        return {
          id: track.id || `track-${idx}`,
          label: `${label}${fps}${mbps}`,
          resolution: width > 0 && height > 0 ? { width, height } : null,
          badge: height >= 2160 ? '4K' : height >= 1080 ? 'FHD' : height >= 720 ? 'HD' : 'SD',
          bitrate: track.bitrate,
          frameRate: track.frameRate,
        };
      })
    : [];

  const options: QualityOption[] = hasStreamTracks
    ? [
        { id: 'auto', label: 'Auto (Recommended - Adaptive)', resolution: null, badge: 'AUTO' },
        ...dynamicTracks,
      ]
    : PRESET_QUALITIES;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>⚙️ Select Video Quality</Text>
              <Text style={styles.subtitle}>
                {hasStreamTracks
                  ? `${availableTracks.length} discrete resolutions supplied by stream`
                  : 'Cap playback quality to match your bandwidth'}
              </Text>
            </View>
            <Pressable
              style={({ focused }) => [styles.closeBtn, focused && styles.btnFocused]}
              onPress={onClose}
            >
              <Text style={styles.closeText}>✕ Close</Text>
            </Pressable>
          </View>

          {/* Current track indicator if known */}
          {currentTrack?.size && currentTrack.size.height > 0 && (
            <View style={styles.currentInfoBox}>
              <Text style={styles.currentInfoText}>
                Currently Playing:{' '}
                <Text style={styles.currentInfoHighlight}>
                  {currentTrack.size.height}p ({currentTrack.size.width}×{currentTrack.size.height})
                  {currentTrack.frameRate ? ` @ ${Math.round(currentTrack.frameRate)}fps` : ''}
                </Text>
              </Text>
            </View>
          )}

          {/* Quality Options List */}
          <FlatList
            data={options}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isSelected = selectedQualityId === item.id;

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
        </View>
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

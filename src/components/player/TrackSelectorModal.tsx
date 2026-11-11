import React from 'react';
import { StyleSheet, View, Text, Modal, Pressable, FlatList } from 'react-native';
import { AudioTrack, SubtitleTrack } from 'expo-video';
import { TVFocusGuideView } from '@/utils/tv';

interface TrackSelectorModalProps {
  visible: boolean;
  type: 'audio' | 'subtitle';
  onClose: () => void;
  audioTracks: AudioTrack[];
  currentAudioTrack: AudioTrack | null;
  onSelectAudioTrack: (track: AudioTrack) => void;
  subtitleTracks: SubtitleTrack[];
  currentSubtitleTrack: SubtitleTrack | null;
  onSelectSubtitleTrack: (track: SubtitleTrack | null) => void;
}

export function TrackSelectorModal({
  visible,
  type,
  onClose,
  audioTracks,
  currentAudioTrack,
  onSelectAudioTrack,
  subtitleTracks,
  currentSubtitleTrack,
  onSelectSubtitleTrack,
}: TrackSelectorModalProps) {
  const isAudio = type === 'audio';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TVFocusGuideView autoFocus trapFocusUp trapFocusDown trapFocusLeft trapFocusRight style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {isAudio ? '🔊 Select Audio Track' : '💬 Select Subtitles'}
              </Text>
              <Text style={styles.subtitle}>
                {isAudio
                  ? `${audioTracks.length} audio ${audioTracks.length === 1 ? 'stream' : 'streams'} supplied by channel`
                  : `${subtitleTracks.length} subtitle ${subtitleTracks.length === 1 ? 'track' : 'tracks'} supplied by channel`}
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

          {/* Subtitle Off Option */}
          {!isAudio && (
            <Pressable
              style={({ focused }) => [
                styles.trackRow,
                currentSubtitleTrack === null && styles.trackRowActive,
                focused && styles.btnFocused,
              ]}
              onPress={() => {
                onSelectSubtitleTrack(null);
                onClose();
              }}
            >
              <Text style={styles.trackLabel}>Off (Disable Subtitles)</Text>
              {currentSubtitleTrack === null && <Text style={styles.checkmark}>✓ ACTIVE</Text>}
            </Pressable>
          )}

          {/* List of Tracks */}
          {isAudio ? (
            audioTracks.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Default stereo stream (no alternate audio tracks)</Text>
              </View>
            ) : (
              <FlatList
                data={audioTracks}
                keyExtractor={(item, index) => item.id || `audio-${index}`}
                contentContainerStyle={styles.listContent}
                renderItem={({ item, index }) => {
                  const isSelected =
                    currentAudioTrack &&
                    (currentAudioTrack.id === item.id ||
                      (currentAudioTrack.language === item.language && currentAudioTrack.label === item.label));
                  const label = item.label || item.name || `Audio Track ${index + 1}`;
                  const lang = item.language ? ` [${item.language.toUpperCase()}]` : '';

                  return (
                    <Pressable
                      style={({ focused }) => [
                        styles.trackRow,
                        isSelected && styles.trackRowActive,
                        focused && styles.btnFocused,
                      ]}
                      onPress={() => {
                        onSelectAudioTrack(item);
                        onClose();
                      }}
                    >
                      <View style={styles.trackInfo}>
                        <Text style={styles.trackLabel}>
                          {label}
                          <Text style={styles.langBadge}>{lang}</Text>
                        </Text>
                        {item.isDefault && <Text style={styles.defaultBadge}>DEFAULT</Text>}
                      </View>
                      {isSelected && <Text style={styles.checkmark}>✓ ACTIVE</Text>}
                    </Pressable>
                  );
                }}
              />
            )
          ) : subtitleTracks.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No embedded subtitles supplied by this live stream</Text>
            </View>
          ) : (
            <FlatList
              data={subtitleTracks}
              keyExtractor={(item, index) => item.id || `sub-${index}`}
              contentContainerStyle={styles.listContent}
              renderItem={({ item, index }) => {
                const isSelected =
                  currentSubtitleTrack &&
                  (currentSubtitleTrack.id === item.id ||
                    (currentSubtitleTrack.language === item.language && currentSubtitleTrack.label === item.label));
                const label = item.label || item.name || `Subtitle ${index + 1}`;
                const lang = item.language ? ` [${item.language.toUpperCase()}]` : '';

                return (
                  <Pressable
                    style={({ focused }) => [
                      styles.trackRow,
                      isSelected && styles.trackRowActive,
                      focused && styles.btnFocused,
                    ]}
                    onPress={() => {
                      onSelectSubtitleTrack(item);
                      onClose();
                    }}
                  >
                    <View style={styles.trackInfo}>
                      <Text style={styles.trackLabel}>
                        {label}
                        <Text style={styles.langBadge}>{lang}</Text>
                      </Text>
                    </View>
                    {isSelected && <Text style={styles.checkmark}>✓ ACTIVE</Text>}
                  </Pressable>
                );
              }}
            />
          )}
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
    maxWidth: 580,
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
    marginBottom: 20,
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
  listContent: {
    paddingVertical: 4,
  },
  trackRow: {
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
  trackRowActive: {
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
    borderColor: '#0284C7',
  },
  trackInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  trackLabel: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '600',
  },
  langBadge: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  defaultBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  checkmark: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 15,
    textAlign: 'center',
  },
  btnFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    borderWidth: 2,
  },
});

import React, { useState } from 'react';
import { StyleSheet, View, Text, Modal, Pressable, FlatList } from 'react-native';
import { usePlaylistStore } from '@/stores/playlistStore';
import { Playlist } from '@/types/iptv';
import { TVFocusGuideView } from '@/utils/tv';

interface PlaylistModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenOnboarding: () => void;
}

export function PlaylistModal({ visible, onClose, onOpenOnboarding }: PlaylistModalProps) {
  const playlists = usePlaylistStore((state) => state.playlists);
  const activePlaylist = usePlaylistStore((state) => state.activePlaylist);
  const loadPlaylist = usePlaylistStore((state) => state.loadPlaylist);
  const deletePlaylist = usePlaylistStore((state) => state.deletePlaylist);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSelectPlaylist = async (playlist: Playlist) => {
    await loadPlaylist(playlist);
    onClose();
  };

  const handleDelete = async (id: string) => {
    await deletePlaylist(id);
    setConfirmDeleteId(null);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TVFocusGuideView autoFocus trapFocusUp trapFocusDown trapFocusLeft trapFocusRight style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Your Playlists</Text>
              <Text style={styles.modalSubtitle}>Switch or manage your configured IPTV sources</Text>
            </View>
            <Pressable
              hasTVPreferredFocus
              style={({ focused }) => [styles.closeButton, focused && styles.buttonFocused]}
              onPress={onClose}
            >
              <Text style={styles.closeText}>✕ Close</Text>
            </Pressable>
          </View>

          {/* List of Playlists */}
          <FlatList
            data={playlists}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isActive = activePlaylist?.id === item.id;
              return (
                <View style={[styles.playlistRow, isActive && styles.playlistRowActive]}>
                  <Pressable
                    style={({ focused }) => [
                      styles.playlistSelectArea,
                      focused && styles.buttonFocused,
                    ]}
                    onPress={() => handleSelectPlaylist(item)}
                  >
                    <View style={styles.typeBadge}>
                      <Text style={styles.typeBadgeText}>
                        {item.type === 'iptv-org' ? 'iptv-org' : 'M3U'}
                      </Text>
                    </View>
                    <View style={styles.playlistMeta}>
                      <Text style={styles.playlistName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.playlistUrl} numberOfLines={1}>
                        {item.url}
                      </Text>
                    </View>
                    {isActive && <Text style={styles.activeCheck}>✓ ACTIVE</Text>}
                  </Pressable>

                  {/* Delete Button */}
                  <Pressable
                    style={({ focused }) => [styles.deleteButton, focused && styles.deleteButtonFocused]}
                    onPress={() => {
                      if (confirmDeleteId === item.id) {
                        handleDelete(item.id);
                      } else {
                        setConfirmDeleteId(item.id);
                      }
                    }}
                  >
                    <Text style={styles.deleteText}>
                      {confirmDeleteId === item.id ? 'Confirm?' : '🗑'}
                    </Text>
                  </Pressable>
                </View>
              );
            }}
          />

          {/* Add New Playlist Action */}
          <View style={styles.footer}>
            <Pressable
              style={({ focused }) => [styles.addNewButton, focused && styles.addNewButtonFocused]}
              onPress={() => {
                onClose();
                onOpenOnboarding();
              }}
            >
              <Text style={styles.addNewText}>+ Add Another Playlist (iptv-org or Custom M3U)</Text>
            </Pressable>
          </View>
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
    maxWidth: 720,
    maxHeight: '85%',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
  },
  modalSubtitle: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 2,
  },
  closeButton: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  closeText: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 13,
  },
  listContent: {
    paddingVertical: 8,
  },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  playlistRowActive: {
    borderColor: '#0284C7',
    backgroundColor: '#1E293B',
  },
  playlistSelectArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  buttonFocused: {
    backgroundColor: '#0284C7',
  },
  typeBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 12,
  },
  typeBadgeText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
  },
  playlistMeta: {
    flex: 1,
    marginRight: 12,
  },
  playlistName: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '600',
  },
  playlistUrl: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  activeCheck: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 8,
  },
  deleteButton: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  deleteButtonFocused: {
    backgroundColor: '#DC2626',
  },
  deleteText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '700',
  },
  footer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  addNewButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  addNewButtonFocused: {
    backgroundColor: '#38BDF8',
  },
  addNewText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});

import React, { useState } from 'react';
import { StyleSheet, View, Text, Modal, Pressable, TextInput } from 'react-native';
import { TVFocusGuideView } from '@/utils/tv';

interface SearchModalProps {
  visible: boolean;
  initialQuery: string;
  onApply: (query: string) => void;
  onClose: () => void;
}

export function SearchModal({ visible, initialQuery, onApply, onClose }: SearchModalProps) {
  const [text, setText] = useState(initialQuery);

  const handleSubmit = () => {
    onApply(text.trim());
    onClose();
  };

  const handleClear = () => {
    setText('');
    onApply('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onShow={() => setText(initialQuery)}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TVFocusGuideView autoFocus style={styles.modalCard}>
          <View style={styles.header}>
            <Text style={styles.title}>🔍 Search Channels</Text>
            <Pressable
              style={({ focused }) => [styles.closeBtn, focused && styles.btnFocused]}
              onPress={onClose}
            >
              <Text style={styles.closeText}>✕ Close</Text>
            </Pressable>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Type channel name or category..."
            placeholderTextColor="#64748B"
            value={text}
            onChangeText={setText}
            onSubmitEditing={handleSubmit}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />

          <View style={styles.actions}>
            <Pressable
              style={({ focused }) => [styles.clearBtn, focused && styles.btnFocused]}
              onPress={handleClear}
            >
              <Text style={styles.clearText}>Clear Filter</Text>
            </Pressable>
            <Pressable
              hasTVPreferredFocus
              style={({ focused }) => [styles.applyBtn, focused && styles.btnFocused]}
              onPress={handleSubmit}
            >
              <Text style={styles.applyText}>Apply Search</Text>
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
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#0F172A',
    width: '85%',
    maxWidth: 480,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#334155',
  },
  closeText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#F8FAFC',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  clearBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#334155',
  },
  clearText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  applyBtn: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  btnFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    transform: [{ scale: 1.03 }],
  },
});

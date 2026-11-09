import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { usePlaylistStore } from '@/stores/playlistStore';
import {
  POPULAR_COUNTRIES,
  POPULAR_CATEGORIES,
  POPULAR_LANGUAGES,
} from '@/services/playlist/iptvOrgApi';

interface OnboardingScreenProps {
  onPlaylistLoaded: () => void;
  onCancel?: () => void;
  showCancel?: boolean;
}

export function OnboardingScreen({ onPlaylistLoaded, onCancel, showCancel }: OnboardingScreenProps) {
  const addIptvOrgPlaylist = usePlaylistStore((state) => state.addIptvOrgPlaylist);
  const addCustomPlaylist = usePlaylistStore((state) => state.addCustomPlaylist);
  const isLoading = usePlaylistStore((state) => state.isLoading);
  const errorMessage = usePlaylistStore((state) => state.errorMessage);

  const [activeTab, setActiveTab] = useState<'countries' | 'categories' | 'languages'>('countries');
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSelectCountry = async (code: string, name: string) => {
    setLocalError(null);
    const success = await addIptvOrgPlaylist('country', code, name);
    if (success) {
      onPlaylistLoaded();
    }
  };

  const handleSelectCategory = async (id: string, name: string) => {
    setLocalError(null);
    const success = await addIptvOrgPlaylist('category', id, name);
    if (success) {
      onPlaylistLoaded();
    }
  };

  const handleSelectLanguage = async (code: string, name: string) => {
    setLocalError(null);
    const success = await addIptvOrgPlaylist('language', code, name);
    if (success) {
      onPlaylistLoaded();
    }
  };

  const handleAddCustom = async () => {
    if (!customUrl.trim()) {
      setLocalError('Please enter a valid M3U or M3U8 URL');
      return;
    }
    setLocalError(null);
    const success = await addCustomPlaylist(customName || 'Custom M3U', customUrl);
    if (success) {
      onPlaylistLoaded();
    }
  };

  const handleLoadDemo = async () => {
    // Loads iptv-org news category as immediate sample
    await handleSelectCategory('news', 'Global News');
  };

  return (
    <View style={styles.container}>
      {/* Background Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.appTitle}>
            IP<Text style={styles.appAccent}>Tv</Text>
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>SETUP</Text>
          </View>
          {showCancel && onCancel && (
            <Pressable
              style={({ focused }) => [styles.cancelBtn, focused && styles.btnFocused]}
              onPress={onCancel}
            >
              <Text style={styles.cancelText}>✕ Close</Text>
            </Pressable>
          )}
        </View>
        <Text style={styles.subtitle}>
          Select a free pre-configured playlist from iptv-org or bring your own M3U stream URL
        </Text>
      </View>

      {/* Global Error message if any */}
      {(errorMessage || localError) && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{localError || errorMessage}</Text>
        </View>
      )}

      {/* Main 2-Column Side-by-Side Container */}
      <View style={styles.columnsContainer}>
        {/* LEFT COLUMN: Explore iptv-org */}
        <View style={styles.leftColumn}>
          <View style={styles.columnHeader}>
            <Text style={styles.columnTitle}>🌍 Explore iptv-org</Text>
            {/* Tabs for Countries vs Categories vs Languages */}
            <View style={styles.tabRow}>
              <Pressable
                style={({ focused }) => [
                  styles.tab,
                  activeTab === 'countries' && styles.tabActive,
                  focused && styles.btnFocused,
                ]}
                onPress={() => setActiveTab('countries')}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'countries' && styles.tabTextActive,
                  ]}
                >
                  By Country
                </Text>
              </Pressable>
              <Pressable
                style={({ focused }) => [
                  styles.tab,
                  activeTab === 'categories' && styles.tabActive,
                  focused && styles.btnFocused,
                ]}
                onPress={() => setActiveTab('categories')}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'categories' && styles.tabTextActive,
                  ]}
                >
                  By Category
                </Text>
              </Pressable>
              <Pressable
                style={({ focused }) => [
                  styles.tab,
                  activeTab === 'languages' && styles.tabActive,
                  focused && styles.btnFocused,
                ]}
                onPress={() => setActiveTab('languages')}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'languages' && styles.tabTextActive,
                  ]}
                >
                  By Language
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Grid of Preset Cards */}
          <ScrollView contentContainerStyle={styles.gridContent} showsVerticalScrollIndicator={false}>
            {activeTab === 'countries' &&
              POPULAR_COUNTRIES.map((country) => (
                <Pressable
                  key={country.code}
                  style={({ focused }) => [
                    styles.tile,
                    focused && styles.tileFocused,
                  ]}
                  onPress={() => handleSelectCountry(country.code, country.name)}
                  disabled={isLoading}
                >
                  <Text style={styles.tileFlag}>{country.flag || '🏳️'}</Text>
                  <Text style={styles.tileTitle} numberOfLines={1}>
                    {country.name}
                  </Text>
                </Pressable>
              ))}

            {activeTab === 'categories' &&
              POPULAR_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat.id}
                  style={({ focused }) => [
                    styles.tile,
                    focused && styles.tileFocused,
                  ]}
                  onPress={() => handleSelectCategory(cat.id, cat.name)}
                  disabled={isLoading}
                >
                  <Text style={styles.tileFlag}>📺</Text>
                  <Text style={styles.tileTitle} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </Pressable>
              ))}

            {activeTab === 'languages' &&
              POPULAR_LANGUAGES.map((lang) => (
                <Pressable
                  key={lang.code}
                  style={({ focused }) => [
                    styles.tile,
                    focused && styles.tileFocused,
                  ]}
                  onPress={() => handleSelectLanguage(lang.code, lang.name)}
                  disabled={isLoading}
                >
                  <Text style={styles.tileFlag}>{lang.icon || '🗣️'}</Text>
                  <Text style={styles.tileTitle} numberOfLines={1}>
                    {lang.name}
                  </Text>
                </Pressable>
              ))}
          </ScrollView>
        </View>

        {/* RIGHT COLUMN: Bring Your Own M3U */}
        <View style={styles.rightColumn}>
          <Text style={styles.columnTitle}>📂 Bring Your Own M3U</Text>
          <Text style={styles.columnDesc}>
            Add any standard M3U or M3U8 streaming playlist URL from your IPTV provider.
          </Text>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>PLAYLIST NAME (OPTIONAL)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. My Premium IPTV"
              placeholderTextColor="#64748B"
              value={customName}
              onChangeText={setCustomName}
              editable={!isLoading}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>M3U / M3U8 PLAYLIST URL</Text>
            <TextInput
              style={styles.input}
              placeholder="https://example.com/playlist.m3u8"
              placeholderTextColor="#64748B"
              value={customUrl}
              onChangeText={setCustomUrl}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading}
            />
          </View>

          <Pressable
            style={({ focused }) => [styles.submitButton, focused && styles.btnFocused]}
            onPress={handleAddCustom}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Add & Launch TV</Text>
            )}
          </Pressable>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR QUICK TEST</Text>
            <View style={styles.dividerLine} />
          </View>

          <Pressable
            style={({ focused }) => [styles.demoButton, focused && styles.btnFocused]}
            onPress={handleLoadDemo}
            disabled={isLoading}
          >
            <Text style={styles.demoButtonText}>⚡ Quick Launch Free News Channels</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050811',
    padding: 32,
    height: '100%',
    width: '100%',
  },
  header: {
    marginBottom: 24,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  appTitle: {
    color: '#F8FAFC',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  appAccent: {
    color: '#38BDF8',
  },
  badge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  badgeText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
  },
  cancelBtn: {
    marginLeft: 'auto',
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 15,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    marginBottom: 20,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  columnsContainer: {
    flex: 1,
    flexDirection: 'row',
    gap: 24,
  },
  leftColumn: {
    flex: 1.3,
    backgroundColor: '#0F172A',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 20,
  },
  columnHeader: {
    marginBottom: 16,
    gap: 12,
  },
  columnTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '700',
  },
  columnDesc: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 18,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: '#0284C7',
  },
  tabText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingBottom: 20,
  },
  tile: {
    width: '48%',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tileFocused: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
    transform: [{ scale: 1.03 }],
  },
  tileFlag: {
    fontSize: 22,
  },
  tileTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  rightColumn: {
    flex: 0.9,
    backgroundColor: '#0F172A',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 24,
  },
  formGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#F8FAFC',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  submitButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  dividerText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
  },
  demoButton: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  demoButtonText: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '700',
  },
  btnFocused: {
    borderColor: '#38BDF8',
    borderWidth: 2,
    transform: [{ scale: 1.02 }],
  },
});

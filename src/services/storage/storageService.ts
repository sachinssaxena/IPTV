import AsyncStorage from '@react-native-async-storage/async-storage';
import { Channel, Playlist, UserSettings } from '@/types/iptv';

const STORAGE_KEYS = {
  PLAYLISTS: '@iptv_playlists',
  ACTIVE_PLAYLIST_ID: '@iptv_active_playlist_id',
  FAVORITES: '@iptv_favorites',
  FAVORITE_CHANNELS: '@iptv_favorite_channels',
  RECENTS: '@iptv_recents',
  SETTINGS: '@iptv_settings',
  LAST_CHANNEL_ID: '@iptv_last_channel_id',
};

const DEFAULT_SETTINGS: UserSettings = {
  autoPlayOnLaunch: true,
  osdTimeoutMs: 5000,
  bufferMs: 15000,
  enableHardwareDecoder: true,
  theme: 'dark',
};

export const StorageService = {
  async getPlaylists(): Promise<Playlist[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PLAYLISTS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async savePlaylists(playlists: Playlist[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
    } catch (e) {
      console.error('Failed to save playlists to storage', e);
    }
  },

  async getActivePlaylistId(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_PLAYLIST_ID);
    } catch {
      return null;
    }
  },

  async setActivePlaylistId(id: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_PLAYLIST_ID, id);
    } catch (e) {
      console.error('Failed to set active playlist id', e);
    }
  },

  async getFavorites(): Promise<string[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.FAVORITES);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async saveFavorites(favorites: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favorites));
    } catch (e) {
      console.error('Failed to save favorites', e);
    }
  },

  async getFavoriteChannels(): Promise<Channel[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.FAVORITE_CHANNELS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async saveFavoriteChannels(channels: Channel[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.FAVORITE_CHANNELS, JSON.stringify(channels));
    } catch (e) {
      console.error('Failed to save favorite channels', e);
    }
  },

  async getRecents(): Promise<string[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.RECENTS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async saveRecents(recents: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.RECENTS, JSON.stringify(recents));
    } catch (e) {
      console.error('Failed to save recents', e);
    }
  },

  async getLastChannelId(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.LAST_CHANNEL_ID);
    } catch {
      return null;
    }
  },

  async setLastChannelId(channelId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_CHANNEL_ID, channelId);
    } catch (e) {
      console.error('Failed to set last channel id', e);
    }
  },

  async getSettings(): Promise<UserSettings> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  async saveSettings(settings: UserSettings): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  },
};

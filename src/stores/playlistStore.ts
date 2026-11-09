import { create } from 'zustand';
import { Channel, Playlist } from '@/types/iptv';
import { M3UParser } from '@/services/playlist/m3uParser';
import { IptvOrgService } from '@/services/playlist/iptvOrgApi';
import { StorageService } from '@/services/storage/storageService';

interface PlaylistState {
  playlists: Playlist[];
  activePlaylist: Playlist | null;
  channels: Channel[];
  categories: string[];
  selectedCategory: string;
  activeChannel: Channel | null;
  favorites: string[];
  recents: string[];
  searchQuery: string;
  isLoading: boolean;
  errorMessage: string | null;

  // Actions
  init: () => Promise<void>;
  loadPlaylist: (playlist: Playlist) => Promise<boolean>;
  addIptvOrgPlaylist: (type: 'country' | 'category' | 'language' | 'all', codeOrId: string, name: string) => Promise<boolean>;
  addCustomPlaylist: (name: string, url: string) => Promise<boolean>;
  deletePlaylist: (id: string) => Promise<void>;
  selectCategory: (category: string) => void;
  selectChannel: (channel: Channel) => void;
  switchChannel: (direction: 'next' | 'prev') => void;
  toggleFavorite: (channelId: string) => void;
  setSearchQuery: (query: string) => void;
  getFilteredChannels: () => Channel[];
}

export const ALL_CHANNELS_CATEGORY = 'All Channels';
export const FAVORITES_CATEGORY = '★ Favorites';

export const usePlaylistStore = create<PlaylistState>((set, get) => ({
  playlists: [],
  activePlaylist: null,
  channels: [],
  categories: [ALL_CHANNELS_CATEGORY],
  selectedCategory: ALL_CHANNELS_CATEGORY,
  activeChannel: null,
  favorites: [],
  recents: [],
  searchQuery: '',
  isLoading: false,
  errorMessage: null,

  init: async () => {
    set({ isLoading: true, errorMessage: null });
    try {
      const [savedPlaylists, activeId, favorites, recents] = await Promise.all([
        StorageService.getPlaylists(),
        StorageService.getActivePlaylistId(),
        StorageService.getFavorites(),
        StorageService.getRecents(),
      ]);

      set({ playlists: savedPlaylists, favorites, recents });

      const targetPlaylist = savedPlaylists.find((p) => p.id === activeId) || savedPlaylists[0];
      if (targetPlaylist) {
        await get().loadPlaylist(targetPlaylist);
      }
    } catch (e) {
      set({ errorMessage: 'Failed to restore playlists: ' + String(e) });
    } finally {
      set({ isLoading: false });
    }
  },

  loadPlaylist: async (playlist: Playlist) => {
    if (!playlist.url) return false;
    set({ isLoading: true, errorMessage: null });

    try {
      const channels = await M3UParser.fetchAndParse(playlist.url);
      if (channels.length === 0) {
        set({ errorMessage: 'Playlist contains no channels or could not be loaded.' });
        return false;
      }

      // Extract unique categories
      const categorySet = new Set<string>();
      channels.forEach((c) => {
        if (c.group) categorySet.add(c.group);
      });
      const sortedCategories = [ALL_CHANNELS_CATEGORY, FAVORITES_CATEGORY, ...Array.from(categorySet).sort()];

      // Determine initial channel to play
      const lastChannelId = await StorageService.getLastChannelId();
      const initialChannel = channels.find((c) => c.id === lastChannelId) || channels[0];

      // Update stored active playlist
      await StorageService.setActivePlaylistId(playlist.id);

      set({
        activePlaylist: playlist,
        channels,
        categories: sortedCategories,
        selectedCategory: ALL_CHANNELS_CATEGORY,
        activeChannel: initialChannel,
        isLoading: false,
        errorMessage: null,
      });

      return true;
    } catch (err) {
      set({
        isLoading: false,
        errorMessage: `Failed to load playlist: ${(err as Error).message}`,
      });
      return false;
    }
  },

  addIptvOrgPlaylist: async (type, codeOrId, name) => {
    let url = '';
    if (type === 'country') {
      url = IptvOrgService.getCountryPlaylistUrl(codeOrId);
    } else if (type === 'category') {
      url = IptvOrgService.getCategoryPlaylistUrl(codeOrId);
    } else if (type === 'language') {
      url = IptvOrgService.getLanguagePlaylistUrl(codeOrId);
    } else {
      url = IptvOrgService.getIndexPlaylistUrl();
    }

    const newPlaylist: Playlist = {
      id: `iptv-org-${type}-${codeOrId}-${Date.now()}`,
      name: `iptv-org: ${name}`,
      type: 'iptv-org',
      url,
      channelCount: 0,
      createdAt: Date.now(),
      categoryOrCountry: codeOrId,
    };

    const success = await get().loadPlaylist(newPlaylist);
    if (success) {
      const current = get().playlists;
      const updated = [newPlaylist, ...current.filter((p) => p.id !== newPlaylist.id)];
      set({ playlists: updated });
      await StorageService.savePlaylists(updated);
    }
    return success;
  },

  addCustomPlaylist: async (name, url) => {
    const newPlaylist: Playlist = {
      id: `custom-m3u-${Date.now()}`,
      name: name.trim() || 'Custom Playlist',
      type: 'custom-m3u',
      url: url.trim(),
      channelCount: 0,
      createdAt: Date.now(),
    };

    const success = await get().loadPlaylist(newPlaylist);
    if (success) {
      const current = get().playlists;
      const updated = [newPlaylist, ...current.filter((p) => p.id !== newPlaylist.id)];
      set({ playlists: updated });
      await StorageService.savePlaylists(updated);
    }
    return success;
  },

  deletePlaylist: async (id: string) => {
    const updated = get().playlists.filter((p) => p.id !== id);
    set({ playlists: updated });
    await StorageService.savePlaylists(updated);

    if (get().activePlaylist?.id === id) {
      if (updated.length > 0) {
        await get().loadPlaylist(updated[0]);
      } else {
        await StorageService.setActivePlaylistId('');
        set({
          activePlaylist: null,
          channels: [],
          categories: [ALL_CHANNELS_CATEGORY],
          activeChannel: null,
        });
      }
    }
  },

  selectCategory: (category: string) => {
    set({ selectedCategory: category });
  },

  selectChannel: (channel: Channel) => {
    set((state) => {
      const recents = [channel.id, ...state.recents.filter((id) => id !== channel.id)].slice(0, 20);
      StorageService.saveRecents(recents);
      StorageService.setLastChannelId(channel.id);
      return { activeChannel: channel, recents };
    });
  },

  switchChannel: (direction: 'next' | 'prev') => {
    const channels = get().getFilteredChannels();
    const current = get().activeChannel;
    if (!current || channels.length === 0) return;

    const currentIndex = channels.findIndex((c) => c.id === current.id);
    if (currentIndex === -1) {
      get().selectChannel(channels[0]);
      return;
    }

    let nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex >= channels.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = channels.length - 1;

    get().selectChannel(channels[nextIndex]);
  },

  toggleFavorite: (channelId: string) => {
    const favorites = get().favorites;
    const isFav = favorites.includes(channelId);
    const updated = isFav ? favorites.filter((id) => id !== channelId) : [...favorites, channelId];
    set({ favorites: updated });
    StorageService.saveFavorites(updated);
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  getFilteredChannels: () => {
    const {
      channels = [],
      selectedCategory = ALL_CHANNELS_CATEGORY,
      favorites = [],
      searchQuery = '',
    } = get();

    let result = channels || [];

    // Filter by category
    if (selectedCategory === FAVORITES_CATEGORY) {
      const favSet = new Set(favorites);
      result = result.filter((c) => c && favSet.has(c.id));
    } else if (selectedCategory && selectedCategory !== ALL_CHANNELS_CATEGORY) {
      const targetCategory = (selectedCategory || '').toLowerCase();
      result = result.filter(
        (c) => c && (c.group || 'General').toLowerCase() === targetCategory
      );
    }

    // Filter by search query
    const cleanQuery = (searchQuery || '').toLowerCase().trim();
    if (cleanQuery) {
      result = result.filter((c) => {
        if (!c) return false;
        const nameMatch = (c.name || '').toLowerCase().includes(cleanQuery);
        const groupMatch = (c.group || '').toLowerCase().includes(cleanQuery);
        const tvgNameMatch = (c.tvgName || '').toLowerCase().includes(cleanQuery);
        return nameMatch || groupMatch || tvgNameMatch;
      });
    }

    return result;
  },
}));

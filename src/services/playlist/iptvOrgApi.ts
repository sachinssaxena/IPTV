import { IptvOrgCategory, IptvOrgCountry, IptvOrgLanguage } from '@/types/iptv';

const BASE_API_URL = 'https://iptv-org.github.io/api';
const BASE_PLAYLIST_URL = 'https://iptv-org.github.io/iptv';

export const POPULAR_COUNTRIES: IptvOrgCountry[] = [
  { code: 'us', name: 'United States', flag: '🇺🇸' },
  { code: 'uk', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'in', name: 'India', flag: '🇮🇳' },
  { code: 'ca', name: 'Canada', flag: '🇨🇦' },
  { code: 'de', name: 'Germany', flag: '🇩🇪' },
  { code: 'fr', name: 'France', flag: '🇫🇷' },
  { code: 'es', name: 'Spain', flag: '🇪🇸' },
  { code: 'it', name: 'Italy', flag: '🇮🇹' },
  { code: 'au', name: 'Australia', flag: '🇦🇺' },
  { code: 'br', name: 'Brazil', flag: '🇧🇷' },
  { code: 'jp', name: 'Japan', flag: '🇯🇵' },
  { code: 'mx', name: 'Mexico', flag: '🇲🇽' },
];

export const POPULAR_CATEGORIES: IptvOrgCategory[] = [
  { id: 'news', name: 'News' },
  { id: 'sports', name: 'Sports' },
  { id: 'movies', name: 'Movies' },
  { id: 'animation', name: 'Animation / Kids' },
  { id: 'music', name: 'Music' },
  { id: 'documentary', name: 'Documentary' },
  { id: 'entertainment', name: 'Entertainment' },
  { id: 'comedy', name: 'Comedy' },
  { id: 'business', name: 'Business' },
  { id: 'weather', name: 'Weather' },
  { id: 'science', name: 'Science' },
  { id: 'education', name: 'Education' },
];

export const POPULAR_LANGUAGES: IptvOrgLanguage[] = [
  { code: 'eng', name: 'English', icon: '🌐' },
  { code: 'spa', name: 'Spanish (Español)', icon: '🇪🇸' },
  { code: 'hin', name: 'Hindi (हिन्दी)', icon: '🇮🇳' },
  { code: 'fra', name: 'French (Français)', icon: '🇫🇷' },
  { code: 'deu', name: 'German (Deutsch)', icon: '🇩🇪' },
  { code: 'ara', name: 'Arabic (العربية)', icon: '🇦🇪' },
  { code: 'por', name: 'Portuguese (Português)', icon: '🇵🇹' },
  { code: 'rus', name: 'Russian (Русский)', icon: '🇷🇺' },
  { code: 'zho', name: 'Chinese (中文)', icon: '🇨🇳' },
  { code: 'jpn', name: 'Japanese (日本語)', icon: '🇯🇵' },
  { code: 'ita', name: 'Italian (Italiano)', icon: '🇮🇹' },
  { code: 'kor', name: 'Korean (한국어)', icon: '🇰🇷' },
  { code: 'tam', name: 'Tamil (தமிழ்)', icon: '🇮🇳' },
  { code: 'tel', name: 'Telugu (తెలుగు)', icon: '🇮🇳' },
  { code: 'tur', name: 'Turkish (Türkçe)', icon: '🇹🇷' },
  { code: 'urd', name: 'Urdu (اردو)', icon: '🇵🇰' },
  { code: 'ben', name: 'Bengali (বাংলা)', icon: '🇧🇩' },
];

export const IptvOrgService = {
  getCountryPlaylistUrl(countryCode: string): string {
    return `${BASE_PLAYLIST_URL}/countries/${countryCode.toLowerCase()}.m3u`;
  },

  getCategoryPlaylistUrl(categoryId: string): string {
    return `${BASE_PLAYLIST_URL}/categories/${categoryId.toLowerCase()}.m3u`;
  },

  getLanguagePlaylistUrl(langCode: string): string {
    return `${BASE_PLAYLIST_URL}/languages/${langCode.toLowerCase()}.m3u`;
  },

  getIndexPlaylistUrl(): string {
    return `${BASE_PLAYLIST_URL}/index.m3u`;
  },

  async fetchAllCountries(): Promise<IptvOrgCountry[]> {
    try {
      const res = await fetch(`${BASE_API_URL}/countries.json`);
      if (!res.ok) return POPULAR_COUNTRIES;
      const data = await res.json();
      return data.map((item: { code: string; name: string; flag?: string }) => ({
        code: item.code.toLowerCase(),
        name: item.name,
        flag: item.flag,
      }));
    } catch {
      return POPULAR_COUNTRIES;
    }
  },

  async fetchAllCategories(): Promise<IptvOrgCategory[]> {
    try {
      const res = await fetch(`${BASE_API_URL}/categories.json`);
      if (!res.ok) return POPULAR_CATEGORIES;
      const data = await res.json();
      return data.map((item: { id: string; name: string }) => ({
        id: item.id,
        name: item.name,
      }));
    } catch {
      return POPULAR_CATEGORIES;
    }
  },

  async fetchAllLanguages(): Promise<IptvOrgLanguage[]> {
    try {
      const res = await fetch(`${BASE_API_URL}/languages.json`);
      if (!res.ok) return POPULAR_LANGUAGES;
      const data = await res.json();
      return data.map((item: { code: string; name: string }) => ({
        code: item.code.toLowerCase(),
        name: item.name,
        icon: '🗣️',
      }));
    } catch {
      return POPULAR_LANGUAGES;
    }
  },
};

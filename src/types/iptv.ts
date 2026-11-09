export interface Channel {
  id: string;
  name: string;
  logo?: string;
  url: string;
  group: string;
  tvgId?: string;
  tvgName?: string;
  httpReferrer?: string;
  userAgent?: string;
}

export type PlaylistType = 'iptv-org' | 'custom-m3u' | 'xtream';

export interface Playlist {
  id: string;
  name: string;
  type: PlaylistType;
  url?: string;
  channelCount: number;
  createdAt: number;
  categoryOrCountry?: string;
}

export interface Category {
  id: string;
  name: string;
  channelCount: number;
}

export interface IptvOrgCountry {
  code: string;
  name: string;
  flag?: string;
  languages?: string[];
}

export interface IptvOrgCategory {
  id: string;
  name: string;
}

export interface IptvOrgLanguage {
  code: string;
  name: string;
  icon?: string;
}

export interface UserSettings {
  autoPlayOnLaunch: boolean;
  osdTimeoutMs: number;
  bufferMs: number;
  enableHardwareDecoder: boolean;
  theme: 'dark' | 'black';
}

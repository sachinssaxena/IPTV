import parser from 'iptv-playlist-parser';
import { Channel } from '@/types/iptv';

export const M3UParser = {
  parse(m3uContent: string): Channel[] {
    if (!m3uContent || !m3uContent.trim()) {
      return [];
    }

    try {
      const parsed = parser.parse(m3uContent);
      const rawChannels: Channel[] = parsed.items.map((item, index) => {
        const id = item.tvg?.id || `${index}-${item.name?.replace(/\s+/g, '_') || 'channel'}`;
        const group = item.group?.title?.trim() || 'General';
        const name = item.name?.trim() || item.tvg?.name?.trim() || `Channel ${index + 1}`;
        const logo = item.tvg?.logo || undefined;
        const httpReferrer = item.http?.referrer || undefined;
        const userAgent = item.http?.['user-agent'] || undefined;

        return {
          id: `${id}-${index}`,
          name,
          logo,
          url: item.url.trim(),
          group,
          tvgId: item.tvg?.id,
          tvgName: item.tvg?.name,
          httpReferrer,
          userAgent,
        };
      });

      return this.deduplicateChannels(rawChannels);
    } catch (err) {
      console.warn('iptv-playlist-parser failed, using fallback line parser', err);
      return this.deduplicateChannels(this.fallbackParse(m3uContent));
    }
  },

  /**
   * Deduplicates channels keeping only distinct ones:
   * 1. Filters out duplicate stream URLs.
   * 2. Filters out channels with identical names inside the same group.
   */
  deduplicateChannels(channels: Channel[]): Channel[] {
    const seenUrls = new Set<string>();
    const seenNameAndGroup = new Set<string>();
    const distinctList: Channel[] = [];

    for (const channel of channels) {
      if (!channel.url) continue;

      const cleanUrl = channel.url.trim().toLowerCase();
      const cleanName = channel.name.trim().toLowerCase();
      const cleanGroup = channel.group.trim().toLowerCase();
      const nameGroupKey = `${cleanName}:::${cleanGroup}`;

      // Skip duplicate stream URLs
      if (seenUrls.has(cleanUrl)) {
        continue;
      }

      // Skip duplicate channel names within the same group
      if (seenNameAndGroup.has(nameGroupKey)) {
        continue;
      }

      seenUrls.add(cleanUrl);
      seenNameAndGroup.add(nameGroupKey);
      distinctList.push(channel);
    }

    return distinctList;
  },

  async fetchAndParse(url: string): Promise<Channel[]> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'IPTv/1.0.0 (Android TV / ExoPlayer)',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch playlist: ${response.status} ${response.statusText}`);
      }

      const text = await response.text();
      return this.parse(text);
    } finally {
      clearTimeout(timeout);
    }
  },

  /**
   * Fallback regex line-by-line parser in case playlist has unusual formatting
   */
  fallbackParse(content: string): Channel[] {
    const lines = content.split(/\r?\n/);
    const channels: Channel[] = [];
    let currentChannel: Partial<Channel> = {};

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (line.startsWith('#EXTINF:')) {
        const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
        const groupMatch = line.match(/group-title="([^"]+)"/i);
        const idMatch = line.match(/tvg-id="([^"]+)"/i);
        const nameCommaIndex = line.lastIndexOf(',');
        const displayName = nameCommaIndex !== -1 ? line.substring(nameCommaIndex + 1).trim() : 'Channel';

        currentChannel = {
          name: displayName,
          logo: logoMatch ? logoMatch[1] : undefined,
          group: groupMatch ? groupMatch[1] : 'General',
          tvgId: idMatch ? idMatch[1] : undefined,
        };
      } else if (!line.startsWith('#') && (line.startsWith('http://') || line.startsWith('https://') || line.startsWith('rtmp://'))) {
        if (currentChannel.name) {
          channels.push({
            id: `channel-${channels.length}`,
            name: currentChannel.name,
            logo: currentChannel.logo,
            group: currentChannel.group || 'General',
            tvgId: currentChannel.tvgId,
            url: line.trim(),
          });
          currentChannel = {};
        }
      }
    }

    return channels;
  },
};

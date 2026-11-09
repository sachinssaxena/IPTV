import parser from 'iptv-playlist-parser';
import { Channel } from '@/types/iptv';

export const M3UParser = {
  parse(m3uContent: string): Channel[] {
    if (!m3uContent || !m3uContent.trim()) {
      return [];
    }

    try {
      const parsed = parser.parse(m3uContent);
      return parsed.items.map((item, index) => {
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
          url: item.url,
          group,
          tvgId: item.tvg?.id,
          tvgName: item.tvg?.name,
          httpReferrer,
          userAgent,
        };
      });
    } catch (err) {
      console.warn('iptv-playlist-parser failed, using fallback line parser', err);
      return this.fallbackParse(m3uContent);
    }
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
            url: line,
          });
          currentChannel = {};
        }
      }
    }

    return channels;
  },
};

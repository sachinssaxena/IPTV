# IPTv — Classes, Components & Functions Reference

**Document Version:** 2.1.0  
**Last Updated:** November 2026  
**Owner & Maintainer:** Technical Supervisor & Principal Architect  
**Supervisory Gate:** Strict Release Gate 1 Requirement (`tsc --noEmit` & Symbol Audit)

---

## 1. Types & Theme Constants

### `src/types/iptv.ts`

| Symbol | Kind | Definition / Fields |
| :--- | :--- | :--- |
| `Channel` | `interface` | `id: string`, `name: string`, `logo?: string`, `url: string`, `group: string`, `tvgId?: string`, `tvgName?: string`, `httpReferrer?: string`, `userAgent?: string` |
| `PlaylistType` | `type` | `'iptv-org' \| 'custom-m3u' \| 'xtream'` |
| `Playlist` | `interface` | `id: string`, `name: string`, `type: PlaylistType`, `url?: string`, `channelCount: number`, `createdAt: number`, `categoryOrCountry?: string` |
| `Category` | `interface` | `id: string`, `name: string`, `channelCount: number` |
| `IptvOrgCountry` | `interface` | `code: string`, `name: string`, `flag?: string`, `languages?: string[]` |
| `IptvOrgCategory` | `interface` | `id: string`, `name: string` |
| `IptvOrgLanguage` | `interface` | `code: string`, `name: string`, `icon?: string` |
| `UserSettings` | `interface` | `autoPlayOnLaunch: boolean`, `osdTimeoutMs: number`, `bufferMs: number`, `enableHardwareDecoder: boolean`, `theme: 'dark' \| 'black'` |

### `src/constants/theme.ts`

- **`Colors`:** Palette object defining:
  - `background`: `#050811` (Deep Space Dark)
  - `card`: `#0F172A` (Slate Surface)
  - `cardBorder`: `rgba(255, 255, 255, 0.08)`
  - `cardFocused`: `#0284C7` (Sky Cyan Focus Glow)
  - `cardActive`: `rgba(56, 189, 248, 0.15)`
  - `textPrimary`: `#F8FAFC`
  - `textSecondary`: `#94A3B8`
  - `textMuted`: `#64748B`
  - `accent`: `#38BDF8`
  - `live`: `#EF4444` (Live Pulse Red)
  - `favorite`: `#FBBF24` (Amber Gold Star)
- **`TV_SPACING`:** Layout spacing tokens `{ sm: 8, md: 16, lg: 24, xl: 32 }`.

---

## 2. State Management (`src/stores/playlistStore.ts`)

### Exported Constants
- `ALL_CHANNELS_CATEGORY = 'All Channels'`
- `FAVORITES_CATEGORY = '★ Favorites'`

### `usePlaylistStore` (`create<PlaylistState>`)

| State Property | Type | Description |
| :--- | :--- | :--- |
| `playlists` | `Playlist[]` | All saved local and remote playlists. |
| `activePlaylist` | `Playlist \| null` | Currently active/selected playlist. |
| `channels` | `Channel[]` | All deduplicated channels in the active playlist. |
| `categories` | `string[]` | Extracted group names + `All Channels` + `★ Favorites`. |
| `selectedCategory` | `string` | Currently focused category filter. |
| `activeChannel` | `Channel \| null` | Currently tuned live channel. |
| `favorites` | `string[]` | Channel ID string set of favorited channels. |
| `favoriteChannels` | `Channel[]` | Complete `Channel` objects preserved for independent favorites. |
| `recents` | `string[]` | Up to 20 recently watched channel IDs. |
| `searchQuery` | `string` | Active text/voice search query filter. |
| `isLoading` | `boolean` | Network/M3U parse loading indicator. |
| `errorMessage` | `string \| null` | Stored error message on playlist failure. |

| Action / Selector | Signature | Behavior |
| :--- | :--- | :--- |
| `init` | `() => Promise<void>` | Loads playlists, active ID, favorites, favorite channel objects, and recents from `StorageService` concurrently; auto-loads active or first playlist. |
| `loadPlaylist` | `(playlist: Playlist) => Promise<boolean>` | Fetches and parses `playlist.url` via `M3UParser.fetchAndParse`. Extracts unique sorted groups, restores `lastChannelId`, and persists `activePlaylistId`. Returns `false` on failure. |
| `addIptvOrgPlaylist` | `(type, codeOrId, name) => Promise<boolean>` | Resolves `iptv-org` URL via `IptvOrgService`, calls `loadPlaylist`, and persists to `StorageService`. |
| `addCustomPlaylist` | `(name: string, url: string) => Promise<boolean>` | Creates custom M3U playlist, loads it, and persists to storage. |
| `deletePlaylist` | `(id: string) => Promise<void>` | Removes playlist by ID, persists update, and reselects remaining or clears active state. |
| `selectCategory` | `(category: string) => void` | Updates `selectedCategory`. |
| `selectChannel` | `(channel: Channel) => void` | Sets `activeChannel`, updates `recents` (max 20), persists `recents` and `lastChannelId`. |
| `switchChannel` | `(direction: 'next' \| 'prev') => void` | Cycles to adjacent channel within `getFilteredChannels()`, wrapping around list edges. |
| `toggleFavorite` | `(channel: Channel \| string) => void` | Adds/removes channel from `favorites` and `favoriteChannels`, persisting to storage. |
| `isFavorite` | `(channel: Channel) => boolean` | Evaluates if channel is in the user's favorites list. |
| `setSearchQuery` | `(query: string) => void` | Updates active `searchQuery`. |
| `getFilteredChannels` | `() => Channel[]` | Returns filtered list based on `selectedCategory` and `searchQuery` substring matching. |

---

## 3. Services

### 3.1 `src/services/playlist/iptvOrgApi.ts`

- **Constants:**
  - `BASE_API_URL = 'https://iptv-org.github.io/api'`
  - `BASE_PLAYLIST_URL = 'https://iptv-org.github.io/iptv'`
  - `POPULAR_COUNTRIES: IptvOrgCountry[]` (12 preset countries)
  - `POPULAR_CATEGORIES: IptvOrgCategory[]` (12 preset categories)
  - `POPULAR_LANGUAGES: IptvOrgLanguage[]` (17 preset languages)
- **`IptvOrgService` Methods:**
  - `getCountryPlaylistUrl(countryCode: string): string`
  - `getCategoryPlaylistUrl(categoryId: string): string`
  - `getLanguagePlaylistUrl(langCode: string): string`
  - `getIndexPlaylistUrl(): string`
  - `fetchAllCountries(): Promise<IptvOrgCountry[]>`
  - `fetchAllCategories(): Promise<IptvOrgCategory[]>`
  - `fetchAllLanguages(): Promise<IptvOrgLanguage[]>`

### 3.2 `src/services/playlist/m3uParser.ts`

- **`M3UParser` Methods:**
  - `parse(m3uContent: string): Channel[]`: Parses raw M3U via `iptv-playlist-parser`, normalizes metadata, falls back to `fallbackParse` on syntax errors, and deduplicates.
  - `deduplicateChannels(channels: Channel[]): Channel[]`: Strips empty URLs, duplicate URLs (case-insensitive), and duplicate `name:::group` keys.
  - `fetchAndParse(url: string): Promise<Channel[]>`: Fetches with 20s `AbortController` timeout and custom TV `User-Agent`.
  - `fallbackParse(content: string): Channel[]`: High-resiliency regex line parser matching `#EXTINF:` metadata tags followed by stream URLs.

### 3.3 `src/services/storage/storageService.ts`

- **Constants:**
  - `STORAGE_KEYS`: `@iptv_playlists`, `@iptv_active_playlist_id`, `@iptv_favorites`, `@iptv_favorite_channels`, `@iptv_recents`, `@iptv_settings`, `@iptv_last_channel_id`.
  - `DEFAULT_SETTINGS: UserSettings`: `{ autoPlayOnLaunch: true, osdTimeoutMs: 5000, bufferMs: 15000, enableHardwareDecoder: true, theme: 'dark' }`.
- **`StorageService` Methods:**
  - `getPlaylists(): Promise<Playlist[]>` / `savePlaylists(playlists: Playlist[]): Promise<void>`
  - `getActivePlaylistId(): Promise<string | null>` / `setActivePlaylistId(id: string): Promise<void>`
  - `getFavorites(): Promise<string[]>` / `saveFavorites(favorites: string[]): Promise<void>`
  - `getFavoriteChannels(): Promise<Channel[]>` / `saveFavoriteChannels(channels: Channel[]): Promise<void>`
  - `getRecents(): Promise<string[]>` / `saveRecents(recents: string[]): Promise<void>`
  - `getLastChannelId(): Promise<string | null>` / `setLastChannelId(channelId: string): Promise<void>`
  - `getSettings(): Promise<UserSettings>` / `saveSettings(settings: UserSettings): Promise<void>`

---

## 4. App Entrypoints (`src/app/`)

- **`RootLayout()`** (`src/app/_layout.tsx`): Configures `ThemeProvider` (`DarkTheme`), hidden `StatusBar`, and Expo Router `Stack` with `headerShown: false`, `animation: 'fade'`, and `#050811` background.
- **`AppEntry()`** (`src/app/index.tsx`): App entry coordinator. Displays splash loading screen during store initialization, routes between `OnboardingScreen` and `TVLayout`, and manages onboarding modal state.

---

## 5. React UI Components (`src/components/`)

### 5.1 Onboarding
- **`OnboardingScreen({ onPlaylistLoaded, onCancel, showCancel }: OnboardingScreenProps)`** (`src/components/onboarding/OnboardingScreen.tsx`):
  - Renders 3-tab preset selector (`Countries`, `Categories`, `Languages`), custom M3U form input, and "Quick Launch Free News Channels" demo button.

### 5.2 TV Chrome & Navigation (`src/components/tv/`)

#### `TVDrawer` (`src/components/tv/TVDrawer.tsx`)
- **Exported Interface `TVDrawerRef`:**
  - `focusActiveCategory: () => void`: Scrolls categories `FlatList` to active category and forces native Fabric focus via `Commands.requestTVFocus`.
- **Exported Interface `TVDrawerProps`:**
  - `onOpenPlaylistModal: () => void`
  - `onOpenSearch: () => void`
  - `onFocusPanel?: () => void`
- **Component Signature:**
  - `export const TVDrawer = forwardRef<TVDrawerRef, TVDrawerProps>(...)`
- **Focus Defense:** Wraps category list in `<TVFocusGuideView destinations={[activeDestination]}>` and triggers `Commands.requestTVFocus(activeItemRef.current)` to eliminate Euclidean focus misdirection (DEFECT-TV-001).

#### `TVChannelList` (`src/components/tv/TVChannelList.tsx`)
- **Exported Interface `TVChannelListRef`:**
  - `pageLeap: (direction: 'forward' | 'backward', step?: number) => void`: Quick-skips channel focus by $\pm 10$ items with boundary clamping and auto-scroll.
- **Exported Interface `TVChannelListProps`:**
  - `onEnterFullscreen?: () => void`
  - `onOpenSearch?: () => void`
  - `onFocusPanel?: () => void`
  - `preferInitialFocus?: boolean`
- **Component Signature:**
  - `export const TVChannelList = forwardRef<TVChannelListRef, TVChannelListProps>(...)`
- **Virtualization:** Uses fixed-stride `getItemLayout` (`CHANNEL_ITEM_STRIDE = 54`), `windowSize = 5`, and `maxToRenderPerBatch = 8` to safeguard 1GB RAM Fire TV Sticks.

#### `TVChannelCard` (`src/components/tv/TVChannelCard.tsx`)
- **Exported Constants:**
  - `CHANNEL_CARD_HEIGHT = 50`
  - `CHANNEL_CARD_MARGIN = 4`
  - `CHANNEL_ITEM_STRIDE = CHANNEL_CARD_HEIGHT + CHANNEL_CARD_MARGIN` (54px)
- **Exported Interface `TVChannelCardProps`:**
  - `channel: Channel`
  - `index: number`
  - `isActive: boolean`
  - `isFavorite: boolean`
  - `hasTVPreferredFocus?: boolean`
  - `onSelect: (channel: Channel) => void`
  - `onToggleFavorite: (channel: Channel) => void`
  - `onFocus?: () => void`
  - `cardRef?: (instance: any) => void`
- **Component:** `React.memo(TVChannelCard)` with 2-letter fallback avatars and long-press favorite toggling.

#### `TVMiniGuide` (`src/components/tv/TVMiniGuide.tsx`)
- **Exported Interface `TVMiniGuideRef`:**
  - `pageLeap: (direction: 'forward' | 'backward', step?: number) => void`: Skips $\pm 10$ channels in the Mini-Guide drawer.
- **Exported Interface `TVMiniGuideProps`:**
  - `visible: boolean`
  - `onClose: () => void`
  - `onSelectChannel: (channel: Channel) => void`
- **Component Signature:**
  - `export const TVMiniGuide = forwardRef<TVMiniGuideRef, TVMiniGuideProps>(...)`
- **Viewport Layout:** Explicitly bound to `height: effectiveHeight` (`flex: 1` enclosed `listWrapper`) to prevent Yoga absolute-positioning collapse (INC-LAYOUT-002). Automatically centers active channel at `viewPosition: 0.3` and auto-dismisses on channel switch with OSD banner surfacing.

#### `TVLayout` (`src/components/tv/TVLayout.tsx`)
- **Exported Interface `TVLayoutProps`:**
  - `onOpenOnboarding: () => void`
- **Component:** `TVLayout({ onOpenOnboarding }: TVLayoutProps)`
- **Architectural Responsibilities:**
  - Panel state coordinator: `drawerRef`, `channelListRef`, `playerRef`, `miniGuideRef`.
  - Focused panel tracker: `focusedPanelRef.current = 'drawer' | 'channels' | 'player'`.
  - Focus Arrival Guard: `lastChannelsFocusTimeRef` (350ms window) preventing premature fullscreen entry on D-pad Right.
  - Zapping HUD: 750ms debounced channel switcher (`zappingTarget`, `zappingTimerRef`).
  - Direct Numeric Keypad: Keycodes 7–16 (`0`–`9`) with 1.5s commit buffer (`[Ch X]`).
  - Physical Media Transport Handlers: Keycodes 85, 126, 127 (`Play/Pause`), 89, 90 (`Rewind/Fast-Forward` Page Leaping).
  - Priority Dismissal Hierarchy (Back Button): Modal ➔ Mini-Guide ➔ OSD ➔ Fullscreen Exit ➔ App Exit.

#### Modals
- **`SearchModal({ visible, initialQuery, onApply, onClose }: SearchModalProps)`** (`SearchModal.tsx`): TV-focusable search overlay with `TextInput`, `Clear Filter`, and `Apply Search`.
- **`PlaylistModal({ visible, onClose, onOpenOnboarding }: PlaylistModalProps)`** (`PlaylistModal.tsx`): Modal listing saved playlists with two-step deletion confirmation and "+ Add Another Playlist" action.

---

### 5.3 Video Player (`src/components/player/`)

#### Native Player (`src/components/player/TVPlayer.tsx`)
- **Exported Interface `TVPlayerRef`:**
  - `triggerPlayPause: (action?: 'play' | 'pause' | 'toggle') => void`: Imperative transport controller with 1.5s HUD indicator and watchdog pause quarantine.
  - `isPlaying: () => boolean`: Returns active playback state.
- **Exported Interface `TVPlayerProps`:**
  - `isFullscreen?: boolean`
  - `onEnterFullscreen?: () => void`
  - `onExitFullscreen?: () => void`
  - `onModalVisibilityChange?: (isOpen: boolean) => void`
  - `onOSDVisibilityChange?: (isVisible: boolean) => void`
  - `onOSDPillFocus?: (pill: OSDPill) => void`
  - `osdTriggerRef?: React.MutableRefObject<(() => void) | null>`
- **Component Signature:**
  - `export const TVPlayer = forwardRef<TVPlayerRef, TVPlayerProps>(...)`
- **Resilience Engine:**
  - `activeChannelRef`: Mutable ref preventing stale closure falling back to channel #1 (INC-PLAYER-001).
  - Exponential Backoff: `MAX_AUTO_RETRIES = 3` (1.5s, 3.0s, 4.5s backoff retries).
  - Stall Watchdog: `STALL_WATCHDOG_TIMEOUT_MS = 12000` auto-reloading stalled live streams.
  - Pause Quarantine: `isUserPausedRef` blocks stall watchdog from firing while intentionally paused.
  - Live Edge Catch-Up: Evaluates `pausedAtTimeRef`; if paused $>30$s, reloads stream to prevent buffer starvation.
  - Transient HUD Badges: Subtitle-safe badge at `top: 80` (`⏸ Paused` / `▶ Playing`) auto-dismissing after 1.5s.
  - Tablet Touch: Single tap for OSD, double-tap for fullscreen toggle, outside tap to dismiss.

#### Web Player (`src/components/player/TVPlayer.web.tsx`)
- **Exported Interface `TVPlayerRef`:**
  - `triggerPlayPause: (action?: 'play' | 'pause' | 'toggle') => void`
  - `isPlaying: () => boolean`
- **Class `ProxyLoader extends Hls.DefaultConfig.loader`**: Proxies HLS manifests and TS segments through `/api/proxy?url=...`.
- **Component Signature:**
  - `export const TVPlayer = forwardRef<TVPlayerRef, TVPlayerProps>(...)`
- **Autoplay Recovery:** Detects `NotAllowedError`, falls back to muted playback, and displays interactive unmute banner.

#### Modals
- **`QualitySelectorModal`** (`src/components/player/QualitySelectorModal.tsx`):
  - Interface `QualityOption` (`id, label, resolution, badge?, bitrate?, frameRate?`).
  - Exposes stream resolution profiles (`Auto`, `4K`, `FHD`, `HD`, `SD`, or fixed broadcast profile).
- **`TrackSelectorModal`** (`src/components/player/TrackSelectorModal.tsx`):
  - Exposes multi-audio language switching and embedded subtitle/closed-caption selection.

---

## 6. Utilities & Stubs (`src/utils/` & `src/stubs/`)

- **`src/utils/tv.ts`**: Platform native TV primitives: `TVFocusGuideView`, `useTVEventHandler`, and `TVHWEvent`.
- **`src/utils/tv.web.ts`**: Web fallback pass-through mapping browser keyboard arrows to TV events.
- **`src/stubs/setup-env.js`**: Shim for `react-native/setup-env` required by `@expo/metro-runtime` on `react-native-tvos`.
- **`src/stubs/unstable-internals.js`**: Re-exports `AssetSourceResolver` from `react-native/Libraries/Image/AssetSourceResolver`.

---

## 7. Web Server & CORS Proxy (`server.js`)

| Function / Handler | Signature | Behavior |
| :--- | :--- | :--- |
| `rewriteM3u8` | `(content: string, baseUrl: string) => string` | Rewrites `#EXT-X-KEY`, `#EXT-X-MEDIA`, `#EXT-X-MAP` URIs and media segment lines to `/api/proxy?url=...`. |
| `handleProxy` | `(req, res, parsedUrl) => Promise<void>` | Pipes upstream HLS manifests and TS video chunks with permissive CORS headers. |
| `handleStatic` | `(req, res, pathname) => void` | Serves production static files from `dist/` with immutable caching. |

---

## 8. Build Pipeline Scripts & Artifacts

| npm Script | Target Architecture | Hardware | Artifact Output | Typical Build Time |
| :--- | :--- | :--- | :--- | :--- |
| `npm run build:firetv` | `armeabi-v7a` | Fire TV Stick / Fire OS 7+ | `release-apks/iptv-firetv-armeabi-v7a-release.apk` | **3m 45s** |
| `npm run build:tablet` | `arm64-v8a` | Android Tablets / 64-bit TV | `release-apks/iptv-tablet-arm64-v8a-release.apk` | **5m 08s** |

---
*Maintained under sole ownership of the Technical Supervisor & Principal Architect as a Strict Release Gate requirement.*

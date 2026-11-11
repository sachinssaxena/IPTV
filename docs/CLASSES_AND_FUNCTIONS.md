# IPTv — Classes, Components & Functions Reference

This document catalogs all TypeScript types, constants, Zustand store actions, service methods, React components, Metro stubs, server proxy functions, and native Android classes in the repository.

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

- **`Colors`:** Palette object defining `background` (`#050811`), `card` (`#0F172A`), `cardBorder`, `cardFocused` (`#0284C7`), `cardActive`, `textPrimary` (`#F8FAFC`), `textSecondary` (`#94A3B8`), `textMuted` (`#64748B`), `accent` (`#38BDF8`), `live` (`#EF4444`), and `favorite` (`#FBBF24`).
- **`TV_SPACING`:** Layout spacing tokens `{ sm: 8, md: 16, lg: 24, xl: 32 }`.

---

## 2. State Management (`src/stores/playlistStore.ts`)

### Exported Constants
- `ALL_CHANNELS_CATEGORY = 'All Channels'`
- `FAVORITES_CATEGORY = '★ Favorites'`

### `usePlaylistStore` (`create<PlaylistState>`)

| Action / Selector | Signature | Behavior |
| :--- | :--- | :--- |
| `init` | `() => Promise<void>` | Loads `playlists`, `activePlaylistId`, `favorites`, and `recents` concurrently from `StorageService`, then invokes `loadPlaylist` on the active (or first) saved playlist. |
| `loadPlaylist` | `(playlist: Playlist) => Promise<boolean>` | Fetches and parses `playlist.url` via `M3UParser.fetchAndParse`. Extracts and sorts unique `group` names, prepends `ALL_CHANNELS_CATEGORY` and `FAVORITES_CATEGORY`, restores `lastChannelId` if present in parsed channels (else `channels[0]`), and persists `activePlaylistId`. Returns `false` if URL is missing, empty, or fetch fails. |
| `addIptvOrgPlaylist` | `(type: 'country' \| 'category' \| 'language' \| 'all', codeOrId: string, name: string) => Promise<boolean>` | Resolves the `iptv-org` M3U URL via `IptvOrgService`, creates a `Playlist` (`iptv-org: ${name}`), calls `loadPlaylist`, and on success prepends & persists it via `StorageService.savePlaylists`. |
| `addCustomPlaylist` | `(name: string, url: string) => Promise<boolean>` | Creates a `'custom-m3u'` `Playlist`, calls `loadPlaylist`, and on success prepends & persists it. |
| `deletePlaylist` | `(id: string) => Promise<void>` | Removes playlist by `id`, persists updated list, and if the deleted playlist was active either loads `updated[0]` or clears `activePlaylist`, `channels`, `categories`, and `activeChannel`. |
| `selectCategory` | `(category: string) => void` | Updates `selectedCategory`. |
| `selectChannel` | `(channel: Channel) => void` | Sets `activeChannel`, prepends `channel.id` to `recents` (deduplicated, max 20), and persists `recents` and `lastChannelId`. |
| `switchChannel` | `(direction: 'next' \| 'prev') => void` | Navigates to the next or previous channel within `getFilteredChannels()`, wrapping around list boundaries. |
| `toggleFavorite` | `(channelId: string) => void` | Toggles `channelId` membership in `favorites` and persists via `StorageService.saveFavorites`. |
| `setSearchQuery` | `(query: string) => void` | Updates `searchQuery`. |
| `getFilteredChannels` | `() => Channel[]` | Filters `channels` by `selectedCategory` (`FAVORITES_CATEGORY`, `ALL_CHANNELS_CATEGORY`, or matching `group`) and case-insensitive substring match of `searchQuery` against `name`, `group`, or `tvgName`. |

---

## 3. Services

### 3.1 `src/services/playlist/iptvOrgApi.ts`

- **Constants:**
  - `BASE_API_URL = 'https://iptv-org.github.io/api'`
  - `BASE_PLAYLIST_URL = 'https://iptv-org.github.io/iptv'`
  - `POPULAR_COUNTRIES: IptvOrgCountry[]` (12 preset countries)
  - `POPULAR_CATEGORIES: IptvOrgCategory[]` (12 preset categories)
  - `POPULAR_LANGUAGES: IptvOrgLanguage[]` (17 preset languages)
- **`IptvOrgService` methods:**
  - `getCountryPlaylistUrl(countryCode: string): string` — Returns `${BASE_PLAYLIST_URL}/countries/${countryCode.toLowerCase()}.m3u`.
  - `getCategoryPlaylistUrl(categoryId: string): string` — Returns `${BASE_PLAYLIST_URL}/categories/${categoryId.toLowerCase()}.m3u`.
  - `getLanguagePlaylistUrl(langCode: string): string` — Returns `${BASE_PLAYLIST_URL}/languages/${langCode.toLowerCase()}.m3u`.
  - `getIndexPlaylistUrl(): string` — Returns `${BASE_PLAYLIST_URL}/index.m3u`.
  - `fetchAllCountries(): Promise<IptvOrgCountry[]>` — Fetches `/countries.json`; falls back to `POPULAR_COUNTRIES` on error or non-OK response.
  - `fetchAllCategories(): Promise<IptvOrgCategory[]>` — Fetches `/categories.json`; falls back to `POPULAR_CATEGORIES`.
  - `fetchAllLanguages(): Promise<IptvOrgLanguage[]>` — Fetches `/languages.json`; falls back to `POPULAR_LANGUAGES`.

### 3.2 `src/services/playlist/m3uParser.ts`

- **`M3UParser` methods:**
  - `parse(m3uContent: string): Channel[]` — Parses raw M3U text using `iptv-playlist-parser`, normalizes `Channel` fields (`group` defaults to `'General'`, unique `id` generated as `${id}-${index}`), falls back to `fallbackParse` on exception, and deduplicates via `deduplicateChannels`.
  - `deduplicateChannels(channels: Channel[]): Channel[]` — Removes entries missing `url`, with duplicate lowercase `url`, or with duplicate `${cleanName}:::${cleanGroup}`.
  - `fetchAndParse(url: string): Promise<Channel[]>` — Fetches M3U content with a `20000ms` `AbortController` timeout and `User-Agent: IPTv/1.0.0 (Android TV / ExoPlayer)`, throws on non-OK HTTP status, and returns `this.parse(text)`.
  - `fallbackParse(content: string): Channel[]` — Line-by-line regex parser matching `#EXTINF:` (`tvg-logo`, `group-title`, `tvg-id`, display name after last `,`) followed by `http://`, `https://`, or `rtmp://` URL lines.

### 3.3 `src/services/storage/storageService.ts`

- **Constants:**
  - `STORAGE_KEYS`: `@iptv_playlists`, `@iptv_active_playlist_id`, `@iptv_favorites`, `@iptv_recents`, `@iptv_settings`, `@iptv_last_channel_id`.
  - `DEFAULT_SETTINGS: UserSettings`: `{ autoPlayOnLaunch: true, osdTimeoutMs: 5000, bufferMs: 15000, enableHardwareDecoder: true, theme: 'dark' }`.
- **`StorageService` methods:**
  - `getPlaylists(): Promise<Playlist[]>` / `savePlaylists(playlists: Playlist[]): Promise<void>`
  - `getActivePlaylistId(): Promise<string | null>` / `setActivePlaylistId(id: string): Promise<void>`
  - `getFavorites(): Promise<string[]>` / `saveFavorites(favorites: string[]): Promise<void>`
  - `getRecents(): Promise<string[]>` / `saveRecents(recents: string[]): Promise<void>`
  - `getLastChannelId(): Promise<string | null>` / `setLastChannelId(channelId: string): Promise<void>`
  - `getSettings(): Promise<UserSettings>` / `saveSettings(settings: UserSettings): Promise<void>`

---

## 4. App Entrypoints (`src/app/`)

- **`RootLayout()`** (`src/app/_layout.tsx`): Configures `ThemeProvider` (`DarkTheme`), hidden `StatusBar`, and Expo Router `Stack` with `headerShown: false`, `animation: 'fade'`, and black full-viewport `contentStyle`.
- **`AppEntry()`** (`src/app/index.tsx`): Initializes `usePlaylistStore`, displays loading splash while initializing, switches between `OnboardingScreen` and `TVLayout`, and tracks `showOnboarding` modal state.

---

## 5. React UI Components (`src/components/`)

### 5.1 Onboarding
- **`OnboardingScreen({ onPlaylistLoaded, onCancel, showCancel }: OnboardingScreenProps)`** (`src/components/onboarding/OnboardingScreen.tsx`):
  - Internal handlers:
    - `handleSelectCountry(code, name)` — Calls `addIptvOrgPlaylist('country', code, name)` and invokes `onPlaylistLoaded()` on success.
    - `handleSelectCategory(id, name)` — Calls `addIptvOrgPlaylist('category', id, name)`.
    - `handleSelectLanguage(code, name)` — Calls `addIptvOrgPlaylist('language', code, name)`.
    - `handleAddCustom()` — Validates non-empty `customUrl`, calls `addCustomPlaylist(customName || 'Custom M3U', customUrl)`.
    - `handleLoadDemo()` — Calls `handleSelectCategory('news', 'Global News')`.
  - Supports `'countries' | 'categories' | 'languages'` tabs and a custom M3U form.

### 5.2 TV Chrome & Navigation (`src/components/tv/` & `src/utils/`)
- **`src/utils/tv.ts` / `src/utils/tv.web.ts`**:
  - Platform-split TV utilities exporting `TVFocusGuideView` and `useTVEventHandler` (`react-native` native TV primitives on Android/iOS; `View` pass-through + `window` `keydown`/`keyup` mapping on Web).
- **`TVLayout({ onOpenOnboarding }: TVLayoutProps)`** (`TVLayout.tsx`):
  - Coordinates `isFullscreen`, `showPlaylistModal`, `showSearchModal`, `isPlayerModalOpen`, and `isOSDVisible` states; handles Android `BackHandler` and `useTVEventHandler` (`left`, `right`, `up`, `down`, `select` double-press, `menu`, `info`, `channelUp`, `channelDown`); renders `TVDrawer`, `TVChannelList`, `TVPlayer`, `PlaylistModal`, and `SearchModal`.
- **`TVDrawer({ onOpenPlaylistModal, onOpenSearch, onFocusPanel }: TVDrawerProps)`** (`TVDrawer.tsx`):
  - Compact `150px` panel wrapped in `TVFocusGuideView autoFocus`; renders branding, active playlist name, Search / Lists action buttons, and a `FlatList` of `categories` bound to `selectCategory`.
- **`TVChannelList({ onEnterFullscreen, onOpenSearch, onFocusPanel, preferInitialFocus }: TVChannelListProps)`** (`TVChannelList.tsx`):
  - Compact `260px` panel wrapped in `TVFocusGuideView autoFocus`; uses `useMemo` to filter `channels` by `selectedCategory` and `searchQuery`, fixed-stride `getItemLayout` (`48px`), auto-scroll to `activeChannel`, active search filter pill, and `handleSelectChannel` (switches channel on first press, calls `onEnterFullscreen` on second press of the active channel).
- **`TVChannelCard({ channel, index, isActive, isFavorite, hasTVPreferredFocus, onSelect, onToggleFavorite }: TVChannelCardProps)`** (`TVChannelCard.tsx`):
  - Fixed-height (`44px`) focusable channel row displaying 1-based index, `expo-image` logo (or 2-letter uppercase fallback), channel name/group, favorite star (`★`), and `NOW` badge. Triggers `onSelect` on press and `onToggleFavorite` on long press.
- **`SearchModal({ visible, initialQuery, onApply, onClose }: SearchModalProps)`** (`SearchModal.tsx`):
  - TV-focusable search modal with `TextInput`, `Clear Filter`, and `Apply Search` actions.
- **`PlaylistModal({ visible, onClose, onOpenOnboarding }: PlaylistModalProps)`** (`PlaylistModal.tsx`):
  - Modal wrapped in `TVFocusGuideView autoFocus` listing saved playlists with `iptv-org` / `M3U` badge, active indicator (`✓ ACTIVE`), two-step delete confirmation (`confirmDeleteId` state via `handleDelete`), and "+ Add Another Playlist" trigger.
  - Internal handlers: `handleSelectPlaylist(playlist)`, `handleDelete(id)`.

### 5.3 Video Player & Modals (`src/components/player/`)

#### `TVPlayer` — Native (`src/components/player/TVPlayer.tsx`)
- **`TVPlayer({ isFullscreen, onEnterFullscreen, onExitFullscreen, onModalVisibilityChange, onOSDVisibilityChange, onOSDPillFocus, osdTriggerRef }: TVPlayerProps)`**:
  - Creates Media3/ExoPlayer instance via `useVideoPlayer` with `loop = true` and listeners for `statusChange`, `availableAudioTracksChange`, `audioTrackChange`, `availableSubtitleTracksChange`, `subtitleTrackChange`, `sourceLoad`, and `videoTrackChange`.
  - On TV (`Platform.isTV`), wraps the player in a non-focusable `View` (preventing browse-mode focus theft) and renders a focus-capturing `Pressable` (`fullscreenCaptureLayer`) when `isFullscreen && !showOSD && !isModalOpen` so Center/OK reliably opens the OSD (`☰ Channels`, `⚙️ Quality`, `🔊 Audio`, `💬 Subs`).
  - Internal helpers:
    - `triggerOSD()`: Shows OSD and resets a 5000ms auto-hide timer (held open via `isModalOpenRef` if a modal is visible).
    - `handlePressPlayer()`: Toggles `showOSD` on touch/non-TV unless a modal is open.
    - `handleSelectQuality(option: QualityOption)`: Updates `selectedQualityId` / label and assigns `player.maxResolution`.
    - `formatResolutionBadge()`: Returns `${currentVideo.size.height}p` when known, otherwise `selectedQualityLabel`.

#### `TVPlayer` — Web (`src/components/player/TVPlayer.web.tsx`)
- **`class ProxyLoader extends Hls.DefaultConfig.loader`**:
  - Overrides `this.load(context, config, callbacks)` to prefix non-proxied `context.url` values with `/api/proxy?url=${encodeURIComponent(context.url)}`.
- **`TVPlayer({ onToggleSidebar }: TVPlayerProps)`**:
  - Manages `<video>` DOM ref (`videoRef`) and `Hls` instance ref (`hlsRef`).
  - Internal helpers:
    - `attemptPlay(video: HTMLVideoElement)`: Attempts unmuted `video.play()`; on rejection (e.g., `NotAllowedError`), switches to `video.muted = true` and displays the unmute banner.
    - `unmute()`: Restores `video.muted = false`, `video.volume = 1.0`, and calls `video.play()`.
    - `toggleMute()`: Alternates mute/unmute state (`M` keyboard shortcut and OSD Sound/Unmute pill).
    - `triggerOSD()`: Shows OSD and sets 5000ms timer.
    - `handlePressPlayer()`: Unmutes if muted, otherwise toggles OSD.
    - `handleSelectQuality(option: QualityOption)`: Sets `hls.currentLevel = -1` for `'auto'` or the matching level index in `hls.levels`.
    - `handleSelectAudioTrack(track: AudioTrack)`: Updates `hls.audioTrack` index.
    - `handleSelectSubtitleTrack(track: SubtitleTrack | null)`: Sets `hls.subtitleTrack = -1` for off, or the matching index.
    - `formatResolutionBadge()`: Returns `${currentVideo.size.height}p` or `selectedQualityLabel`.

#### `QualitySelectorModal` (`src/components/player/QualitySelectorModal.tsx`)
- Exported interface: **`QualityOption`** (`id`, `label`, `resolution: VideoSize | null`, `badge?`, `bitrate?`, `frameRate?`).
- **`QualitySelectorModal({ visible, onClose, availableTracks, currentTrack, selectedQualityId, onSelectQuality }: QualitySelectorModalProps)`**:
  - Sorts `availableTracks` descending by height then bitrate.
  - Builds options strictly from stream metadata:
    - `> 1` tracks: `Auto (Adaptive Bitrate)` + each stream track (`4K` / `FHD` / `HD` / `${height}p` / `SD`).
    - `1` track: Single fixed profile.
    - `0` tracks with active `currentTrack.size`: Single direct stream profile.
    - Otherwise: `Default Stream Quality (Original Broadcast)`.

#### `TrackSelectorModal` (`src/components/player/TrackSelectorModal.tsx`)
- **`TrackSelectorModal({ visible, type, onClose, audioTracks, currentAudioTrack, onSelectAudioTrack, subtitleTracks, currentSubtitleTrack, onSelectSubtitleTrack }: TrackSelectorModalProps)`**:
  - Renders either audio stream selection (`audioTracks`) or subtitle selection (`Off` option + `subtitleTracks`), highlighting the active track and displaying language/default badges.

---

## 6. Web Server & CORS Proxy (`server.js`)

| Function / Handler | Signature | Behavior |
| :--- | :--- | :--- |
| `rewriteM3u8` | `(content: string, baseUrl: string) => string` | Parses an M3U8 manifest line-by-line; rewrites `URI="..."` attributes inside `#`-prefixed HLS tags (`#EXT-X-KEY`, `#EXT-X-MEDIA`, `#EXT-X-MAP`) and bare stream/segment lines to `/api/proxy?url=<encoded absolute URL>` resolved against `baseUrl`. |
| `handleProxy` | `(req: http.IncomingMessage, res: http.ServerResponse, parsedUrl: URL) => Promise<void>` | Handles `OPTIONS` CORS preflight (`204`), validates `?url=` (`400` if missing), forwards `Range` and `User-Agent` headers to upstream with `redirect: 'follow'`, rewrites `.m3u8`/playlist responses via `rewriteM3u8`, and pipes binary/TS responses via `Readable.fromWeb(upstreamRes.body)` with `Access-Control-Allow-Origin: *`. Returns `502` on upstream failure. |
| `handleStatic` | `(req: http.IncomingMessage, res: http.ServerResponse, pathname: string) => void` | Resolves normalized static asset paths inside `DIST_DIR` (`dist/`), falls back to `dist/index.html` for SPA routes, sets MIME type from `MIME_TYPES`, and sets `no-cache` on `.html` or 1-year `immutable` caching on static assets. |

---

## 7. Native Android Entrypoints & Tooling

### `android/app/src/main/java/com/sachinssaxena/iptv/`
- **`MainApplication`** (`class MainApplication : Application(), ReactApplication`):
  - Exposes `reactHost: ReactHost` built via `ExpoReactHostFactory.getDefaultReactHost` with autolinked `PackageList(this).packages`.
  - In `onCreate()`, configures `DefaultNewArchitectureEntryPoint.releaseLevel` from `BuildConfig.REACT_NATIVE_RELEASE_LEVEL`, calls `loadReactNative(this)`, and dispatches `ApplicationLifecycleDispatcher.onApplicationCreate(this)`.
  - Forwards configuration changes via `onConfigurationChanged(newConfig)`.
- **`MainActivity`** (`class MainActivity : ReactActivity()`):
  - Registers `SplashScreenManager.registerOnActivity(this)` in `onCreate`.
  - Returns `"main"` from `getMainComponentName()`.
  - Wraps `DefaultReactActivityDelegate(..., fabricEnabled)` in `ReactActivityDelegateWrapper` (`createReactActivityDelegate()`).
  - Overrides `invokeDefaultOnBackPressed()` to move the root task to background on Android R (`API <= 30`) and older.

### Metro Stubs & Reset Script
- **`src/stubs/setup-env.js`**: Empty compatibility shim for `react-native/setup-env` required by `@expo/metro-runtime` with `react-native-tvos`.
- **`src/stubs/unstable-internals.js`**: Re-exports `AssetSourceResolver` from `react-native/Libraries/Image/AssetSourceResolver`.
- **`scripts/reset-project.js`**: Interactive CLI script (`moveDirectories`) to archive or remove `src` and `scripts` and scaffold a blank Expo Router `src/app/` template.

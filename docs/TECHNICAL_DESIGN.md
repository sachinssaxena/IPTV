# IPTv — Technical Design Document

## 1. Overview & Goals

**IPTv** is a single-codebase, cross-platform IPTV client built on **Expo SDK 58** and **`react-native-tvos` (`0.88.1-0`)** targeting:
1. **Android TV & Amazon Fire TV** (10-foot leanback UI, D-pad focus navigation, native AndroidX Media3/ExoPlayer via `expo-video`, multi-ABI universal APK: `armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`).
2. **Web Browsers** (HTML5 `<video>` + `hls.js` adaptive streaming routed through a local Node.js CORS-bypassing HLS proxy in `server.js`).

### Design Principles
- **Platform parity with targeted native overrides:** Shared state, M3U parsing, persistence, and UI chrome live under `src/`, while platform-specific video playback uses Metro's `.web.tsx` resolution (`TVPlayer.tsx` vs. `TVPlayer.web.tsx`).
- **Stream-accurate player metadata:** Quality profiles, audio tracks, and subtitle tracks shown in modals reflect only what the active stream or manifest actually supplies—never fabricated bitrate/resolution options.
- **Zero-backend client persistence:** All playlists, favorites, recents, and last-watched state are stored locally on the client via `AsyncStorage`.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Client["React Native / Expo Application (src/)"]
    Entry["src/app/index.tsx (AppEntry)"]
    Onboard["OnboardingScreen"]
    Layout["TVLayout (Drawer + List + Player)"]
    Store["usePlaylistStore (Zustand)"]
    Parser["M3UParser + IptvOrgService"]
    Storage["StorageService (AsyncStorage)"]
    NativePlayer["TVPlayer.tsx (expo-video / Media3)"]
    WebPlayer["TVPlayer.web.tsx (hls.js + ProxyLoader)"]
  end

  subgraph WebServer["Node.js Web & CORS Server (server.js)"]
    Static["handleStatic (dist/)"]
    Proxy["handleProxy (/api/proxy)"]
    Rewriter["rewriteM3u8()"]
  end

  subgraph External["Upstream Sources"]
    IptvOrg["iptv-org GitHub Pages API & M3U"]
    Streams["Third-Party HLS (.m3u8 / .ts) & Media Streams"]
  end

  Entry --> Store
  Entry --> Onboard
  Entry --> Layout
  Onboard --> Store
  Layout --> Store
  Store --> Parser
  Store --> Storage
  Parser --> IptvOrg
  Parser --> Streams
  Layout --> NativePlayer
  Layout --> WebPlayer
  NativePlayer --> Streams
  WebPlayer -->|"/api/proxy?url=..."| Proxy
  Proxy --> Rewriter
  Proxy --> Streams
```

---

## 3. Application Routing & Lifecycle (`src/app/`)

- **`RootLayout` (`src/app/_layout.tsx`):** Wraps the Expo Router `<Stack>` inside `@react-navigation/native`'s `ThemeProvider` with `DarkTheme`, hides the system status bar (`<StatusBar hidden />`), disables stack headers, uses `'fade'` transitions, and constrains the root container to `100% × 100%` `#000000` with `overflow: 'hidden'` to prevent scrollbars on TV/web viewports.
- **`AppEntry` (`src/app/index.tsx`):**
  1. Calls `usePlaylistStore.getState().init()` once on mount and tracks `hasInitialized`.
  2. While `!hasInitialized && isLoading`, renders an `IPTv` splash view with an `ActivityIndicator`.
  3. If `!activePlaylist || showOnboarding || playlists.length === 0`, renders `<OnboardingScreen />` (showing a Cancel button when at least one playlist already exists).
  4. Otherwise renders `<TVLayout />`.

---

## 4. State Management & Persistence Architecture

### 4.1 Zustand Store (`src/stores/playlistStore.ts`)
`usePlaylistStore` owns the active session state:
- **Collections:** `playlists: Playlist[]`, `channels: Channel[]`, `categories: string[]`
- **Active Selection:** `activePlaylist: Playlist | null`, `selectedCategory: string`, `activeChannel: Channel | null`
- **User Curation:** `favorites: string[]` (channel IDs), `recents: string[]` (MRU capped at 20 IDs)
- **UI Filtering & Async Status:** `searchQuery: string`, `isLoading: boolean`, `errorMessage: string | null`

**Category Synthesis:** When `loadPlaylist` parses channels, it collects unique `channel.group` values into a `Set<string>`, sorts them lexicographically, and prepends the synthetic constants `ALL_CHANNELS_CATEGORY` (`'All Channels'`) and `FAVORITES_CATEGORY` (`'★ Favorites'`).

**Channel Switching (`switchChannel`):** Computes the current filtered list via `getFilteredChannels()`, locates `activeChannel.id`, and wraps modulo list length for `'next'` and `'prev'`.

### 4.2 Local Persistence (`src/services/storage/storageService.ts`)
`StorageService` wraps `@react-native-async-storage/async-storage` under six namespaced keys:
- `@iptv_playlists` — JSON array of `Playlist` objects
- `@iptv_active_playlist_id` — last active `Playlist.id`
- `@iptv_favorites` — JSON array of favorited `Channel.id` values
- `@iptv_recents` — JSON array of up to 20 recently watched `Channel.id` values
- `@iptv_last_channel_id` — last selected `Channel.id` (restored automatically on playlist load)
- `@iptv_settings` — merged over `DEFAULT_SETTINGS` (`autoPlayOnLaunch: true`, `osdTimeoutMs: 5000`, `bufferMs: 15000`, `enableHardwareDecoder: true`, `theme: 'dark'`)

---

## 5. Playlist Ingestion, Parsing & Deduplication

### 5.1 `iptv-org` Integration (`src/services/playlist/iptvOrgApi.ts`)
`IptvOrgService` builds playlist URLs against `https://iptv-org.github.io/iptv`:
- Country: `/countries/<code>.m3u`
- Category: `/categories/<id>.m3u`
- Language: `/languages/<code>.m3u`
- Full index: `/index.m3u`

Preset constants (`POPULAR_COUNTRIES`, `POPULAR_CATEGORIES`, `POPULAR_LANGUAGES`) provide zero-latency onboarding grids, while `fetchAllCountries()`, `fetchAllCategories()`, and `fetchAllLanguages()` query `https://iptv-org.github.io/api/*.json` with graceful fallback to the preset lists on network or HTTP error.

### 5.2 M3U Parsing Pipeline (`src/services/playlist/m3uParser.ts`)
1. **Fetch (`fetchAndParse`):** Issues a `fetch()` with a 20-second `AbortController` timeout and custom header `User-Agent: IPTv/1.0.0 (Android TV / ExoPlayer)`.
2. **Primary Parser (`parse`):** Delegates to `iptv-playlist-parser` (`parser.parse(m3uContent)`), mapping `tvg.id`, `tvg.name`, `tvg.logo`, `group.title` (defaulting to `'General'`), `http.referrer`, and `http['user-agent']` into `Channel` objects with deterministic index-suffixed IDs (`${id}-${index}`).
3. **Fallback Parser (`fallbackParse`):** If `iptv-playlist-parser` throws on malformed playlists, a regex line scanner parses `#EXTINF:` attributes (`tvg-logo`, `group-title`, `tvg-id`, trailing `,DisplayName`) paired with the subsequent `http://`, `https://`, or `rtmp://` stream line.
4. **Deduplication (`deduplicateChannels`):** Performs an $O(N)$ pass maintaining two `Set<string>` indices:
   - `seenUrls`: skips channels with duplicate trimmed lowercase `url`.
   - `seenNameAndGroup`: skips channels sharing the same `${cleanName}:::${cleanGroup}` key.

---

## 6. Dual Video Playback Architecture

### 6.1 Native Android TV / iOS Player (`src/components/player/TVPlayer.tsx`)
Uses `expo-video`'s `useVideoPlayer` hook and `<VideoView contentFit="contain" nativeControls={false} />` backed by AndroidX Media3 / ExoPlayer:
- Subscribes to `statusChange` (`loading`, `readyToPlay`, `error`), `sourceLoad`, `availableAudioTracksChange`, `audioTrackChange`, `availableSubtitleTracksChange`, `subtitleTrackChange`, and `videoTrackChange`.
- Switches streams via `player.replace(activeChannel.url)` + `player.play()` when `activeChannel?.id` changes.
- Controls ABR ceiling via `player.maxResolution` (`null` for Auto, or `{ width, height }` for a selected profile).
- Controls track selection via `player.audioTrack` and `player.subtitleTrack`.

### 6.2 Web Player & HLS CORS Proxy (`src/components/player/TVPlayer.web.tsx` + `server.js`)
Browsers enforce CORS on `XMLHttpRequest` / `fetch` calls made by `hls.js`, and many IPTV broadcasters redirect to CDNs without `Access-Control-Allow-Origin` headers.

```mermaid
sequenceDiagram
  participant Web as TVPlayer.web (hls.js)
  participant Loader as ProxyLoader
  participant Server as server.js (/api/proxy)
  participant CDN as Upstream IPTV CDN

  Web->>Loader: load(master.m3u8)
  Loader->>Server: GET /api/proxy?url=encoded(master.m3u8)
  Server->>CDN: fetch(master.m3u8, redirect: 'follow')
  CDN-->>Server: 200 OK (playlist text + final upstreamRes.url)
  Server->>Server: rewriteM3u8(rawText, finalUrl)
  Server-->>Loader: Rewritten .m3u8 with /api/proxy?url=... URIs + CORS *
  Loader-->>Web: Manifest parsed (video levels, audio, subtitles)
  Web->>Loader: load(segment_001.ts)
  Loader->>Server: GET /api/proxy?url=encoded(segment_001.ts)
  Server->>CDN: fetch(segment_001.ts, Range?)
  CDN-->>Server: Binary TS stream
  Server-->>Web: Readable.fromWeb(body).pipe(res) + CORS *
```

Key web playback details:
- **HLS Detection:** Treats URLs containing `.m3u8`, `playlist`, `playouts`, `live`, or `/hls` as HLS streams when `Hls.isSupported()` is true; otherwise falls back to proxied HTML5 `<video src="/api/proxy?url=...">`.
- **`ProxyLoader`:** Subclasses `Hls.DefaultConfig.loader` to rewrite every outgoing manifest, key, and segment URL to `/api/proxy?url=...` unless already proxied.
- **Manifest Rewriting (`rewriteM3u8` in `server.js`):** Uses `new URL(uri, baseUrl).href` against `upstreamRes.url` (post-redirect final URL) so relative paths resolve properly even across HTTP 302 redirects (e.g., Amagi beacon redirects). Rewrites both `#EXT-X-*` `URI="..."` attributes and bare stream/segment lines.
- **Error Recovery (`hls.js`):** Attempts `hls.startLoad()` on fatal `NETWORK_ERROR` and `hls.recoverMediaError()` on fatal `MEDIA_ERROR`, falling back to the UI error card on unrecoverable errors.
- **Browser Autoplay Policy Handling (`attemptPlay`):** Attempts unmuted playback (`video.muted = false; video.volume = 1.0`). If rejected by browser autoplay rules (`NotAllowedError`), falls back to muted playback, displays a floating unmute pill (`Click here or press 'M' to unmute`), and restores audio on `M` keypress, player click, or first global `click` / `keydown` event.

---

## 7. 10-Foot TV UI & Focus Architecture

- **Compact Three-Pane Layout (`TVLayout`):** Horizontal flexbox (`TVDrawer` 150px | `TVChannelList` 260px | `playerContainer` `flex: 1`) sized for `960×540dp` TV screens so the preview video receives ~57% of screen width in browse mode and 100% in fullscreen.
- **D-Pad Focus & Navigation (`src/utils/tv.ts` & `TVFocusGuideView`):**
  - `TVDrawer`, `TVChannelList`, `OnboardingScreen` columns, fullscreen OSD pill rows, and all modals (`SearchModal`, `PlaylistModal`, `QualitySelectorModal`, `TrackSelectorModal`) are wrapped in `TVFocusGuideView autoFocus` with `hasTVPreferredFocus` targets.
  - `TVLayout` uses `useTVEventHandler` (`onHWKeyEvent`) and `onFocusEnter` panel tracking:
    - **Browse Mode:** **D-pad Left/Right** moves between `TVDrawer` and `TVChannelList`; pressing **D-pad Right** from `TVChannelList` enters fullscreen; pressing **OK/Center twice** (either on the already-active channel or within 450ms) enters fullscreen.
    - **Fullscreen Mode:** **D-pad Left** (when OSD hidden) or **Back** exits fullscreen back to `TVChannelList`; **D-pad Right** or **OK/Center** shows OSD; **OK/Center ×2** toggles back to browse mode; **D-pad Up/Down** (when OSD hidden) or `channelUp`/`channelDown` switches channels.
  - **Keyboard-Safe Channel Search:** `TVChannelList` avoids embedding an always-focusable `TextInput` above the list; search is launched intentionally via `SearchModal` from `TVDrawer` or the header `🔍` button.
- **OSD Auto-Hide (`triggerOSD`):** Displays channel metadata, `LIVE` badge, category badge, and (in fullscreen) focusable `Channels | Quality | Audio | Subs` pills for 5 seconds (`5000ms`), suppressing auto-hide via `isModalOpenRef` while a modal is open.
- **Filtered Channel Memoization (`TVChannelList`):** Uses `useMemo` over `[channels, selectedCategory, favorites, searchQuery]` with safe null/string guards and fixed-stride `getItemLayout` (`48px`) for instant scroll restoration to the active channel.

---

## 8. Native Android TV & Build Configuration

### 8.1 Expo & Android Manifest Configuration
- **`@react-native-tvos/config-tv`** (`app.json`) configures `isTV: true`, TV banner (`icon-400x240.png`), and TV icon (`icon-760x760.png`).
- **`AndroidManifest.xml`** declares:
  - `android.software.leanback` (`required="false"`), `android.hardware.touchscreen` (`required="false"`), `android.hardware.faketouch` (`required="false"`).
  - `LAUNCHER` + `LEANBACK_LAUNCHER` intent-filters on `MainActivity` (`singleTask` launch mode).
  - `AudioControlsService` foreground service with `mediaPlayback` type and `androidx.media3.session.MediaSessionService` intent filter.
- **`expo-build-properties`** + `android/gradle.properties` set `minSdkVersion=28` (Fire OS 7+ / Android 9+), `compileSdkVersion=37`, `targetSdkVersion=34`, `newArchEnabled=true`, and `hermesEnabled=true`.

### 8.2 Metro Stubs for `react-native-tvos`
`src/stubs/setup-env.js` and `src/stubs/unstable-internals.js` provide compatibility shims expected by `@expo/metro-runtime` when bundled against `react-native-tvos`.

### 8.3 Containerized Multi-ABI Android Build
- Native C++ compilation of React Native Fabric/Reanimated/Worklets/Screens on Windows hits Ninja's 260-character `MAX_PATH` limit (`CMakeFiles/...`).
- Running Gradle (`9.4.1`) inside `reactnativecommunity/react-native-android:latest` mounts the workspace at `/workspace` on Linux, avoiding `MAX_PATH` and producing a universal signed release APK (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`) via:
  - `reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64`
  - `org.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=512m`
  - `org.gradle.parallel=false` and `--max-workers=2`
  - Symlinking `/opt/android/platforms/android-37.0` to `/opt/android/platforms/android-37` inside the container.

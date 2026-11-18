# IPTv — Technical Design Document

**Document Version:** 2.0.0  
**Last Updated:** November 2026  
**Owner & Maintainer:** Technical Supervisor & Principal Architect  

---

## 1. Executive Overview & Target Platforms

**IPTv** is a high-performance, single-codebase cross-platform IPTV application built on **Expo SDK 58** and **`react-native-tvos` (`0.88.1-0`)** engineered specifically for three distinct target ecosystems:

1. **Amazon Fire TV Stick & Android TV (10-Foot Leanback UI):**
   - **Target Architecture:** `armeabi-v7a` (32-bit ARM userspace required for Fire OS 7 on Android 9 / API 28).
   - **Interaction Model:** Pure D-pad remote control (Up, Down, Left, Right, Select/OK, Back, Menu, Play/Pause).
   - **Native Media Engine:** AndroidX Media3 / ExoPlayer via `expo-video` with hardware H.264/HEVC decoding.
   - **Hardware Constraints:** 1.0 GB to 1.5 GB RAM, quad-core ARM Cortex-A53 CPU, strict Android Low Memory Killer (LMK) thresholds.
2. **Android Tablets & Handheld Devices:**
   - **Target Architecture:** `arm64-v8a` (64-bit ARM for modern tablets running Android 9–14+).
   - **Orientation:** `sensorLandscape` (auto-rotating 180° between landscape-left and landscape-right for tablet folio stands and charging docks).
   - **Interaction Model:** Touch gestures (double-tap fullscreen toggle, single-tap OSD, touch momentum scrolling, swipe-back navigation).
3. **Web Browsers (Desktop & Embedded):**
   - **Media Engine:** HTML5 `<video>` backed by `hls.js` adaptive bitrate streaming.
   - **CORS Bypass:** Integrated Node.js reverse proxy in `server.js` (`/api/proxy`) with on-the-fly M3U8 manifest URI rewriting.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Client["React Native / Expo Application (src/)"]
    Entry["src/app/index.tsx (AppEntry)"]
    Store["usePlaylistStore (Zustand)"]
    Storage["StorageService (AsyncStorage)"]
    Layout["TVLayout (Drawer + List + Player)"]
    MiniGuide["TVMiniGuide (Fullscreen Drawer)"]
    ZappingHUD["Zapping HUD (750ms Debounced)"]
    NativePlayer["TVPlayer.tsx (expo-video / Media3)"]
    WebPlayer["TVPlayer.web.tsx (hls.js + ProxyLoader)"]
  end

  subgraph WebServer["Web & Proxy Server (server.js)"]
    Static["Static Server (dist/)"]
    Proxy["/api/proxy Endpoint"]
    Rewriter["rewriteM3u8()"]
  end

  subgraph Sources["External Sources"]
    IptvOrg["iptv-org API & GitHub M3U"]
    Streams["Live HLS (.m3u8 / .ts) Feeds"]
  end

  Entry --> Store
  Entry --> Layout
  Layout --> MiniGuide
  Layout --> ZappingHUD
  Layout --> NativePlayer
  Layout --> WebPlayer
  Store --> Storage
  Store --> Sources
  NativePlayer --> Streams
  WebPlayer --> Proxy
  Proxy --> Rewriter
  Proxy --> Streams
```

---

## 3. Application Lifecycle & Routing (`src/app/`)

- **`RootLayout` (`src/app/_layout.tsx`):**
  - Wraps the application inside `@react-navigation/native` `ThemeProvider` using `DarkTheme`.
  - Hides the system status bar (`<StatusBar hidden />`).
  - Sets root fill dimensions to `100% × 100%` `#000000` with `overflow: 'hidden'`.
  - Configures stack transition animations to `'fade'`.
- **`AppEntry` (`src/app/index.tsx`):**
  - Initializes the Zustand store on mount (`usePlaylistStore.getState().init()`).
  - Renders a branded dark splash spinner while `!hasInitialized && isLoading`.
  - Routes to `<OnboardingScreen />` if no playlists exist or if requested by user.
  - Otherwise renders the primary `<TVLayout />`.

---

## 4. State Management & Persistence Architecture

### 4.1 Zustand Store (`src/stores/playlistStore.ts`)
The application state is managed by a centralized Zustand store:

```mermaid
classDiagram
  class PlaylistState {
    +Playlist[] playlists
    +Playlist activePlaylist
    +Channel[] channels
    +string[] categories
    +string selectedCategory
    +Channel activeChannel
    +string[] favorites
    +Channel[] favoriteChannels
    +string[] recents
    +string searchQuery
    +boolean isLoading
    +string errorMessage
    +init() Promise~void~
    +loadPlaylist(playlist) Promise~boolean~
    +selectCategory(category) void
    +selectChannel(channel) void
    +switchChannel(direction) void
    +toggleFavorite(channel) void
    +getFilteredChannels() Channel[]
  }
```

#### Independent Cross-Playlist Favorites
- **Architecture:** Unlike legacy IPTV clients where favorites depend on an active playlist, **IPTv** maintains a global, independent favorite channel store.
- **Storage:** Persisted under `@iptv_favorite_channels` as full `Channel` objects, alongside ID indices under `@iptv_favorites`.
- **Category Synthesis:** When a user selects `★ Favorites`, `getFilteredChannels()` returns `favoriteChannels` directly, regardless of which M3U playlist is loaded.

#### Circular Channel Switching (`switchChannel`)
Computes `nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1`. If `nextIndex >= channels.length`, it wraps to `0`; if `nextIndex < 0`, it wraps to `channels.length - 1`.

---

## 5. Dual Video Playback & Resilience Engine

### 5.2 Stream Resilience & Watchdog Quarantine
Driven by `expo-video`'s `useVideoPlayer` hook backed by AndroidX Media3 (ExoPlayer).

```mermaid
stateDiagram-v2
  [*] --> Idle

  Idle --> Buffering: Channel Selected
  Buffering --> Playing: status: 'readyToPlay'
  Playing --> Buffering: Temporary Buffer Dip

  Buffering --> StallDetected: Watchdog Timer (12s)
  Playing --> StreamError: status: 'error'

  StallDetected --> SoftReload: Attempt < 3 (isUserPaused == false)
  StreamError --> BackoffRetry: Attempt < 3 (isUserPaused == false)

  SoftReload --> Buffering: p.replace(activeChannel.url)
  BackoffRetry --> Buffering: Backoff Delay (1.5s, 3s, 4.5s)

  SoftReload --> ErrorCard: Attempts Exhausted (>= 3)
  BackoffRetry --> ErrorCard: Attempts Exhausted (>= 3)

  ErrorCard --> Buffering: User presses [Retry]
  ErrorCard --> Buffering: User presses [Next Channel]
```

#### Key Technical Guardrails:
1. **Stale Closure Elimination (`activeChannelRef`):**
   `useVideoPlayer` listeners are instantiated once on component mount. To prevent asynchronous retry timers and stall watchdog callbacks from closing over mount-time channel state (DD Arunprabha), code strictly references `activeChannelRef.current`.
2. **Exponential Backoff Retry Engine:**
   - Base backoff: `1500ms * attempt` (1.5s, 3.0s, 4.5s).
   - Maximum auto-retries: `MAX_AUTO_RETRIES = 3`.
3. **Buffer Stall Watchdog & Pause Quarantine:**
   - If `status === 'loading'` persists for > `12000ms`, triggers an automatic soft reload (`player.replace(url)` + `player.play()`).
   - **Pause Quarantine:** When the stream is paused by user action (`isUserPausedRef.current = true`), the stall watchdog timer is explicitly cancelled. No soft reload or auto-reconnect can fire while paused.
4. **Non-Blocking Floating HUD:**
   - Displays a floating pill at `top: 24` with `pointerEvents="none"`: `⚠️ Reconnecting stream (Attempt X/3)...` with an `ActivityIndicator`. The underlying video surface remains mounted.
5. **Fail-Safe Error Card:**
   - When all 3 auto-retries fail, displays the `Stream Unavailable` card with `hasTVPreferredFocus` explicitly placed on `[Retry]`.

---

### 5.3 Live Edge Drift & Play/Pause Catch-up Architecture

Live IPTV HLS streams utilize a sliding playlist window (`#EXT-X-TARGETDURATION`, typically 2 to 6 seconds per segment, keeping 3 to 6 active segments in the manifest).

```mermaid
sequenceDiagram
  participant User as Remote (Keycode 85 / Play-Pause)
  participant Player as TVPlayer (expo-video / ExoPlayer)
  participant Watchdog as Stall Watchdog Timer
  participant Stream as Sliding HLS Manifest

  User->>Player: Press Play/Pause (Keycode 85)
  Player->>Player: player.pause()
  Player->>Watchdog: Cancel stall watchdog (isUserPaused = true)
  Player->>User: Display transient badge "⏸ Paused" (top: 80, 1.5s)
  Note over Player,Stream: Stream continues sliding upstream while viewer is paused
  User->>Player: Press Play/Pause to Resume
  Player->>Player: Check drift vs. live window
  alt Drift < Live Window Threshold (Local Buffer Valid)
    Player->>Player: player.play() (Resume from paused buffer)
  else Drift > Live Window (Segments Expired Upstream)
    Player->>Stream: player.replace(activeChannel.url) (Seek to live edge)
    Player->>Player: player.play()
  end
  Player->>User: Display transient badge "▶ Playing" (top: 80, 1.5s)
```

#### Operational Specs:
1. **Physical Key Mapping:**
   - `KEYCODE_MEDIA_PLAY_PAUSE` (85), `KEYCODE_MEDIA_PLAY` (126), and `KEYCODE_MEDIA_PAUSE` (127) toggle stream playback natively.
2. **Transient HUD Badge:**
   - Anchored in the upper third (`top: 80`, `alignSelf: 'center'`) to guarantee zero interference with bottom subtitles. Fades cleanly after 1.5 seconds.
3. **Live Drift Recovery:**
   - If playback is paused for longer than the sliding playlist buffer duration ($> 3 \times \text{target duration}$), attempting to resume old timestamps causes ExoPlayer `BehindLiveWindowException`. Resuming automatically syncs back to the live edge via playlist re-acquisition.

---

### 5.4 Channel List Fast Page Leaping (±10 Channels)

To navigate 800+ channels on standard Fire TV remotes lacking number pads, Media keys `KEYCODE_MEDIA_REWIND` (89) and `KEYCODE_MEDIA_FAST_FORWARD` (90) act as high-speed page-skip accelerators across three distinct contexts:

1. **Split-Screen Channel List (`TVChannelList.tsx`):**
   - Rewind (⏪): Skips 10 channels up (`Math.max(currentIndex - 10, 0)`).
   - Fast-Forward (⏩): Skips 10 channels down (`Math.min(currentIndex + 10, channels.length - 1)`).
   - Triggers `flatListRef.current.scrollToIndex({ index: targetIndex, viewPosition: 0.3 })` and shifts native focus.
2. **Fullscreen Translucent Mini-Guide (`TVMiniGuide.tsx`):**
   - Skips ±10 channels within the active category drawer without interrupting 60fps video playback.
3. **Fullscreen Zapping Mode (`TVLayout.tsx`):**
   - When in fullscreen without the Mini-Guide, Rewind/Fast-Forward leaps ±10 channels in the debounced Zapping HUD (`stepZapping('next', 10)`), allowing the viewer to skip across categories in seconds before committing.

---

## 6. 10-Foot TV UI & Spatial Focus Architecture

### 6.1 Bounded Layout & Resolution of Issue #1175
In `react-native-tvos`, virtualized lists (`FlatList`) are automatically wrapped internally by the TV library in a native `TVFocusGuideView` with native `minWidth: 1, minHeight: 1`. 
When `FlatList` is placed directly under flex containers with sibling headers, Yoga cannot distribute residual flex through this intermediate native wrapper, collapsing the scroll viewport to `1px`.

#### The `listWrapper` Pattern:
```tsx
{/* Canonical Layout Solution */}
<View style={styles.listWrapper}>
  <FlatList
    ref={flatListRef}
    data={channels}
    keyExtractor={keyExtractor}
    style={styles.flatList}
    contentContainerStyle={styles.listContent}
    getItemLayout={getItemLayout}
    removeClippedSubviews={false}
    windowSize={5}
    renderItem={renderItem}
  />
</View>
```
- `listWrapper`: Styled with `{ flex: 1, width: '100%' }`. As a standard React Native `View`, Yoga computes its height reliably against parent bounds.
- `flatList`: Styled with `{ width: '100%', height: '100%' }`. The internal `TVFocusGuideView` receives an explicit `100%` percentage constraint, completely avoiding the 1px collapse.

---

### 6.2 Spatial Focus Misdirection & DEFECT-TV-001 Resolution
When navigating Left from a channel card at index 20 ($y \approx 650\text{px}$), Android TV's native `FocusFinder` runs a 2D Euclidean spatial raycast directly on the Android UI thread without querying React state, snapping focus to whichever category item shares that vertical coordinate (e.g. Category #11 "Culture"), instead of returning to the active category ("All Channels" at index 0).

```mermaid
sequenceDiagram
  participant User as Fire TV Remote (D-pad Left)
  participant Layout as TVLayout.tsx (handleTVEvent)
  participant Drawer as TVDrawer.tsx (useImperativeHandle)
  participant NativeView as Android Native Focus System

  User->>Layout: Press D-pad Left (keyevent 21)
  Note over Layout: focusedPanelRef === 'channels'
  Layout->>Layout: focusedPanelRef = 'drawer'
  Layout->>Drawer: drawerRef.current.focusActiveCategory()
  Drawer->>Drawer: scrollToIndex({ index: selectedIndex, viewPosition: 0.3 })
  Drawer->>NativeView: activeItemRef.current.requestTVFocus()
  NativeView-->>User: Focus lands squarely on Active Category (Index 0)
```

- **Imperative Handle (`TVDrawerRef`):** `TVDrawer` exposes `focusActiveCategory()` via `useImperativeHandle`.
- **Viewport Centering:** Calls `flatListRef.current.scrollToIndex({ index: selectedIndex, animated: false, viewPosition: 0.3 })`.
- **Native Focus Override:** Calls `activeItemRef.current?.requestTVFocus()` (which invokes native Android `View.requestFocus()`), cleanly overriding Android's Euclidean raycast.

#### Symmetric 3-Column Navigation & Focus Arrival Guard (`TVLayout.tsx`)
In a multi-column TV layout, pressing Right moves spatially across panels:
$$\text{Categories Drawer (Left)} \longleftrightarrow \text{Channel List (Center)} \longleftrightarrow \text{Fullscreen Video Player (Right)}$$

To prevent race conditions between Android's synchronous native spatial focus movement and React's `useTVEventHandler`:
- When navigating Right from `TVDrawer`, native focus shifts to `TVChannelCard` and synchronously triggers `onFocusPanel()`, which sets `focusedPanelRef.current = 'channels'` and records `lastChannelsFocusTimeRef.current = Date.now()`.
- `TVLayout.tsx` checks `if (Date.now() - lastChannelsFocusTimeRef.current < 350) return;` inside `case 'right'`.
- This 350ms arrival window guarantees that a single Right click only moves focus into the Channel List. A deliberate *second* Right press from the Channel List is required to enter Fullscreen playback. Conversely, pressing Left from the Channel List returns deterministically to the active category in the Drawer.

---

### 6.3 Fullscreen Translucent Mini-Guide (`TVMiniGuide.tsx`)
- **Dimensions:** 320px wide frosted slate drawer (`rgba(15, 23, 42, 0.94)`).
- **Absolute Positioning Guard:** Enforces `style={[styles.container, { height: effectiveHeight }]}` and `height: '100%'` to prevent Yoga wrap-content collapse under centered `playerContainer`.
- **Auto-Centering:** On open, auto-scrolls to `activeIndex` at `viewPosition: 0.3` and assigns `hasTVPreferredFocus={visible && isInitialFocus}` to the active channel.
- **Auto-Dismiss UX:** Selecting a channel switches the stream, dismisses the guide (`setShowMiniGuide(false)`), and surfaces the 5s OSD channel banner.
- **Back Button Priority:** Android hardware `BackHandler` consumes Back to close the Mini-Guide first before exiting fullscreen.

---

### 6.4 Debounced Zapping HUD (750ms)
- **Problem:** Rapidly pressing Up/Down 5 times in 2 seconds forces ExoPlayer to tear down and instantiate native media decoders 5 times, causing `MediaCodec` thrashing and memory spikes on Fire TV Stick.
- **Solution:** D-pad Up/Down updates an in-memory `zappingTarget` and renders a 60fps floating HUD card:
  `▲▼ Zapping  Switching...  #42 HBO HD  [Movies]`
- **Debounce:** An 800ms timer (`ZAPPING_DEBOUNCE_MS = 750`) delays the actual `selectChannel` commit until the user stops cycling for 750ms. Pressing **SELECT/OK** commits immediately.

---

### 6.5 Physical Media Transport (Play/Pause) & Watchdog Quarantine
- **Key Interception:** Android keycodes `85` (`KEYCODE_MEDIA_PLAY_PAUSE`), `126` (`KEYCODE_MEDIA_PLAY`), and `127` (`KEYCODE_MEDIA_PAUSE`) route imperatively via `TVPlayerRef.triggerPlayPause()`.
- **Upper-Third Transient HUD Badge:** An auto-dismissing (1.5s) floating badge is anchored at `top: 80, alignSelf: 'center'` with `#0F172A` glassmorphism rendering `⏸ Paused` or `▶ Playing` without obstructing lower-third broadcast subtitles.
- **Watchdog Pause Quarantine:** Intentionally pausing sets `isUserPausedRef.current = true` and clears `stallTimerRef`. This prevents the 12-second stream watchdog from misidentifying an intentional pause as a stream freeze and avoids spurious reconnect attempts.
- **Extended Drift Live-Edge Recovery:** Tracks `pausedAtTimeRef`. When unpausing after an extended pause ($> 30\text{s}$), the player calls `player.replace(url)` to reload the manifest at the broadcast live edge, preventing buffer starvation and stale TS chunks.

---

### 6.6 Fast 10-Channel Page Leaping & Fabric Focus Steering
- **Key Interception:** Hardware Rewind `89` (`MEDIA_REWIND` ⏪) and Fast-Forward `90` (`MEDIA_FAST_FORWARD` ⏩).
- **Split-Screen Channel List:**
  - `TVChannelListRef.pageLeap(direction, step = 10)` calculates clamped target index: `Math.min(currentIndex + 10, channels.length - 1)` or `Math.max(currentIndex - 10, 0)`.
  - Executes `flatListRef.current.scrollToIndex({ index: targetIdx, animated: true, viewPosition: 0.3 })`.
  - Steers native focus via `Commands.requestTVFocus(itemRefs.current[targetIdx])`, ensuring the Android native focus system stays aligned with the virtualized list.
- **Fullscreen Mini-Guide:** `TVMiniGuideRef.pageLeap(direction, step = 10)` skips 10 channels with clamped boundaries and auto-scrolling.
- **Fullscreen Video Zapping HUD:** Skips $\pm 10$ channels instantly with transient `⏩ Leap (+10)` / `⏪ Leap (-10)` badge, committing after 750ms.

---

### 6.7 Channel Identification & Dual-Key Resolution (INC-CHANNEL-002)
- To eliminate playback fallback to channel index 0 (DD Arunprabha) during playlist reloads or filtering:
  - Channel equality is evaluated using dual-key matching:
    ```tsx
    const isMatch = (c: Channel) =>
      (current.id && c.id === current.id) || (Boolean(current.url) && c.url === current.url);
    ```
  - `StorageService.setLastChannelId` persists `channel.id || channel.url`.
  - On store rehydration, `loadPlaylist` tests both ID and URL against stored state before falling back, and searches `allChannels` if filtered channel lookups fail.

---

## 7. Build Pipeline & Packaging Optimization

### 7.1 Single-ABI Build Architecture
Universal multi-ABI APKs compile heavy C++ template codebases (React Native 0.88 New Architecture, Reanimated 4, Worklets, Screens) four separate times (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`), inflating build times to 40+ minutes and APK size to >120MB.

The build pipeline separates compilation into two single-ABI pipelines:

| Artifact Target | ABI Architecture | Target Hardware | APK Size | Build Duration |
|---|---|---|---|---|
| **Fire TV Release APK** | `armeabi-v7a` | Fire TV Stick Lite/3rd Gen/4K (Fire OS 7/8 32-bit userland) | **54.6 MB** | **3m 45s** |
| **Android Tablet Release APK** | `arm64-v8a` | Modern 64-bit Android Tablets (Galaxy Tab, Pixel Tablet, etc.) | **61.9 MB** | **5m 08s** |

### 7.2 Resolution of the "Vaporized Cache" Bug
- **Root Cause:** In Docker, `-v "iptv_gradle_home:/opt/gradle-home"` was mounted, but `GRADLE_USER_HOME` was never exported. Gradle defaulted to `/root/.gradle`, vaporizing all downloaded SDKs and C++ compilation caches on container termination.
- **Fix:** Explicitly export `-e GRADLE_USER_HOME=/opt/gradle-home`. Caches now persist across builds, reducing incremental build time to **~1m 30s**.

### 7.3 Multi-Core Parallelism & Clang RAM Budgeting
- **Worker Scaling:** Configured `--max-workers=8` and `org.gradle.parallel=true` to saturate all 8 CPU cores.
- **Ninja Saturation:** Passed `-e CMAKE_BUILD_PARALLEL_LEVEL=8` so CMake/Ninja compiles C++ translation units across all cores simultaneously.
- **Clang Memory Safeguard:** Sized JVM heap to `-Xmx4096m -XX:MaxMetaspaceSize=1024m -XX:+UseParallelGC`. This guarantees 3.5GB to 4GB of RAM headroom for parallel Clang processes, preventing Linux kernel OOM kills under Docker WSL2.
- **Bypassed Redundant Tasks:** Excluded `-x lint -x lintVitalRelease -x test` and disabled `android.enablePngCrunchInReleaseBuilds=false`.

---

## 8. Hardware Remote Control & Key Mapping

<div align="center">
  <img src="assets/firetv_remote.png" alt="Amazon Fire TV Alexa Voice Remote" width="180" />
  <p><em>Target Hardware: Amazon Fire TV Alexa Voice Remote (3rd Gen)</em></p>
</div>

> [!NOTE]
> **Remote Baseline:** Primary 10-foot interaction is engineered strictly for the physical **Amazon Fire TV Alexa Voice Remote** (D-Pad, Select, Back, Menu, Play/Pause, Rewind, Fast-Forward). Hardware numeric keys (0–9) are maintained as a passive secondary fallback for full-sized Smart TV remotes. Detailed end-user interaction guidelines are maintained in [DPAD_USER_MANUAL.md](DPAD_USER_MANUAL.md).

| Input Event | Physical Button / Icon | Android Keycode | Scope | Action |
|---|:---:|---|---|---|
| **D-pad Left** | ◄ (Ring Left) | 21 (`DPAD_LEFT`) | Fullscreen (OSD hidden) | Opens Fullscreen Mini-Guide |
| **D-pad Left** | ◄ (Ring Left) | 21 (`DPAD_LEFT`) | Channel List | Focuses active category via `focusActiveCategory()` |
| **D-pad Right** | ► (Ring Right) | 22 (`DPAD_RIGHT`) | Channel List | Enters Fullscreen Playback (with 350ms arrival guard) |
| **D-pad Right** | ► (Ring Right) | 22 (`DPAD_RIGHT`) | Mini-Guide Open | Dismisses Mini-Guide back to Fullscreen |
| **D-pad Up / Down** | ▲ / ▼ | 19 / 20 (`DPAD_UP/DOWN`) | Fullscreen | Triggers 750ms debounced Zapping HUD |
| **Center / OK** | ⦿ (Inner Disc) | 23 (`DPAD_CENTER`) | Active Channel Card | Double-press toggles Fullscreen |
| **Center / OK** | ⦿ (Inner Disc) | 23 (`DPAD_CENTER`) | Fullscreen | Single-press shows OSD; double-press exits Fullscreen |
| **Back Button** | ↩ | 4 (`BACK`) | Any | Evaluates priority dismissal stack |
| **Menu Button** | ☰ (3 lines) | 82 (`MENU`) | Fullscreen | Toggles Fullscreen Mini-Guide |
| **Play / Pause** | ⏯ | 85 (`MEDIA_PLAY_PAUSE`) | All Modes | Toggles playback with 1.5s non-blocking HUD indicator |
| **Rewind (REW)** | ⏪ | 89 (`MEDIA_REWIND`) | Channel Lists / Mini-Guide | Page Leap Backward (-10 channels) |
| **Fast-Forward (FFWD)** | ⏩ | 90 (`MEDIA_FAST_FORWARD`) | Channel Lists / Mini-Guide | Page Leap Forward (+10 channels) |
| **Guide / Live TV** | 📺 | 170 / 172 (`TV/GUIDE`) | Fullscreen | Quick shortcut to Fullscreen Mini-Guide |
| **0 – 9 Keys (Fallback)** | Numeric Keys | 7 – 16 (`0`–`9`) | Fullscreen | Direct numeric channel buffer (`[Ch X]`) for Smart TV remotes |

---

## 9. Verification & Quality Gates

Every code release must pass through three verification gates before distribution:

```mermaid
flowchart LR
  Dev["Developer Implementation"] --> Arch["Technical Supervisor Architecture Audit"]
  Arch --> Build["Single-ABI Docker Fast Build (4m)"]
  Build --> E2E["QA Physical Fire TV Test Suite (7 Steps)"]
  E2E --> PO["Product Owner Acceptance Sign-Off"]
  PO --> Release["Distribution APK (release-apks/)"]
```

1. **Gate 1 — Static Analysis & Architecture Audit:**
   - 0 TypeScript errors (`tsc --noEmit`).
   - Clean ESLint audit across all modified components.
   - Code review verifying closure safety, Yoga explicit bounding, and focus redirection.
   - **Strict Documentation Gate:** Comprehensive verification and audit of `docs/CLASSES_AND_FUNCTIONS.md` ensuring all exported types, interfaces, refs, and internal methods are synchronized with codebase reality.
2. **Gate 2 — Physical Device E2E Automated Verification:**
   - Standardized 7-step test script executed via ADB on physical Amazon Fire TV Stick (`192.168.1.7:5555`).
   - Screencap validation of 3-column split view, category filtering, fullscreen playback, mini-guide auto-centering, zapping HUD, and stream auto-recovery without stale redirects.
3. **Gate 3 — Product Owner Acceptance:**
   - Unconditional sign-off against the 5 non-negotiable living room UX criteria.

---
*Maintained under sole ownership of the Technical Supervisor & Principal Architect.*

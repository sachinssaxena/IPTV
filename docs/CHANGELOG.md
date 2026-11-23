# IPTv — Changelog & Root-Cause Accountability Log

All notable changes, architectural pivots, bug fixes, and post-mortem incident analyses for the **IPTv** cross-platform client are documented here.

---

## [1.3.0] — 2026-11-19

**Status:** **100% PASS — PRODUCTION CERTIFIED** (Verified on Physical Amazon Fire TV Stick `192.168.1.7:5555` by Senior QA Engineer & Product Owner)

### Added
- **Physical Media Keys (Epic 1):** Full support for hardware Play/Pause remote keys (Android keycodes `85` `KEYCODE_MEDIA_PLAY_PAUSE`, `126` `KEYCODE_MEDIA_PLAY`, `127` `KEYCODE_MEDIA_PAUSE`) across both split-screen and fullscreen playback modes.
- **Upper-Third Transient HUD Badge:** 1.5s non-blocking pill anchored at `top: 80, alignSelf: 'center'` displaying `⏸ Paused` / `▶ Playing` with smooth auto-dismiss.
- **Stall Watchdog Pause Quarantine:** Intentionally pausing the stream sets `isUserPausedRef.current = true` and clears `stallTimerRef`, completely preventing the 12s buffer stall watchdog from triggering false soft-reloads while paused.
- **Live-Edge Extended Drift Recovery:** Tracks `pausedAtTimeRef`; if resuming playback after an extended pause ($> 30\text{s}$), automatically reloads the stream to catch up to the broadcast live edge and prevent buffer starvation.
- **High-Speed 10-Channel Page Leaping (Epic 2):** Dedicated Rewind (`89` `MEDIA_REWIND` ⏪) and Fast-Forward (`90` `MEDIA_FAST_FORWARD` ⏩) key handlers supporting $\pm 10$ channel skipping:
  - **Split-Screen Channel List:** Bounded leaping with auto-scroll and Fabric `Commands.requestTVFocus` focus steering to keep native D-pad spatial flow continuous.
  - **Fullscreen Mini-Guide:** Quick leaping with clamped boundary limits (`[0, channels.length - 1]`).
  - **Fullscreen Video Zapping HUD:** Skips $\pm 10$ channels instantly with transient `⏩ Leap (+10)` / `⏪ Leap (-10)` badge before debounced tuning commits.

### Fixed
- **INC-CHANNEL-002 (Channel Fallback to Index 0):** Fixed stream switching and reload fallback to Channel #1 ("DD Arunprabha") by implementing dual-key identification (`channel.id || channel.url`) across `selectChannel`, `switchChannel`, and `loadPlaylist`.

---

## [1.2.1] — 2026-11-19

### Added
- **Official Hardware Remote Visual Reference (`firetv_remote.png`):** Added high-resolution asset (`docs/assets/firetv_remote.png` and `assets/images/firetv_remote.png`) depicting the standard Amazon Fire TV Alexa Voice Remote (3rd Gen).
- **Physical Remote Button Mapping & Visual Anatomy:** Integrated complete visual diagrams and key mapping tables across `docs/DPAD_USER_MANUAL.md`, `docs/TECHNICAL_DESIGN.md`, and `README.md`.
- **README Modernization:** Updated outdated controls table in `README.md` to reflect living room navigation standards (Mini-Guide on D-Pad Left, Zapping HUD on Up/Down, Media keys for Play/Pause and Quick Leaping).

---

## [1.2.0] — 2026-11-18

### Added
- **Dual Single-ABI Fast Build Pipeline:** Separated builds for Fire TV Stick (`armeabi-v7a` @ 54.6 MB in 3m 45s) and Android Tablets (`arm64-v8a` @ 61.9 MB in 5m 08s) using 8-core parallelism, `CMAKE_BUILD_PARALLEL_LEVEL=8`, and persistent `GRADLE_USER_HOME` Docker caching.
- **Android Tablet & Touch Support:** Enabled `sensorLandscape` orientation (180° auto-rotation) in `AndroidManifest.xml` and `app.json`. Added double-tap video fullscreen toggle, single-tap OSD toggle, and outside-tap dismiss.
- **Automated 7-Step Physical Hardware E2E Test Suite:** Standardized protocol executed via ADB on physical Amazon Fire TV Stick (`192.168.1.7:5555`) covering cold boot, category filtering, playback, OSD auto-hide, mini-guide, zapping, and error recovery.

### Fixed
- **DEFECT-TV-001 (Spatial Focus Misdirection):** Fixed D-pad Left from scrolled channel cards snapping to geometric $y$-neighbor categories instead of the active category via imperative focus steering (`TVDrawerRef`, `useImperativeHandle`, and native `requestTVFocus()`).
- **Mini-Guide Absolute Viewport Collapse:** Fixed 10px vertical squishing in `TVMiniGuide.tsx` by binding explicit `effectiveHeight` and `height: '100%'` to the container under centered `playerContainer`.
- **Stale Closure in Native Player Event Listeners:** Fixed `useVideoPlayer` listeners closing over mount-time `activeChannel` (DD Arunprabha) during auto-retry by introducing `activeChannelRef`.

---

## [1.1.0] — 2026-11-18

### Added
- **Stream Resilience & Auto-Recovery Engine:** 3x exponential backoff retries (1.5s, 3.0s, 4.5s) on stream drop, 12s buffer stall watchdog soft-reload, and non-blocking floating HUD pill (`⚠️ Reconnecting stream (Attempt X/3)...`).
- **Debounced Zapping HUD (750ms):** D-pad Up/Down cycling buffers channel switches with an instant HUD card, eliminating ExoPlayer decoder thrashing during rapid channel browsing.
- **Direct 0-9 Numeric Channel Navigation:** Remote numeric keypad handler with 1.5s buffer and `[Channel X]` HUD overlay supporting Android keycodes 7–16 (`KEYCODE_0` to `KEYCODE_9`).
- **Fullscreen Translucent Mini-Guide (`TVMiniGuide.tsx`):** 320px frosted drawer overlays active 60fps playback with auto-scrolling to the active channel and instant channel switching with auto-dismiss.
- **Low-RAM FlatList Tuning:** Tuned `windowSize=5` on TV, batching `maxToRenderPerBatch=8`, and fixed strides to safeguard 1GB RAM Fire TV Sticks.

### Fixed
- **`react-native-tvos` Issue #1175 (1px FlatList Collapse):** Replaced conflicting inline pixel heights with the canonical `<View style={styles.listWrapper}>` (`flex: 1`) enclosing `<FlatList style={{ width: '100%', height: '100%' }}>`.
- **40-Minute Build Slowdown:** Discovered and fixed the "Vaporized Cache" Docker volume bug where `GRADLE_USER_HOME=/opt/gradle-home` was not exported, causing every build to discard SDK and Maven caches.

---

## [1.0.0] — 2026-11-10

### Added
- Initial cross-platform release for Android TV, Fire TV Stick, and Web.
- 3-column split view: `TVDrawer` (160px), `TVChannelList` (290px), and `TVPlayer` (flex).
- Independent cross-playlist favorites with `@iptv_favorite_channels` AsyncStorage persistence.
- Web CORS proxy in `server.js` (`/api/proxy`) for browser HLS playback.
- Custom Fire TV Stick 16:9 banner (`tv_banner.png`) and adaptive launcher mipmaps.

---

# Root-Cause Post-Mortem & Accountability Log

To uphold our commitment to living room UX excellence, every defect is subjected to root-cause analysis, personal accountability assignment, and an enforceable **Agent Prevention Note**.

```mermaid
flowchart TD
  Defect["Defect Detected on Physical Hardware"]
  RCA["Root Cause Analysis (Technical Mechanics)"]
  AssignCause["Assign Causation Accountability"]
  AssignMiss["Assign Review/QA Miss Accountability"]
  Rule["Codify Agent Prevention Note"]
  Enforce["Enforce in Automated CI/CD & E2E Gate"]

  Defect --> RCA
  RCA --> AssignCause
  RCA --> AssignMiss
  AssignCause --> Rule
  AssignMiss --> Rule
  Rule --> Enforce
```

---

### Incident 1: Stale Closure in Native Player Listeners (`TVPlayer.tsx`)

| Attribute | Details |
|---|---|
| **Defect ID** | `INC-PLAYER-001` |
| **Component** | `src/components/player/TVPlayer.tsx` |
| **Commit Fixed** | `ef7cb70` |
| **Impact** | High — Selecting an offline channel and waiting for auto-recovery unexpectedly caused the player to switch back to the playlist's first channel (DD Arunprabha). |

#### Technical Mechanics & Root Cause
In React Native, `useVideoPlayer(url, (p) => { ... })` initializes event listeners once when the player instance is created. Inside the `statusChange` callback listener, code referenced `activeChannel.url` directly from React component state:
```tsx
// BUGGY CODE:
p.addListener('statusChange', (payload) => {
  if (payload.status === 'error') {
    setTimeout(() => {
      p.replace(activeChannel.url); // Closed over mount-time activeChannel!
    }, delay);
  }
});
```
Because the listener callback was registered on initial mount, it formed a stale closure over the initial channel (DD Arunprabha). When the viewer subsequently tuned to Channel #40 ("DD National HD") and that stream failed, the retry timer executed `p.replace(activeChannel.url)` using the stale closure, pulling the viewer back to Channel #1.

#### Accountability Assignment
- **Who Caused It:** **Developer Lead**. The developer wrote asynchronous event listeners inside a mount-time closure without utilizing a mutable `useRef` to bridge React state updates to long-lived native event callbacks.
- **Who Missed It:** **Technical Supervisor & QA Reviewer**. The Technical Supervisor approved the retry state machine in Phase 1 review without verifying closure freshness. The QA Reviewer tested auto-retry on the initial channel where the stale closure was masked because `initialChannel === activeChannel`.

#### Agent Prevention Note & Rule
> [!IMPORTANT]
> **RULE RN-CLOSURE-001:** Any React state variable read inside a long-lived callback (e.g. `useVideoPlayer` listeners, `useTVEventHandler`, `setTimeout`, `setInterval`) **MUST be backed by a synchronized mutable ref**:
> ```tsx
> const activeChannelRef = useRef(activeChannel);
> useEffect(() => { activeChannelRef.current = activeChannel; }, [activeChannel]);
> ```
> Asynchronous callbacks must strictly read `activeChannelRef.current`. Code reviews must reject any native listener directly referencing mutable React state.

---

### Incident 2: Fullscreen Mini-Guide Vertical Height Collapse (`TVMiniGuide.tsx`)

| Attribute | Details |
|---|---|
| **Defect ID** | `INC-LAYOUT-002` |
| **Component** | `src/components/tv/TVMiniGuide.tsx` |
| **Commit Fixed** | `6fc2ece` |
| **Impact** | Critical — Opening the Mini-Guide in fullscreen displayed the header, but the entire channel list squished into a ~10px unusable sliver, leaving the screen blank. |

#### Technical Mechanics & Root Cause
In commit `80cbc41`, the `listWrapper` pattern (`<View style={styles.listWrapper}><FlatList ... /></View>`) was introduced. While `TVDrawer` and `TVChannelList` received `height: '100%'` on their containers, `TVMiniGuide` only had:
```tsx
container: {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  width: 320,
}
```
In `TVLayout.tsx`, the parent `playerContainer` has `alignItems: 'center'`. In React Native Android (Yoga layout engine), when an absolutely positioned node inside an aligned flex parent lacks an explicit `height` or `alignSelf: 'stretch'`, Yoga measures the container by its intrinsic content height (wrap-content).
Because `listWrapper` had `flex: 1` (flex basis 0), its intrinsic content height in an unconstrained container resolved to `0px`. Yoga therefore sized the entire `TVMiniGuide` container to just the height of the fixed header (~80px), squishing the channel list into a 10px strip.

#### Accountability Assignment
- **Who Caused It:** **Developer Lead**. When refactoring `TVDrawer` and `TVChannelList` with `height: '100%'`, the developer missed updating `TVMiniGuide.tsx` and left `effectiveHeight` computed but unassigned in JSX.
- **Who Missed It:** **Technical Supervisor**. The Supervisor approved the commit without inspecting the container height styles of `TVMiniGuide` under `playerContainer`'s `alignItems: 'center'` parent constraints.

#### Agent Prevention Note & Rule
> [!IMPORTANT]
> **RULE YOGA-ABS-001:** In React Native TV, any absolutely positioned modal, drawer, or overlay (`position: 'absolute'`) that encloses a `flex: 1` virtualized list **MUST have an explicit, hardcoded pixel height constraint**:
> ```tsx
> <View style={[styles.container, { height: effectiveHeight }]}>
> ```
> Never rely on `top: 0, bottom: 0` alone to stretch a container when parent views contain `alignItems: 'center'` or `justifyContent: 'center'`.

---

### Incident 3: Spatial Focus Misdirection / DEFECT-TV-001 (`TVDrawer.tsx`)

| Attribute | Details |
|---|---|
| **Defect ID** | `DEFECT-TV-001` (Criteria 1 & 2) |
| **Component** | `src/components/tv/TVDrawer.tsx`, `src/components/tv/TVLayout.tsx` |
| **Commit Fixed** | `d82d740` & `439d12a` (Certified on Physical Fire TV Stick) |
| **Status** | **VERIFIED & CLOSED (100% PASS)** |

#### Technical Mechanics & Root Cause
1. `hasTVPreferredFocus={isSelected}` in `TVDrawer.tsx` is an **initial mount property**. It does not redirect runtime focus shifts once the native view hierarchy is instantiated.
2. In React Native Android, pressing D-pad Left triggers the native Android view system: `View.focusSearch(FOCUS_LEFT)` ➔ `FocusFinder.findNextFocus(root, currentView, FOCUS_LEFT)`.
3. Android's native `FocusFinder` executes a pure 2D Euclidean spatial raycast directly on the UI thread without consulting React state. When on a channel card at $y \approx 650\text{px}$, the nearest view in the Left direction is the category item that physically shares that $y$-scanline, completely bypassing React's `selectedCategory` state.
4. Furthermore, calling `activeItemRef.current?.requestTVFocus?.()` was silently swallowed because React Native 0.88 New Architecture (Fabric) does not expose native commands as direct methods on host instances.

#### Accountability Assignment
- **Who Caused It:** **Developer Lead & Technical Supervisor**. Both assumed that declaring `hasTVPreferredFocus={isSelected}` on list items would inform runtime 2D spatial search.
- **Who Caught It:** **Senior QA Engineer (`qa_reviewer`) & Product Owner**. QA detected the defect during deep vertical scroll testing on physical Fire TV hardware and PO placed a formal Release Block.

#### Agent Prevention Note & Rule
> [!IMPORTANT]
> **RULE TV-FOCUS-001:** Multi-column 10-foot TV layouts **MUST NOT rely on native 2D Euclidean spatial search across columns**. When moving focus across parallel vertical lists (e.g. Channel List ➔ Categories Drawer):
> 1. Wrap the target list in a `<TVFocusGuideView destinations={[activeDestination]}>`.
> 2. Dispatch the Fabric native command `Commands.requestTVFocus(activeItemRef.current)` via `react-native/Libraries/Components/View/ViewNativeComponent`.
> 3. Call `scrollToIndex({ index, viewPosition: 0.3 })` to bring the active item into view.

---

### Incident 5: Premature Fullscreen Entry on Right Navigation / DEFECT-TV-001 Criterion 3 (`TVLayout.tsx`)

| Attribute | Details |
|---|---|
| **Defect ID** | `DEFECT-TV-001` (Criterion 3) |
| **Component** | `src/components/tv/TVLayout.tsx`, `src/components/tv/TVChannelList.tsx` |
| **Commit Fixed** | `439d12a` |
| **Impact** | High — Pressing D-pad Right once from Categories Drawer skipped the Channel List entirely and immediately launched Fullscreen video playback. |

#### Technical Mechanics & Root Cause
When the user was in `TVDrawer` and pressed D-pad Right:
1. Android's native focus system moved native focus to `TVChannelCard` in the channel list *before* `useTVEventHandler` fired on JS thread.
2. Focused `TVChannelCard` invoked `onFocusPanel()`, which synchronously updated `focusedPanelRef.current = 'channels'`.
3. When `useTVEventHandler(case 'right')` fired for that same physical button press, it evaluated `focusedPanelRef.current === 'channels'` and immediately called `enterFullscreen()`.
4. As a result, a single D-pad Right intended to move from Drawer ➔ Channels executed two transitions at once (Drawer ➔ Channels ➔ Fullscreen).

#### Accountability Assignment
- **Who Caused It:** **Developer Lead**. Tied synthetic modal transitions (`enterFullscreen`) directly to directional D-pad events without protecting against synchronous native spatial focus arrivals.
- **Who Caught It:** **Senior QA Engineer (`qa_reviewer`) & Product Owner**. QA detected the skipped channel column during physical hardware re-test and PO locked the release gate until resolved.

#### Agent Prevention Note & Rule
> [!IMPORTANT]
> **RULE D-PAD-TRANSITION-001:** Never trigger destructive view mode changes or fullscreen expansions on directional D-pad events without **debouncing against recent native panel focus arrivals**:
> ```tsx
> const lastChannelsFocusTimeRef = useRef<number>(0);
> // In onFocusPanel for channels:
> lastChannelsFocusTimeRef.current = Date.now();
> // In case 'right':
> if (Date.now() - lastChannelsFocusTimeRef.current < 350) {
>   return; // Ignore the right key that brought focus into this panel
> }
> enterFullscreen();
> ```
> A single directional D-pad press must never cascade across multiple panels. Every panel boundary crossing must require an independent, deliberate keypress.

---

### Incident 4: The "Vaporized Cache" 40-Minute Docker Build (`README.md`)

| Attribute | Details |
|---|---|
| **Defect ID** | `INC-BUILD-001` |
| **Component** | `README.md`, Docker build command |
| **Commit Fixed** | `6b03b26` |
| **Impact** | High — Developer iteration cycle crawled at 40 minutes per build, stalling physical device testing. |

#### Technical Mechanics & Root Cause
The Docker command passed `-v "iptv_gradle_home:/opt/gradle-home"`, but never set the environment variable `GRADLE_USER_HOME=/opt/gradle-home`. In Linux, Gradle defaults to `/root/.gradle`. Every ephemeral `docker run --rm` container wrote dependencies, wrappers, and build caches to `/root/.gradle` inside the container, which was vaporized when the container terminated. Every build was forced to download 500MB+ of SDK tools and re-compile C++ from scratch.

#### Accountability Assignment
- **Who Caused It:** **Developer Lead**. Configured the volume mount without the required matching environment variable.
- **Who Caught It:** **Technical Supervisor**. Supervisor audited the build pipeline, identified the unused volume, introduced `GRADLE_USER_HOME=/opt/gradle-home`, enabled 8-worker parallelism, and cut build time by 88% down to 4m 18s.

#### Agent Prevention Note & Rule
> [!IMPORTANT]
> **RULE DOCKER-CACHE-001:** When caching Gradle builds via Docker volumes, **ALWAYS export `GRADLE_USER_HOME` matching the volume mount target**:
> ```bash
> -v "iptv_gradle_home:/opt/gradle-home" -e GRADLE_USER_HOME=/opt/gradle-home
> ```
> In addition, always pass `CMAKE_BUILD_PARALLEL_LEVEL` and `--max-workers` matching the host CPU logical cores.

---

### Incident 6: Channel Fallback to Index 0 on Missing ID (`playlistStore.ts`)

| Attribute | Details |
|---|---|
| **Defect ID** | `INC-CHANNEL-002` |
| **Component** | `src/stores/playlistStore.ts` |
| **Commit Fixed** | `ca1b8e2` |
| **Impact** | High — Channel switching or store rehydration unexpectedly reverted the active stream to Channel #1 ("DD Arunprabha") whenever M3U entries lacked static IDs. |

#### Technical Mechanics & Root Cause
In `usePlaylistStore.switchChannel` and `loadPlaylist`, channel lookups matched strictly on `c.id === current.id`:
```tsx
// BUGGY CODE:
const currentIndex = channels.findIndex((c) => c.id === current.id);
if (currentIndex === -1) {
  get().selectChannel(channels[0]); // Fell back blindly to index 0!
  return;
}
```
In live M3U playlists, channels without an explicit `#EXTINF` `tvg-id` receive synthetic IDs generated at parse time (`${id}-${index}`). If the playlist was reloaded or channels were filtered, the object IDs could drift or be absent, yielding `currentIndex === -1`. Consequently, invoking `switchChannel('next')` reset the active channel back to `channels[0]` ("DD Arunprabha"). Furthermore, `StorageService.setLastChannelId` persisted only `channel.id`, failing to restore channels that lacked explicit IDs.

#### Accountability Assignment
- **Who Caused It:** **Developer Lead**. Built identity lookups on an optional metadata field (`channel.id`) without URL fallback.
- **Who Caught It:** **Technical Supervisor & Developer Lead**. Uncovered during Sprint 2 test verification when switching channels in filtered views.

#### Agent Prevention Note & Rule
> [!IMPORTANT]
> **RULE CHANNEL-ID-001:** In IPTV applications where M3U metadata is non-standardized, channel equality and lookup operations **MUST ALWAYS use dual-key identity matching (`channel.id || channel.url`)**:
> ```tsx
> const isMatch = (c) => (current.id && c.id === current.id) || (Boolean(current.url) && c.url === current.url);
> ```
> Additionally, fallback logic must search the unfiltered `allChannels` store before ever defaulting to `channels[0]`.

---
*Maintained under sole ownership of the Technical Supervisor & Principal Architect.*

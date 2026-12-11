# IPTv — Cross-Platform IPTV Player for Android TV, Fire TV & Web

**IPTv** is a TiVimate-inspired, 10-foot IPTV player built with **React Native (`react-native-tvos`)**, **Expo SDK 58**, **TypeScript**, and **Zustand**. It runs natively on **Android TV**, **Amazon Fire TV / Fire TV Stick**, and **self-hosted web browsers** (with a built-in Node.js CORS & HLS manifest-rewriting proxy).

- **Android Package ID:** `com.sachinssaxena.iptv`
- **Version:** `1.0.0` (`versionCode: 1`)
- **Supported Native ABIs:** `armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`
- **Minimum Android SDK:** `minSdkVersion: 28` (Android 9 Pie / Fire OS 7+; `compileSdkVersion: 37`, `targetSdkVersion: 34`)
- **Primary Content:** Built-in [iptv-org](https://github.com/iptv-org/iptv) browser (by Country, Category, or Language) + custom M3U / M3U8 playlists side-by-side.

---

## Documentation

- **[10-Foot D-Pad Remote Navigation User Manual](docs/DPAD_USER_MANUAL.md)** — Visual hardware anatomy and user manual for navigating IPTv with the Amazon Fire TV Alexa Voice Remote, Android TV remotes, and media transport keys.
- **[Technical Design Document](docs/TECHNICAL_DESIGN.md)** — Architectural blueprint, data flow, playback pipelines (`expo-video` Media3 vs. `hls.js` + `/api/proxy`), M3U parsing/deduplication, Fabric focus mechanics, and single-ABI fast build pipelines.
- **[Classes & Functions Reference](docs/CLASSES_AND_FUNCTIONS.md)** — Detailed reference for every TypeScript interface, Zustand store action, service method, React component, web CORS proxy function, and Android Kotlin entrypoint.
- **[Changelog & Incident Accountability Log](docs/CHANGELOG.md)** — Chronological release history, defect post-mortems, root causes, and codified anti-regression engineering rules.

---

## Key Features

- **Dual First-Launch Onboarding (`OnboardingScreen`):**
  - **Explore `iptv-org`:** Browse preset playlists organized by **Country** (12 presets), **Category** (12 presets), and **Language** (17 presets), plus a one-click **Quick Launch Free News Channels** demo option.
  - **Bring Your Own M3U:** Add any custom `.m3u` / `.m3u8` URL with an optional display name.
- **10-Foot 3-Pane TV Layout (`TVLayout`):**
  - **Category & Playlist Drawer (`TVDrawer`):** Switch playlists, open search, or filter by `All Channels`, `★ Favorites`, and extracted `group-title` categories.
  - **Channel List (`TVChannelList` & `TVChannelCard`):** Virtualized `FlatList` with channel numbers, channel logos (via `expo-image`, with 2-letter fallback avatars), live search input filtering across channel name / group / `tvgName`, `NOW` active indicator, and long-press favorite toggling.
  - **Fullscreen / Embedded Player (`TVPlayer` & `TVPlayer.web`):** Toggleable fullscreen mode (`Fullscreen Player` / `Show Channels`) and auto-hiding 5-second TiVimate-style On-Screen Display (OSD).
- **Stream-Accurate Quality, Audio & Subtitle Controls:**
  - **Video Quality (`QualitySelectorModal`):** Strictly exposes only the resolution profiles actually advertised by the active stream (`Auto` ABR + stream bitrates/FPS/resolutions, or fixed stream profile indicator).
  - **Audio & Subtitles (`TrackSelectorModal`):** Switch embedded multi-language audio tracks and closed captions / subtitles (or turn subtitles off).
- **Resilient M3U Parsing & Deduplication (`M3UParser`):**
  - Uses `iptv-playlist-parser` with a 20-second `AbortController` fetch timeout and a regex line-by-line fallback parser (`fallbackParse`).
  - Automatically deduplicates channels by normalized stream URL and `name:::group`.
- **Web CORS Streaming Proxy & Autoplay Recovery (`server.js` & `TVPlayer.web.tsx`):**
  - Custom `ProxyLoader` for `hls.js` routes manifests, encryption keys, and `.ts` media segments through `/api/proxy?url=...`.
  - Node.js HTTP server (`server.js`) rewrites relative and absolute URIs inside `.m3u8` playlists (including `URI="..."` attributes in `#EXT-X-KEY`, `#EXT-X-MEDIA`, and `#EXT-X-MAP`) and streams binary segments with permissive CORS headers.
  - Handles browser unmuted-autoplay blocks (`NotAllowedError`) gracefully by falling back to muted playback with an interactive unmute banner (`Click` / `M` key / any first user gesture).
- **Local Persistence (`StorageService`):**
  - Persists saved playlists, active playlist ID, favorites, up to 20 recent channel IDs, last-watched channel ID, and user settings in `@react-native-async-storage/async-storage`.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Expo `~58.0.23`, Expo Router `~58.0.30` |
| UI Runtime | React `19.3.0`, React Native TV (`npm:react-native-tvos@^0.88.1-0`, New Architecture + Hermes) |
| State Management | Zustand `^5.0.3` |
| Native Video Playback | `expo-video` `~58.0.13` (AndroidX Media3 / ExoPlayer) |
| Web Video Playback | `hls.js` `^1.7.4` + HTML5 `<video>` |
| Playlist Parsing | `iptv-playlist-parser` `^0.15.2` + custom regex fallback |
| Persistence | `@react-native-async-storage/async-storage` `2.1.0` |
| Animations & Gestures | `react-native-reanimated` `~4.7.1`, `react-native-worklets` `~0.13.1`, `react-native-gesture-handler` `~3.5.0` |
| Web Self-Hosting | `server.js` (Node.js HTTP + CORS Proxy) / `Dockerfile` + `docker-compose.yml` (Nginx static build) |

---

## Project Structure

```text
iptv/
├── android/                        # Generated Android TV native project (Gradle 9.4.1)
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── AndroidManifest.xml # Leanback launcher & TV permissions
│   │   │   └── java/com/sachinssaxena/iptv/
│   │   │       ├── MainActivity.kt
│   │   │       └── MainApplication.kt
│   │   └── build.gradle
│   ├── build.gradle
│   ├── gradle.properties           # Architectures, SDK versions, JVM & Hermes flags
│   └── settings.gradle
├── assets/                         # App icons, splash screens, and Android/Apple TV banners
├── docs/
│   ├── TECHNICAL_DESIGN.md         # Architecture & subsystem design
│   └── CLASSES_AND_FUNCTIONS.md    # Exhaustive symbol & function reference
├── scripts/
│   └── reset-project.js            # Expo starter template reset helper
├── src/
│   ├── app/
│   │   ├── _layout.tsx             # DarkTheme, hidden StatusBar, root Stack
│   │   └── index.tsx               # App entry router (Splash / Onboarding / TVLayout)
│   ├── components/
│   │   ├── onboarding/
│   │   │   └── OnboardingScreen.tsx
│   │   ├── player/
│   │   │   ├── QualitySelectorModal.tsx
│   │   │   ├── TrackSelectorModal.tsx
│   │   │   ├── TVPlayer.tsx        # Native Android TV / iOS player (expo-video)
│   │   │   └── TVPlayer.web.tsx    # Web player (hls.js + ProxyLoader + HTML5 <video>)
│   │   └── tv/
│   │       ├── PlaylistModal.tsx
│   │       ├── SearchModal.tsx
│   │       ├── TVChannelCard.tsx
│   │       ├── TVChannelList.tsx
│   │       ├── TVDrawer.tsx
│   │       └── TVLayout.tsx
│   ├── constants/
│   │   └── theme.ts                # Colors & TV_SPACING constants
│   ├── services/
│   │   ├── playlist/
│   │   │   ├── iptvOrgApi.ts       # iptv-org presets & API fetchers
│   │   │   └── m3uParser.ts        # M3U fetch, parse, deduplication & fallback parser
│   │   └── storage/
│   │       └── storageService.ts   # AsyncStorage persistence wrapper
│   ├── stores/
│   │   └── playlistStore.ts        # Zustand store (playlists, channels, favorites, recents)
│   ├── stubs/                      # Metro compatibility stubs for react-native-tvos
│   │   ├── setup-env.js
│   │   └── unstable-internals.js
│   ├── types/
│   │   └── iptv.ts                 # Core TypeScript interfaces
│   └── utils/
│       ├── tv.ts                   # Native TVFocusGuideView & useTVEventHandler
│       └── tv.web.ts               # Web pass-through & keyboard arrow bindings
├── app.json                        # Expo config + @react-native-tvos/config-tv + build properties
├── docker-compose.yml              # Nginx container deployment for static web build
├── Dockerfile                      # Multi-stage Node 22 + Nginx web build
├── eas.json                        # EAS Build profiles (development/preview/production + :tv)
├── metro.config.js                 # Expo Metro bundler configuration
├── package.json                    # Dependencies and npm scripts
└── server.js                       # Node.js static server + /api/proxy CORS HLS rewriter
```

---

## Getting Started

### Prerequisites

- **Node.js 20+** (Node 22 recommended) and **npm**
- **Docker Desktop** (recommended for building the Android TV APK cleanly without Windows `MAX_PATH` Ninja issues, or for containerized web deployment)
- **Android SDK / ADB** (optional, for deploying directly to Android TV / Fire TV Stick over network ADB)

### Install Dependencies

```bash
npm install
```

*(Runs `patch-package` automatically via `postinstall` if patches are present.)*

---

## Running & Building

### 1. Web Development

```bash
npm run web
```

### 2. Web Production Bundle + Integrated CORS Proxy (Recommended for Web)

Export the static web bundle to `dist/` and run `server.js` so all third-party HLS streams bypass browser CORS restrictions through `/api/proxy`:

```bash
npm run web:export
node server.js
```

Open `http://localhost:8080` (configurable via the `PORT` environment variable).

### 3. Static Web Deployment with Docker (Nginx)

```bash
docker compose up -d --build
```

> **Note:** `docker-compose.yml` serves `dist/` via Nginx on port `8080` without the Node.js `/api/proxy` endpoint; streams played through Nginx directly require upstream CORS headers. Use `node server.js` when you need `/api/proxy`.

### 4. Android TV & Fire TV Release APK (Multi-ABI via Docker)

Building React Native C++ libraries (`react-native-reanimated`, `react-native-worklets`, `react-native-screens`, `react-native-gesture-handler`) natively on Windows can hit the 260-character `MAX_PATH` limit in Ninja. Using the official Linux container avoids this cleanly.

The `android/gradle.properties` file targets all four standard ABIs (`armeabi-v7a,arm64-v8a,x86,x86_64`):
- `armeabi-v7a` — Amazon Fire TV Stick / Fire TV (32-bit Fire OS userspace) & 32-bit Android TV
- `arm64-v8a` — 64-bit Android TV / Google TV devices & 64-bit Fire OS
- `x86`, `x86_64` — Android TV emulators & x86 TV boxes

If you previously ran a Gradle build on Windows, remove stale Windows-path caches first (`android/build`, `android/app/build`, `android/.gradle`), then run:

```bash
docker run --rm --name iptv-builder \
  -v "$(pwd):/workspace" \
  -v "iptv_gradle_home:/opt/gradle-home" \
  -e GRADLE_USER_HOME=/opt/gradle-home \
  -e CMAKE_BUILD_PARALLEL_LEVEL=8 \
  -w /workspace/android \
  reactnativecommunity/react-native-android:latest \
  sh -c "ln -s /opt/android/platforms/android-37.0 /opt/android/platforms/android-37 2>/dev/null || true; export EXPO_TV=1; chmod +x ./gradlew; ./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a --max-workers=8 --build-cache -x lint -x lintVitalRelease -x test --console=plain"
```

The signed (debug-keystore) universal release APK is written to:

```text
android/app/build/outputs/apk/release/app-release.apk
```

#### Sideloading onto Android TV / Fire TV Stick

```bash
adb connect <TV_OR_FIRESTICK_IP>:5555
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

> **Fire OS / Android Version Compatibility:** `minSdkVersion` is configured to `28` (Android 9 Pie) in `app.json` and `android/gradle.properties`. This natively supports **Fire OS 7** (e.g. Fire TV Stick 3rd Gen / Lite, 4K Max 1st Gen) and **Fire OS 8** (e.g. Fire TV Stick 4K 2nd Gen, 4K Max 2nd Gen), as well as all **Android TV 9+** devices. Older Fire OS 6 (API 25) devices would require lowering `minSdkVersion` further if native dependencies permit.

---

## Controls & Remote Navigation

IPTv is engineered from the ground up for the **Amazon Fire TV Alexa Voice Remote (3rd Gen)** and standard Android TV / Google TV remotes, alongside tablet touch and web keyboard controls.

<div align="center">
  <img src="docs/assets/firetv_remote.png" alt="Amazon Fire TV Alexa Voice Remote" width="200" />
  <p><em>Official Living Room Target: Amazon Fire TV Alexa Voice Remote</em></p>
</div>

### Fire TV Remote Key Mappings

| Remote Button | Physical Icon | Split-Screen Browse Mode | Fullscreen Playback Mode | Mini-Guide Overlay Active |
|---|:---:|---|---|---|
| **D-Pad Up / Down** | ▲ / ▼ | Navigate categories or channel list | **Zapping HUD:** Next / Previous channel (750ms debounced) | Navigate channel list inside Mini-Guide |
| **D-Pad Left** | ◄ | Focus active category in Drawer | **Open Mini-Guide:** Slide out 320px translucent channel guide | *No action* (at left margin) |
| **D-Pad Right** | ► | Categories ➔ Channels; Channels ➔ **Fullscreen** | Show On-Screen Display (OSD) controls | Dismiss Mini-Guide back to Fullscreen |
| **Center / OK** | ⦿ | Tune channel; Double-press toggles **Fullscreen** | Single-press: Show OSD<br>Double-press: Exit to Split View | Tune channel, auto-dismiss Mini-Guide, and surface OSD banner |
| **Back Button** | ↩ | Move focus left / Clear search filter | Exit Fullscreen back to Split View | Dismiss Mini-Guide back to Fullscreen |
| **Menu Button** | ☰ | Open Fullscreen Video | Toggle Fullscreen Mini-Guide | Close Mini-Guide |
| **Play / Pause** | ⏯ | Toggle Play / Pause on active stream | Toggle Play / Pause with 1.5s HUD indicator | Toggle Play / Pause |
| **Rewind (REW)** | ⏪ | Page Up (skip -10 channels) | Quick Leap Backward (-10 channels) | Page Up inside Mini-Guide |
| **Fast-Forward (FFWD)** | ⏩ | Page Down (skip +10 channels) | Quick Leap Forward (+10 channels) | Page Down inside Mini-Guide |
| **Live TV / Guide** | 📺 | *No action* | Open Fullscreen Mini-Guide | Close Mini-Guide |
| **0 – 9 (Smart TV Only)** | `0`–`9` | Direct numeric jump | Direct numeric HUD buffer (`[Ch X]`) | Direct numeric jump |

### Touch (Tablet) & Web Keyboard Controls

| Platform | Gesture / Key | Action |
|---|---|---|
| **Tablet Touch** | **Single Tap** (Video) | Toggle On-Screen Display (OSD) controls |
| **Tablet Touch** | **Double Tap** (Video) | Toggle Fullscreen / Split View |
| **Tablet Touch** | **Tap Outside** | Dismiss OSD overlay or Mini-Guide |
| **Web Browser** | **Arrow Keys** (◄ ► ▲ ▼) | Mirror D-pad navigation |
| **Web Browser** | **Enter / Space** | Select / OK |
| **Web Browser** | **Escape / Backspace** | Back / Dismiss overlay |
| **Web Browser** | **`M` Key** | Toggle Mute / Unmute (bypasses browser autoplay restrictions) |

> For an in-depth visual guide and living-room ergonomics, consult the **[10-Foot D-Pad Remote Navigation User Manual](docs/DPAD_USER_MANUAL.md)**.

---

## Disclaimer

This application is a media player client only. It uses the public [iptv-org/iptv](https://github.com/iptv-org/iptv) repository solely as an external source of publicly available M3U/M3U8 playlists (or user-provided playlist URLs).

- **No Content Ownership:** We do **not** own, host, produce, distribute, or control any of the media content, TV channels, or individual streams accessible through the player.
- **Third-Party Streams:** All streams are served directly from third-party broadcasters and external URLs. Availability, stream quality, geo-restrictions, and licensing rights belong exclusively to their respective content owners and providers.
- **No Endorsement / Liability:** Inclusion of any playlist source does not imply endorsement. Users are responsible for ensuring they have the legal right to access any streams they load or play in their jurisdiction.

---

## License

This project is licensed under the **[MIT License](LICENSE)**, selected for full compatibility with the project's dependencies:
- **MIT:** Expo, React, React Native (`react-native-tvos`), Zustand, `iptv-playlist-parser`, and supporting React Native / Expo packages
- **Apache-2.0:** `hls.js`, TypeScript
- **The Unlicense (Public Domain):** [iptv-org/iptv](https://github.com/iptv-org/iptv) (used strictly as a playlist directory source)

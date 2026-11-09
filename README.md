# 📺 IPTv — TiVimate-Class IPTV Player for Android TV & Web

**IPTv** is a cross-platform IPTV player engineered for **Android TV 10+ (API 29+)**, **Amazon Fire TV (Fire OS 8+)**, and **self-hosted web browsers** from a single React Native + Expo codebase.

- **Package Name:** `com.sachinssaxena.iptv`
- **Minimum Target:** Android TV 10 (`minSdkVersion: 29`)
- **Primary Content:** Built-in [iptv-org](https://github.com/iptv-org/iptv) directory browser + Bring-your-own M3U/M3U8 playlists side-by-side.

---

## 🚀 Key Features (Phase 1 MVP)

- **First-Launch Onboarding:** Side-by-side selection:
  - 🌍 **Explore iptv-org:** Browse popular countries (US, UK, India, Germany, France, etc.) and categories (News, Sports, Movies, Animation, Music, Documentaries, etc.).
  - 📂 **Bring Your Own M3U:** Paste any streaming URL or load test feeds.
- **Auto TV Transition:** Once a playlist is chosen or added, the UI automatically transitions into the full 10-foot TV UI.
- **10-Foot TV UI:**
  - ☰ **Category / Playlist Drawer:** Filter by category, favorites, or switch playlists on the fly.
  - 📺 **Channel List:** Smooth channel browsing with logos, channel numbers, and live badges.
  - 🎬 **Unified Video Player:** Powered by Media3 / ExoPlayer on Android TV and HTML5 on web with buffering indicators and TiVimate-style OSD (On-Screen Display).
- **Persistence:** Remembers your active playlist, favorites, recents, and last-watched channel using local storage.
- **Multi-Playlist Manager:** Add, switch, or remove playlists anytime from the UI.

---

## 🛠️ Project Structure

```
iptv/
├── src/
│   ├── app/                    # Expo Router file-based entry
│   │   ├── _layout.tsx         # Dark theme & full-screen TV container
│   │   └── index.tsx           # App router (Onboarding vs Full TV UI)
│   ├── components/
│   │   ├── onboarding/         # First-launch dual selector
│   │   ├── player/             # TVPlayer with OSD & Media3/HTML5 video
│   │   └── tv/                 # 10-foot TV Drawer, Channel List, and Modals
│   ├── services/
│   │   ├── playlist/           # iptv-org API client & M3U parser
│   │   └── storage/            # AsyncStorage persistence
│   ├── stores/                 # Zustand state management (playlistStore)
│   ├── types/                  # TypeScript types for channels and playlists
│   └── constants/              # TV spacing & theme colors
├── app.json                    # Expo TV & Android TV 10 (minSdk 29) configuration
├── Dockerfile                  # Self-hosted production web container
└── docker-compose.yml          # One-click Docker deployment
```

---

## 💻 Development & Running

### 1. Web App (Local Dev)
```bash
npm run web
```

### 2. Export Static Web Bundle (Self-Hosted)
```bash
npm run web:export
```
The output will be compiled into the `dist/` directory.

### 3. Run Self-Hosted Web App with Docker
```bash
docker compose up -d --build
```
Open `http://localhost:8080` in any web browser.

### 4. Android TV / Fire TV (Prebuild & Run)
```bash
# Prebuild Android TV project
npm run prebuild:tv

# Run on connected Android TV device or emulator
npm run android
```
*(Ensure `adb connect <TV_IP>:5555` is connected if deploying to a physical Android TV or Fire TV Stick).*

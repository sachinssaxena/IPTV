# IPTv — 10-Foot D-Pad Remote Navigation User Manual

Welcome to the **IPTv** remote control reference manual. This guide explains how to navigate and control the application using the physical **Amazon Fire TV Alexa Voice Remote** (3rd Generation / Fire TV Stick 4K / Lite / Max), Android TV / Google TV remotes, and third-party controllers.

<div align="center">
  <img src="assets/firetv_remote.png" alt="Amazon Fire TV Alexa Voice Remote" width="220" />
  <p><em>Standard Amazon Fire TV Alexa Voice Remote (3rd Gen) — Official Physical Target</em></p>
</div>

### Remote Hardware Anatomy & Key Code Mapping

| # | Button Label | Hardware Icon | Android Keycode | Primary IPTv Function |
|---|---|:---:|---|---|
| **1** | **Power** | ⏻ | `26` (`KEYCODE_POWER`) | System Sleep / Standby |
| **2** | **Alexa Voice** | 🎙 (Blue) | `Voice Assistant` | Alexa Voice Search (OS level) |
| **3** | **D-Pad Directional Ring** | ▲ ▼ ◄ ► | `19` / `20` / `21` / `22` | Spatial Navigation (Up, Down, Left, Right) |
| **4** | **Center / Select / OK** | ⦿ (Inner Disc) | `23` (`DPAD_CENTER`) | Tune Channel / Double-Press Fullscreen Toggle / OSD |
| **5** | **Back** | ↩ | `4` (`KEYCODE_BACK`) | Unwind Layer (Mini-Guide ➔ Fullscreen ➔ Split View) |
| **6** | **Home** | ⌂ | `3` (`KEYCODE_HOME`) | Return to Fire OS Home Launcher |
| **7** | **Menu** | ☰ (3 lines) | `82` (`KEYCODE_MENU`) | Toggle Fullscreen Mini-Guide / Action Menu |
| **8** | **Rewind** | ⏪ | `89` (`MEDIA_REWIND`) | **Quick Leap Backward:** Skip -10 channels in lists |
| **9** | **Play / Pause** | ⏯ | `85` (`MEDIA_PLAY_PAUSE`) | Toggle Video Play / Pause with 1.5s HUD indicator |
| **10** | **Fast Forward** | ⏩ | `90` (`MEDIA_FAST_FORWARD`) | **Quick Leap Forward:** Skip +10 channels in lists |
| **11** | **Mute** | 🔇 | `164` (`VOLUME_MUTE`) | Hardware TV Mute Toggle |
| **12** | **Volume Rocker** | `+ / -` | `24` / `25` (`VOLUME_UP/DOWN`) | Hardware TV Master Volume |
| **13** | **Live TV / Guide** | 📺 | `170` (`KEYCODE_TV`) / `172` | Direct shortcut to TV Channel Guide / Mini-Guide |
| **14** | **App Presets** | Prime, Netflix, Apps, Music | Dedicated OS Launchers | External OS application switching |

> [!NOTE]
> **Living Room Remote Baseline:**
> Standard Amazon Fire TV Stick remotes and Chromecast with Google TV remotes **do not have physical 0–9 numeric keypads**. 
> All primary navigation in IPTv is engineered strictly around the core physical controls: **D-Pad (Up, Down, Left, Right, Select)**, **Back**, **Menu**, and **Media Transport (Play/Pause, Rewind, Fast-Forward)**. Hardware numeric keys (0–9) are retained purely as a passive secondary fallback for full-sized Smart TV remotes (Sony Bravia, TCL, Philips).

---

## 1. Quick Remote Key Reference (Fire TV Standard Layout)

| Remote Button | Split-Screen Browse Mode | Fullscreen Playback Mode | Mini-Guide Overlay Active |
|---|---|---|---|
| **D-Pad Up (▲)** | Navigate up in Categories or Channels list | Next Channel (Zapping HUD) | Previous Channel in Mini-Guide |
| **D-Pad Down (▼)** | Navigate down in Categories or Channels list | Previous Channel (Zapping HUD) | Next Channel in Mini-Guide |
| **D-Pad Left (◄)** | Switch focus from Channels ➔ Categories | Open Fullscreen Mini-Guide | *No action* (at left margin) |
| **D-Pad Right (►)** | Move from Categories ➔ Channels; from Channels ➔ **Fullscreen** | Show On-Screen Display (OSD) | Dismiss Mini-Guide back to Fullscreen |
| **SELECT / OK (Center)** | Tune selected channel; Double-press toggles **Fullscreen** | Single-press: Show OSD<br>Double-press: Exit to Split View | Tune channel, auto-dismiss Mini-Guide, and show OSD banner |
| **BACK (↩)** | Move focus left / clear search filter | Exit Fullscreen back to Split View | Dismiss Mini-Guide back to Fullscreen |
| **MENU (☰)** | Open Fullscreen Video | Toggle Fullscreen Mini-Guide | Close Mini-Guide |
| **PLAY / PAUSE (⏯)** | Toggle Play / Pause on active stream | Toggle Play / Pause on active stream | Toggle Play / Pause |
| **REWIND / FFWD (⏪ / ⏩)** | Page Up / Page Down (skip 10 channels) | Skip 10 channels (Quick Leap) | Page Up / Page Down in Mini-Guide |
| **0 – 9 (Aftermarket Only)** | Direct channel jump by number | Direct channel jump via HUD overlay | Direct channel jump by number |

---

## 2. Primary 10-Foot Living Room Navigation Patterns

With 800+ channels and a remote that has no number buttons, IPTv provides 6 intuitive, high-speed browsing patterns:

```mermaid
flowchart TD
  User["Living Room Viewer (Fire TV Remote)"]

  Browse["1. Split-Screen Browse Mode"]
  Mini["2. Translucent Mini-Guide (Left / Menu)"]
  Zap["3. Rapid Zapping HUD (Up / Down)"]
  Page["4. Quick Page Leap (Rewind / Fast-Forward)"]
  PlayPause["5. Play / Pause Media Transport (⏯)"]
  Search["6. Voice & Text Search (Alexa / Menu)"]

  User --> Browse
  User --> Mini
  User --> Zap
  User --> Page
  User --> PlayPause
  User --> Search
```

---

### Pattern 1: Split-Screen Browse Mode (Default Home)

Organized into three parallel columns designed for 10-foot legibility:
1. **Left Column — Categories Drawer (160px):**
   - Quick Action buttons: `🔍 Search` and `📂 Lists` (Playlist selector).
   - Category list: `All Channels`, `★ Favorites`, followed by alphabetical playlist categories.
2. **Center Column — Channel List (290px):**
   - Category title and total channel count.
   - Vertically virtualized channel cards showing channel number, logo, title, and genre badge.
3. **Right Column — Video Player Pane (Remaining Screen):**
   - Live 60fps video preview with title, live badge, and quality pill overlay.

#### Operating Rules in Split-Screen Mode (Symmetric 3-Column Navigation):
Navigation flows symmetrically across the three columns:
$$\textbf{Categories Drawer (Left)} \underset{\text{Left}}{\overset{\text{Right}}{\longleftrightarrow}} \textbf{Channel List (Center)} \underset{\text{Back}}{\overset{\text{Right}}{\longleftrightarrow}} \textbf{Fullscreen Video (Right)}$$

- **Moving between Columns:**
  - **Press 1 on D-pad Right (►) from Categories Drawer:** Shifts focus into the Channel List, landing directly on the active playing channel. A built-in 350ms arrival guard protects against accidental double-skips into fullscreen.
  - **Press 2 on D-pad Right (►) from Channel List:** Enters Fullscreen Playback.
  - **Press D-pad Left (◄) from Channel List:** Moves focus directly back to the **currently active category** in the Drawer (auto-scrolling to keep it centered). Focus *never* jumps to an arbitrary vertical scanline neighbor.
  - **Press BACK (↩) from Fullscreen:** Returns focus to the Channel List.
- **Tuning a Channel:**
  - Pressing **SELECT / OK** on a channel card immediately switches the video preview on the right.
- **Entering Fullscreen:**
  - Press **D-pad Right (►)** while focused on any channel card (press #2).
  - OR press **SELECT / OK twice** on the active channel card.
- **Adding to Favorites:**
  - **Long-press SELECT / OK** on any channel card to toggle its favorite status. A gold star (★) confirms the channel is saved to the cross-playlist Favorites category.

---

### Pattern 2: Fullscreen Translucent Mini-Guide (TiViMate-Style)

The primary way to browse other channels without leaving fullscreen playback:
- **Opening:** While watching fullscreen video, press **D-pad Left (◄)** or the remote **MENU (☰)** button.
- **Auto-Centering:** The 320px frosted drawer opens **already centered on your currently playing channel** at `viewPosition: 0.3` (30% from the top). You have full visibility of preceding channels above and upcoming channels below.
- **Tuning & Auto-Dismiss:**
  - Press **D-pad Up (▲)** or **Down (▼)** to navigate.
  - Press **SELECT / OK** on any channel:
    - Playback switches immediately.
    - The Mini-Guide **automatically dismisses**.
    - The top OSD metadata banner appears for 5 seconds to confirm the new channel name and resolution.
- **Dismissing without Switching:**
  - Press **D-pad Right (►)** or the remote **BACK (↩)** button.
  - Returns instantly to clean fullscreen video.

---

### Pattern 3: Rapid Debounced Zapping HUD (D-Pad Up / Down)

For traditional television channel flipping:
- Press **D-pad Up (▲)** or **Down (▼)** directly during fullscreen playback.
- An elegant floating HUD card appears at the top center:
  `▲▼ Zapping  Switching...  #42 HBO HD  [Movies]`
- **Rapid Cycling:** You can press Up or Down rapidly 5–10 times. The HUD updates instantaneously at 60fps without freezing or thrashing the video decoder.
- **Commit:**
  - When you settle on a channel for **750ms**, the player smoothly switches to the new stream.
  - Pressing **SELECT / OK** commits the channel switch immediately.
- **Circular Boundary Wrap:** Scrolling Up past Channel #1 seamlessly wraps to the last channel in the list; scrolling Down past the last channel wraps back to Channel #1.

---

### Pattern 4: Page Leaping via Media Keys (Rewind ⏪ / Fast-Forward ⏩)

For jumping across large channel lists without holding D-pad Down for 30 seconds, IPTv utilizes the dedicated hardware Rewind (`89`) and Fast-Forward (`90`) buttons on the Fire TV remote:
- **In Split-Screen Channel List:**
  - Pressing **Rewind (⏪)** skips **10 channels backward**.
  - Pressing **Fast-Forward (⏩)** skips **10 channels forward**.
  - Clamps automatically at the list boundaries (`index = 0` or `index = length - 1`) and uses native Fabric focus steering (`Commands.requestTVFocus`) so subsequent D-pad presses continue smoothly from the new item.
- **In Fullscreen Mini-Guide:**
  - Skips $\pm 10$ channels with smooth auto-scrolling to keep the newly selected item in view.
- **In Fullscreen Video Mode (Direct Zapping):**
  - Pressing Rewind or Fast-Forward brings up the Zapping HUD with an instant `⏪ Leap (-10)` or `⏩ Leap (+10)` badge.
  - Allows rapid 10-channel leaping across the channel lineup; commits automatically after 750ms debounce or immediately on **SELECT / OK**.

---

### Pattern 5: Hardware Play / Pause Media Transport (⏯)

The Fire TV remote's dedicated **Play / Pause (`⏯`)** button (Keycodes `85`, `126`, `127`) works universally across all modes:
- **Instant Non-Blocking HUD Feedback:**
  - Pressing `⏯` immediately shows a subtitle-safe transient HUD badge in the upper third (`top: 80, alignSelf: 'center'`): `⏸ Paused` or `▶ Playing`.
  - Automatically fades out after 1.5 seconds without blocking video content or subtitles.
- **Buffer Stall Watchdog Quarantine:**
  - Pausing intentionally suspends the 12-second stream watchdog, ensuring the app never misinterprets an intentional pause as a buffer stall or triggers false reconnection attempts.
- **Live-Edge Extended Drift Recovery:**
  - When pausing a live stream for longer than 30 seconds, resuming automatically reloads the broadcast stream to re-sync with the live edge, preventing buffer starvation and stale segment playback.

---

### Pattern 6: Voice & Text Channel Search (`🔍 Search`)

- **Opening:** Select `🔍 Search` in the Drawer or in the Channel List header.
- **Voice Input:** Press and hold the **Alexa Mic button** on your Fire TV remote to speak channel names (e.g. *"Sports"*, *"News"*, *"Discovery"*).
- **On-Screen Keyboard:** Type with the D-pad; search results filter instantly as you type.
- **Exiting:** Press **BACK** or select `Apply` to browse the filtered results. Selecting an active filter pill (`Filter: "news" ✕`) clears the filter.

---

## 3. Hardware Back Button Layering Hierarchy

The Android hardware **BACK (↩)** button operates on an absolute priority stack. Pressing Back will *always* dismiss the topmost transient layer before navigating deeper:

```mermaid
flowchart TD
  BackPress["User presses BACK (↩) button"]
  CheckMini{"Is Mini-Guide open?"}
  CheckZap{"Is Zapping HUD active?"}
  CheckModal{"Is a Modal open (Search/Playlist/Tracks)?"}
  CheckFull{"Is Video in Fullscreen?"}
  ExitApp["System Exit / Double-Back prompt"]

  BackPress --> CheckMini
  CheckMini -- Yes --> CloseMini["Dismiss Mini-Guide, keep playing fullscreen"]
  CheckMini -- No --> CheckZap
  CheckZap -- Yes --> CancelZap["Cancel zapping HUD, keep current channel"]
  CheckZap -- No --> CheckModal
  CheckModal -- Yes --> CloseModal["Close Modal, return focus to calling view"]
  CheckModal -- No --> CheckFull
  CheckFull -- Yes --> ExitFull["Exit Fullscreen, return to Split-Screen browse"]
  CheckFull -- No --> ExitApp
```

---

## 4. Passive Secondary Fallback: Numeric Keypad (0–9)

> [!NOTE]
> This feature is active for users with full-sized Smart TV remotes (Sony Bravia, TCL, Philips), USB keyboards, or aftermarket remotes that include physical digit keys:

1. Press channel digits directly (e.g., press `1`, then `4`, then `2`).
2. An overlay badge appears in the top-right corner: `[ Ch 142 ]`.
3. Within **1.5 seconds** (or upon pressing **SELECT / OK**), the player tunes directly to channel #142.
4. Pressing **BACK (↩)** while digits are visible cancels the number entry without switching channels.

---

## 5. Upcoming Roadmap: On-Screen Virtual Numeric Dialer

For standard remote users who desire direct numeric jumps without a physical keypad:
- A planned future release will add a selectable `[# Jump]` pill in the Fullscreen OSD that summons a 10-foot virtual D-pad number grid (0–9) directly on screen.

---
*Maintained under sole ownership of the Technical Supervisor & Principal Architect.*

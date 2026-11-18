# IPTv — 10-Foot D-Pad Remote Navigation User Manual

Welcome to the **IPTv** remote control reference manual. This guide explains how to navigate and control the application using a standard Amazon Fire TV Stick remote, Android TV remote, or physical keyboard.

```
       ┌────────────────────────┐
       │     IPTv Remote Map    │
       │                        │
       │       ┌─────────┐      │
       │       │    ▲    │      │
       │   ┌───┼─────────┼───┐  │
       │   │ ◄ │  SELECT │ ► │  │
       │   └───┼─────────┼───┘  │
       │       │    ▼    │      │
       │       └─────────┘      │
       │                        │
       │   [BACK]       [MENU]  │
       │   [REW] [PLAY] [FFWD]  │
       │   [ 1 ] [ 2 ]  [ 3 ]   │
       │   [ 4 ] [ 5 ]  [ 6 ]   │
       │   [ 7 ] [ 8 ]  [ 9 ]   │
       │         [ 0 ]          │
       └────────────────────────┘
```

---

## 1. Quick Remote Key Reference

| Remote Button | Split-Screen Browse Mode | Fullscreen Playback Mode | Mini-Guide Overlay Active |
|---|---|---|---|
| **D-Pad Up (▲)** | Navigate up in Categories or Channels list | Next Channel (Zapping HUD) | Previous Channel in Mini-Guide |
| **D-Pad Down (▼)** | Navigate down in Categories or Channels list | Previous Channel (Zapping HUD) | Next Channel in Mini-Guide |
| **D-Pad Left (◄)** | Switch focus from Channels ➔ Categories | Open Fullscreen Mini-Guide | *No action* (already at left edge) |
| **D-Pad Right (►)** | Switch focus from Categories ➔ Channels; from Channels ➔ **Fullscreen** | Show On-Screen Display (OSD) | Dismiss Mini-Guide back to Fullscreen |
| **SELECT / OK (Center)** | Tune selected channel; Double-press toggles **Fullscreen** | Single-press: Show OSD<br>Double-press: Exit to Split View | Tune channel, auto-dismiss Mini-Guide, and show OSD banner |
| **BACK (↩)** | Move focus left / exit search filter | Exit Fullscreen back to Split View | Dismiss Mini-Guide back to Fullscreen |
| **MENU (☰)** | Open Fullscreen Video | Toggle Fullscreen Mini-Guide | Close Mini-Guide |
| **PLAY / PAUSE (⏯)** | Toggle Play / Pause on active stream | Toggle Play / Pause on active stream | Toggle Play / Pause |
| **0 – 9 (Numeric Keys)** | Direct channel jump by number | Direct channel jump via HUD overlay | Direct channel jump by number |

---

## 2. Navigation Modes & User Flows

```mermaid
stateDiagram-v2
  [*] --> SplitScreenBrowse

  state SplitScreenBrowse {
    Drawer: Categories Drawer (Left)
    Channels: Channel List (Center)
    Player: Video Preview (Right)
    Drawer --> Channels: D-pad Right
    Channels --> Drawer: D-pad Left (Active Category Anchored)
  }

  SplitScreenBrowse --> FullscreenPlayback: D-pad Right from Channels OR Double-OK
  FullscreenPlayback --> SplitScreenBrowse: BACK Button OR Double-OK

  state FullscreenPlayback {
    VideoPlaying: Fullscreen 60fps Video
    OSDOverlay: 5-Second OSD Control Pill Bar
    MiniGuideOverlay: Translucent 320px Mini-Guide
    ZappingHUD: 750ms Debounced Zapping Banner

    VideoPlaying --> OSDOverlay: D-pad Right OR Single OK
    VideoPlaying --> MiniGuideOverlay: D-pad Left OR Menu Button
    VideoPlaying --> ZappingHUD: D-pad Up / Down
    MiniGuideOverlay --> VideoPlaying: BACK Button OR D-pad Right OR Select Channel
  }
```

---

### Mode A: Split-Screen Browse Mode (Default Home)

In Split-Screen mode, the screen is organized into three parallel columns:
1. **Left Column — Categories Drawer (160px):**
   - Quick Action buttons at top: `🔍 Search` and `📂 Lists` (Playlist selector).
   - Category list: `All Channels`, `★ Favorites`, followed by alphabetical playlist categories.
2. **Center Column — Channel List (290px):**
   - Header displaying category title and total channel count.
   - Vertically virtualized channel cards showing channel number, logo, title, and genre badge.
3. **Right Column — Video Player Pane (Remaining Screen):**
   - Displays live 60fps video with title, live badge, and quality pill overlay.

#### Operating Rules in Split-Screen Mode:
- **Moving between Columns:**
  - When in Categories Drawer, pressing **D-pad Right (►)** shifts focus to the Channel List, landing on the active playing channel.
  - When in Channel List, pressing **D-pad Left (◄)** moves focus directly to the **currently active category** in the Drawer (auto-scrolling to keep it centered). Focus *never* jumps to an arbitrary vertical scanline neighbor.
- **Tuning a Channel:**
  - Pressing **SELECT / OK** on a channel card immediately switches the video preview on the right.
- **Entering Fullscreen:**
  - Press **D-pad Right (►)** while focused on any channel card.
  - OR press **SELECT / OK twice** on the active channel.
- **Adding to Favorites:**
  - **Long-press SELECT / OK** (or press star/favorite button) on any channel card to toggle its favorite status. A gold star (★) confirms the channel is saved to the cross-playlist Favorites category.

---

### Mode B: Fullscreen Playback Mode

In Fullscreen mode, the live video expands across the entire 100% display area.

#### Operating Rules in Fullscreen Mode:
- **Summoning the On-Screen Display (OSD):**
  - Press **D-pad Right (►)** or **SELECT / OK** once.
  - The OSD appears showing the top live status bar and bottom interactive control pills:
    - `[☰ Channels]` — Exits fullscreen back to Split-Screen view.
    - `[⚙ Quality]` — Opens stream resolution modal (`Auto`, `1080p`, `720p`, etc.).
    - `[🔊 Audio]` — Opens audio stream track selector.
    - `[💬 Subs]` — Opens subtitle track selector.
  - The OSD automatically fades after **5 seconds** of inactivity.
- **Exiting Fullscreen:**
  - Press the remote **BACK (↩)** button once.
  - OR double-press **SELECT / OK**.
  - Focus returns cleanly to the Channel List.

---

### Mode C: Fullscreen Translucent Mini-Guide

The Mini-Guide allows you to browse all channels in the current category without leaving fullscreen playback. The live video continues decoding at 60fps in the background behind a frosted glass overlay.

#### Operating Rules in Mini-Guide Mode:
- **Opening the Mini-Guide:**
  - While watching fullscreen video, press **D-pad Left (◄)** or the remote **MENU (☰)** button.
  - The 320px drawer slides in from the left.
- **Active Channel Auto-Centering:**
  - The Mini-Guide opens **already centered on your currently playing channel** with a highlighted cyan focus border and green live dot. Preceding channels are visible above, and subsequent channels are visible below.
- **Browsing & Switching:**
  - Press **D-pad Up (▲)** or **Down (▼)** to navigate channel cards.
  - Press **SELECT / OK** on any channel:
    - The stream immediately switches to the new channel.
    - The Mini-Guide **automatically dismisses**.
    - The top OSD metadata banner briefly appears for 5 seconds to confirm the new channel name and resolution.
- **Dismissing without Switching:**
  - Press **D-pad Right (►)** or the remote **BACK (↩)** button.
  - The Mini-Guide closes instantly, returning to clean fullscreen video.

---

### Mode D: Debounced Zapping HUD (Rapid Channel Flipping)

For traditional television channel zapping, use D-pad Up and Down directly in fullscreen.

#### Operating Rules for Zapping:
- While watching fullscreen video, press **D-pad Up (▲)** or **Down (▼)**.
- An elegant floating HUD card appears at the top center:
  `▲▼ Zapping  Switching...  #42 HBO HD  [Movies]`
- **Rapid Cycling:** You can press Up or Down rapidly 5–10 times. The HUD updates instantaneously at 60fps without freezing or stuttering the video decoder.
- **Commit:**
  - When you settle on a channel for **750ms**, the player smoothly switches to the new stream.
  - Pressing **SELECT / OK** commits the channel switch immediately.
- **Circular Boundary Wrap:** Scrolling Up past Channel #1 seamlessly wraps to the last channel in the list; scrolling Down past the last channel wraps back to Channel #1.

---

### Mode E: Direct Numeric Channel Navigation (0 – 9)

If your remote or TV app includes a numeric keypad (0–9):
1. Press channel digits directly (e.g., press `1`, then `4`, then `2`).
2. An overlay badge appears in the top-right corner: `[ Ch 142 ]`.
3. Within **1.5 seconds** (or upon pressing **SELECT / OK**), the player tunes directly to channel #142.
4. Pressing **BACK (↩)** while digits are visible cancels the number entry without switching channels.

---

## 3. Hardware Back Button Layering Hierarchy

The Android hardware **BACK** button operates on an absolute priority stack. Pressing Back will *always* dismiss the topmost transient layer before navigating deeper:

```mermaid
flowchart TD
  BackPress["User presses BACK (↩) button"]
  CheckNum{"Is numeric input [Ch X] active?"}
  CheckZap{"Is Zapping HUD active?"}
  CheckMini{"Is Mini-Guide open?"}
  CheckModal{"Is a Modal open (Search/Playlist/Tracks)?"}
  CheckFull{"Is Video in Fullscreen?"}
  ExitApp["System Exit / Double-Back prompt"]

  BackPress --> CheckNum
  CheckNum -- Yes --> CancelNum["Cancel numeric digits"]
  CheckNum -- No --> CheckZap
  CheckZap -- Yes --> CancelZap["Cancel zapping HUD, keep current channel"]
  CheckZap -- No --> CheckMini
  CheckMini -- Yes --> CloseMini["Dismiss Mini-Guide, keep playing fullscreen"]
  CheckMini -- No --> CheckModal
  CheckModal -- Yes --> CloseModal["Close Modal, return focus to calling view"]
  CheckModal -- No --> CheckFull
  CheckFull -- Yes --> ExitFull["Exit Fullscreen, return to Split-Screen browse"]
  CheckFull -- No --> ExitApp
```

---

## 4. Modal Dialogs & Text Input

### 1. Channel Search Modal (`🔍 Search`)
- **Opening:** Press `🔍 Search` in the Drawer or press `🔍` in the Channel List header.
- **Typing:** Uses the native Fire TV / Android TV on-screen keyboard. Voice search via the remote Alexa/Mic button is fully supported.
- **Results:** Real-time channel filtering activates as you type.
- **Exiting:** Press **BACK** or select `Apply` to return to the filtered channel list. Selecting an active filter pill (`Filter: "sports" ✕`) clears the search query.

### 2. Playlist Selector Modal (`📂 Lists`)
- **Opening:** Press `📂 Lists` in the Categories Drawer.
- **Navigation:** Browse existing playlists, switch active playlists, or select `+ Add Custom Playlist` / `+ Add iptv-org Preset`.
- **Dismissing:** Press **BACK** or select `✕ Close`.

### 3. Track Selector Modals (`⚙ Quality`, `🔊 Audio`, `💬 Subs`)
- **Opening:** Accessible via the OSD control pills in fullscreen playback.
- **Selection:** Use D-pad Up/Down to choose audio language, subtitle language, or video resolution profile. Press **SELECT / OK** to activate.
- **Dismissing:** Press **BACK** to close the modal and resume video playback.

---

## 5. Troubleshooting & Living Room Tips

| Issue | Remote Action to Resolve |
|---|---|
| **Stream drops or buffers** | The app automatically reconnects up to 3 times (`⚠️ Reconnecting stream...`). If offline, an error card appears: press **SELECT** on `[Retry]` or press **D-pad Right** to select `[Next Channel]`. |
| **Lost focus on screen** | Press the **BACK** button once to dismiss any stray overlay, or press **D-pad Center (OK)** to summon the OSD and restore focus anchors. |
| **Accidental fullscreen exit** | Press **D-pad Right (►)** from the Channel List or double-press **SELECT / OK** on the active channel to return immediately to fullscreen. |
| **Audio out of sync after pause** | Press remote **PLAY / PAUSE (⏯)** twice to allow the stream buffer to catch up to the live edge. |

---
*Maintained under sole ownership of the Technical Supervisor & Principal Architect.*

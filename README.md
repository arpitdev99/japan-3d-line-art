# SEN — Interactive 3D Japan Line-Art Journey

*Sen* (線) means **"line"** in Japanese. This project is an interactive 3D journey across **5 iconic places in Japan**, drawn entirely with moving glowing lines and paired with relaxing Japanese-style music — running smoothly right in your web browser with zero downloads, zero external libraries, and zero build steps.

![SEN — Interactive 3D Japan Line-Art Journey](./og-preview.jpg)

---

## The 5 Places You Visit

| Scene | Place in Japan | What You See in 3D |
| :---: | --- | --- |
| **1** | **Mount Fuji at Dawn** *(Seijaku — Stillness)* | Emerald-lit Mount Fuji at sunrise with a rising amber sun, ocean waves, a small wooden boat, hillside pagoda, stone lanterns, cliff pine tree, flying birds, and a lakeside shrine gate |
| **2** | **Kyoto's Red Shrine Gates** *(En — Connection)* | Walking through a winding tunnel of glowing red Fushimi Inari shrine gates, stone lanterns, a bright full moon behind the gate, and a tall bamboo forest |
| **3** | **Rainy Night in Kyoto** *(Amaoto — Sound of Rain)* | A 5-story traditional Kyoto temple tower (Yasaka Pagoda) in falling silver rain, warm swaying paper lanterns, and expanding ripples on a koi pond |
| **4** | **Castle & Paper Cranes** *(Tsuru — Crane)* | Historic Hirosaki Castle on angled stone walls, a red wooden drum bridge, cherry blossom branches, drifting petals, and folded origami cranes gliding through the night sky |
| **5** | **Tokyo Tower & Bullet Train** *(Kintsugi — Golden Repair)* | Clean silhouette Tokyo skyline with Tokyo Tower, a speeding bullet train curving past, Rainbow Bridge, distant Mount Fuji, and glowing golden seams across the sky |

---

## All Features at a Glance

### 1. Automatic 3D Cinema & Free Exploration
- **One-Click Fullscreen Movie (`Play Fullscreen Story`):** Starts an automatic 3D camera tour with sound in fullscreen, smoothly moving across all 5 scenes.
- **Smooth Guided Camera (`Auto-Look`):** Each scene features a continuous 16-second 3D camera path highlighting landmarks from close-up angles to wide aerial views.
- **Explore Freely Anytime:** Drag with your mouse or finger to look around in 3D, scroll or pinch to zoom in and out, or use `WASD` keys to fly through the scene yourself.
- **One-Click Camera Reset (`Reset View` / `R`):** Smoothly glides back to the guided 3D camera path whenever you want.
- **Red Thread Transitions:** Switching scenes draws a smooth glowing crimson thread connecting one place to the next.

### 2. Draw Your Own Glowing 3D Ink
- **Draw Directly in 3D Space (`Draw 3D`):** Switch to drawing mode (or hold `Shift + Drag` / right-click drag) to paint glowing brush strokes anchored right inside the 3D world — move the camera afterward and see your lines from any angle.
- **Interactive Touch & Pointer Ripples:** Moving and clicking across the scene creates subtle reactive visual ripples.
- **Clear Anytime (`Clear Ink`):** Remove all drawn strokes with one click.

### 3. Three Live Color & Art Themes
Switch visual styles anytime with the panel buttons, the fullscreen pill bar, or the `T` key:
- **Sumi Ink:** Rich, calm night-and-dawn color palettes tailored uniquely for each of the 5 Japanese scenes.
- **Blueprint:** Crisp architectural cyan wireframe look across every landmark.
- **Kintsugi Gold:** Deep obsidian background with glowing molten-gold and warm cream linework.

### 4. Built-In Live Japanese Music & Soundscape (Zero Audio Files)
- **Live Browser Sound Synthesis:** Generated in real time using the browser's Web Audio API — nothing extra to load or download.
- **Unique Musical Scale per Place:** Plays soft pentatonic Japanese *koto* plucks, harmonic chimes, ambient wind, and gentle Kyoto rain sounds tuned to 5 distinct traditional scales.
- **Reactive Audio:** Drawing lines and switching chapters triggers gentle musical notes synchronized to the active scene.
- **Instant Mute Control:** Toggle audio anytime from the side panel or fullscreen floating bar.

### 5. Clean Story Reading & Distraction-Free Fullscreen
- **Non-Overlapping Side Panel:** Keeps the 3D artwork completely unobstructed while showing each chapter's kanji, red seal stamp (*hanko*), short poetic story lines, and quick navigation.
- **Quick Chapter Bar & Progress Track:** Jump directly to **Fuji**, **Torii**, **Kyoto**, **Cranes**, or **Tokyo**, or step forward/back with arrows.
- **Hide Side Panel / Zen Mode (`Z`):** Collapse the side menu to view only the pure 3D canvas.
- **Smart Fullscreen Bar (`F`):** An auto-hiding floating pill bar lets you play/pause, switch chapters, change themes, mute/unmute, or exit without cluttering the screen.

### 6. Mobile-Friendly, Accessible & Ultra-Fast
- **Works on Desktop & Touchscreens:** Supports pointer drag, touch swipe, and two-finger pinch zoom.
- **Full Keyboard Control & Screen Reader Support:** Keyboard shortcuts for every action plus live chapter announcements (`aria-live`).
- **Reduced Motion Aware:** Respects your device's reduced-motion accessibility setting while letting you opt into motion when pressing play.
- **Ultra-Lightweight Static Bundle (~610 KB total):** Pure vanilla HTML, CSS, and JavaScript ES modules — loads near-instantly on Vercel with no server or build step required.

---

## Simple Controls

| Action | Mouse / Touch / Keys |
| --- | --- |
| **Play / Pause Auto Movie** | `Space` or `P` |
| **Switch Between Scenes** | `←` / `→` or `1`–`5` (`Home` / `End`) |
| **Look Around in 3D** | Click & drag (or swipe) |
| **Zoom In / Out** | Mouse wheel or two-finger pinch |
| **Fly Around Freely** | `W` `A` `S` `D` (plus `Q` / `E` / `C` or `↑` / `↓`) |
| **Draw Glowing 3D Lines** | Turn on **Draw 3D**, or hold `Shift + Drag` / right-drag |
| **Change Color Style** | `T` |
| **Toggle Fullscreen** | `F` (`Esc` to exit) |
| **Hide / Show Side Menu** | `Z` |
| **Reset Camera View** | `R` |

---

## How to Publish on Vercel

### Option 1 — Link Your GitHub Repo (Easiest)

1. Upload the files in this folder to a new GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import that repository.
3. Use these settings:
   - **Framework Preset:** `Other`
   - **Build Command:** *(leave empty)*
   - **Output Directory:** `.`
4. Click **Deploy** — your live link will be ready in seconds.

### Option 2 — Deploy Using Vercel CLI

```bash
npx vercel --prod
```

---

## Project Files

```text
.
├── index.html          # Main web page & social share preview tags
├── styles.css          # Layout, typography & color themes
├── og-preview.jpg      # Preview image shown when shared on X / LinkedIn / WhatsApp
├── vercel.json         # Clean URLs & caching settings for Vercel
├── LICENSE             # MIT License (free to fork, improve & share)
└── js/
    ├── app.js          # App logic, 3D camera movement & controls
    ├── audio.js        # Built-in relaxing koto music & rain sound generator
    ├── lineEngine.js   # Custom 3D line projection & drawing engine
    ├── scenesEarly.js  # Scenes 1–3 (Mount Fuji, Red Shrine Gates, Rainy Kyoto)
    ├── scenesLate.js   # Scenes 4–5 (Castle & Paper Cranes, Tokyo Tower)
    └── storyData.js    # Scene titles, stories & color palettes
```

---

## License & Remixing

Shared as a completed open-source project under the [MIT License](./LICENSE). This repository will not receive ongoing updates, so anyone is warmly welcome to fork it, add new scenes, improve the visuals or music, and build their own version.


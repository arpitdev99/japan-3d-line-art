# SEN — Interactive 3D Japan Line-Art Journey

*Sen* (線) means **"line"** in Japanese. This project is an interactive 3D journey across **5 iconic places in Japan**, drawn entirely with moving glowing lines and paired with relaxing Japanese-style music — running smoothly right in your web browser with zero downloads, zero external libraries, and zero build steps.

![SEN — Interactive 3D Japan Line-Art Journey](./og-preview.jpg)

---

## Visual Gallery

### All 5 Animated Scenes

| 1. Mount Fuji at Dawn | 2. Kyoto's Red Shrine Gates |
| :---: | :---: |
| ![Mount Fuji at Dawn](./previews/scene-01-mount-fuji.jpg) | ![Kyoto's Red Shrine Gates](./previews/scene-02-red-shrine-gates.jpg) |
| **3. Rainy Night in Kyoto** | **4. Castle & Paper Cranes** |
| ![Rainy Night in Kyoto](./previews/scene-03-rainy-kyoto.jpg) | ![Castle & Paper Cranes](./previews/scene-04-castle-cranes.jpg) |
| **5. Tokyo Tower & Bullet Train** | **Interactive Story Panel & Controls** |
| ![Tokyo Tower & Bullet Train](./previews/scene-05-tokyo-tower.jpg) | ![Interactive UI Showcase](./previews/ui-showcase.jpg) |

### Extra Visual Themes

| Architectural Blueprint Theme | Kintsugi Gold Theme |
| :---: | :---: |
| ![Blueprint Theme](./previews/theme-blueprint.jpg) | ![Kintsugi Gold Theme](./previews/theme-gold.jpg) |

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
- **Zero Dependencies & Zero Build Step:** Pure vanilla HTML, CSS, and JavaScript ES modules — runs immediately without `npm install`.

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

## How to Run Locally

You do **not** need `npm install` or any build tool. Because the app uses modern JavaScript ES modules (`<script type="module">`), open it through a tiny local web server rather than double-clicking `index.html`.

### Step 1 — Download or Clone the Repository

```bash
git clone <your-repo-url>
cd sen-japan-3d-journey
```
*(Or click **Code → Download ZIP** on GitHub and unzip the folder.)*

### Step 2 — Start Any Simple Local Server

Pick whichever tool you already have installed:

- **Option A — Python (Mac / Linux / Windows):**
  ```bash
  python -m http.server 8080
  ```
- **Option B — Node.js:**
  ```bash
  npx serve .
  ```
- **Option C — VS Code (No Terminal):**
  Open the folder in VS Code, install the **Live Server** extension, and click **Go Live** at the bottom right.

### Step 3 — Open in Your Browser

Visit **`http://localhost:8080`** (or the local URL printed in your terminal) in Chrome, Edge, Firefox, or Safari.

---

## Project Files

```text
.
├── index.html          # Main web page & social share preview tags
├── styles.css          # Layout, typography & color themes
├── og-preview.jpg      # Preview image shown when shared on social media
├── vercel.json         # Optional static hosting config (headers & clean URLs)
├── LICENSE             # MIT License (free to fork, improve & share)
├── previews/           # 8 demo gallery images for this README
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

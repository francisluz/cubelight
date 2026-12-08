# BlockManual — Vanilla Minecraft Building System

Interactive, LEGO-style step-by-step building manuals for **Vanilla Minecraft (Java & Bedrock 1.20 / 1.21+)** with real-time 3D voxel inspection, Y-layer slicing, 2D block-by-block coordinate blueprints, survival stack calculators, and JSON blueprint import/export.

Repository: [`francisluz/minecraft_builder`](https://github.com/francisluz/minecraft_builder)

## Features

- **Multi-Project Building System Library**: Switch seamlessly between built-in projects or create/import your own Vanilla JSON blueprints, with independent per-project progress saved locally.
- **Interactive 3D Voxel Manual (`Three.js`)**:
  - Clickable LEGO-style progress bar (`←` / `→` keys to flip steps).
  - Full-screen 3D build mode (`F` / `Esc`) with collapsible **Phases & Steps** overlay and **Step Parts & Notes** drawer.
  - Unlocked upward & interior camera navigation (orbit, right-drag pan, `WASD` horizontal fly, `Q` / `E` descend/ascend, and `Inside` camera preset).
  - Y-Layer height slicer, `Focus New` / `Full Color` / `Step Only` visibility modes, and click-to-inspect block coordinates (`X`, `Y`, `Z`, and `minecraft:*` ID).
- **2D Block-by-Block Blueprints**: Slide through any Y layer, click individual cells as you place blocks in-game, and customize the Rainbow Rose Window stained-glass rings live in 3D.
- **Vanilla Material Calculator**: Exact block & stack (`×64`) counts computed directly from the 3D voxel model, remaining-steps filter, survival crafting tips, and one-click **Copy Shopping List**.
- **Family Co-op Mode**: Toggle **Co-op Jobs** to highlight kid-friendly building roles and symmetry tips on every step.

## Built-In Vanilla Projects

| # | Project | Difficulty | Footprint (`W × D × H`) | Steps |
| --- | --- | --- | --- | --- |
| **01** | **Rainbow & Candy Cathedral** | Masterpiece | `37 × 55 × 54` | 12 steps (2 phases) |
| **02** | **Cherry Blossom Treehouse** | Starter | `19 × 19 × 17` | 6 steps (2 phases) |
| **03** | **Coral Bay Lighthouse & Cottage** | Intermediate | `23 × 25 × 29` | 8 steps (2 phases) |
| **04** | **Concrete Deck & Japanese Garden** | Intermediate | `27 × 27 × 11` | 8 steps (2 phases) |
| **05** | **Flagship LEGO Store & Giant Bricks** | Intermediate | `25 × 25 × 16` | 8 steps (2 phases) |
| **06** | **Celestial Sky Observatory & Orrery** | Masterpiece | `35 × 35 × 46` | 12 steps (2 phases) |
| **07** | **Modern Resort City** | Masterpiece | `79 × 70 × 56` | 16 steps (2 phases) |

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Production Build & Type Check

```bash
npm run lint
npm run build
```

## Authoring & Sharing Custom JSON Blueprints

From the **Projects** tab, click **New Project** to start from a Vanilla template or **Export JSON** on any project to inspect the blueprint format:

```json
{
  "id": "my-custom-build",
  "title": "Meadow Tea Gazebo",
  "tagline": "Custom Vanilla Minecraft blueprint.",
  "difficulty": "Starter",
  "estimatedTime": "30 min",
  "steps": [
    {
      "id": 1,
      "phase": 1,
      "stageNumber": 1,
      "shortLabel": "Foundation",
      "title": "Lay the Quartz Platform",
      "subtitle": "Clear a flat plot and set the base.",
      "kidJob": "Fill the pastel floor pattern.",
      "symmetryTip": "Start from center X = 0, Z = 0.",
      "instructions": [
        { "title": "Base platform", "detail": "Place Smooth Quartz rim.", "coords": "X -4..+4, Z -4..+4, Y 1" }
      ]
    }
  ],
  "voxels": [
    { "x": 0, "y": 1, "z": 0, "blockId": "smooth_quartz", "stepId": 1, "label": "Center Block" }
  ]
}
```

Use **Import JSON** in the **Projects** tab to load any `.json` blueprint directly into the 3D manual, 2D slicer, and material calculator.

## Publishing to GitHub (`francisluz/minecraft_builder`)

After exporting/downloading this project locally, push it to your GitHub repository:

```bash
git init
git branch -M main
git add .
git commit -m "Initial commit: BlockManual Vanilla Minecraft Building System"
git remote add origin https://github.com/francisluz/minecraft_builder.git
git push -u origin main
```

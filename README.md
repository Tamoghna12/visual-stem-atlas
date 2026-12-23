# From Tape to Shape — Central Dogma 3D

An interactive 3D biology chapter visualizing the **Central Dogma of Molecular Biology** (`DNA → RNA → Protein`) as a sunlit, tactile mechanical desk diorama.

Inspired by editorial scrollytelling and physical-instrument explainers, the entire molecular pipeline is unified through one desk-scale instrument: a **Brass DNA Vault Reel, Perforated mRNA Tape-Reader, and Mechanical Ribosome Shuttle** resting on a sunlit marble desk.

---

## Playlists & Interactive Sheets

The chapter is organized into **4 topic playlists** containing **6 interactive sheets**. Every sheet follows a consistent 3-act loop: **Teach** (guided animated micro-tour) → **Your Turn** (hands-on 3D manipulation) → **Check** (quick conceptual verification).

| Playlist | Sheet | Title | Core Concept & Interactive Beat |
| :--- | :---: | :--- | :--- |
| **01 · The Archive** | 1 | **The Master Blueprint** | Unzip the DNA double helix and pair complementary bases (`A–T`, `C–G`) |
| **02 · The Transcript** | 2 | **Opening the Vault** | Transcribe DNA into a single-stranded mRNA tape, swapping `T` for `U` |
| **02 · The Transcript** | 3 | **Cutting the Tape** | Snip out non-coding introns and splice exons into mature mRNA |
| **03 · The Code & Factory** | 4 | **Reading in Threes** | Group the mRNA tape into 3-letter codons and locate the `AUG` start signal |
| **03 · The Code & Factory** | 5 | **The Ribosome Shuttle** | Feed mRNA through the brass ribosome and match tRNA carriers to snap amino-acid beads |
| **04 · Shape & Typos** | 6 | **Shape Is the Job** | Fold the polypeptide chain into a 3D enzyme, then introduce a point mutation and watch it misfold |

---

## Repository Structure

```text
.
├── docs/
│   └── SPEC.md                  # Full visual, animation, storytelling & technical specification
├── index.html                   # App shell, fonts (Fraunces + Courier Prime), splash & HUD markup
├── package.json
├── tsconfig.json
└── src/
    ├── main.ts                  # Application entry point & lifecycle
    ├── style.css                # Editorial cream-paper & glass-key HUD styling
    ├── data/
    │   └── biology.ts           # DNA/RNA color tokens, base-pairing rules & codon dictionary
    ├── core/
    │   ├── audio.ts             # 100% procedural Web Audio API sound synthesizer (zero audio assets)
    │   ├── cameraRig.ts         # Bounding-box camera distance solver + quintic easing + mouse sway
    │   └── runner.ts            # Async sheet director (pausable waits, beat scheduling, cancellation)
    ├── scene/
    │   ├── deskDiorama.ts       # Sunlit marble desk, sage wainscot wall, dappled gobo shadows, props
    │   ├── brassMachine.ts      # DNA vault reel, perforated tape slot, brass ribosome shuttle & 4 keys
    │   └── molecules.ts         # 3D Double Helix, mRNA Tape, Splicing Introns, tRNA & Folding Protein
    ├── ui/
    │   └── hud.ts               # Perforated ticker tape, playlist drawer, choice pills & pins
    └── playlists/
        ├── types.ts             # Playlist, Sheet & DirectorContext interfaces
        └── index.ts             # All 4 playlists & 6 choreographed interactive sheets
```

---

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Keyboard Shortcuts
- `Space` — Pause / Resume the active sheet
- `L` — Toggle **Sheets in the Box** (Playlists drawer)
- `M` — Toggle procedural Web Audio sound
- `A` / `T` / `U` / `C` / `G` — Press the physical base keys during interactive turns
- `Enter` — Advance to the next sheet

---

## Specification

See [docs/SPEC.md](docs/SPEC.md) for the complete visual style guide, lighting/material system, camera choreography math, animation timing curves, and pedagogical design spec.

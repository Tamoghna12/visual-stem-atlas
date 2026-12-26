# Technical & Creative Specification — *From Tape to Shape*

> [!NOTE]
> **Supersession Notice (2026-12-26):** This is a historical `v0` single-chapter creative specification preserved for reference. Its "Sunlit Tactile Workshop" desk art direction and standalone diorama framing are superseded by **BLOCKER-01 (Option A)** (live **Frosted Clinical Daylight / Lab-Paper** design system) and the modular 27-chapter plugin architecture in [`.planning/PROJECT.md`](../.planning/PROJECT.md). The `CameraRig` binary-search framing solver and zero-asset procedural Web Audio API invariants remain active.

**Topic:** The Central Dogma of Molecular Biology (`DNA → RNA → Protein`)  
**Format:** Interactive 3D Web Chapter (Zero-Scroll, Directed-Shot Diorama)  
**Stack:** Vite · TypeScript · Three.js · Procedural Web Audio API

---

## 1. Visual Style & Art Direction ("Sunlit Tactile Workshop")

### 1.1 Unifying Physical Metaphor
Rather than floating neon molecules in a black void, the Central Dogma is staged on a **warm, sunlit mid-century study desk** as a single physical instrument:
1. **Left — The DNA Vault Reel (Nucleus):** A turned-brass archival spool holding the permanent double-stranded DNA blueprint.
2. **Center — The Transcription Platen & mRNA Perforated Tape:** A matte-black enamel and brushed-chrome deck with four glossy candy-colored base keys (`A`, `T/U`, `C`, `G`). Reading the vault feeds a cream/colored mRNA tape rightward across the deck.
3. **Right — The Ribosome Shuttle (Cytoplasm):** A mechanical brass-and-chrome bridge that reads the mRNA tape three letters at a time, receives matching tRNA shuttles, and extrudes a string of translucent pastel amino-acid beads that fold into a 3D protein hovering above the bench.

### 1.2 Environment & Lighting
- **Desk Surface:** Procedural warm white Carrara marble canvas texture with subtle grey veining and dappled afternoon tree-leaf shadow gobos projected across the surface.
- **Backdrop:** Sage-green beaded wainscot paneling (`#7f9484` base with vertical grooves) lit by warm angled window light (`#fff1d6`) and diagonal mullion shadows.
- **Desk Props:** Ceramic coffee cup on a saucer (far left), cream stationery box labeled *"CENTRAL DOGMA · 6 Sheets"* (far right).
- **Tone Mapping:** `ACESFilmicToneMapping` with warm hemisphere fill + soft directional sun key light casting clean PCF shadows.

### 1.3 Color Tokens
| Role | Hex | Usage |
| :--- | :--- | :--- |
| **Adenine (`A`)** | `#FFB52E` | Warm amber keycap, base block, codon chip |
| **Thymine (`T`)** | `#FF5A4A` | Coral red-orange DNA keycap & base block |
| **Uracil (`U`)** | `#FF8533` | Vivid tangerine RNA replacement for Thymine |
| **Cytosine (`C`)** | `#20D3BD` | Bright turquoise keycap & base block |
| **Guanine (`G`)** | `#9B6BFF` | Vivid lavender keycap & base block |
| **Paper Cream** | `#FFFDF6` → `#F4ECDC` | Ticker tape, playlist drawer, choice pills |
| **Espresso Ink** | `#231D18` | Primary typography, machine enamel |
| **Crimson Ribbon** | `#B3262C` | Section headers, blinking caret, pause key, mutation highlights |
| **Protein Pastels** | `#F4A836`, `#6FD0E6`, `#7D8BFF`, `#FF7C9C`, `#B6EC4E`, `#E7A6C9` | Translucent glass amino-acid beads |

### 1.4 Typography
- **Editorial Display Serif:** `Fraunces` (`400`, `500`, `600`, italic) — playlist titles, sheet headers, choice pills, pedagogical captions.
- **Mechanical Monospace:** `Courier Prime` (`400`, `700`) — top ticker narration, base sequences, codons, keyboard badges.

---

## 2. Animation & Camera Choreography

### 2.1 Framing-Aware Camera Solver (`src/core/cameraRig.ts`)
Hardcoded `(x, y, z)` camera presets break across aspect ratios and obscure UI chrome. Every shot instead specifies:
- `target`: 3D focal point
- `dir`: normalized viewing direction
- `pts`: array of 3D bounding points for the active actors
- `margin`: safe viewport margins `{ l, r, t, b }` avoiding the top ticker and bottom pills

The solver runs a **28-iteration binary search** over camera distance `dist` to guarantee every bounding point projects cleanly inside the safe viewport rectangle, then interpolates `(target, dir, dist)` over `dur` seconds using a **quintic smootherstep curve**:
$$f(t) = t^3(10 - 15t + 6t^2)$$

### 2.2 Living Idle Motion
- **Pointer Parallax Sway:** Exponentially damped camera orbit (`1 - Math.exp(-dt * 3.5)`) with `±0.035 rad` yaw and `±0.02 rad` pitch.
- **Physical Key Strikes:** Pressing `A`, `T/U`, `C`, `G` depresses the 3D glass keycap with spring recovery, flashes its brass ring, and triggers a synchronized procedural mechanical clack.
- **Molecular Kinematics:**
  - *Double Helix:* Continuous gentle axial breathing, controllable unzip separation (`unzipAmount ∈ [0, 1]`), and twist interpolation.
  - *mRNA Tape:* Smooth horizontal feed across the platen with live base blocks rising out of the tape.
  - *Intron Splicing:* Non-coding red-tagged intron segments detach upward, curl into a lariat loop, and fade while flanking exons slide seamlessly together.
  - *Ribosome & tRNA:* The brass shuttle slides codon-by-codon (`3` bases per step); matching tRNA blocks arc down into the active slot and spawn an amino-acid bead.
  - *Protein Folding:* Polypeptide beads transition smoothly from a linear chain into a 3D folded enzyme pocket (or a jagged misfolded/truncated tangle when mutated).

---

## 3. Storytelling & Playlist Architecture

### 3.1 Playlist Grouping
Topics are organized into **4 playlists** inside the *"Sheets in the box"* drawer so learners can jump into any stage of the Central Dogma:
1. **Playlist 01 · The Archive** — Sheet 1: *The Master Blueprint* (DNA & Replication)
2. **Playlist 02 · The Transcript** — Sheet 2: *Opening the Vault* (Transcription) & Sheet 3: *Cutting the Tape* (Splicing)
3. **Playlist 03 · The Code & Factory** — Sheet 4: *Reading in Threes* (Codons) & Sheet 5: *The Ribosome Shuttle* (Translation)
4. **Playlist 04 · Shape & Typos** — Sheet 6: *Shape Is the Job* (Protein Folding & Mutations)

### 3.2 Three-Act Micro-Loop per Sheet
1. **Teach (4–5 short beats):** Each caption is 8–14 words, typed live on the top perforated ticker with 5 punched-hole progress dots, paired with a dedicated camera shot and 3D molecular demonstration.
2. **Try (*Your turn*):** Immediate hands-on agency using the 4 base keys or choice pills — e.g., pairing complementary bases, transcribing `A→U`, snipping introns, picking the matching tRNA anticodon, or mutating a base to see the folded protein break.
3. **Check (2 quick questions):** Crisp 3-to-4-option verification pills with immediate tactile feedback (green glow + chime or horizontal tape shake + strikethrough) and a one-line takeaway explanation.

---

## 4. Procedural Audio Specification (`src/core/audio.ts`)
Zero external `.mp3`/`.wav` assets. All audio is synthesized on-demand via Web Audio API:
- **Mechanical Key Clack:** Short filtered noise burst + woody low-mid triangle thump (`140Hz → 65Hz`).
- **Base Musical Note:** Distinct warm marimba-like sine/triangle ping per base (`A`, `T/U`, `C`, `G`).
- **Tape Advance / Snip:** Crisp metallic click / scissor transient.
- **Success Chime / Wrong Thud:** Major triad arpeggio on right answers; muted low double-thud on wrong answers.

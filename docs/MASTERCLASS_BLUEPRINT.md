# Comparative Analysis & Masterclass Blueprint — Making People Fall in Love with Science

> [!NOTE]
> **Supersession Notice (2026-12-26):** Original Phases A–D outlined in this blueprint are **shipped in `v2.6.0`**, and the catalog has expanded from a 5×3 matrix to **8 disciplines × 4 mastery tiers (27 live chapters + 5 planned Tier 3–4 chapters scheduled for Phases 4–5)**. Canonical state lives in [`.planning/PROJECT.md`](../.planning/PROJECT.md) and [`.planning/ROADMAP.md`](../.planning/ROADMAP.md).

> [!IMPORTANT]
> **Core Insight:** People do not fall in love with science because a textbook is "organized" or "standards-aligned." People fall in love with science at the exact moment **an invisible mystery suddenly clicks under their own fingertips**—when they realize *"Wait… THAT'S why noise-canceling headphones work?!"* or *"Wait… 1 letter swap in 3 billion bases bends a red blood cell?!"*

This document is the permanent architectural & product roadmap for evolving **Visual STEM Atlas (`stem·3d`)** into a category-defining interactive science masterclass platform.

---

## 1. Comparative Benchmark: How the Best Platforms Hook & Teach

| Platform | Primary Superpower | How It Hooks in the First 10 Seconds | How It Spreads Organically (Reach) | Where It Falls Short (Our Opening) |
| :--- | :--- | :--- | :--- | :--- |
| **Bartosz Ciechanowski** (`ciechanow.ski`) | Tactile 3D physical essays (watches, GPS, light, gears) | Every 3D model is **live and touchable inside the prose**—zero "Start" screens or menus | Hacker News, Reddit, teachers & engineers sharing *"You have to play with this"* links | Single-author essays; no structured multi-subject curriculum, checks, or mastery map |
| **Brilliant.org** | *"Active First, Explanation Second"* micro-puzzles | Drops you into a **solvable visual puzzle in <10s** before showing any formula (*"I can do this!"*) | Daily streaks, bite-sized social puzzles, strong SEO on *"How X works"* | Paywalled; mostly 2D SVG widgets rather than spatial 3D molecular/physical worlds |
| **3Blue1Brown** (Grant Sanderson) | **Question First, Formalism Second** + geometric *"Aha!"* moments | Opens with a **surprising paradox or real-world mystery** where the formula is the *reward*, not the prerequisite | YouTube discovery + shareable visual proofs | Primarily passive video (learners watch Grant manipulate space rather than dragging it themselves) |
| **bbycroft / LLM-Visualized** | Complete glass-box 3D architecture walkthroughs | **Zero marketing fluff**—boots straight into a working 3D system with docked walkthrough + live equations + URL state | Deep-linked URL states (`?model=...`) shared across X/Twitter, Discord, university syllabi | Built for one advanced niche (Transformers), intimidating for beginners |
| **Nicky Case** (*Explorable Explanations*) | Emotional storytelling + emergent simulations (*Evolution of Trust*) | Turns abstract math (game theory, networks) into **playful human stories** where your choices have consequences | Massive word-of-mouth (millions of plays), open-source translations into 20+ languages | 2D cartoon vignettes; not a unified science laboratory |
| **PhET** (CU Boulder) | True open-ended physics/chem sandboxes | Immediate sliders, probes, and measurement tools with zero waiting | Embedded in millions of K–12 Google Classroom / Canvas lessons | Dated Java/HTML5 UI; lacks narrative storytelling or cinematic 3D beauty |
| **MasterClass / Kurzgesagt** | Cinematic wonder, awe, and human stakes | Connects mechanisms to **cosmic or human wonder** (life, disease, stars, consciousness) | High-craft visual identity, trailers, and shareable visual posters | Passive video; zero hands-on experimentation |

---

## 2. Five Strategic Gaps Addressed by This Roadmap

1. **Irresistible Mystery Hooks over Dry Academic Titles:** Lead with human wonder (*"How Headphones Erase Jet Engine Noise Using Anti-Sound"* → Wave Superposition; *"How Scientists Find 1 Virus Molecule in a Drop of Saliva"* → PCR).
2. **The 3-Second Tactile Hook:** Place a live, zero-friction micro-slider directly on the Home 3D showcase so visitors feel the 60fps 3D simulation respond under their fingers before reading a paragraph.
3. **Connected "Tree of Science" Skill Map:** Show how *Mathematics → Physics → Chemistry → Biology → Biotechnology* form one continuous causal story.
4. **Predict-Before-You-Slide ("Generation Effect"):** Ask learners to make a low-stakes intuition prediction *before* dragging the 3D slider so every experiment delivers an *"Aha!"* reveal.
5. **Built-In Organic Reach Loops:** Embed-anywhere `?embed=1` mode for teachers/bloggers, SEO-ready concept URLs, and a 60-second daily shareable science challenge.

---

## 3. Four-Phase Engineering Roadmap

- **Phase A — The 3-Second Hook, Real-World Mysteries & Predict-Before-You-Slide** *(Active)*
  - Typed `LandingControlSpec` per `MountedChapter` powering a live interactive 3D slider right on `#/home`.
  - Decoupled `src/registry/hooks.ts` mapping every chapter and episode to real-world human mysteries & applications.
  - Non-punitive `predict()` beat in `DirectorHelpers` implementing the cognitive Generation Effect before interactive slider experiments.
  - Clean software engineering baseline: vendor bundle splitting (`vite.config.ts`) and automated unit/integrity tests (`vitest`).
- **Phase B — Interactive "Tree of Science" Skill Constellation**
  - Visual cross-subject dependency graph connecting Maths → Physics → Chemistry → Biology → Biotechnology with live mastery unlocking.
- **Phase C — Viral Distribution Kit (`?embed=1` + Daily 60-Second Spark)**
  - Clean iframe embed mode (`?embed=1`) + Copy Embed snippet in Educator Kit & HUD, plus a shareable daily 60-second 3D puzzle.
- **Phase D — Masterclass Depth: Multi-Tier Courses & Synced Narration**
  - Expand each discipline into *Foundations → Mechanisms → Frontiers* (e.g. CRISPR, Quantum Wave-Particle Duality, Eigenvalues, Enzyme Catalysis, Action Potentials) with optional voiceover/transcript sync.

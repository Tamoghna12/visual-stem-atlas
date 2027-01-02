# New look, stage 1: the shared look

Date: 2027-01-02. Status: awaiting approval.

## Intent

The site lacks a modern, realistic view with high-quality animation. The whole site needs a polish and upgrade. Stage 1 changes what every screen shares, so the whole site improves at once and stays consistent. Later stages rebuild lab models subject by subject.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **1. Shared look first, then the labs (chosen)** | Whole site improves early and consistently; realistic models arrive gradually. |
| 2. Showcase labs first | Best result soonest, but the site looks mismatched meanwhile. |
| 3. Restyle only | Cheapest, but nothing gets more realistic. |

## Goals

1. Every 3D scene sits on a dark, deep stage where objects stand out clearly.
2. Pages for reading stay light and look like a science site, not a generic dashboard.
3. Motion is smooth and purposeful.

## Non-goals (later stages)

- New or rebuilt lab models (curved membrane, moving channel proteins and the like).
- The 151 static search pages.
- Any change to lesson text, science, quizzes, routes or MCP tools.

## The 3D stage

All 27 labs build their scene through `src/kit/stageStudio.ts`, so the change starts there.

- **Backdrop:** a vertical gradient from `#14304a` (behind the model) to `#081220` (edges), with matching fog. The 14 labs that pass their own pale background stop doing so.
- **Subject light:** the rim light takes the subject's existing accent colour, so biology, chemistry and maths scenes are recognisably different.
- **Depth:** soft contact shadows under objects, a faint floor, and depth fog. The flat grey shadow ovals and pale rings go.
- **Glow:** a gentle bloom on things that are meant to glow (ions, electrons, vectors, signals), using the post-processing that ships with Three.js. Off on screens 768 px wide or narrower.
- **Materials:** colours and surfaces that are too dark or too faint on navy (grey structures, glass) are adjusted.
- **Motion:** camera moves between steps ease in and out; when idle the camera drifts very slightly. Both stop when the system asks for reduced motion, and the drift stops as soon as someone drags.

This covers lessons, free play, sandboxes, simulators, Daily Spark, Debug the AI, the 3D map and embeds.

## The interface

- **On the stage:** panels, lesson captions, graphs and floating labels become dark translucent glass with light text `#e6f1f7`.
- **On pages** (home, courses, glossary, study guide, calculators): light, with a clearer type scale, more space, and one dark band at the top of the home page holding a live 3D scene as the first thing seen.
- **Kept:** the current fonts, the subject accent colours, the layout and navigation.

## Constraints

- No new dependencies.
- Text contrast of at least 4.5:1.
- Usable with keyboard, at 375 px wide, and with reduced motion.
- Calculator charts that people export stay on a light background.
- The repository rules in `CLAUDE.md` apply.

## How it will be checked

- Type check, tests and build pass.
- A screenshot of every one of the 27 labs and each page type, before and after, at 1280 px and 375 px, checked for anything invisible, unreadable or hidden.
- **Your look first:** the neuron scene and the home page are done first and shown to you. The rest follows only after you approve them.

## Left to the builder

Exact spacing, shadow and bloom strength, and gradient shape.

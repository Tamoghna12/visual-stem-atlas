# Stage 2: a realistic neuron

Date: 2027-01-02. Status: awaiting approval.

## Intent

The neuron scene reads as a diagram: grey blocks, flat slabs, plain balls. Rebuild it so it looks and moves like a cell, while every movement still follows the lesson or the simulator.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **1. Shapes built in code (chosen)** | Gates follow the model's numbers and nothing new is downloaded; stylised, not atom-accurate. |
| 2. Protein Data Bank structures | Authentic surfaces; heavy, and one solved structure cannot open and close. |
| 3. Models made in 3D software | Most polished surfaces; needs someone to make or license them, and changes are slow. |

## Membrane view (lessons 1–3 and free play)

- **Membrane:** a gently curved sheet of two lipid layers, each lipid a head with two tails, jostling slightly. Cut away at the front so both layers can be seen.
- **Sodium channel:** one protein drawn as four linked parts that swing apart to open a pore. An **inactivation plug** on the inside swings up to block it. The pore follows the activation gate (m) and the plug follows inactivation (h), so the simulator shows why a channel can be open and still pass nothing.
- **Potassium channel:** four separate subunits that twist apart, following n.
- **Sodium–potassium pump:** changes shape in a repeating cycle, carrying 3 sodium out and 2 potassium in. The cycle is illustrative and slowed down; the model does not drive it.
- **Ions:** sodium mostly outside, potassium mostly inside, a few of each on the other side. They jostle, and while a channel passes them a few cross in single file. Neither side ever empties.
- **Removed channels** (free play set to 0%) stay shut and pass nothing.

## Myelin view (lesson 4)

Two axons with rounded ends: one bare, one wrapped in layered myelin with visible gaps (nodes). A glowing pulse creeps along the bare one and jumps from node to node along the wrapped one. Turning myelin off removes the wrapping and the jumps.

## Kept as it is

- The scene's controls (`setPhase`, `setMode`, `setMyelin`, `showGates`, `exitFree`, `getVoltageMv`, `getBounds`), so lessons, quizzes, sandbox and simulator need no rewrite.
- The positions of pump and channels, so labels and camera shots still point at the right things.
- The legend colours: teal pump, amber sodium, indigo potassium.
- Lesson text, the Hodgkin–Huxley model and its numbers.

## Constraints

- No new dependencies or downloaded models.
- Smooth on phones: repeated shapes are drawn in one pass each, with fewer lipids on narrow screens.
- With reduced motion, nothing jostles; gates and ion flow still respond to the controls.
- The repository rules in `CLAUDE.md` apply.

## How it will be checked

- Tests: pore and plug respond to their gates; a removed channel passes nothing; ions cross only through a passing channel; neither side empties.
- Screenshots of all four lessons and free play at 1280 and 375 px.
- You watch it move before it goes live.
- A subject expert should check the biology; I can't certify it.

## Left to the builder

Shapes, proportions, colour shading, counts and motion timing.

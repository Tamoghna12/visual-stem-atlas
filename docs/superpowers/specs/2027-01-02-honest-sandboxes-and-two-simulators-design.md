# Honest sandbox questions and two real simulators

Date: 2027-01-02. Status: awaiting approval.

## Intent

Every lesson ends with a "what would happen if…?" question that opens the sandbox. The questions were written without checking that the sandbox can answer them. Two chapters should also become real simulators, to test whether the Atlas can offer free exploration of the kind PhET, GeoGebra or Desmos offer, on top of its guided lessons.

Assumption (not confirmed): the main visitor is a curious person learning on their own.

## Goals

1. Every open question can be investigated with what its sandbox actually shows.
2. A free-play simulator for matrices and eigenvectors, and one for action potentials, each computed from a standard model for any input in range.

## Non-goals

- Matching the breadth of PhET, GeoGebra or Desmos.
- Simulators for the other 25 chapters.
- Typed formulas, saving experiments, MCP tool changes.

## Anti-goals

- A simulator that animates a pre-drawn answer.
- Shrinking a question to something trivial only so it passes the check.

## Constraints

- Model code has no DOM access and is unit-tested. No `eval` or `new Function`.
- Works at 375 px width, and every control works from the keyboard.
- Existing guided lessons and shared sandbox links keep working.

## What exists today

- The sandbox replays each lesson's sliders and pass/fail message. Most biology and maths labs have one slider.
- Lessons can define graphs, and the sandbox captures them but never draws them.
- `EigenStage` already accepts any 2×2 matrix (`setMatrix`), but no control exposes it. It clamps arrow lengths, so long vectors are drawn wrong.
- `NeuronStage.getVoltageMv` is a hand-drawn piecewise line, not a model.

## Approaches

| Approach | Gains | Costs | Decision |
|---|---|---|---|
| Rewrite questions to fit existing sandboxes | Cheap, covers all 110 | Less adventurous questions | Chosen, stage 1 |
| Add controls to sandboxes | Richer exploration | New behaviour lesson by lesson | Chosen, stage 2, two chapters |
| A generic simulator framework first | Easier third simulator | Designed before we know what simulators need | Rejected for now |

## Stage 1: honest questions

1. Draw the captured graph in the sandbox (my call: it is cheap and makes more questions answerable).
2. For each of the 110 questions, compare it with that lab's sliders, messages, graph and 3D scene. Mark it **answerable** if moving a control produces visible evidence bearing on the answer.
3. Rewrite the rest. Record each verdict in a table in `docs/`, so it can be spot-checked.

The eigenvalue and action-potential questions may point to the new simulators once stage 2 lands.

## Stage 2: two simulators

Each appears as a "Free play" tab in its chapter's sandbox, beside the episode tabs. Each is a pure model module (`src/sim/`) plus a control panel, drawing through the existing 3D stage. Build the matrix one first, review it, then the neuron.

### Matrices and eigenvectors

- **Controls:** the four matrix entries (−2 to 2), the input vector (drag, or an angle slider), repeat count, presets (stretch, shear, rotation, reflection, collapse).
- **Shows:** the transformed grid and unit circle, v and Av at true length (the view zooms instead of clamping), determinant, trace, eigenvalues, eigen-directions.
- **Must be right for:** complex eigenvalues, a repeated eigenvalue with one direction (shear), every direction being an eigenvector (a multiple of the identity), determinant zero.

### Action potentials

- **Model:** Hodgkin–Huxley with the standard squid-axon constants (C = 1 µF/cm²; g_Na 120, g_K 36, g_L 0.3 mS/cm²; E_Na 50, E_K −77, E_L −54.4 mV), integrated at a fixed small step.
- **Controls:** stimulus strength and length, an optional second pulse and its delay, sodium and potassium channel availability (0 to 150%).
- **Shows:** voltage against time, optionally the gate values, with the 3D channels opening according to the computed gates.
- **Note:** this model rests near −65 mV, while the lessons say −70 mV. The simulator states why (different cell and preparation) and does not adjust constants to match.

## How we know it works

- Matrix tests compare eigenvalues and vectors with hand-worked cases, including all four edge cases.
- Neuron tests: rest is stable; a weak pulse gives no spike; a strong one does; no sodium gives no spike; a second pulse very soon after the first fails.
- Typecheck, tests, build, and a browser check on desktop and phone width.
- Someone who knows the subject tries both simulators before they are publicised.

## Left to the builder

Layout of the control panel, colours, graph styling, slider steps, and integration step size.

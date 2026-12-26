# Student-First Learning Engine & Progressive Map Navigation Redesign

> [!NOTE]
> **Supersession Notice (2026-12-26):** This `2026-12-22` proposal captures an earlier `15-chapter / 62-episode` milestone. Three locked items below are formally superseded by user decisions in [`.planning/INGEST-CONFLICTS.md`](../../.planning/INGEST-CONFLICTS.md):
> - **BLOCKER-02 (Option A):** `/` and `#/home` keep the **Editorial Study Portal** + `#rail`; the 3D/2D Knowledge Map lives at `#/map`, `/map`, and `?view=2d` (superseding `SFLE-03`).
> - **BLOCKER-03 (Option A):** **Zero-Database / Stateless Architecture** locks stateless read-only `/api/mcp` & `middleware.ts` alongside 100% client-side learning/calculators (superseding literal zero-server phrasing in `SFLE-01`).
> - **BLOCKER-04 (Option A):** Live `src/core/assignment.ts` Proof Card schema (`STEM3D_V1_FORMATIVE_SALT_2026` + optional `seed:` / `exp:`) supersedes the 9-field `STEM3D_V1_SALT` spec in `SFLE-05`.

*   **Author:** Benzoic
*   **Status:** Proposed
*   **Date:** 2026-12-22

--------------------------------------------------------------------------------

## Overview

Visual STEM Atlas (`stem·3d`) is a 100% client-side interactive 3D STEM learning web application covering 15 live chapters (62 episodes) across Mathematics, Physics, Chemistry, Biology, and Biotechnology. This document specifies the **Phase 1 engine and navigation redesign** to turn the platform from a dense multi-panel showcase into a map-driven learning tool built for two primary audiences:

1.  **Classroom students** arriving via a teacher's shared assignment link on school devices (including shared or wiped Chromebooks).
2.  **Self-directed curious learners** exploring concepts across disciplines for understanding and wonder.

Phase 1 fixes the shared learning engine, routing, progress schema, and navigation shell across all 62 episodes—and rewrites **`pcr-amplification`** end-to-end as the reference vertical slice—before rewriting the remaining 14 chapters in Phase 2.

## The Problem

Expanding the catalog from 5 Foundation chapters (22 episodes) to 15 tiered chapters (62 episodes) exposed four structural failures in the current student experience:

1.  **Navigation overload instead of progressive discovery:** Students currently see four overlapping navigation surfaces at once—a 9-link left rail with discipline pills, tier tabs, equation box, and walkthrough tree; a top global search bar; a crowded Home portal duplicating tier tabs and educator links; and a 12-button episode topbar with an auto-opening drawer (`#playlistDrawer`) that overlaps the 3D scene and invites off-task switching.
2.  **Click-through mechanics that fail retention and transfer:** Most episode sliders print the exact threshold in the hint and automatically hide themselves (`hideSliders(); resolve();`) the instant a student crosses that number. Students scrub until the chime plays without observing failure states (such as primers detaching at 85°C or binding nonspecifically at 35°C). Follow-up checks often present 2-option recall questions right after the caption that stated the answer, with no consequence for guessing and no applied real-world transfer check.
3.  **Fragmented and broken subsystems:** The 3D Skill Map (`#/map`) still only renders 22 of 62 episodes (`src/map/constellationData.ts`), the Daily Spark (`#/spark`) covers only 5 of 15 chapters and prints target values inside several prompts, stepping backward (`←`) stalls or leaks unresolved Promises past interactive sliders, and `localStorage` stores only flat completion flags with no review schedule.
4.  **No zero-backend classroom accountability:** A teacher sharing a link has no way to scope a student to an assigned sequence, suppress unrelated review prompts, or verify completion on shared Chromebooks where `localStorage` is wiped on logout and CSV file downloads are impractical.

The proposed solution replaces the crowded portal landing with a lightweight **15-cluster 3D Atlas** on `/` (with a 1-click **2D Atlas List** fallback), collapses episode chrome to 4 controls plus a Journey-Scoped Map Breadcrumb, adds stateless `?assign=...` Classroom Focus Mode with locally verifiable **Proof Cards**, fixes runner cancellation, and introduces `experiment()` and `transferChallenge()` engine primitives proved on `pcr-amplification`.

## Goals

*   **Map-First Progressive Navigation:** Boot `/` directly into the data-driven 15-cluster 3D Atlas (5 discipline columns × 3 tier elevations) that zooms into 4–6 orbital episode stars per chapter, paired with a 1-click 2D Atlas List fallback and a persistent Journey Breadcrumb visible at every depth.
*   **Uncluttered Episode HUD:** Reduce the episode topbar from 12 always-visible buttons to 4 controls (Journey Breadcrumb, Play/Pause, Sound, and a `Tools ▾` popover) and keep `#playlistDrawer` collapsed by default so the 3D simulation remains unobstructed.
*   **Stateless Classroom Focus & Verification:** Enable teachers in `#/teach` to generate `?assign=v1.<payload>` URLs that open a distraction-free assignment flow (suppressing off-assignment switching and spaced-review cues until finished) and output a copyable/printable Proof Card with a deterministic client-side checksum verifiable locally in `#/teach` within a single session.
*   **Failure-State Learning & Transfer Engine:** Fix `SheetRunner` step-back and stale-token cancellation across all interactive waits; introduce `c.experiment()` (live slider feedback showing why wrong states fail, requiring an explicit *Test / Commit* action) and `c.transferChallenge()` (applied real-world diagnostic scenarios with 3–4 plausible choices); shuffle quiz options and record first-try accuracy engine-wide.
*   **Unified 62-Episode Map, 15-Chapter Daily Spark & Local Spaced Review:** Generate all 62 Atlas nodes from the live curriculum registries, expand `#/spark` across all 15 chapters (rewriting answer-leaking prompts), and migrate `ProgressTracker` (`v1 → v2`) to schedule 4-step local spaced-review cues (`1d → 3d → 7d → 21d`) shown as amber pulsing clusters in Explore mode only.
*   **Reference Vertical Slice (`pcr-amplification`):** Rewrite all 4 episodes of `pcr-amplification` on `experiment()` and `transferChallenge()` so Phase 1 proves measurable retention mechanics end-to-end before Phase 2 rewrites.
*   **Dead-Code Removal & Modular Boundaries:** Extract `router.ts`, `director.ts`, `assignment.ts`, and `spacedReview.ts` from `src/main.ts` and `src/ui/landing.ts`, and remove obsolete UI code (`#homeMysteryBox` reference, dead `Notify Me` watchlist, duplicate `#tierGrid` on `#/subjects`, duplicate `#teachEmbedBox` labels).

## Non-Goals

*   **No Backend, Accounts, or Cloud Sync:** Zero servers, user authentication, databases, external telemetry, or LMS OAuth/LTI integrations.
*   **No Full 14-Chapter Content Rewrite in Phase 1:** The other 14 chapters (58 episodes) stay playable via backward-compatible helpers and automatic engine upgrades; rewriting their individual scripts is deferred to Phase 2.
*   **No New Chapters Beyond 15 / 62:** No new STEM topics or 3D stages are added beyond the existing 15 live chapters.
*   **No Adaptive SRS Algorithms or Flashcard Decks:** Complex schedulers (SM-2/FSRS) and standalone flashcard modes are out of scope; spaced review stays a fixed 4-step schedule surfaced directly on the Atlas and Explore view.
*   **No High-Stakes Exam Proctoring:** Proof Card checksums deter casual text edits for formative classroom accountability; cryptographic anti-cheat is impossible in a 100% client-side app and is explicitly out of scope.

## Open Questions

All initial open questions from Step 2 are resolved in the Technical Plan below:

*   **Resolved — URL & Bookmark Compatibility:** `#/home` redirects cleanly to the 15-cluster 3D Atlas; deep-link precedence is `?embed=1` > `?assign=...` > `?model=...` / `#/chapter/...` > `#/spark` > reference views > `/` Atlas.
*   **Resolved — Chromebook WebGL Fallback Trigger (Author decision: Option C):** Foreground frame-rate probe switches automatically to the 2D Atlas List if sustained frame rate stays below 15 FPS over 2 seconds (or on WebGL failure), with a manual `Try 3D Atlas` button.
*   **Resolved — Proof Card Canonical Checksum Fields:** Deterministic client-side checksum hashes canonical `v1|assignmentId|studentName|chapterId|episodesDone|failureStates|firstTry/total|activeMins|APP_SALT` into a short `STEM-XXXXXX` verification code.

## Critical User Journeys (CUJs)

### CUJ 1: Curious Learner Discovers and Explores via the 3D Atlas

*   **Given**: A self-directed student opens `/` on a desktop or laptop browser with no account and empty `localStorage`.
*   **When**: The 15-cluster 3D Atlas loads, the student hovers a cluster to read its real-world mystery preview, clicks the Biotechnology Tier 1 cluster (`PCR & DNA Amplification`) to zoom into its 4 orbital episode stars, and launches Episode 1.
*   **Then**: The student enters the uncluttered 4-control episode HUD with the persistent breadcrumb `Atlas › Biotechnology › PCR & DNA Amplification › Ep 1`, experiments with failure states before committing a temperature, answers a real-world transfer challenge, and can click `Biotechnology` or `Atlas` in the breadcrumb at any time to zoom back out cleanly without dangling timers or audio.

### CUJ 2: Classroom Student Completes a Teacher Assignment on a Shared Chromebook

*   **Given**: A teacher uses `#/teach` to pick `pcr-amplification` (Episodes 1–4) with an optional title (`Period 3 PCR Lab`) and copies the generated `?assign=v1.<payload>` link into Google Classroom; a student opens that link on a shared Chromebook with wiped `localStorage`.
*   **When**: The app boots straight into Classroom Focus Mode on Episode 1 with the scoped breadcrumb `Period 3 PCR Lab › Ep 1 ● › Ep 2 ○ › Ep 3 ○ › Ep 4 ○ › Proof Card` (no off-assignment switcher, no spaced-review banners). The student completes all 4 episodes, enters their name/initials locally at the end, and clicks **Copy Proof Card** (or **Print**).
*   **Then**: The student receives a compact Proof Card showing assignment title, student initials, failure states tested, transfer accuracy, active minutes, and a short checksum code (for example, `STEM-7K2P`). When the teacher pastes that code and card fields into `#/teach`'s local verifier, it confirms the checksum matches, and the student's breadcrumb unlocks full Explore access to the rest of the Atlas.

### CUJ 3: Returning Student Retains Concepts via Local Spaced Review

*   **Given**: A student completed `pcr-amplification` Episode 2 three days earlier in the same browser (`ProgressTracker v2` recorded `completedAt` and scheduled a `1d` / `3d` review).
*   **When**: The student returns to `/` in Explore mode.
*   **Then**: The `PCR & DNA Amplification` cluster on the 3D Atlas pulses amber, and a single dismissible banner notes that 1 concept is ready for a 30-second transfer check. Clicking it launches a focused transfer question (not a full episode replay); answering on the first try advances the review interval to `7d`, while missing resets it to `1d` and offers a 1-click jump back to the relevant 3D experiment.

### CUJ 4: Keyboard-Only or Low-GPU Student Uses the 2D Atlas Fallback

*   **Given**: A student opens `/` on a low-powered Chromebook with disabled/broken WebGL or navigates strictly via keyboard (`Tab` / `Enter`).
*   **When**: WebGL initialization fails (or the student activates the `2D Atlas List` toggle in the top header).
*   **Then**: All 5 disciplines, 3 tiers (15 chapters), 62 episodes, completion states, causal bridges, and due review indicators render in a clean, keyboard-navigable HTML view with identical deep-link and breadcrumb behavior.

## Technical Plan (Architecture)

### 1. System Topology & Module Extraction

Instead of adding routing, assignment state, and experiment orchestration onto the existing monoliths (`src/main.ts` at 764 lines and `src/ui/landing.ts` at 1,083 lines), Phase 1 extracts four standalone, unit-testable modules under `src/core/`:

```mermaid
flowchart TD
    URL["Browser URL (query + hash)"] --> Router["src/core/router.ts"]
    Router --> App["src/main.ts (App Shell)"]

    App --> Atlas["15-Cluster 3D Atlas / 2D List (src/map/*)"]
    App --> Episode["4-Control Episode HUD (src/ui/hud.ts)"]
    App --> Assign["Classroom Focus + Proof Card (src/core/assignment.ts)"]
    App --> Spark["15-Chapter Daily Spark (src/spark/*)"]
    App --> Views["Reference Views: /teach, /glossary, /learn, /subjects"]

    Episode --> Director["src/core/director.ts (c.experiment / c.transferChallenge)"]
    Director --> Runner["src/core/runner.ts (SheetRunner + Abort Registry)"]
    Director --> Stage["Lazy Chapter 3D Stage (15 modules)"]

    App --> Progress["src/core/progress.ts (ProgressTracker v2)"]
    Progress --> SRS["src/core/spacedReview.ts (1d / 3d / 7d / 21d)"]
    SRS --> Atlas
```

### 2. Single Canonical Router (`src/core/router.ts`)

Replaces the conflicting hash and query-param listeners currently split across `src/main.ts` and `src/ui/landing.ts`. `parseRoute(url)` evaluates routes in strict precedence order:

1.  `?embed=1&model=<chapterId>` → `EmbedRoute`
2.  `?assign=v1.<payload>` → `AssignRoute` (decodes and validates assignment payload; malformed payloads fall back to Atlas with a non-blocking notice)
3.  `?model=<chapterId>&ep=<n>` or `#/chapter/<chapterId>/ep/<n>` → `EpisodeRoute`
4.  `#/spark` → `SparkRoute`
5.  `#/subjects`, `#/episodes`, `#/learn`, `#/glossary`, `#/teach`, `#/about` → `ReferenceRoute`
6.  `/`, `#/home`, `#/map`, or unknown hash → `AtlasRoute` (boots directly into the 15-cluster 3D Atlas; `?view=2d` selects 2D Atlas List directly)

`serializeRoute(route)` is the sole writer to `history.replaceState` / `location.hash`, eliminating duplicate navigation triggers.

### 3. Two-Level Semantic-Zoom 3D Atlas & Automatic 2D Fallback

*   **Data-Driven Layout (`src/map/constellationData.ts`):** Replaces the 22 hard-coded nodes with a deterministic generator reading `CHAPTER_CATALOG`, `MASTERCLASS_COURSES`, `CHAPTER_GUIDES`, and `CHAPTER_HOOKS`:
    *   **15 Chapter Clusters:** Arranged across 5 discipline X-columns (`Maths`, `Physics`, `Chemistry`, `Biology`, `Biotech`) × 3 vertical tier elevations (`T1 Foundations` y = −1.3, `T2 Mechanisms` y = 0.2, `T3 Frontiers` y = 1.7).
    *   **62 Orbital Episode Stars:** Generated per chapter on an orbital ring (`r = 1.05`) around each chapter cluster, mounted into the Three.js scene **only** when that chapter cluster is selected (zoomed in). At overview level, the GPU renders at most 15 cluster cores + curated cross-subject Causal Bridges.
    *   **Review Pulses:** Clusters with ≥1 due review from `spacedReview.ts` pulse amber in Explore mode.
*   **Automatic Option C Fallback (`src/map/mapView.ts` + `src/main.ts`):**
    *   If `THREE.WebGLRenderer` throws or fires `webglcontextlost`, immediately mount the keyboard-navigable **2D Atlas List**.
    *   While `document.visibilityState === 'visible'` on the 3D Atlas, ignore the first 3 warmup frames, then record frame deltas for 2.0 seconds. If median FPS `< 15`, dispose the 3D Atlas stage, display the 2D Atlas List with a concise notice (`Switched to 2D Atlas for smoother speed on this device`), and show a `Try 3D Atlas` button that overrides the auto-switch for the session.

### 4. Progressive Map Navigation Shell & 4-Control Episode HUD

*   **Persistent Journey-Scoped Breadcrumb:** Always stays visible at the top left so learners keep a spatial map sense without competing menus:
    *   *Atlas / Reference views:* `Atlas` · `Daily Spark` · `Glossary` · `2D/3D` toggle · quiet `Educators` link (`#/teach`). No 9-link sidebar, no duplicated tier-tab bars, no repeated Educator buttons.
    *   *Explore Episode:* `Atlas › <Subject> › <Chapter> › Ep <n>` (clicking any ancestor cleanly cancels the runner and zooms back to that level).
    *   *Classroom Focus Mode (`?assign=...`):* `<Assignment Title> › Ep 1 ✓ › Ep 2 ● › … › Proof Card` (off-assignment switching and spaced-review cues stay hidden until completion, after which `Explore Full Atlas →` unlocks).
*   **4-Control Episode Topbar (`src/ui/hud.ts`):**
    1.  Journey Breadcrumb
    2.  Play / Pause (`Space`)
    3.  Audio Synth Mute (`M`)
    4.  `Tools ▾` popover holding secondary controls: `Equations (E)`, `3D Labels`, `Voice (V)`, `Transcript`, `Reset View`, `Share Link`, and `Copy Embed`.
    *   `#playlistDrawer` starts **collapsed** on all viewports (opened on demand via the breadcrumb chapter click or `L`). When open on desktop, `CameraRig` shifts its left margin (`l`) dynamically so the drawer never covers the 3D stage.

### 5. Cancellable Active Learning Engine (`src/core/runner.ts`, `src/core/director.ts`)

*   **Abort Registry & Fixed Step-Back (`SheetRunner`):**
    *   Add `registerAbort(tok, onAbort)` so `nextToken()` invokes every active cleanup callback and rejects pending interactive Promises with `CancelledError`.
    *   Remove dangling raw slider Promises: every interactive wait (`wait`, `waitForKey`, `choose`, `predict`, `experiment`, `transferChallenge`) checks `isStale(tok)` and respects `fastForward` during step-back (`←`), eliminating stalls and leaked closures.
*   **`c.experiment(spec)` Primitive (Failure-State Exploration):**
    *   Schema: `{ sliders, evaluate(values) -> { status: 'fail' | 'pass', zoneId: string, headline: string, detail: string }, requireFailureExploration?: boolean, commitLabel?: string }`.
    *   Sliders stay live across their full range—never auto-hiding when crossing a target. Live diagnosis updates inside `#paramDock` explaining *why* the current setting fails or succeeds.
    *   Tracks distinct failure `zoneId`s triggered in the session (`failureStatesTested`). Clicking **Test / Commit** while in a `fail` state triggers visual/audio feedback and records the tested failure; clicking **Test / Commit** in a `pass` state resolves the experiment and logs telemetry.
*   **`c.transferChallenge(spec)` Primitive (Real-World Application):**
    *   Schema: `{ scenario: string, prompt: string, options: ChoiceOption[] (3–4 items), answerKey: string, explanation: string }`.
    *   Deterministically shuffles option display order per session, logs first-try correctness (`firstTry: boolean`), explains why each wrong option fails in the real-world scenario, and feeds both `ProgressTracker v2` and Classroom Proof Cards.
*   **Automatic Engine Upgrades for Existing 58 Episodes:** `runQuiz` automatically shuffles option order and records first-try accuracy without editing existing episode scripts.

### 6. Stateless Classroom Assignments & Verifiable Proof Cards (`src/core/assignment.ts`)

*   **Assignment Link Schema (`?assign=v1.<base64url>`):**
    *   Compact JSON payload: `{ v: 1, id: string, t: string (title), c: string (chapterId), e: number[] (1-based episode numbers) }`.
    *   Built and copied directly inside `#/teach`'s Assignment Link Builder.
*   **Single-Session Runtime (`AssignmentSession`):** Held in memory during the tab session (mirrored to `sessionStorage` to survive accidental refresh, never requiring pre-existing `localStorage` on shared Chromebooks). Tracks completed assigned episodes, distinct failure states explored, first-try transfer score, and active elapsed minutes (paused when `document.hidden`).
*   **Deterministic Proof Card & Local Verifier:**
    *   On completing the assigned sequence, the student enters local display name or initials (never transmitted anywhere).
    *   Generates a compact copyable text block and printable card containing: `Assignment ID`, `Title`, `Student`, `Episodes`, `Failure States Tested`, `Transfer Score`, `Active Time`, and `Code: STEM-<6-char Base32>`.
    *   Checksum computes a deterministic 30-bit FNV-1a/SHA-256 digest over canonical normalized `v1|id|student|chapter|eps|failures|score|mins|STEM3D_V1_SALT`.
    *   `#/teach` includes a **Verify Proof Card** paste box that parses the pasted text block, recomputes the checksum locally, and displays `Valid Checksum` or `Mismatch (edited fields)`.

### 7. Storage Migration (`ProgressTracker v2`) & Spaced Review (`src/core/spacedReview.ts`)

*   **Non-Destructive Migration:** On startup, reads `stem_visual_progress_v2`; if absent, migrates `stem_visual_progress_v1` in memory and writes `v2` while leaving `v1` untouched for safe rollback.
*   **v2 Record Shape (per `chapterId/episodeId`):**
    *   `completedAt: string (ISO)`
    *   `firstTry: number`, `total: number`
    *   `failureStatesExplored: number`
    *   `reviewStage: 0 | 1 | 2 | 3 | 4` (maps to `[1, 3, 7, 21]` days; `4` = mastered)
    *   `nextReviewAt: string | null`
*   **Review Loop:** In Explore mode only, `getDueReviews(now)` returns episodes where `nextReviewAt <= now`. Answering a 30-second transfer review on the first try increments `reviewStage` and schedules the next interval; missing resets `reviewStage` to `0` (`+1 day`) and offers a 1-click jump into that episode's 3D experiment. Suppressed completely in `?assign=...` and `?embed=1` modes.

### 8. Expanded 15-Chapter Daily Spark (`src/spark/dailySparkData.ts`)

*   Expands `DAILY_SPARKS` from 10 prompts (5 chapters) to **15+ prompts covering every live chapter across Tiers 1–3** using each chapter's existing `landingControl`.
*   Rewrites all prompts that currently leak numeric answers (such as `Shear Space to +0.50`, `Reverse the Tilt (-0.60)`, `Unzip the DNA double helix to 60%`) into physical mystery targets judged against the underlying concept.

### 9. Vertical-Slice Rewrite: `pcr-amplification`

Rewrites all 4 episodes in `src/chapters/biotech/pcr-amplification/` (`stage.ts` + `episodes.ts`) on `c.experiment()` and `c.transferChallenge()`:
*   **Ep 1 (`denaturation`):** Live temperature experiment (`25–98°C`) with distinct visual failure states (`<85°C` strands stay zipped; `94–96°C` clean H-bond melt) + real-world transfer challenge on GC-rich DNA melting temperatures.
*   **Ep 2 (`annealing`):** Live annealing experiment (`35–85°C`) showing visible off-target nonspecific primer clumping at `<45°C`, detached floating primers at `>68°C`, and specific target lock at `52–58°C` + forensic primer-specificity transfer check.
*   **Ep 3 (`extension`):** Live Taq experiment (`40–95°C`) showing stalled extension at `<60°C`, optimal synthesis at `70–74°C`, and enzyme denaturation warning at `>88°C` + clinical diagnostic transfer check.
*   **Ep 4 (`amplification`):** Cycle experiment (`0–35` cycles) linking `2ⁿ` curve to real viral-load Ct detection threshold + applied transfer scenario comparing 10 vs. 30 cycles.

## Alternatives Considered

### Alternative A: Keep Progressive Home Portal as `/` with 1-Click Link to `#/map`

*   **Pros**: Preserves the existing single-model 3-second landing slider on `/` and avoids rendering the full 3D Atlas scene immediately on page load.
*   **Cons**: Splits the navigation mental model between a traditional portal page and a separate map view, leaving first-time learners with portal chrome and repeated course grids before seeing how subjects connect.
*   **Reason for Rejection**: Rejected by author: booting `/` directly into the 15-cluster 3D Atlas makes progressive map navigation the primary experience, while lazy orbital star mounting and Option C automatic 2D fallback address startup GPU load.

### Alternative B: Manual Toggle or Banner-Only 2D Atlas Fallback (Options A & B)

*   **Pros**: Never switches the visual mode automatically after a temporary CPU spike on page load; requires less frame-timing logic (Option A).
*   **Cons**: Older classroom Chromebooks frequently initialize WebGL technically while running at 6–10 FPS, trapping students in unresponsive 3D controls unless they notice and click a manual toggle or small banner.
*   **Reason for Rejection**: Rejected by author: Option C (automatic switch to the 2D Atlas List on sustained foreground `<15 FPS` over 2 seconds, paired with a `Try 3D Atlas` button) guarantees usable classroom navigation on slow hardware without requiring extra student intervention.

### Alternative C: Replace Linear Episodes with Full Free-Form Mission Sandboxes

*   **Pros**: Eliminates scripted pacing entirely and turns every topic into an open-ended lab mission.
*   **Cons**: Breaks backward compatibility with all 62 existing `ep.run()` episode scripts, prevents shipping Phase 1 before rewriting all 15 chapters, and leaves novices without narrative scaffolding.
*   **Reason for Rejection**: Rejected during ideation: introducing `c.experiment()` ("Predict → Test & Break → Commit") and `c.transferChallenge()` inside the existing runner keeps all 58 unrewritten episodes working while enabling incremental Phase 2 rewrites.

### Alternative D: Shareable Result URL Only (Instead of Proof Card + Short Checksum)

*   **Pros**: Single clickable URL that opens a teacher summary view directly.
*   **Cons**: Long encoded URLs wrap or break in Google Classroom text submissions, cannot be printed on worksheets, and cannot be read at a glance by students or teachers.
*   **Reason for Rejection**: Rejected during ideation: a compact human-readable Proof Card with a short deterministic checksum works in LMS text boxes, screenshots, and printouts while remaining locally verifiable in `#/teach`.

### Alternative E: Full Adaptive Spaced-Repetition Scheduler (SM-2 / FSRS)

*   **Pros**: Personalizes review intervals using ease factors and historical recall difficulty per card.
*   **Cons**: Adds significant schema complexity and UI tuning with minimal real-world gain in a zero-login client-side app where school or guest browser storage can be cleared.
*   **Reason for Rejection**: Rejected during ideation: a fixed 4-step local schedule (`1d → 3d → 7d → 21d`) surfaced as amber Atlas pulses delivers predictable review cues without excess complexity.

### Alternative F: Use `waves-optics` Instead of `pcr-amplification` as the Phase 1 Vertical Slice

*   **Pros**: Wave phase shift and Snell's Law refraction already have clean 2D synchronized plots and continuous parameter curves.
*   **Cons**: Failure states (such as non-optimal phase shift) are less visually unmistakable than biological/thermal failure modes, and clinical/forensic diagnostic transfer scenarios are narrower than PCR.
*   **Reason for Rejection**: Rejected by author: `pcr-amplification` provides distinct physical failure states across temperature regimes (`35°C` nonspecific binding, `85°C` failed annealing, `>88°C` Taq breakdown) and concrete real-world medical/forensic transfer scenarios.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Privacy & Security (Zero-Backend Guarantee):** Zero network requests beyond static bundle assets and Google Fonts. Student names entered for Proof Cards live strictly in tab memory/DOM and are never transmitted or stored cross-session unless the student opts into Explore local progress. Proof Card checksums are documented explicitly in `#/teach` as formative integrity checks, not tamper-proof exam proctoring.
*   **Performance & Bundle Budget:** Keep lazy per-chapter chunking intact (`vite.config.ts`). The initial `/` 3D Atlas renders only 15 cluster geometries at load (62 orbital stars mount lazily per zoomed chapter), keeping draw calls low on 13-inch Chromebooks; Option C guarantees automatic fallback to the 2D Atlas List whenever sustained foreground FPS drops below 15.
*   **Backward Compatibility & Rollback:** `ProgressTracker v2` migrates `stem_visual_progress_v1` non-destructively. All 58 non-rewritten episodes continue running through backward-compatible `DirectorHelpers` wrappers (`showSliders`, `runQuiz`, `predict`) with zero breaking changes to existing chapter modules.
*   **Accessibility:** Every route—including the 2D Atlas List, Journey Breadcrumb, `Tools ▾` popover, `experiment()` controls, and Proof Card—supports full keyboard navigation (`Tab`, `Enter`, `Escape`, arrow keys) and visible focus outlines.

--------------------------------------------------------------------------------

### Additional Resources

*   [MASTERCLASS_BLUEPRINT.md](../MASTERCLASS_BLUEPRINT.md) — Platform roadmap across Phases A–D.

### Future Improvements

*   **Phase 2 Content Rewrites (Remaining 14 Chapters / 58 Episodes):** Migrate the remaining 14 chapters onto `c.experiment()` and `c.transferChallenge()` using the rewritten `pcr-amplification` chapter as the pattern.
*   **Direct 3D Manipulation Probes:** Extend `ConstellationStage` and chapter stages with raycast click/drag probes directly on 3D actors (for example, clicking nucleotides or dragging vectors directly in canvas space) alongside slider controls.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

All files created or modified for Phase 1 are listed below in dependency order. No production files are deleted outside of retiring dead UI elements inside existing HTML/CSS/TS files.

### Target Files to Create/Modify

#### 1. `src/core/router.ts` (Create)

*   **Type / Scope**: Core TypeScript Module (URL & Hash Router)
*   **Rationale**: Eliminates the split-brain routing conflict between query parameters in `src/main.ts` and hash listeners in `src/ui/landing.ts`.
*   **Proposed Changes**:
    *   Define discriminated union `AppRoute`: `EmbedRoute`, `AssignRoute`, `EpisodeRoute`, `SparkRoute`, `ReferenceRoute` (`subjects | episodes | learn | glossary | teach | about`), and `AtlasRoute` (`{ mode: 'atlas'; view: '3d' | '2d'; focusChapterId?: string }`).
    *   Implement `parseRoute(url: string): AppRoute` enforcing strict precedence (`?embed=1` > `?assign=v1.<payload>` > `?model=...&ep=...` / `#/chapter/:id/ep/:n` > `#/spark` > reference views > `/` or `#/home` or `#/map` normalized to `AtlasRoute`).
    *   Implement `serializeRoute(route: AppRoute): string` and `navigate(route: AppRoute, replace?: boolean): void` as the single URL writer.

#### 2. `src/core/assignment.ts` (Create)

*   **Type / Scope**: Core TypeScript Module (Stateless Classroom Assignments & Proof Cards)
*   **Rationale**: Enables zero-backend classroom focus links and verifiable Proof Cards that function reliably on shared or wiped Chromebooks.
*   **Proposed Changes**:
    *   Define `AssignmentSpec` (`{ v: 1; id: string; title: string; chapterId: string; episodes: number[] }`), `AssignmentSessionState` (in-memory + `sessionStorage` mirror tracking completed episodes, distinct `failureStatesTested`, `firstTry`, `totalChecks`, and active foreground seconds), and `ProofCardData`.
    *   Implement `encodeAssignment(spec): string` and `decodeAssignment(raw): AssignmentSpec | null` using URL-safe Base64 with strict schema validation against `CHAPTER_CATALOG`.
    *   Implement `computeProofChecksum(card): string` producing deterministic `STEM-<6-char Base32>` over canonical normalized `v1|id|student|chapter|eps|failures|firstTry/total|activeMins|STEM3D_V1_SALT`.
    *   Implement `formatProofCardText(card): string` and `verifyProofCardText(rawText): { valid: boolean; parsed?: ProofCardData; reason?: string }` for `#/teach`'s local verifier.

#### 3. `src/core/progress.ts` (Modify)

*   **Type / Scope**: Core TypeScript Module (Local Persistence)
*   **Rationale**: Adds retention telemetry and spaced-review metadata while preserving existing student progress.
*   **Proposed Changes**:
    *   Migrate non-destructively from `stem_visual_progress_v1` to `stem_visual_progress_v2` on first load (keeping `v1` untouched for rollback).
    *   Add per-episode record fields: `completedAt`, `firstTry`, `totalChecks`, `failureStatesExplored`, `reviewStage` (`0..4`), and `nextReviewAt`.
    *   Add methods `recordEpisodeAttempt(...)`, `recordReviewOutcome(chapterId, episodeId, passedFirstTry, now)`, and `getEpisodeRecord(chapterId, episodeId)` while preserving existing public method signatures (`isCompleted`, `getTotalCompletedCount`, `getSparkStreak`, etc.).

#### 4. `src/core/spacedReview.ts` (Create)

*   **Type / Scope**: Core TypeScript Module (Deterministic Review Scheduler)
*   **Rationale**: Decouples fixed 4-step retention scheduling (`1d → 3d → 7d → 21d`) from UI rendering and storage serialization.
*   **Proposed Changes**:
    *   Export `REVIEW_INTERVAL_DAYS = [1, 3, 7, 21] as const`.
    *   Implement `computeNextReview(stage: number, passedFirstTry: boolean, nowMs: number): { nextStage: number; nextReviewAt: string | null }`.
    *   Implement `getDueReviews(progress: ProgressTracker, nowMs?: number): DueReviewItem[]` returning sorted due episodes and due chapter IDs (never invoked during `?assign=...` or `?embed=1`).

#### 5. `src/core/runner.ts` (Modify)

*   **Type / Scope**: Core TypeScript Module (Episode Execution Runner)
*   **Rationale**: Fixes step-back stalls and leaked interactive Promises when leaving or rewinding an episode.
*   **Proposed Changes**:
    *   Add `private abortHooks = new Set<() => void>()` and `registerAbort(tok: number, fn: () => void): () => void`.
    *   Invoke and clear every registered abort callback inside `nextToken()` so pending interactive waits reject immediately with `CancelledError`.

#### 6. `src/chapters/types.ts` (Modify)

*   **Type / Scope**: Shared TypeScript Contract Definitions
*   **Rationale**: Adds strongly typed contracts for failure-state experiments and real-world transfer challenges without breaking existing 58 episodes.
*   **Proposed Changes**:
    *   Define `ExperimentZoneResult` (`{ status: 'fail' | 'pass'; zoneId: string; headline: string; detail: string }`), `ExperimentSpec`, `ExperimentOutcome` (`{ finalValues: Record<string, number>; failureStatesTested: string[] }`), and `TransferChallengeSpec`.
    *   Extend `DirectorHelpers` with `experiment(spec: ExperimentSpec): Promise<ExperimentOutcome>` and `transferChallenge(spec: TransferChallengeSpec): Promise<{ firstTry: boolean }>`.

#### 7. `src/core/director.ts` (Create)

*   **Type / Scope**: Core TypeScript Module (Episode Direction & Active Learning Primitives)
*   **Rationale**: Extracts episode orchestration out of `src/main.ts` and makes every interactive helper cancellable and `fastForward`-safe.
*   **Proposed Changes**:
    *   Implement `createDirectorHelpers(...)` owning `caption`, `wait`, `shot`, `hint`, `choose`, `predict`, `waitForKey`, `runQuiz`, `experiment`, and `transferChallenge`.
    *   Fix `fastForward` so step-back (`←`) safely skips `waitForKey`, `choose`, `predict`, `experiment`, and `runQuiz` up to `targetStepIndex` without stalling, and registers abort hooks on `SheetRunner` for every async interaction.
    *   Implement `experiment()`: mounts live sliders in `#paramDock` with an explicit **Test / Commit** button and live zone-diagnosis panel; never auto-hides sliders on crossing a threshold; records every distinct `fail` `zoneId` encountered and passes telemetry to `ProgressTracker` and `AssignmentSession`.
    *   Implement `transferChallenge()` and upgrade `runQuiz()`: deterministically shuffle option order per episode run, surface per-distractor explanations, record first-try accuracy, and prevent skipping past comprehension checks without selecting the right rationale.

#### 8. `src/core/cameraRig.ts` (Modify)

*   **Type / Scope**: Core TypeScript Module (3D Camera Framing)
*   **Rationale**: Prevents `#playlistDrawer` from overlapping the left edge of 3D chapter models when opened on desktop.
*   **Proposed Changes**:
    *   Add `setViewportInset(inset: { left?: number; right?: number }): void` applied dynamically to effective `ShotMargin` values inside `refit()` without requiring per-chapter changes.

#### 9. `src/map/constellationData.ts` (Modify)

*   **Type / Scope**: Atlas Data Generator
*   **Rationale**: Replaces the stale 22-node static array with a single data-driven 62-episode / 15-chapter Atlas synced automatically to the curriculum registries.
*   **Proposed Changes**:
    *   Generate `ATLAS_CLUSTERS` (15 items: 5 subject X-columns × 3 tier Y-elevations) directly from `CHAPTER_CATALOG`, `MASTERCLASS_COURSES`, `CHAPTER_GUIDES`, and `CHAPTER_HOOKS`.
    *   Generate `ATLAS_EPISODE_NODES` (62 items) positioned on per-chapter orbital rings (`r = 1.05`) around each parent cluster.
    *   Retain curated cross-subject `CONSTELLATION_EDGES` (`kind: 'bridge'`) connecting chapter clusters and key episodes across disciplines, exporting backward-compatible aliases so existing tests and references migrate cleanly.

#### 10. `src/map/constellationStage.ts` (Modify)

*   **Type / Scope**: Three.js 3D Atlas Stage
*   **Rationale**: Implements two-level semantic zoom so initial `/` load stays light on Chromebooks while exposing all 62 episodes cleanly on zoom.
*   **Proposed Changes**:
    *   Render 15 chapter cluster cores, tier progress rings, amber spaced-review pulse rings (Explore mode only), and curated cross-subject bridges at overview level.
    *   Add `zoomIntoChapter(chapterId: string | null): void` that lazily creates/disposes the 4–6 orbital episode stars for the active chapter and returns the focused `ShotDefinition`.
    *   Add `refreshReviewPulses(dueChapterIds: Set<string>): void`.

#### 11. `src/map/mapView.ts` (Modify)

*   **Type / Scope**: Atlas HUD & 2D Accessible Fallback Controller
*   **Rationale**: Pairs the 3D Atlas with a keyboard-navigable 2D Atlas List, Option C automatic low-FPS fallback, and Explore spaced-review banner.
*   **Proposed Changes**:
    *   Add `render2DAtlasList(...)` displaying all 5 subjects × 3 tiers (15 chapters, 62 episodes, completion badges, due review indicators, and causal bridges) with full keyboard navigation (`Tab` / `Enter`).
    *   Add foreground FPS monitor (`document.visibilityState === 'visible'`, skip 3 warmup frames, sample 2.0 seconds) that automatically switches to 2D Atlas if median FPS `< 15` (or on WebGL failure) and exposes a `Try 3D Atlas` override button.
    *   Render a single dismissible spaced-review reminder pill in Explore mode (`N concepts ready for a 30s check`) launching a focused transfer review modal; never render in `?assign=...` mode.

#### 12. `src/ui/hud.ts` (Modify)

*   **Type / Scope**: Episode HUD & Dock Controller
*   **Rationale**: Collapses the cluttered 12-button topbar into 4 controls, adds the Journey-Scoped Breadcrumb, supports `experiment()` diagnosis UI, and renders the Classroom Proof Card overlay.
*   **Proposed Changes**:
    *   Replace 12 exposed topbar buttons with 4 controls: Journey Breadcrumb, Play/Pause, Sound, and `Tools ▾` popover (`Equations`, `3D Labels`, `Voice`, `Transcript`, `Reset View`, `Share`, `Embed`).
    *   Keep `#playlistDrawer` collapsed by default; invoke `cameraRig.setViewportInset` when toggled on desktop.
    *   Add `setJourneyMode('explore' | 'assign', breadcrumbSpec)` hiding off-assignment course switchers during Classroom Focus Mode.
    *   Add `showExperimentDock(...)` (live failure/pass diagnosis banner + **Test / Commit** button) and `showProofCardModal(session, onUnlockAtlas)` (local name/initials input, Copy Proof Card, Print Proof Card, and Unlock Explore Atlas button).

#### 13. `src/ui/landing.ts` (Modify)

*   **Type / Scope**: Reference Views & Educator Kit Controller
*   **Rationale**: Retires the competing `#/home` landing portal and 9-link sidebar, removes dead UI code, and upgrades `#/teach` with the Assignment Builder and Proof Card Verifier.
*   **Proposed Changes**:
    *   Remove dead `#homeMysteryBox` logic, dead `Notify Me` watchlist (`stem_tier_interest_v1`), and duplicate `#tierGrid` catalog dump on `#/subjects`.
    *   Fix `#teachEmbedBox` chip labels to display `<Subject> · <Chapter Title>` instead of repeated subject names.
    *   Add two educator tools inside `#/teach`: **Assignment Link Builder** (pick chapter + episode subset + optional title → copy `?assign=v1.<payload>`) and **Proof Card Verifier** (paste student Proof Card → show local checksum match/mismatch status).
    *   Delegate all route transitions to `src/core/router.ts`.

#### 14. `src/spark/dailySparkData.ts` (Modify)

*   **Type / Scope**: Daily Spark Challenge Pool
*   **Rationale**: Aligns Daily Spark with all 15 live chapters and eliminates prompts that give away numeric targets.
*   **Proposed Changes**:
    *   Expand `DAILY_SPARKS` to at least 15 challenges covering every live chapter across Tiers 1–3 via each chapter's existing `landingControl`.
    *   Rewrite answer-leaking prompts (`Shear Space to +0.50`, `Reverse the Tilt (-0.60)`, `Unzip to 60%`, `Dial a Quarter-Cycle Shift`) into conceptual physical mysteries whose tolerance evaluates the underlying scientific condition.

#### 15. `src/chapters/biotech/pcr-amplification/stage.ts` & `episodes.ts` (Modify)

*   **Type / Scope**: Flagship Vertical-Slice 3D Chapter
*   **Rationale**: Proves the full failure-state experimentation and real-world transfer loop end-to-end in Phase 1 before Phase 2 rewrites.
*   **Proposed Changes**:
    *   In `stage.ts`: add visual failure states—`setPrimerState('unbound' | 'nonspecific' | 'specific')` (showing scattered mis-bound primers below 45°C and detached primers above 68°C) and `setEnzymeState('stalled' | 'active' | 'denatured')` (visual dimming/shake above 88°C).
    *   In `episodes.ts`: replace all 4 auto-hiding slider blocks and 2-option checks with `c.experiment()` (live failure-zone diagnosis + *Test / Commit*) and `c.transferChallenge()` (3–4 option real-world clinical/forensic diagnostic scenarios).

#### 16. `src/main.ts` (Modify)

*   **Type / Scope**: Application Entry & Orchestrator
*   **Rationale**: Slims `src/main.ts` down to thin lifecycle coordination across `router.ts`, `director.ts`, `assignment.ts`, `spacedReview.ts`, Atlas 3D/2D, and HUD.
*   **Proposed Changes**:
    *   Boot directly into `parseRoute(location.href)` (defaulting `/` and `#/home` to the 15-cluster 3D Atlas with Option C automatic 2D fallback).
    *   Wire `AssignmentSession` lifecycle (active-time tracking paused on `visibilitychange`, Proof Card display upon finishing assigned episodes, suppression of spaced-review cues during `?assign=...`).
    *   Replace inline `DirectorHelpers` construction with `createDirectorHelpers(...)` from `src/core/director.ts`.

#### 17. `index.html` & `src/style.css` (Modify)

*   **Type / Scope**: Application Shell Markup & Stylesheet
*   **Rationale**: Removes competing chrome, stale hardcoded counts (`22` / `43` / `5`), and implements the clean Journey Breadcrumb, 4-control HUD, `Tools ▾` popover, 2D Atlas List, Proof Card modal, and `#/teach` Assignment Builder / Verifier layout.
*   **Proposed Changes**:
    *   Update top shell markup to replace the heavy 9-link left rail + Home portal hero with the persistent spatial Journey Breadcrumb header (`Atlas` · `Daily Spark` · `Glossary` · `2D/3D` · `Educators`).
    *   Refactor `#topbar` to strictly 4 visible controls + `#toolsPopover`; add `#atlas2dView`, `#proofCardModal`, `#reviewBanner`, `#teachAssignBuilder`, and `#teachVerifyBox`.
    *   Add responsive, high-contrast CSS rules for all new components and keyboard focus states (`:focus-visible`).

#### 18. `src/__tests__/platform.test.ts` (Modify)

*   **Type / Scope**: Automated Vitest Suite
*   **Rationale**: Verifies every new core engine invariant and prevents regressions across all 15 chapters / 62 episodes.
*   **Proposed Changes**:
    *   Add unit test suites for:
        *   `router.ts`: route precedence (`embed` > `assign` > `episode` > `spark` > `reference` > `atlas`), `#/home` redirect, and malformed `?assign=` fallback.
        *   `assignment.ts`: round-trip `?assign=v1.` encode/decode, deterministic Proof Card checksum verification, and mismatch detection when any field (student name, score, or failures tested) is tampered with.
        *   `progress.ts` & `spacedReview.ts`: non-destructive `v1 → v2` migration, `1d → 3d → 7d → 21d` interval progression, and reset-to-`1d` on missed review.
        *   `runner.ts` & `director.ts`: abort hook cleanup on `nextToken()`, `fastForward` step-back across `experiment()` and `waitForKey()`, and quiz option shuffling.
        *   `constellationData.ts`: 15 clusters and all 62 episodes generated 1-to-1 from registries with valid cross-subject bridges.
        *   `dailySparkData.ts`: coverage across all 15 live chapters and zero target-number leaks in prompt text.

### Verification Plan

*   **Static Type Checking**: `npm run typecheck` (`tsc --noEmit`) — must pass with 0 errors.
*   **Unit & Integrity Tests**: `npm test` (`vitest run`) — all existing 14 tests plus new Phase 1 module test suites must pass with 0 failures and >=85% branch coverage across `router.ts`, `assignment.ts`, `spacedReview.ts`, and `director.ts`.
*   **Production Build & Bundle Verification**: `npm run build` (`vite build`) — must pass with 0 errors and 0 warnings, confirming lazy chapter chunks remain code-split and `constellationStage` chunk stays lightweight.
*   **Manual Browser Verification (Brave / 1080p & 13-inch viewport)**:
    1.  Open `/` → confirm 15-cluster 3D Atlas boots cleanly, clicking a cluster zooms into orbital episode stars, and toggling `2D List` works via keyboard (`Tab`/`Enter`).
    2.  Simulate slow frame time (or WebGL disabled) → confirm automatic Option C fallback to 2D Atlas List with working `Try 3D Atlas` button.
    3.  Create an assignment link in `#/teach` (`pcr-amplification`, Ep 1–4) → open in a Private/Incognito window (empty `localStorage`) → verify 4-control HUD, failure states in PCR (`35°C`, `85°C`, `98°C`), transfer checks, Proof Card generation, and local verification in `#/teach`.
    4.  Test step-back (`←`) across sliders in `pcr-amplification` and an unrewritten chapter (e.g., `central-dogma`) → confirm zero stalls or orphaned audio/timers.
    5.  Verify `?embed=1&model=pcr-amplification` and `#/spark` across all 15 chapters.

--------------------------------------------------------------------------------

*Drafted with EGM*

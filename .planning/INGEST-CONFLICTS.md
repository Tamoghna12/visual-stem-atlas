## Conflict Detection Report

Generated: 2026-12-26
Project: Visual STEM Atlas (stem·3d) — v2.6.0 live codebase
Inputs: 7 classified docs (5 SPEC, 2 PRD; 0 ADR, 0 DOC, 0 UNKNOWN/low-confidence) cross-checked against each other and live v2.6.0 codebase (.planning/codebase/* + verified Wave 1-4 / CONCERNS.md fixes)
Precedence Rule: ADR > SPEC > PRD > DOC (LOCKED decisions cannot be silently auto-overridden)
Cross-Reference Cycle Check: PASS — 7 doc nodes, 2 doc-to-doc edges (AGENTS.md -> docs/BENCHMARK.md; docs/designs/student-first-learning-engine.md -> docs/MASTERCLASS_BLUEPRINT.md), 0 cycles detected, max traversal depth 1 (cap 50).

### BLOCKERS (4 — ALL RESOLVED BY USER ON 2026-12-26)

Bucket 3 — Unresolved Blockers. All 4 blockers were resolved by the user on 2026-12-26 (Option A selected for all 4), clearing the BLOCKER gate for `.planning/` bootstrap.

[BLOCKER] BLOCKER-01: Canonical visual aesthetic and design system contradiction (3-way conflict)
  Found:
    - source: PRODUCT.md (PROD-01, L29, L42, PRD, LOCKED — explicitly "volunteered as binding"): "Minimal dark research-lab / observatory aesthetic across all pages; no clutter or childish game visuals."
    - source: docs/SPEC.md (SPEC-04, SPEC-05, L9-L38, SPEC, GUIDELINE): "Sunlit Tactile Workshop" staged on a Carrara marble mid-century desk with sage wainscot backdrop (#7f9484), Paper Cream (#FFFDF6 -> #F4ECDC), Espresso Ink (#231D18), Crimson Ribbon (#B3262C), Fraunces + Courier Prime typography — explicitly rejecting floating neon molecules in a black void.
    - source: src/style.css (L1-L36), index.html (L32-L34), src/chapters/biology/central-dogma/stage.ts, .planning/codebase/CONVENTIONS.md (live shipped v2.6.0): Frosted Clinical Daylight / Lab-Paper light palette (--bg-canvas: #ebf2f5, --paper: #f7fafb, --card-warm: #fffdf8, --ink: #0f202e, --accent: #0e7490) with Plus Jakarta Sans, Instrument Serif, and JetBrains Mono; Central Dogma renders a light clinical CellularStage rather than a dark observatory or marble desk.
  Impact: Synthesis cannot lock brand visual direction, color tokens, or UI-SPEC rules without overturning either an explicitly binding PRD commitment or the entire shipped CSS/SVG/MCP-App design system.
  Resolution Options:
    A (Recommended): Lock the live shipped Frosted Clinical Daylight / Lab-Paper design system (#ebf2f5 / #fffdf8 / #0f202e / #0e7490, Plus Jakarta Sans + Instrument Serif + JetBrains Mono) as canonical; formally supersede PRODUCT.md (PROD-01) and archive docs/SPEC.md desk art direction as historical v0 reference.
    B: Enforce PRODUCT.md (PROD-01) dark research-lab / observatory aesthetic across all pages and schedule a full dark-theme overhaul of src/style.css, SVG charts, MCP App UI, and Three.js studio lighting.
    C: Keep Frosted Clinical Daylight as the default theme and schedule an optional Dark Observatory theme toggle (prefers-color-scheme + manual switch) to honor both directions.
  USER RESOLUTION (2026-12-26): **Option A** — Lock live Frosted Clinical Daylight / Lab-Paper palette (#ebf2f5 / #fffdf8) as canonical; supersede PRODUCT.md dark aesthetic.

[BLOCKER] BLOCKER-02: Root "/" and "#/home" landing experience & navigation shell (LOCKED SPEC vs. live router)
  Found:
    - source: docs/designs/student-first-learning-engine.md (SFLE-02 L51, SFLE-03 L193, L204-L208, SPEC, LOCKED — Alternative A explicitly rejected by author): Mandates booting "/" and redirecting "#/home" directly into the 3D Atlas (AtlasRoute), retiring the "#/home" Study Portal and left navigation rail (#rail) in favor of a minimal top spatial Journey Breadcrumb.
    - source: src/core/router.ts (L189-L208), index.html (L41-L80), src/ui/landing.ts, AGENTS.md (live shipped v2.6.0): Boots "/" and "#/home" into the Editorial Study Portal (mode: 'home') with the left #rail navigation sidebar (and even falls back to mode: 'home' on malformed ?assign= links at src/core/router.ts L111); the 3D/2D Knowledge Map is served only on explicit #/map, /map, or ?view=2d routes. (Note: docs/MASTERCLASS_BLUEPRINT.md MB-02 L26 also assumes the #/home live 3-second 3D micro-slider portal.)
  Impact: Contradicts a LOCKED author decision in a SPEC-level design doc against the shipped entry route, HTML shell, and SEO landing structure.
  Resolution Options:
    A (Recommended): Lock the live Editorial Study Portal (mode: 'home') + left #rail sidebar on "/" and "#/home" (with the 3D/2D Knowledge Map at #/map, /map, ?view=2d), formally superseding SFLE-03 and cleaning up the outdated doc-comment at src/core/router.ts L50-L51.
    B: Enforce SFLE-03 — switch "/" and "#/home" to boot directly into the 27-cluster 3D Atlas (with Option C automatic 2D fallback) and retire the #/home Study Portal and #rail sidebar in an upcoming phase.
    C: Keep Editorial Study Portal as default "/" for web/SEO arrivals, and add a localStorage-persisted "Default Home: Portal | 3D Atlas" preference so returning learners can boot straight into the Atlas.
  USER RESOLUTION (2026-12-26): **Option A** — Lock live Editorial Study Portal on `/` and `#/home` with `#rail`, keeping the 3D/2D Knowledge Map at `#/map`.

[BLOCKER] BLOCKER-03: "100% client-side / zero servers" commitment vs. shipped serverless MCP & Edge Middleware (LOCKED vs. LOCKED)
  Found:
    - source: docs/designs/student-first-learning-engine.md (SFLE-01, L38, L234, SPEC, LOCKED): "100% client-side, zero-backend architecture: zero servers, user accounts, databases, external telemetry, or LMS OAuth/LTI integrations... Zero network requests beyond static bundle assets and Google Fonts."
    - source: PRODUCT.md (PROD-03, L21, PRD, LOCKED): "100% client-side static web application (Three.js, TypeScript, Vite) hosted on Vercel; zero user accounts, zero tracking cookies, zero backend database for core learning."
    - source: AGENTS.md (AGENTS-LD-01, L6, L99, L175-L185, SPEC, LOCKED) and live api/mcp.js, middleware.ts, vercel.json (live shipped v2.6.0): Ships a production Vercel Node.js 22 Serverless Function (/api/mcp, Streamable HTTP JSON-RPC 2.0 MCP server) and Vercel Routing Middleware (middleware.ts enforcing real HTTP 404s, RFC 9457 Problem JSON, and Accept: text/markdown negotiation). Zero user accounts, zero databases, zero tracking cookies, and zero raw user CSV/PHI transmission remain strictly preserved.
  Impact: Direct LOCKED (SPEC: AGENTS-LD-01) vs. LOCKED (SPEC: SFLE-01, PRD: PROD-03) conflict over whether stateless server-side compute (/api/mcp + middleware.ts) is an approved first-class architectural pillar.
  Resolution Options:
    A (Recommended): Formalize the architectural invariant as "Zero-Backend / Zero-Database / Stateless Architecture": all browser learning, BYO-Data calculators, progress, and Proof Cards remain 100% client-side with zero accounts, zero DB, and zero user-data transmission, while stateless read-only serverless/edge adapters (/api/mcp and middleware.ts) are locked as first-class AI/GEO infrastructure.
    B: Enforce SFLE-01 literally ("zero servers") by retiring api/mcp.js and middleware.ts so the deployment is purely static files.
    C: Extract api/mcp.js into a separate companion repository/deployment so the main web app repo remains 100% static client-side while keeping the hosted MCP endpoint alive.
  USER RESOLUTION (2026-12-26): **Option A** — Formalize Zero-Database / Stateless Architecture: 100% client-side learning & calculators with stateless read-only `/api/mcp` and `middleware.ts` locked as first-class AI/GEO infrastructure.

[BLOCKER] BLOCKER-04: Proof Card canonical checksum schema & salt mismatch (LOCKED SPEC vs. live assignment.ts)
  Found:
    - source: docs/designs/student-first-learning-engine.md (SFLE-05, L53, L161, L275, SPEC, LOCKED): Locks canonical checksum input as 9 fixed fields with salt STEM3D_V1_SALT: v1|id|student|chapter|eps|failures|score|mins|STEM3D_V1_SALT (omitting variantSeed and explainBack).
    - source: src/core/assignment.ts (L39, L130-L150, live shipped v2.6.0), supported by AGENTS.md (L88, L111, SPEC) and PRODUCT.md (PROD-05, L14, L17, L43, PRD): Uses APP_SALT = 'STEM3D_V1_FORMATIVE_SALT_2026' and conditionally appends seed:<variantSeed> and exp:<explainBack> before the salt.
  Impact: The two checksum specifications produce incompatible STEM-XXXXXX verification codes. Reverting to SFLE-05 breaks verification for any Proof Cards generated under live v2.6.0 (and drops Causal Explain-Back and variantSeed from tamper detection); keeping live code overrides SFLE-05.
  Resolution Options:
    A (Recommended): Lock live src/core/assignment.ts v1 schema (APP_SALT = 'STEM3D_V1_FORMATIVE_SALT_2026' with optional seed: and exp: fields) as the canonical Proof Card spec, formally superseding SFLE-05 so existing Proof Cards and Causal Explain-Back remain valid.
    B: Revert src/core/assignment.ts to SFLE-05's exact STEM3D_V1_SALT and 9-field payload (breaking previously issued cards and excluding variantSeed/explainBack from checksum coverage).
    C: Keep the live salt as v1b and introduce a versioned v2 Proof Card header with dual-salt verification in verifyProofCardText().
  USER RESOLUTION (2026-12-26): **Option A** — Lock live `src/core/assignment.ts` schema (`STEM3D_V1_FORMATIVE_SALT_2026` + optional `seed:` and `exp:` fields) and supersede the older 9-field `STEM3D_V1_SALT` spec.

### WARNINGS (6)

Bucket 2 — Competing Variants. Non-blocking product positioning, scope, terminology, and engineering policy alternatives that should be clarified before or during roadmap generation.

[WARNING] VARIANT-01: Primary target audience positioning (K-12/AP/IB/intro college vs. graduate/PhD Bio-AI & Bioinformatics researchers)
  Found:
    - source: PRODUCT.md (L8, L11, PRD): Defines primary audience as "High school, AP, IB, and introductory college STEM students and teachers" across 5 disciplines (Mathematics, Physics, Chemistry, Biology, Biotechnology).
    - source: AGENTS.md (L14, L67, L84-L87, SPEC) and live src/registry/subjects.ts, src/diagnostic/diagnosticEngine.ts, src/calculators/statsEngine.ts, docs/BENCHMARK.md: Expands heavily into graduate/PhD computational biology, wet-lab biostatistics, ML for Bio (phd-bio-ai diagnostic track, DESeq2 volcano, Kaplan-Meier, SAM/BAM/AGP exact calculators), and AI-agent evaluation (STEM-Lab-Bench RL gym) across 8 disciplines.
  Impact: Downstream PROJECT.md value proposition, onboarding copy, and roadmap prioritization differ depending on whether both audiences are co-equal primary personas or whether PhD/Bio-AI is a distinct Advanced Track.
  -> Decide whether to formalize a dual-persona positioning (Foundational STEM K-12/Undergrad + Graduate/Research Computational Bio & AI) or designate one as primary.

[WARNING] VARIANT-02: Free core vs. monetization boundary (PRODUCT.md planned monetization vs. live free Educator Studio & embeds)
  Found:
    - source: PRODUCT.md (PROD-02 L23, PROD-04 L24, PRD, LOCKED): Locks 20 chapters, 82 guided 3D labs, and basic Proof Cards as free and zero-login, while reserving "commercial white-label embed licenses (?embed=1), printable lab packets, or optional Teacher Pro workflow tools" as planned monetization paths.
    - source: AGENTS.md (L88-L92, L110-L115, SPEC) and live src/ui/educatorStudio.ts, src/core/educatorKit.ts, src/core/authorKit.ts: Ships all 27 chapters, 110 labs, ?embed=1 (plus MCP atlas_build_embed), batch CSV Proof Card grader (#/teach?tab=grader), Custom Lab Authoring Studio (#/teach?tab=author), 7 Educator Course Packs, 6 exact calculators, and 32-item diagnostic 100% free and zero-login.
  Impact: Ambiguity over whether Chapters 21-27, Educator Studio tools, and standard ?embed=1 remain permanently free while monetization is strictly white-label branding removal / institutional print packets / hosted Pro LMS sync, or whether any shipped features are considered future Pro-tier candidates.
  -> Clarify the exact free-forever boundary (e.g., all current v2.6.0 features stay free forever; monetization strictly covers white-label embed branding removal, printable packets, or optional future institutional Pro tools).

[WARNING] VARIANT-03: Proof Card integrity positioning ("tamper-evident" vs. "non-cryptographic formative check")
  Found:
    - source: PRODUCT.md (PROD-05, L14, L43, PRD) and AGENTS.md (L88, SPEC): Describe Proof Cards as "tamper-evident STEM-XXXXXX Proof Cards" and "process-verified accountability."
    - source: docs/designs/student-first-learning-engine.md (SFLE-05, L42, L53, L234, SPEC) and .planning/codebase/CONCERNS.md (L121-L125): Explicitly note that public client-side salts + 30-bit FNV-1a checksums (STEM-XXXXXX, CERT-XXXXXX) are forgeable by anyone inspecting the bundle or GitHub repo, and must be positioned strictly as formative integrity checks deterring casual text edits — not cryptographic anti-cheat.
  Impact: Overstating cryptographic tamper-resistance risks educator trust if students forge codes from public source.
  -> Standardize terminology across PROJECT.md, AGENTS.md, PRODUCT.md, passportModal.ts, and educatorStudio.ts as "formative integrity checksum (deters casual edits; not cryptographic proctoring)."

[WARNING] VARIANT-04: Coverage of the 12 legacy episodes lacking c.experiment() / deterministic evaluate() failure zones
  Found:
    - source: PRODUCT.md (L14, PRD): Asserts "every episode pairs a deterministic 3D simulation with a Predict -> Failure-First Experiment -> Transfer Challenge loop."
    - source: AGENTS.md (L14, SPEC): Summarizes "110 interactive 3D labs."
    - source: docs/BENCHMARK.md (L5, L14, SPEC), docs/designs/student-first-learning-engine.md (L39, L248, SPEC), and .planning/codebase/CONCERNS.md (L61-L65): Confirm 98 of 110 episodes expose c.experiment() with deterministic evaluate() zones, while 12 legacy episodes (e.g., central-dogma) still use older showSliders/runQuiz flows and return evaluation: null in atlas_step_lab / are excluded from StemLabEnv.
  Impact: Creates an inconsistency between "110 labs" marketing copy and the 98-task StemLabEnv benchmark / headless evaluator.
  -> Choose whether to schedule migrating the remaining 12 legacy episodes onto c.experiment() (110/110 parity) or explicitly document them as guided-diorama episodes distinct from evaluated c.experiment() labs.

[WARNING] VARIANT-05: Roadmap priority across competing open workstreams (5 planned Tier 3-4 courses vs. Phase 2 rewrites / 3D raycast probes vs. engineering & audit hardening)
  Found:
    - source: src/registry/courseTiers.ts (L392-L468, L566-L606) and docs/MASTERCLASS_BLUEPRINT.md (MB-07, L45, PRD): Declare 5 unimplemented "Planned" courses (bioinfo-mechanisms, bioinfo-frontiers, bioinfo-systems, bio-ai-frontiers, bio-ai-systems) needed to complete the 4-tier matrix across all 8 disciplines.
    - source: docs/designs/student-first-learning-engine.md (L248-L249, SPEC): Calls for Phase 2 rewrites of remaining legacy episodes + direct 3D raycast manipulation probes on chapter actors.
    - source: .planning/codebase/CONCERNS.md (L130-L227) and docs/SCIENTIFIC_AUDIT.md (L1-L63, SPEC): Identify missing CI/GitHub Actions workflow, zero DOM/UI/geoPlugin automated tests, un-audited Chapter 27 (bioinformatics-fundamentals) & bioinfo calculator differential verification, stale 252-task baselines in docs/BENCHMARK.md, tsconfig.node.json blind spots, and scaling/perf items (p1.* URL length bitmask, style.css splitting, volcano CSV downsampling, headlessRunner.ts concurrency isolation, main.ts mode state machine).
  Impact: Multiple valid milestone candidates compete for the next phase sequence in ROADMAP.md.
  -> Prioritize milestone order before roadmap generation (e.g., Hardening + Audit Parity + Legacy 12 Rewrites first, then the 5 Planned Bio-AI/Bioinformatics courses, or vice versa).

[WARNING] VARIANT-06: Zero-new-Function() policy scope (first-party authoring parser vs. transitive Zod v4 inside MCP App bundle)
  Found:
    - source: AGENTS.md (AGENTS-LD-09, L192, SPEC, LOCKED): "All custom lab formula parsing uses the recursive-descent parser evaluateSafeFormula in src/core/authorKit.ts" (zero eval()/new Function()).
    - source: .planning/codebase/CONVENTIONS.md (L126): Generalizes to "Never use eval(), new Function(), or dynamic code execution anywhere in the repo."
    - source: .planning/codebase/CONCERNS.md (L40-L43, L196-L199): Reports that @modelcontextprotocol/ext-apps (^2.2.0) transitively bundles Zod v4 (~230 KB minified, including Zod's new Function() JIT compiler Br.compile()) into src/harness/mcpAppHtml.generated.ts (239 KB).
  Impact: Strict CSP host sandboxes for SEP-1865 MCP Apps may block or penalize new Function() and 239 KB inline HTML payloads even though first-party src/core/authorKit.ts is 100% clean.
  -> Decide whether to scope zero-new-Function() strictly to first-party authoring/runtime code (keeping @modelcontextprotocol/ext-apps pinned) or replace the MCP App client wrapper with a thin <4 KB zero-Zod postMessage JSON-RPC bridge.

### INFO (7)

Bucket 1 — Auto-Resolved. Conflicts cleanly resolved by precedence rule (ADR > SPEC > PRD > DOC) or superseded historical point-in-time snapshots verified against live v2.6.0 code.

[INFO] INFO-01: Auto-resolved — Historical catalog, episode, GEO page, and benchmark count drift across older docs
  Note:
    - source: AGENTS.md (L14, L99-L177, SPEC, precedenceRank 2) and live v2.6.0 codebase win over lower-precedence PRDs and earlier point-in-time snapshots:
      * source: PRODUCT.md (L14-L38, PRD, precedenceRank 3): 5 disciplines, 20 chapters, 82 labs, 20 Debug-AI, 20 Sparks, 5 pathways, 114 HTML pages, 22 JSON APIs.
      * source: docs/designs/student-first-learning-engine.md (L11-L35, SPEC, Proposed 2026-12-22): 5 disciplines, 15 chapters, 62 episodes, 15 Sparks, 14 Vitest tests.
      * source: docs/MASTERCLASS_BLUEPRINT.md (L27, L45, PRD, precedenceRank 3): 5 disciplines, 3 tiers.
      * source: docs/SCIENTIFIC_AUDIT.md (L5-L7, L58-L62, SPEC, 2026-12-25 snapshot): 26 chapters, 5 calculators, 252 bench tasks, 146 GEO pages, 7/7 test files.
      * source: docs/BENCHMARK.md (L44-L50, SPEC): Measured Reference Baselines table still lists pre-Bioinformatics 252-task denominators (94 labs, 26 sparks, 26 Debug-AI, 106 transfer) contradicting L5 and L11-L18 of the same document (262 tasks: 98/27/27/110).
    - Canonical verified v2.6.0 baseline: version 2.6.0, 8 disciplines, 27 live chapters (+5 planned), 110 episodes (98 c.experiment() labs), 177 glossary terms, 27 Debug-the-AI cases, 27 Daily Sparks, 7 pathways, 6 calculators, 32 diagnostic items, 7 educator course packs, 151 static GEO pages, 262 STEM-Lab-Bench tasks, 64/64 Vitest tests.

[INFO] INFO-02: Auto-resolved — Mastery tier expansion (3 tiers -> 4 tiers)
  Note:
    - source: docs/MASTERCLASS_BLUEPRINT.md (MB-07, L45, PRD) and docs/designs/student-first-learning-engine.md (L98, SPEC, Proposed) describe 3 tiers (Foundations, Mechanisms, Frontiers).
    - source: PRODUCT.md (L22, PRD), AGENTS.md (SPEC), and live src/registry/courseTiers.ts (L12-L36) + fixed src/ui/hud.ts implement 4 tiers (Foundations, Mechanisms, Frontiers, Systems).
    - Resolved to the 4-tier architecture; stale JSDoc comment at src/registry/courseTiers.ts L53 ("3-tier ... 5 STEM disciplines") flagged for cleanup.

[INFO] INFO-03: Auto-resolved — Chapter 1 title & standalone diorama framing vs. modular 27-chapter plugin architecture
  Note:
    - source: docs/SPEC.md (SPEC-01, L1-L5, SPEC) describes "From Tape to Shape" as a standalone single-chapter diorama (4 playlists, 6 sheets).
    - source: src/chapters/biology/central-dogma/index.ts (L13) and AGENTS.md (L173, SPEC) ship it as "From DNA to Protein" (central-dogma), one of 27 lazy-loaded ChapterModule plugins.
    - Resolved to modular 27-chapter plugin architecture while retaining SPEC-02 (28-iteration framing-aware camera solver in src/core/cameraRig.ts) and SPEC-03 (zero-asset procedural Web Audio API in src/core/audio.ts) as active locked invariants.

[INFO] INFO-04: Auto-resolved — Additive URL routes beyond Phase 1 router list
  Note:
    - source: docs/designs/student-first-learning-engine.md (SFLE-02, L88-L94, SPEC, Proposed 2026-12-22) defines 6 route levels ending at Phase 1 (embed, assign, episode, spark, 6 reference views, atlas).
    - source: AGENTS.md (L133-L148, SPEC) and live src/core/router.ts (L53-L207) extend the canonical router additively with ?sandbox=1, #/debug-ai, /tools, /diagnostic, ?passport=p1.*, d1.* diagnostic reports, and c1.* custom authored labs.
    - Additive post-Phase-1 routes are accepted as canonical; the separate "/" and "#/home" default-destination conflict is escalated in BLOCKER-02.

[INFO] INFO-05: Auto-resolved — Phase 1 catalog freeze non-goal superseded by shipped catalog growth
  Note:
    - source: docs/designs/student-first-learning-engine.md (L40, SFLE-08 L235, SPEC, Proposed 2026-12-22) declared a Phase 1 non-goal ("No New Chapters Beyond 15 / 62") and capped overview Atlas clusters at 15.
    - source: AGENTS.md (L14, SPEC) and live src/registry/subjects.ts + src/map/constellationData.ts have since expanded to 27 live chapters / 110 episodes / 27 clusters.
    - Time-boxed Phase 1 freeze is superseded; SFLE-08's underlying performance invariant (lazy per-chapter Vite chunking + two-level lazy orbital star mounting) remains locked and active.

[INFO] INFO-06: Auto-resolved — MASTERCLASS_BLUEPRINT.md Phase A-D implementation status lag
  Note:
    - source: docs/MASTERCLASS_BLUEPRINT.md (L34-L46, PRD) still labels Phase A as "(Active)" and Phases B-D as unstarted future phases.
    - source: Live v2.6.0 codebase (.planning/codebase/ARCHITECTURE.md) has shipped Phase A (LandingControlSpec, src/registry/hooks.ts, predict(), Vite chunking, Vitest), Phase B (3D/2D Knowledge Map), Phase C (?embed=1, Copy Embed, Daily Spark, static GEO URLs), and Phase D (4-tier courses + Web Speech narrator.ts & transcript).
    - Resolved to shipped status; remaining expansion work is tracked under open roadmap candidates in SYNTHESIS.md.

[INFO] INFO-07: Auto-resolved — Scientific audit snapshot predates Chapter 27 (bioinformatics-fundamentals) & bioinfo calculator
  Note:
    - source: docs/SCIENTIFIC_AUDIT.md (L3-L7, L58-L62, SPEC, dated 2026-12-25) records differential verification of 26 chapters and 5 statistical calculators against scipy 1.18.1 and scikit-learn 1.9.0.
    - source: .planning/codebase/CONCERNS.md (L214-L217) and live src/chapters/bioinformatics/bioinformatics-fundamentals/ + src/calculators/statsEngine.ts confirm Chapter 27 and the 6th calculator (bioinfo) were added after 2026-12-25.
    - Point-in-time counts (26 chapters, 5 calculators, 252 tasks, 146 pages) auto-resolve to v2.6.0; formal external-tool audit of Chapter 27 and bioinfo (against samtools flags, agp-validator, assembly-stats) is recorded in SYNTHESIS.md Open Roadmap Candidates.

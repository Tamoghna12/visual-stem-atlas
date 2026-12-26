# Codebase Concerns

**Analysis Date:** 2026-12-26

## Tech Debt

**Widespread Documentation, Metadata & Count Drift (Post-Bioinformatics Addition):**
- Issue: Commit `e08f1dcc` added the 8th discipline (`bioinformatics`) and 27th live chapter (`bioinformatics-fundamentals`), updating runtime registries to **8 disciplines, 27 live chapters, 110 episodes, 177 glossary terms, 27 Debug-the-AI cases, 27 Daily Sparks, 7 pathways, 6 calculators, 32 diagnostic items, 7 educator course packs, 151 static GEO pages, and 262 STEM-Lab-Bench tasks**. However, hardcoded counts across docs, SEO HTML generators, `index.html`, and MCP tool descriptions were left on older snapshots (`26`/`106`/`165`/`7`/`5`/`28`/`6`/`146`/`252`, or legacy `20`/`82`/`15`/`62`/`5`).
- Files:
  - `README.md:3,28,33,73,103,115,127,139,165,171` (lists 7 disciplines, 26 chapters, 106 labs, 165 glossary terms, 26 Debug-AI, 26 sparks, 6 pathways, 5 calculators, 28 diagnostic items, 6 packs, 146 pages, 252 bench tasks)
  - `AGENTS.md:14,72,96,133,157` (lists 7 disciplines, 26 chapters, 106 labs, 165 glossary terms, 26 Debug-AI, 6 pathways, 5 calculators, 28 diagnostic items, 146 pages, 252 tasks)
  - `CLAUDE.md:8` (`146 static GEO pages`)
  - `.github/copilot-instructions.md:8,14` (`146 static GEO pages`, `5 client-side CSV tools`)
  - `skills/visual-stem-atlas/SKILL.md:3,18-32` (`v2.5.0`, 7 disciplines, 26 chapters, 106 labs, 165 glossary, 26 Debug-AI, 6 pathways, 5 calculators, 28-item diagnostic)
  - `PRODUCT.md:14,17,24-25,35-38` (frozen at 20 chapters, 82 labs, 5 disciplines, 20 Debug-AI, 20 sparks, 114 HTML pages)
  - `docs/BENCHMARK.md:5,11-18,37,43,66` (lists 26 chapters, 94 labs, 26 sparks, 26 Debug-AI, 106 transfer = 252 tasks; live code now produces 262 tasks: 98 labs, 27 sparks, 27 Debug-AI, 110 transfer)
  - `src/harness/mcpServer.ts:69,138,161,206,274,280` (tool/resource descriptions hardcode `26` courses, `106` labs, `165` glossary, `26` Debug-AI, `7` disciplines, `5` calculators — contradicting the `enum` of 6 tools on line `212` and `initialize` instructions on line `989`)
  - `scripts/geoPlugin.ts:119-120,168-176,421,432,451,467,482,529,624,630` (`allSubjectsText` omits Bioinformatics; `knowsAbout` lists only 5 disciplines; `/learn/` hardcodes `15` chapters / `62` episodes / `5` disciplines; `/subjects/` title hardcodes `All 15`; `/map/` hardcodes `5 STEM Pillars`; `/teach/` says `6 curated Course Packs` while `llms.txt` line `1166` says `7`)
  - `index.html:16,24,196,200-201,227,229,239,242,264,276,278,281,415,417` (static HTML OG/Twitter tags, Debug-AI card, Subjects header, Map banner, Learn/Glossary headers hardcode `26`/`106`/`165`/`7`/`20` and omit Bioinformatics)
  - `middleware.ts:183` (404 HTML link hardcodes `All 26 Courses`)
  - `src/ui/educatorStudio.ts:247` (heading hardcodes `6 Curated Syllabi` while `EDUCATOR_COURSE_PACKS` in `src/core/educatorKit.ts:34-127` has 7 packs)
  - Stale comments in `src/debugAi/debugAiData.ts:34` (`20 realistic cases`), `src/spark/dailySparkData.ts:24` (`15 interactive challenges`), `src/registry/courseTiers.ts:53` (`3-tier ... 5 STEM disciplines`), `src/map/constellationData.ts:60,84,115,163` (`5 disciplines`, `15 clusters`, `62 stars`), `src/map/constellationStage.ts:57,136` (`15 clusters`), `src/harness/headlessRunner.ts:449` (`26 courses, 106 labs`), `src/bench/gymEnv.ts:297` (`26 Daily Sparks`)
- Impact: AI agents reading `AGENTS.md`, `SKILL.md`, `tools/list`, or `/llms.txt` fail to discover `bioinformatics-fundamentals` and the `bioinfo` calculator; search engines index contradictory SEO titles (`All 15 Courses` on `/subjects/`, `15 chapters / 62 episodes` on `/learn/`).
- Fix approach: Derive all counts and discipline lists dynamically from `SUBJECTS`, `CHAPTER_CATALOG`, `TOTAL_EPISODES_COUNT`, `ALL_GLOSSARY_TERMS`, `DEBUG_AI_CASES`, `EDUCATOR_COURSE_PACKS`, and `DIAGNOSTIC_ITEMS` inside `scripts/geoPlugin.ts`, `src/harness/mcpServer.ts`, `src/ui/educatorStudio.ts`, and `middleware.ts`, and add a Vitest sync check for `index.html`, `README.md`, and `AGENTS.md`.

**Four-Way Version String Drift:**
- Issue: Four distinct release versions exist simultaneously across manifests, runtime bundles, and MCP endpoints:
  - `package.json:4` → `"2.2.0"`
  - `src/harness/mcpAppClient.ts:43` and `src/main.ts:357` (`__STEM_ATLAS_AGENT__.version`) → `"2.3.0"`
  - `src/harness/mcpServer.ts:43` (`MCP_SERVER_INFO.version`), `scripts/geoPlugin.ts:563,932` (`catalog.json` / `openapi.json`), `AGENTS.md:67`, `SKILL.md:3` → `"2.5.0"`
  - `src/harness/mcpServer.ts:989` (`initialize` instructions) → `"v2.6.0"`
- Files: `package.json`, `src/harness/mcpAppClient.ts`, `src/main.ts`, `src/harness/mcpServer.ts`, `scripts/geoPlugin.ts`
- Impact: Breaks MCP client version negotiation logs, confuses API consumers comparing `/api/mcp` `serverInfo.version` (`2.5.0`) against `instructions` (`v2.6.0`), and invalidates changelog traceability.
- Fix approach: Export a single `APP_VERSION` constant (or read `package.json` at build time via Vite `define` / esbuild `define`) and reference it everywhere.

**Duplicated Route Manifest Without Automated Parity Verification:**
- Issue: `middleware.ts:9-71` copies `STATIC_PAGE_PATHS`, `CHAPTER_EPISODE_MANIFEST`, `VALID_STATIC_PATHS`, and `VALID_API_PATHS` verbatim from `src/registry/routeManifest.ts:7-67` rather than importing them. While both files currently match (27 chapters / 110 episodes / 14 static pages), `src/__tests__/platform.test.ts:660-668` only tests `src/registry/routeManifest.ts` and never reads or executes `middleware.ts`.
- Files: `middleware.ts`, `src/registry/routeManifest.ts`, `src/__tests__/platform.test.ts`
- Impact: Adding a new chapter or static route and forgetting `middleware.ts` causes production Vercel Edge/Node middleware to return HTTP `404` for valid live pages and `/api/chapters/<id>.json` endpoints while all Vitest tests still pass.
- Fix approach: Import `STATIC_PAGE_PATHS`, `VALID_STATIC_PATHS`, and `VALID_API_PATHS` directly from `./src/registry/routeManifest` in `middleware.ts` (keeping `routeManifest.ts` dependency-free as already documented), or add a Vitest test importing `middleware.ts` and asserting route parity + 404/Markdown behavior.

**Generated Build Artifacts Checked Into Git (`api/mcp.js` & `mcpAppHtml.generated.ts`):**
- Issue: `api/mcp.js` (30,090 lines, unminified) and `src/harness/mcpAppHtml.generated.ts` (239 KB single-line file) are tracked in git and must be manually regenerated via `npm run build` (`scripts/buildMcpFunction.mjs`). Additionally, `src/harness/mcpAppHtml.generated.ts` embeds the entire Zod v4 runtime (~230 KB minified, pulled transitively by `@modelcontextprotocol/ext-apps`), including Zod's `new Function()` JIT compiler (`Br.compile()`), contradicting the repo's zero-`new Function()` discipline.
- Files: `api/mcp.js`, `src/harness/mcpAppHtml.generated.ts`, `scripts/buildMcpFunction.mjs`
- Impact: Noisy git diffs (30k-line files), risk of deploying stale `api/mcp.js` if a contributor edits `src/harness/*` or `src/chapters/*` without rebuilding, and bloated MCP App HTML payloads sent over JSON-RPC `resources/read`.
- Fix approach: Keep `npm run build` in Vercel CI (`vercel.json` already runs `npm run build`), evaluate whether `api/mcp.js` can be minified or generated during build, and add a CI freshness check ensuring generated outputs match source.

**Canonical Origin Fallback Mismatch:**
- Issue: `scripts/geoPlugin.ts:116` falls back to `'https://visual-stem-atlas.org'` (and `geoPlugin.ts:189,195,938` references `contact@visual-stem-atlas.org`), whereas production deployment, `AGENTS.md`, `README.md`, `index.html`, `src/harness/headlessRunner.ts:27`, and `src/diagnostic/diagnosticEngine.ts:88` use `'https://visual-stem-atlas.vercel.app'`.
- Files: `scripts/geoPlugin.ts`, `index.html`, `src/harness/headlessRunner.ts`, `src/diagnostic/diagnosticEngine.ts`
- Impact: Local builds without `VITE_SITE_URL` / `VERCEL_PROJECT_PRODUCTION_URL` emit broken canonical URLs, `sitemap.xml`, `openapi.json`, and `llms.txt` pointing to an unhosted `.org` domain.
- Fix approach: Align the fallback constant in `scripts/geoPlugin.ts:116` to `https://visual-stem-atlas.vercel.app` (or read from a single shared site-config constant).

**Untracked Workspace Clutter & Minimal `.gitignore`:**
- Issue: `git status` shows 12 untracked top-level directories/files in the repo root: `.gemini/`, `.impeccable/`, `PRODUCT.md`, `bang-promo/`, `promo-chapters/`, `promo-launch/`, `promo-micro-auroc/`, `promo-micro-leakage/`, `promo-v2-vertical/`, `promo-v2/`, `promo-video/`, `promo-vox-reel/`. `.gitignore` only lists 7 entries (`node_modules/`, `dist/`, `.vercel/`, `.env`, `.env.local`, `.DS_Store`, `Thumbs.db`).
- Files: `.gitignore`
- Impact: Easy to accidentally `git add .` gigabytes of video render projects or local agent metadata; slows IDE indexing and file searches.
- Fix approach: Add `.gemini/`, `.impeccable/`, `promo-*/`, `bang-promo/`, `datasets/`, and `reports/` to `.gitignore`, and decide whether to update or remove `PRODUCT.md`.

**Legacy Chapter Episodes Missing `c.experiment()` / `c.transferChallenge()`:**
- Issue: `docs/designs/student-first-learning-engine.md` deferred Phase 2 rewrites of older chapters. Across 110 live episodes, 98 expose `c.experiment()` with deterministic `evaluate()` zones (94 pre-bioinfo + 4 bioinfo), leaving 12 legacy episodes using older `showSliders`/`runQuiz` flows without failure-state evaluation.
- Files: `docs/designs/student-first-learning-engine.md`, `src/chapters/biology/central-dogma/episodes.ts`, `src/bench/gymEnv.ts`
- Impact: Those 12 episodes are omitted from `STEM-Lab-Bench`'s `StemLabEnv` track and provide weaker failure-first diagnostics in `atlas_step_lab` (`evaluation: null`).
- Fix approach: Audit `listAllInteractiveLabIds()` output against `TOTAL_EPISODES_COUNT` (110) and migrate the remaining 12 episodes onto `c.experiment()`.

## Known Bugs

**In-Episode HUD Model Switcher Drops Tier 4 (`systems`) & Truncates New Disciplines:**
- Symptoms: Inside any Tier 4 chapter (`atp-synthase`, `dna-sequencing`, `chemical-equilibrium`, `thermodynamics-entropy`, `calculus-gradient`, `survival-causal-bio`), the `#playlistDrawer` tier switcher only renders `T1`, `T2`, `T3` buttons — there is no `T4` button, and `activeTierCourse` falsely highlights `T3` (`frontiers`). Additionally, `shortLabel` only maps the original 5 subjects, omitting `bioinformatics`, `biostats`, and `bio-ai`.
- Files: `src/ui/hud.ts:413-459`
- Trigger: Open any Tier 4 chapter (e.g., `/?model=atp-synthase&ep=1`) and open the Walkthrough drawer (`L`).
- Workaround: Navigate via `#/subjects` or `#/home` instead of the in-episode HUD switcher. Fix by including `'systems'` in `tierOrder` (line `423`), deriving `activeTierCourse` from `MASTERCLASS_COURSES.find((c) => c.liveChapterId === activeId)?.tier`, and matching `shortLabel` to `src/ui/landing.ts:131-140`.

**Malformed XML in Custom Lab SVG Export (`<` Unescaped in `<text>`):**
- Symptoms: Downloaded or standalone-rendered SVGs from the Custom Lab Authoring Kit fail XML parsing when any rule uses `<` or `<=` (such as all three built-in starter templates in `AUTHOR_STARTER_TEMPLATES`).
- Files: `src/core/authorKit.ts:487`
- Trigger: `renderCustomLabCurveSvg()` interpolates `${r.status.toUpperCase()} ${r.comparator} ${r.threshold}` directly inside `<text>...</text>` without passing `r.comparator` through `escXml()`. This outputs invalid XML like `<text ...>FAIL < 35</text>`.
- Workaround: Browser HTML5 `innerHTML` parser tolerates it leniently, so it appears to render inside `#authSvgWrap`, but standalone `.svg` viewers reject it. Wrap `${escXml(r.comparator)}` in `escXml()`.

## Security Considerations

**CRITICAL — DOM XSS via Unescaped Double Quotes in Custom Lab Share Links (`#/teach?tab=author&lab=c1.*`):**
- Risk: Clicking a crafted `#/teach?tab=author&lab=c1.<base64url>` link executes arbitrary JavaScript in the victim's browser origin (allowing theft/corruption of `localStorage` progress and arbitrary DOM spoofing).
- Files: `src/ui/educatorStudio.ts:31,83-92,639,650,655,659,673-675,695-696,727-728`, `src/core/authorKit.ts:395-433`
- Current mitigation: `esc()` in `src/ui/educatorStudio.ts:31` only escapes `&`, `<`, `>` — it does **not** escape `"` (`&quot;`) or `'` (`&#39;`). Meanwhile, `renderAuthorTab()` interpolates untrusted decoded `c1.*` fields into double-quoted HTML attributes (`value="${esc(spec.title)}"`, etc.). Worse, `validateCustomLabSpec()` (`src/core/authorKit.ts:395-433`) never validates `s.step`, `r.threshold`, `r.comparator`, `r.status`, `r.headline`, `r.detail`, `defaultZone`, `metricUnit`, or `id`, so crafted non-numeric strings in `s.step` or `r.threshold` break directly into raw `innerHTML`.
- Recommendations:
  1. Replace every local `esc()` helper across `src/ui/*`, `src/map/*`, `src/debugAi/*`, `src/spark/*` with one shared `escapeHtml()` helper that escapes `&`, `<`, `>`, `"`, and `'`.
  2. Harden `validateCustomLabSpec()` to strictly validate all string/number/enum fields (`step > 0`, finite `threshold`, `comparator` in `['<','<=','>','>=']`, `status` in `['fail','pass']`, required `defaultZone`, length caps, safe `id` regex).

**CRITICAL — Stored / URL-Triggered DOM XSS via Learning Passport Sync Link (`?passport=p1.*`):**
- Risk: Opening a crafted `/?passport=p1.<base64url>` link persists an attacker-controlled `name` into `localStorage` (`stem_atlas_learner_name_v1`) at `src/main.ts:331`. When the user later opens the Learning Passport modal, `src/ui/passportModal.ts:104` renders `value="${esc(name)}"` using an `esc()` helper (`passportModal.ts:12`) that does **not** escape `"`, and `passportModal.ts:142` immediately auto-focuses `#ppNameInput` — firing an injected `" onfocus="..."` payload automatically.
- Files: `src/main.ts:328-334`, `src/ui/passportModal.ts:12,104,142`
- Current mitigation: `decodePassportToken()` caps `name` at 64 characters (`src/core/passport.ts:102`), which is long enough for XSS payloads.
- Recommendations: Escape `"` and `'` in `esc()`, or assign `nameInput.value = name` programmatically via DOM property rather than string interpolation into `innerHTML`.

**HIGH — HTML Attribute Injection in MCP `atlas_build_embed` Tool Output:**
- Risk: `src/harness/mcpServer.ts:532-539` interpolates untrusted `args.width` and `args.height` directly into `<iframe src="${embedUrl}" ... width="${width}" height="${height}" ...>` without escaping or numeric/CSS validation. A prompt-injected or malicious MCP caller can break out of `width="..."` and inject event handlers or extra HTML into `iframeHtml` that host apps or users paste into LMS/docs pages.
- Files: `src/harness/mcpServer.ts:532-540`
- Current mitigation: None on `width`/`height`; `ch.title` is also unescaped.
- Recommendations: Validate `width` and `height` against `/^\d{1,4}(%|px)?$/` (fallback to `'100%'` / `'480'`) and HTML-attribute-escape `ch.title` and `embedUrl`.

**MEDIUM — Unescaped `innerHTML` Interpolations in MCP App & UI Controllers:**
- Risk: `src/harness/mcpAppClient.ts:154,159` interpolates `payload.chapterId` and `ev.status` directly into `root.innerHTML` without `esc()`. `src/ui/embedView.ts:19-22` interpolates `control.label` without escaping. `src/ui/hud.ts:522` interpolates `pl.code` and `pl.title` without `escapeHtml()`, and `hud.ts:624` (`setHint`) writes `html` directly to `innerHTML` (used by `src/core/director.ts:276` with unescaped `zone.headline` / `zone.detail`). All 8 UI `esc` helpers (`landing.ts:32`, `hud.ts:721`, `sandboxView.ts:9`, `diagnosticView.ts:21`, `calculatorsView.ts:26`, `debugAiView.ts:6`, `sparkView.ts:11`, `mapView.ts:20`) omit `"` escaping.
- Files: `src/harness/mcpAppClient.ts`, `src/ui/embedView.ts`, `src/ui/hud.ts`, `src/core/director.ts`, `src/ui/landing.ts`, `src/ui/sandboxView.ts`, `src/ui/diagnosticView.ts`, `src/ui/calculatorsView.ts`, `src/debugAi/debugAiView.ts`, `src/spark/sparkView.ts`, `src/map/mapView.ts`
- Current mitigation: Most chapter data is static bundled TS, reducing immediate exploitability outside `c1.*` / `p1.*` / MCP payloads.
- Recommendations: Centralize `escapeHtml` (escaping `& < > " '`) in `src/core/html.ts` and enforce it in every `innerHTML` template, especially `mcpAppClient.ts`.

**MEDIUM — CSV Formula Injection in Batch Gradebook Export:**
- Risk: `exportBatchGradebookCsv()` in `src/core/educatorKit.ts:242-286` quotes commas/newlines per RFC-4180, but does not neutralize leading spreadsheet formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`) in untrusted student-supplied `studentName` or `explainBack` fields. When a teacher opens `stem-atlas-gradebook.csv` in Excel or Google Sheets, formulas can execute.
- Files: `src/core/educatorKit.ts:242-286`
- Current mitigation: None.
- Recommendations: Prefix cell values matching `/^[=+\-@\t\r]/` with a leading single quote (`'`) before RFC-4180 quoting.

**MEDIUM — Missing `Content-Security-Policy` Header:**
- Risk: `vercel.json:56-62` sets `X-Content-Type-Options: nosniff` and `Referrer-Policy`, but sets no `Content-Security-Policy` header, leaving the browser with no defense-in-depth if any DOM XSS is triggered.
- Files: `vercel.json`
- Current mitigation: None.
- Recommendations: Add a strict CSP header in `vercel.json` (`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors *;` or tailored for `?embed=1`).

**LOW (By Design, Documented) — Non-Cryptographic Proof Card & Certificate Checksums:**
- Risk: `src/core/assignment.ts:39,55-71` (`APP_SALT = 'STEM3D_V1_FORMATIVE_SALT_2026'`) and `src/core/passport.ts:27,46-61` (`CERT_SALT = 'STEM_ATLAS_CERT_V1_2026'`) use public client-side salts and a 30-bit FNV-1a checksum (`1 in 10^9` collision space). Any user inspecting the JS bundle or public GitHub repo can forge valid `STEM-XXXXXX` Proof Cards and `CERT-XXXXXX` certificates.
- Files: `src/core/assignment.ts`, `src/core/passport.ts`
- Current mitigation: Documented in `docs/designs/student-first-learning-engine.md` as formative integrity checks only, not high-stakes proctoring.
- Recommendations: Keep UI copy in `passportModal.ts` and `educatorStudio.ts` explicit ("Formative checksum", avoiding over-promising cryptographic unforgeability).

## Performance Bottlenecks

**Three.js GPU Resource Leaks on Chapter Switching (`disposeObject3D` & Shadow Maps):**
- Problem: Switching chapters or toggling between 3D Atlas and chapters leaks GPU memory over long sessions.
- Files: `src/kit/stageStudio.ts:38-45,78-91`, `src/chapters/biology/central-dogma/index.ts:81-84`, `src/chapters/bioinformatics/bioinformatics-fundamentals/index.ts:62-65`
- Cause: `disposeObject3D()` (`src/kit/stageStudio.ts:78-91`) disposes `mesh.geometry` and `material`, but never disposes textures referenced by materials (`map`, `normalMap`, `roughnessMap`, `emissiveMap`, `alphaMap`, `metalnessMap`, `bumpMap`) and never disposes `DirectionalLight.shadow.map` (a 2048×2048 shadow map allocated on every chapter mount via `ensureStudioEnvironment()`).
- Improvement path: Extend `disposeObject3D()` to iterate material texture slots and call `.dispose()` on any `THREE.Texture` (excluding the shared `scene.environment` PMREM texture cached in `envCache`), and dispose `light.shadow?.map` on `THREE.Light` nodes.

**Per-Frame Heap Allocations in 3D Knowledge Map Animation Loop:**
- Problem: `ConstellationStage.update(dt)` creates ~54+ `new THREE.Vector3()` instances on every 60fps frame (2 per cluster × 27 clusters + 1 per orbital node), triggering steady GC pauses on low-end school Chromebooks.
- Files: `src/map/constellationStage.ts:472-473,491`
- Cause: `cv.core.scale.lerp(new THREE.Vector3(targetScale, ...), k)` allocates fresh vectors inside the `for` loops instead of reusing a module-level scratch `THREE.Vector3`.
- Improvement path: Hoist a single `const _tmpScale = new THREE.Vector3();` and call `_tmpScale.setScalar(targetScale)` before `.lerp(_tmpScale, k)`.

**Large Vendor & Monolithic Asset Sizes:**
- Problem: `vite.config.ts:7` raises `chunkSizeWarningLimit: 560` to accommodate the `three` vendor chunk; `src/style.css` is a single 8,535-line CSS stylesheet loaded eagerly on first paint regardless of route; `src/harness/mcpAppHtml.generated.ts` is 239 KB because `@modelcontextprotocol/ext-apps` bundles Zod v4 into the inline MCP App HTML.
- Files: `vite.config.ts`, `src/style.css`, `src/harness/mcpAppHtml.generated.ts`
- Cause: All 9 pages, 3D HUD, Educator Studio, Calculators, Diagnostic, Tour, and Map styles live in one unsplit CSS file (`src/style.css`).
- Improvement path: Split route-specific CSS (`calculators.css`, `diagnostic.css`, `educatorStudio.css`, `map.css`) into dynamic imports loaded alongside their lazy views; tree-shake or replace `@modelcontextprotocol/ext-apps` schema bloat if MCP App bundle size becomes a host limit.

**Unbounded Client-Side CSV / SVG Rendering in Calculators:**
- Problem: Uploading a large real-world genomics CSV (e.g., 50,000-row DESeq2 volcano file) into `#/tools?tool=volcano` creates 50,000 SVG `<circle>` DOM nodes (`src/calculators/svgCharts.ts:77-82`) and parses all rows synchronously on the main thread, freezing the browser tab.
- Files: `src/ui/calculatorsView.ts:154-159,207-230`, `src/calculators/svgCharts.ts:77-82`, `src/calculators/statsEngine.ts`
- Cause: No file-size guard (`f.size`), no row-count cap, and no downsampling of non-significant (`ns`) points in `renderVolcanoSvg()`.
- Improvement path: Guard file uploads (e.g., warn/reject >10 MB), debounce `textarea` input events (`150–250ms`), and subsample background `ns` dots in `renderVolcanoSvg()` when `points.length > 3000` while retaining all significant/nominal hits for exact stats and display.

## Fragile Areas

**Shared Mutable Headless Actor Cache in Serverless MCP Endpoint (`src/harness/headlessRunner.ts`):**
- Files: `src/harness/headlessRunner.ts:137-138,243-253,369-378`
- Why fragile: `labCache` and `mountedActorsCache` store one live mounted `actors` object per chapter in module-level `Map`s across warm Node.js invocations in `api/mcp.js`. `stepEpisodeHeadless()` mutates that shared actor state via `s.onChange(...)` before calling `spec.evaluate(...)`. If two concurrent requests hit the same chapter during `await inspectEpisodeHeadless()`, or if a chapter's `evaluate()` reads stage state mutated by another episode's `ep.run()`, state can bleed between requests. Also, dummy `THREE.Scene` instances are never disposed, growing warm-container RAM as all 27 chapters are touched.
- Safe modification: Keep every chapter's `evaluate(values)` a pure function of its `values` parameter (never relying on mutable `stage` getters), or guard cache initialization with an in-flight promise map (`Map<string, Promise<HeadlessLabSpec>>`) and avoid mutating shared actors in `stepEpisodeHeadless` when `evaluate` is pure.
- Test coverage: `src/__tests__/harness.test.ts` steps episodes sequentially; no concurrency or cross-episode state-isolation tests exist.

**Monolithic UI Controllers & App Entry Shell:**
- Files: `src/ui/landing.ts` (1,196 lines), `src/main.ts` (1,178 lines), `scripts/geoPlugin.ts` (1,317 lines), `src/harness/mcpServer.ts` (1,140 lines), `src/ui/educatorStudio.ts` (979 lines), `src/ui/hud.ts` (724 lines), `src/calculators/statsEngine.ts` (1,492 lines)
- Why fragile: UI controllers mix state management, string-template HTML rendering, event re-binding on full `innerHTML` replacement (losing focus/scroll state), and business logic. In `src/main.ts`, 7 boolean mode flags (`mapActive`, `sparkActive`, `debugAiActive`, `sandboxActive`, `embedActive`, etc.) must be manually reset across every `enter*()` transition; missing one causes overlapping overlays.
- Safe modification: Replace parallel boolean mode flags in `src/main.ts` with a single discriminated `activeMode` state machine (`'home' | 'map' | 'episode' | 'spark' | 'debug-ai' | 'sandbox' | 'embed'`), and decompose `educatorStudio.ts` by tab.
- Test coverage: Zero unit/DOM tests on `src/main.ts`, `src/ui/landing.ts`, `src/ui/hud.ts`, or `src/ui/educatorStudio.ts`.

**`tsconfig.json` Typecheck Blind Spots:**
- Files: `tsconfig.json:15-16`
- Why fragile: `tsconfig.json` includes only `["src"]` and explicitly excludes `src/bench/cli.ts` (because `@types/node` is not installed). Consequently, `npm run typecheck` does **not** typecheck `middleware.ts`, `scripts/geoPlugin.ts`, `scripts/buildMcpFunction.mjs`, `scripts/runBench.mjs`, or `src/bench/cli.ts`.
- Safe modification: Add a secondary `tsconfig.node.json` (or `@types/node` scoped strictly to Node scripts/middleware) so `middleware.ts`, `scripts/geoPlugin.ts`, and `src/bench/cli.ts` are checked by `npm run typecheck`.
- Test coverage: `middleware.ts` and `scripts/geoPlugin.ts` have zero automated tests.

## Scaling Limits

**Stateless URL Token Length Limits (`?passport=p1.*`, `?assign=v1.*`, `#/teach?tab=author&lab=c1.*`, `#/diagnostic?report=d1.*`):**
- Current capacity: `p1.*` passport tokens encode an array of every completed `"chapterId/episodeId"` string (`src/core/passport.ts:71-90`). At 110 episodes (~28 chars each), a 100%-complete passport JSON is ~3.5 KB (~4.7 KB base64url).
- Limit: Older proxies, LMS link fields, and QR codes truncate URLs past ~2–4 KB (and browsers/servers impose 4–8 KB query-string limits). As Wave 3/4 chapters expand the catalog toward 130+ episodes, full `p1.*` sync URLs will fail in LMS/mobile sharing.
- Scaling path: Encode completed episodes and Debug-AI IDs as a compact bitmask indexed by canonical manifest order (reducing a 110-episode passport from ~4.7 KB to <120 bytes) while preserving `v: 1` decode compatibility.

**In-Memory Serverless Bundle Footprint (`api/mcp.js`):**
- Current capacity: 27 chapters bundled into one 30,090-line `api/mcp.js` file (with `three` externalized).
- Limit: Adding Wave 3/4 Bio-AI and Bioinformatics chapters linearly increases cold-start parse time and memory when all 32+ chapters are imported into a single Vercel Function bundle.
- Scaling path: Minify `api/mcp.js` in `scripts/buildMcpFunction.mjs` and split chapter episode metadata from heavy Three.js stage construction so `api/mcp.js` never bundles Three.js scene-building code for chapters whose `evaluate()` is pure math.

## Dependencies at Risk

**`@modelcontextprotocol/ext-apps` (`^2.2.0` devDependency):**
- Risk: Early-stage SEP-1865 MCP Apps SDK that transitively pulls Zod v4 (~230 KB minified, including `new Function()` JIT code) into `src/harness/mcpAppHtml.generated.ts`, and uses `^` semver range which could introduce breaking host protocol changes on fresh installs.
- Impact: Breaks inline MCP App rendering (`ui://visual-stem-atlas/lab.html`) in Claude/Cursor/MCP clients or inflates bundle size.
- Migration plan: Pin exact version in `package.json`, and consider replacing the thin `postMessage` JSON-RPC bridge in `src/harness/mcpAppClient.ts` with a lightweight zero-Zod wrapper (<4 KB) if CSP or payload size becomes constrained.

**`three` (`^0.175.0`) + `@types/three` (`^0.175.0`) + `vitest` (`^4.1.12`):**
- Risk: Three.js releases breaking changes frequently on minor versions (e.g., `RoomEnvironment`, tone mapping, WebGPU transition) while `package.json` uses caret ranges (`^`).
- Impact: Unpinned reinstalls can break 27 custom 3D stages or headless proxies silently.
- Migration plan: Commit lockfile discipline (verify `package-lock.json` stays synced) and pin `three`/`@types/three` minor versions when upgrading.

## Missing Critical Features

**No Automated CI / GitHub Actions Pipeline:**
- Problem: `.github/` contains only `.github/copilot-instructions.md` — there is **no** `.github/workflows/` CI workflow running `npm run typecheck`, `npm test`, `npm run build`, or `npm run bench -- --policy=oracle` on pull requests or pushes.
- Blocks: Automated regression catching for route parity, scientific accuracy (`scipy` reference assertions), generated `api/mcp.js` freshness, and doc/count drift before merges to `main`.

**Five Planned Tier 3–4 Courses Unimplemented (`src/registry/courseTiers.ts`):**
- Problem: `MASTERCLASS_COURSES` declares 5 planned chapters rendered as disabled `"Planned"` rows on `#/home`: `bioinfo-mechanisms` (Variant Calling & VCFs), `bioinfo-frontiers` (RNA-Seq Alignment & Splicing), `bioinfo-systems` (Genome Assembly QC: BUSCO/Merqury), `bio-ai-frontiers` (Wave 3: UMAP/Embeddings & Interpretability), and `bio-ai-systems` (Wave 4: Distribution Shift, Structure AI & Active Design).
- Blocks: Completing the 4-tier curriculum matrix for `bioinformatics` (currently 1/4 live) and `bio-ai` (currently 2/4 live).

**Scientific & Numerical Audit Gap for Chapter 27 (`bioinformatics-fundamentals`) and `bioinfo` Calculator:**
- Problem: `docs/SCIENTIFIC_AUDIT.md` (dated `2026-12-25`, commit `4a3d098b`) audited the first 26 chapters and 5 statistical calculators, **before** commit `e08f1dcc` introduced `bioinformatics-fundamentals` and the `bioinfo` calculator (`decodeSamFlag`, `computeMapqErrorProb`, `convertSamToBed`, `analyzeBioinfoAssembly`).
- Blocks: Parity of formal external-tool verification (e.g., differential cross-checks against `samtools flags`, `agp-validator`, and `assembly-stats`) across all 27 live chapters and 6 calculators.

## Test Coverage Gaps

**Zero Automated DOM, UI Controller, or WebGL Tests:**
- What's not tested: All interactive browser views (`src/ui/landing.ts`, `src/ui/hud.ts`, `src/ui/educatorStudio.ts`, `src/ui/calculatorsView.ts`, `src/ui/diagnosticView.ts`, `src/ui/sandboxView.ts`, `src/ui/embedView.ts`, `src/ui/passportModal.ts`, `src/ui/tour.ts`, `src/map/mapView.ts`, `src/map/constellationStage.ts`, `src/debugAi/debugAiView.ts`, `src/spark/sparkView.ts`, `src/main.ts`, `src/harness/mcpAppClient.ts`).
- Files: `src/ui/*`, `src/map/*`, `src/debugAi/debugAiView.ts`, `src/spark/sparkView.ts`, `src/main.ts`, `src/harness/mcpAppClient.ts`
- Risk: UI regressions (like the missing Tier 4 HUD switcher in `src/ui/hud.ts:423`) and DOM XSS vulnerabilities (in `educatorStudio.ts` and `passportModal.ts`) ship completely undetected by the 7 Node-only Vitest suites.
- Priority: High

**Zero Coverage of `middleware.ts` and `scripts/geoPlugin.ts`:**
- What's not tested: Vercel Routing Middleware (`middleware.ts`: real 404 HTML/Markdown/RFC 9457 `application/problem+json`, `Accept: text/markdown` rewrite, exact manifest parity with `src/registry/routeManifest.ts`) and Vite static GEO generation (`scripts/geoPlugin.ts`: 151 HTML pages, JSON-LD validity, OpenAPI 3.1 schema, `llms.txt`, `sitemap.xml`).
- Files: `middleware.ts`, `scripts/geoPlugin.ts`
- Risk: Silent soft-404s or hard-404s on newly added chapters, malformed JSON-LD, or broken OpenAPI/llms.txt links on production deployments.
- Priority: High

**Missing Adversarial & Fuzz Tests for Stateless Token Decoders and CSV Parsers:**
- What's not tested: Malformed/adversarial payloads for `decodeCustomLabToken` (`c1.*`), `decodePassportToken` (`p1.*`), `decodeDiagnosticReportToken` (`d1.*`), `atlas_build_embed` (`width`/`height` injection), `renderCustomLabCurveSvg` XML validity, and CSV formula injection in `exportBatchGradebookCsv`.
- Files: `src/core/authorKit.ts`, `src/core/passport.ts`, `src/core/educatorKit.ts`, `src/harness/mcpServer.ts`, `src/__tests__/educatorStudio.test.ts`, `src/__tests__/wave1.test.ts`
- Risk: Security regressions in user-facing share links, MCP embeds, and teacher CSV exports.
- Priority: High

---

*Concerns audit: 2026-12-26*

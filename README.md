# WorkProof — Debug the Job, Not the Worker

## Hackathon submission information
- **Domain A — SDG 8: Decent Work and Economic Growth**
- **UN Target 8.5:** productive employment and decent work, including for persons with disabilities.
- Intended users: Bangladesh-based employers, accessibility practitioners, and workers participating in collaborative workplace redesign.
- Problem: job processes can contain unnecessary input, information, or communication barriers that prevent downstream tasks from being completed. WorkProof models the job rather than rating the worker, identifies direct barriers and dependency effects, evaluates repair combinations, and retests changes.
- Research context: [BBDN inclusive employment roundtable](https://www.bbdn.com.bd/roundtable-discussion-inclusive-employment-for-persons-with-disabilities-from-policy-to-implementation/), [UNDP digital accessibility brief](https://www.undp.org/bangladesh/publications/bridging-digital-divide-advancing-accessibility-persons-disabilities-bangladeshs-digital-ecosystem), [UN SDG 8](https://sdgs.un.org/goals/goal8). Related tools include [JDAPT](https://aced.iwh.on.ca/jdapt/job) and [Work ACCESS](https://cidi.gatech.edu/work-access). WorkProof combines dependency-state evaluation, modeled repair combination search, and regression comparisons. It does not claim worldwide novelty or certification.

## Run locally
Requires **Node.js 24+** with built-in node:sqlite. Local use needs no database account or API keys. Install the locked dependencies from the project directory:
```sh
npm ci
npm test
npm start
# open http://localhost:3000
# optional: PORT=8080 DATABASE_PATH=demo.sqlite npm start
npm run build
```
On Windows PowerShell, set `$env:PORT="8080"` and `$env:DATABASE_PATH="demo.sqlite"` before starting. Default database workproof.sqlite is created and migrated automatically. The local server serves the same assets, API handler and algorithms as the Vercel serverless app. Do not commit the SQLite file or credentials. Environment example is `.env.example`. The optional Cloudflare Worker/D1 build remains supported as an alternative, not the current Vercel deployment.

## Vercel deployment and persistence (version 1.2)
The team's existing [GitHub repository](https://github.com/imtamjidhossen/workproof) is connected to the existing [Vercel project](https://workproof-azure.vercel.app/). Keep the existing repository and its commit history. The Vercel Node function uses the same API and serves the static UI. Its default /tmp SQLite storage is temporary and cannot guarantee persistence across serverless instances, cold starts or redeployments. The UI displays a warning in this mode. Earlier demo records stored in /tmp are not automatically migrated.

For durable storage, create a dedicated Turso/libSQL database in an account controlled by the team (check its plan/limits), and add these **server-only** variables under the existing Vercel project's Environment Variables:
- `TURSO_DATABASE_URL`: URL of the dedicated database, using libsql:// or https://.
- `TURSO_AUTH_TOKEN`: database authentication token.

Use the project's Production environment and redeploy the final commit. Do not store secrets in the repository, frontend, docs or video. The SDK uses encrypted HTTPS. The server applies the two existing additive schema migrations on first initialization using idempotent CREATE statements in a transactional batch. If both settings are present, the server uses remote storage; if both are absent, it uses the explicitly marked temporary demo. A partial configuration or remote initialization failure returns 503 rather than silently losing records. The current migrations are CREATE-only; future destructive or schema-altering changes need an explicit migration procedure. This optional integration was tested with real libSQL SDK and a local database file across separate clients, not a live Turso account. A team-owned remote DB and live redeployment are necessary before durable production storage can be verified.

After redeployment, open /api/health: database should be true, storage should be persistent, and commit should match the final Git SHA if Vercel provides its VERCEL_GIT_COMMIT_SHA system variable. If storage is ephemeral-demo, do not claim durability. Open the app and /docs in a signed-out browser, test the entire journey, keep the session cookie, then verify the records after a subsequent function instance/redeploy. Recheck isolation using a separate browser. Vercel's HTTPS URL must remain public without login.

The alternate Cloudflare Worker/D1 target is generated with `npm run build` into dist/server/index.js; it needs a DB binding and both SQL migrations applied by the host. The Vercel target does not require a Cloudflare account.

## Demo access and main journey
Select **Open demo workspace**. No credentials, login, registration, database account, payment or personal signup required for users. This opens an isolated demo-only employer session with a random cookie; no administrator or other standard account roles exist. Sessions are not real identities. Keep the browser cookie to revisit records while the seven-day session and database are available. Exit workspace clears the cookie; temporary storage may reset at any time.
1. The seeded fictional Shapla Stitch Ltd. inventory assistant has seven tasks. Open Accessibility lab, choose Keyboard-only, Run test. Expected modeled result: 3 PASS, 1 FAIL (enter stock quantities), 3 BLOCKED.
2. Open Repair studio, enter budget 6000, Optimize repairs. Choose the suggested combination, Simulate selected repairs; expected 7 PASS, four restored under the declared assumptions, estimated BDT 2200 for the CSV route. All costs/time figures are fictional estimates. No actual inventory interface is modified.
3. Apply as new version. Confirm; the UI saves a new snapshot and runs/saves a test. Original remains in history.
4. Versions & regression: Simulate software update (a deliberately synthetic mouse-only dropdown declaration); run regression against the prior repaired version. Expect direct failure, blocked downstream tasks, newly failed checks. Reports lets you print/save PDF or export JSON. The report distinguishes current-version standalone tests, current-version regression retests and historical evidence, and offers a current-version retest when needed.
5. Overview → Load OR-route example creates an alternate CSV path with an OR group. Run the keyboard scenario; the original mouse route fails, but the downstream tasks remain reachable through the alternative. This is a different synthetic graph.

## Other working features
CRUD, workflow duplication, task order/edit/delete, AND/OR dependency groups (one group per line in the editor, groups jointly required), conditional edges `OR scan?digital=true, manual` with named boolean flags, graph map plus textual dependencies, four modeled testing scenarios, historical version/test/regression records, budget-driven bounded combination search, reports and dashboard statistics. All test records are computed, not prefilled success responses. Missing/unknown evidence yields REVIEW; declared not applicable is recorded explicitly. A reachable loop through an alternative seed is supported; unresolved loops produce REVIEW rather than assuming a schedule.

## Interface audit and upgraded UI (version 1.1)
- Open **Interface audit** in the workspace. Paste or select a local HTML file, then Run HTML audit. The HTML is held in memory and parsed in a detached inert template. It is never sent to the backend, inserted into the live DOM, or executed. Input is capped at 200,000 characters and 5,000 elements.
- Load the failing and corrected inventory markup examples. Run each scan, compare the counts and inspect individual element evidence and remediation guidance. Automated browser checks are explicitly separate from modeled workflow tests and never change a task declaration without employer review.
- Select Audit this view from any WorkProof workspace page. The scanner inspects the actual rendered DOM and computed styles, including readable text contrast on solid backgrounds, and checks control target dimensions. It flags complex backgrounds and exceptions for review rather than treating unknown evidence as pass.
- Structural checks cover page language/title, main landmark, image alternatives, link/control name candidates, associated form labels, frame titles, duplicate IDs, heading order, positive tabindex and focusable aria-hidden content. Rule references correspond to selected [WCAG 2.2](https://www.w3.org/TR/WCAG22/) criteria or related reference-integrity checks; this is not a comprehensive conformance checker.
- The keyboard recorder logs actual Tab / Shift+Tab focus transitions and observed CSS outline width, excluding typed input values. Manual review checklist covers sequence, visibility, operability, traps and screen-reader experience. Export audit JSON includes the actual findings, keyboard log and user-selected manual checks. No audit state is stored server-side.
- The dashboard now distinguishes untested current versions from zero failures, prioritizes its primary metrics and renders a data-driven task outcome chart. The UI uses clearer text, larger hit targets, stronger focus indicators, accessible task-specific control names and unique graph marker IDs. Mobile layouts and reduced-motion/forced-colors rules are included.
- Contrast calculations linearize sRGB colors, composite alpha and compare relative luminance using thresholds 4.5:1 for regular text and 3:1 for large text. Computed CSS backgrounds with gradients, unsupported color spaces and incompatible transparency are reviewed. The heuristic does not model full paint/compositing, shadow DOM, cross-origin iframes, hidden states, pseudo-elements or the true assistive-technology tree. Static markup does not measure actual contrast; keyboard logging is observational, not a complete keyboard-trap detector. Disabled controls are excluded from automatic contrast checks.
- Unit tests include color parsing, numeric contrast, compositing, large-text thresholds, missing metadata and input limits. The browser demo verified the failing/corrected HTML examples (6 failures to 0, with static contrast still requiring review), actual dashboard contrast repair (4.01:1 corrected to 6.23:1), and real keyboard focus transitions. See AUDIT_QA.md for the observed preview scan results and verification scope. These are observed application checks, not accessibility certification.

## Architecture and data model
Single dependency-free HTML/CSS/JS frontend + ES-module REST backend + deterministic engine; Node 24 built-in SQLite locally, Vercel Node with remote libSQL or temporary SQLite for hosting, and optional Cloudflare Worker + D1 SQLite. We intentionally simplified the preferred Spring Boot/Python/MySQL stack to avoid inter-service deployment failure while maintaining real server-side APIs, a relational database and deterministic algorithms. API returns JSON and server stores versioned results. See ARCHITECTURE.md and drizzle/ migration SQL for schema and relationships.
- sessions(id SHA-256 hash PK, created_at, updated_at): random demo identity.
- workflows(id PK, session_id FK/index, title/department/description/current_version, created_at, updated_at).
- versions(workflow_id FK + version composite PK, snapshot JSON with tasks/dependency groups/flags, note, created_at): immutable snapshots. All test conditions and graph edges persist in that snapshot.
- executions(id PK, workflow_id/version FK + scenario, results JSON per-rule evidence with IDs, created_at, index).
- regressions(id PK, workflow_id + baseline/target version FKs, scenario, result JSON, created_at, index).
No unnecessary user, candidate, organization or credential tables. No medical information. No external account roles. Denormalized versioned JSON preserves original task/dependency graphs and makes repeatable historical tests possible.

## REST API
Every workflow route requires private demo cookie; resources scoped by session. JSON requests with application/json. 400 invalid JSON, 401 no session, 403 cross-origin write, 404 not found/unauthorized, 409 version conflicts/limits, 413 oversized, 415 wrong media, 422 input invalid, 500 generic server error, 503 unavailable/misconfigured database.
| Method | Path | Input / result |
|---|---|---|
| GET | /api/health | DB query health, storage mode, deployment commit when available |
| GET | /api/session | active boolean + storage mode |
| POST | /api/session | {} => isolated cookie and sample |
| DELETE | /api/session | clear cookie |
| GET | /api/workflows | workflow list + persisted recent runs/regression records |
| POST | /api/workflows | {model} or {demo:true} or {alternative:true} => id |
| GET | /api/workflows/:id | metadata, model, versions, executions, regressions |
| PUT | /api/workflows/:id | {model,baseVersion,note} => new version |
| DELETE | /api/workflows/:id | delete its versions/runs/regressions |
| POST | /api/workflows/:id/duplicate | {} => new id |
| GET | /api/workflows/:id/version/:number | immutable version |
| POST | /api/workflows/:id/test | {scenario,version?} => execution id, per-rule and task results |
| POST | /api/workflows/:id/optimize | {scenario,budget,baseVersion?} => baseline, options, feasible, plan, evaluated count |
| POST | /api/workflows/:id/simulate | {scenario,ids:[repair ids],baseVersion?} => proposed model + comparison |
| POST | /api/workflows/:id/apply | {scenario,ids,baseVersion} => saved version and comparison |
| POST | /api/workflows/:id/regression | {scenario,baseline,target?} => saved comparison |
Scenario keys: keyboard, nonvisual, text, mobility. Model includes name, department, description, flags (boolean map), tasks [{id,title,description,outcome,essential,duration,checks:{rule:true/false/null/"na"},groups:[{mode:"AND"|"OR",edges:[{id,when?,equals?}]}]}]. `null` or absent rule is unknown; "na" is explicit not applicable. Each group is required; AND all active prerequisites, OR one active reachable alternative. Undefined conditional flags require review. See engine and tests for valid rule names and sample.
 
## Algorithms and validation
1. **Rule evaluation:** read the selected scenario's structured declarations for every task; FAIL if a false requirement, REVIEW for no evidence, PASS for supported/explicit not applicable. No external scanning. Rule data records evidence/status/method/timestamp. O(VR) for V tasks and R rules.
2. **Dependency reachability:** seed no-prerequisite tasks with passing declarations, iteratively add tasks that pass all groups. An OR group can take any active reachable input; AND must meet every active input. Then iteratively propagate definite impossibility, marking BLOCKED. Leave unresolved cycles/unknown conditions REVIEW. Complexity O(V(V+E)+VR) in this straightforward fixed-point implementation with E edges.
3. **Repairs:** curated rule-to-repair catalog groups shared repairs across failing tasks; does not mutate essential outcomes, dependencies or job content. Unsupported physical/unknown cases require review; no fabricated alternative. Alternative job routes can be explicitly modeled and tested. Catalog alternatives are modeled changes, not evidence that a real repair succeeds.
4. **Optimization:** enumerate subsets of at most eight catalog options, excluding incompatible form/CSV alternatives and over-budget plans. A full candidate must restore all essential modeled outcomes. Rank by task coverage, unresolved declared barriers, cost, disruption, then time. Complexity O(2^K × V(V+E+R)), K≤8. Unknown mandatory evidence prevents feasibility. Real occupational safety/data integrity compatibility are not established by software; all plans require human validation. No real adoption recommendation should be made solely from a low cost. Costs are sample estimates, not vendor quotations.
5. **Simulation:** clone the snapshot, modify only selected declaration fields, run the same evaluator. Compare by task ID and requirement. Reject apply when essential modeled outcomes remain unresolved, or when base version is stale.
6. **Regression:** rerun baseline and target with the same scenario, compare per-task and per-rule states, distinguish removed task/test from pass, and record changed task IDs and conditional flags. Saves both actual results in the comparison; full rerun, not incremental dependency impact scheduling.

## QA and security
Run `npm test` (Node built-in test runner). Tests cover passing/failing scenarios, failure cascade, OR alternatives, AND, keyboard traps/focus, unknown requirements, repair/no solution/incompatible repairs, regression, removed items, conditional branches, cycles, mobility review, invalid dependencies, and end-to-end API with SQLite isolation/versioning/CRUD. TEST_RESULTS.txt records an executed run. Test fixtures are synthetic. Browser manual check list: landing, demo entry, scenario, graph/table, optimize, apply, retest, synthetic update, regression, report, task edit/version, responsive layout, tab navigation. Version 1.2 local verification: 33 automated tests passed; build succeeded; Chromium smoke passed slow-request controls, main demo, current-version regression report, HTML audit 6 to 0 failures, a 390px mobile dashboard and basic keyboard focus. See TEST_RESULTS.txt and CORRECTIONS.md for the latest executed checks. No live remote provider or corrected Vercel deployment was verified. Optional repeatable Chromium browser smoke test (against a disposable local instance): install Playwright as an optional local test tool without changing the lockfile, then install Chromium and run the script.
```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
# in terminal 1: use a disposable database
PORT=3188 DATABASE_PATH=:memory: npm start
# in terminal 2
WORKPROOF_TEST_URL=http://127.0.0.1:3188 node tests/browser-smoke.mjs
```
For an already installed compatible Chromium binary, set CHROMIUM_PATH. Playwright and @sparticuz/chromium were used as local QA tools for this correction; neither is a runtime application dependency. The browser version/scenario lock disables controls during requests and restores them afterward. The app is not independently audited by disabled users or assistive-technology specialists.
Bounded models/body/workflow limits; parameterized SQL; same-origin write guard; secure HttpOnly SameSite cookie over HTTPS; token hash stored; user inputs escaped; CSP; no real IDs, diagnoses or secrets. Demo is not a production auth/account system. Public demo sessions are not intended for confidential material and there is no full abuse monitoring or automated retention policy.
 
## Known limitations and mock/simulation disclosure
The core algorithms/API/database actually run. Test evidence is DECLARED or synthetic. Workflow tests do not inspect real third-party software, test assistive devices, classify people, certify accessibility, issue legal advice or make hiring decisions. The separate interface audit inspects local HTML structure and WorkProof’s rendered DOM; it does not crawl external URLs or validate entire applications. Local durations/costs and fictional factory are estimates, not measured. Repairs model capability changes only; no real software integration or workplace safety assessment. Worker preferences are represented by selected scenarios and declared task requirements; no medical diagnosis or candidate database. Real implementation needs worker participation, specialist evidence, and accessibility/usability validation. No production RBAC, signup, server-side file uploads, automatic NLP or automatic physical testing. No separate employer/candidate/admin roles. Reports are browser print-to-PDF and JSON (not server-generated PDF). Graph has visual edges and textual equivalent; dependencies edited in text or task form, not drag-to-connect. Versioning and full regression reruns are supported; no real update monitoring. Public docs and full source include these limits.

## Third-party and AI disclosure
Original implementation created for this round. No old repository, cloned product or personal project used. Node.js 24 built-in http, crypto, node:sqlite, node:test; browser standard DOM, SVG/fetch; Cloudflare Workers/D1 and ChatGPT Sites hosting and packaging tools; Git for tracking. The Vercel deployment and optional libSQL integration use Vercel and the pinned MIT-licensed @libsql/client SDK (see package-lock.json for transitive dependencies). No third-party UI kits, proprietary datasets or code snippets from other projects. The remote database option uses Turso's service API only when configured; the frontend has no API token. The DOM inspection and focus recorder were implemented during the same project history with AI assistance; WCAG 2.2 is referenced only as guidance, not claimed as certification. Reference sources listed above are contextual, not copied data/models. The fictional sample and repair catalog are original illustrative data, not a validated reference set.
Generative AI used: ChatGPT (OpenAI). Contributions: concept refinement, architecture, code, UI, schema, algorithms, test creation, debugging, documentation and hosting setup. All generated code and claims require the registered team to review, understand and verify; no claim of independent team authorship or user validation. The team provided concept and master requirements, then is responsible for actual submission, review, GitHub publication and video. Do not hide AI contribution. No outside human contributors or other teams were involved in this build.

## Submission checklist and 3-minute demo outline
0:00–0:20 problem, Domain A, target 8.5 and synthetic data. 0:20–0:45 open demo and inspect seven-task graph. 0:45–1:10 run keyboard test, show failure downstream. 1:10–1:45 optimize and simulate, show before/after and cost estimate. 1:45–2:05 apply modeled repair, retest. 2:05–2:35 introduce labeled synthetic update and compare regression. 2:35–2:50 show OR example and final report, limitations and AI disclosure. Keep total under 3 minutes including titles/credits. Record actual submitted build, upload publicly to Google Drive/YouTube. No video file or URL is fabricated.
Use `git rev-parse HEAD` to identify exact final commit; preserve the complete existing public GitHub history at github.com/imtamjidhossen/workproof. Apply corrections as new round commits in that repository, not a new repository or a rewritten history. Do not edit after official cutoff. Ensure public HTTPS app, docs, repository, video and commit match; verify in signed-out browser. The portal snapshot shows 6:30 PM while booklet states 6 PM Asia/Dhaka on 31 Dec 2026. Verify latest official written clarification; do not assume extension, plan for 6 PM. Do not submit until all required links exist, and maintain uptime/public access until results. The public repository exists; the team must identify the final submitted commit and provide the public demo video link when recorded. Never imply the video, final redeployment or remote storage have been verified until they have been checked.

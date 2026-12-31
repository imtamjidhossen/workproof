# WorkProof 1.2 correction handoff

**Base:** public main branch, commit 1f2e8422da6138f5fc432c4103933d10a2151deb (downloaded from GitHub).
**Domain:** A, SDG 8, target 8.5. No domain change. This is an incremental correction, not a new project.
**No remote modifications:** the corrected files are provided to the registered team. No commits, pushes or redeployments were performed on the public repository.

## What was corrected
- Vercel used /tmp SQLite only. Added optional durable Turso/libSQL storage with the official pinned client, parameterized SQL, atomic batches and safe repeatable initial migrations. When no DB is configured the demo remains usable but prominently identifies temporary storage. Partial configuration returns 503; static pages remain available. Health reports storage mode and Vercel's commit SHA when available.
- Locked workflow/scenario/budget/navigation controls during in-flight requests; added a status message. State refresh clears a stale repair plan when the version changes. Explicit base versions protect stale optimizer/simulator requests.
- Current and historical test results are separated by workflow version and scenario. Reports can visualize a saved regression target retest, explicitly distinguish missing standalone tests, and run a current-version test. JSON includes the selected version/scenario evidence; saved regression history identifies baseline/target.
- Documentation updated to reflect Vercel rather than only the original Worker/D1 target, the real storage limitation, exact setup, and AI/third-party disclosure. Preserved original engines, sample data and graph semantics.

## Actual verification
- Node 24: 33 automated tests passed, zero failures, covering existing scenarios plus libSQL adapter/transactions/real file persistence across SDK clients, Vercel route/fallback/misconfiguration, stale version protection and report evidence selection.
- npm run build: succeeded.
- Headless Chromium local smoke: passed slow request control lock, original failure, zero budget rejection, optimize/simulate/apply/retest, v2→v3 regression, reports/current retest/reload, HTML audit (6→0), 390 px dashboard overflow/focus smoke and docs. No uncaught page errors in tested flow.
- These tests are not a full accessibility audit or live Vercel/Turso verification. The remote integration's actual encrypted network connection and the final deployed revision must be tested by the team. No live credentials were supplied. Synthetic cases and estimates remain explicitly labeled. See TEST_RESULTS.txt.

## Apply to the existing repository (not a new repository)

From your existing clone, before the official cutoff:

```sh
git status
git pull --ff-only
git rev-parse HEAD
# If HEAD equals the base above, use the patch (recommended):
git apply --check /path/to/WorkProof-Corrections.patch
git apply /path/to/WorkProof-Corrections.patch
npm ci
npm test
npm run docs
npm run build
npm start
# After team review, stop the server and commit only reviewed files.
git status
git add .
git commit -m "Fix Vercel storage, version-aware evidence and request state"
git push origin main
```

The source ZIP is an alternative to the patch: overlay its contents onto the existing clone (retain .git); check the diff before committing. Never force-push or replace the existing history. If HEAD has changed from the base, inspect and merge the corrections instead of blindly overwriting newer work. Do not commit after the official hard deadline. The booklet's 6 PM Asia/Dhaka on Dec 31 is earlier than the portal snapshot's 6:30 PM. Use the earlier time unless the organizer explicitly confirms a later cutoff.

## Configure storage and verify deployment
1. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN as Production environment variables in your existing Vercel project using the team's own dedicated Turso database. Never put tokens into GitHub, chat or front-end code. No new provider is necessary for demo-only fallback, but do not claim durable storage in fallback.
2. Deploy the reviewed final commit. Open /api/health. Require database:true and storage:"persistent" for a durable storage claim. Check commit matches git rev-parse HEAD when present; otherwise verify exact SHA in the Vercel deployment dashboard.
3. Test the main demo from a signed-out browser, including the keyboard test, optimizer, simulated repair, v2 retest, v3 synthetic update, regression, report, OR example and HTML audit. Check /docs. Repeat with the same cookie after a new server instance or redeployment, and use an independent browser to check isolation.
4. Record a publicly playable video under 3 minutes from this same final deployment. Verify public GitHub, app, docs and video access and final commit match. Submit before cutoff; keep everything public until results.
5. Review and disclose the AI-produced changes, SDK and test tools. The registered team must understand the implementation and accept responsibility.

## Remaining scope and limitations
No real person scores or diagnoses, no job marketplace, no real workplace software update detection. The workflow engine evaluates declared conditions, not actual third-party UI; the HTML audit inspects supplied inert HTML or rendered WorkProof DOM, not every possible assistive technology or WCAG success criterion. This MVP has isolated demo sessions, not full account/role management; no credentials are required from judges. No full production security audit, provider persistence test, independent assistive-technology evaluation or real-factory pilot has been claimed. PDF uses browser print. Report costs and timings are illustrative.

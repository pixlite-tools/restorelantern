# RestoreLantern — submission draft (not submitted)

## Project name and tagline
RestoreLantern — The database survived. Did the attachments?

## Links
- Working app: https://restorelantern.bemajestic117.chatgpt.site/
- Public source, MIT: https://github.com/pixlite-tools/restorelantern
- YouTube demo: https://www.youtube.com/watch?v=hYJkJ9GJnlU

## One sentence
A browser-local PocketBase backup inspector that reveals missing attachments even when the SQLite database passes integrity checks.

## Problem
A structurally healthy database can still refer to files absent from a backup. Checking SQL integrity alone misses that discrepancy. Uploading backups to an unknown service also creates an unnecessary disclosure risk.

## Solution
Combine ZIP archive inspection, SQLite WebAssembly, PocketBase field metadata and an isolated browser worker. Follow each supported file reference to its expected local archive path and produce scoped PASS / FAIL / UNVERIFIED evidence.

## Frankenstein category
The project assembles archive analysis, a database engine inside the browser and storage-reference reconciliation into one local workflow. A server-oriented SQLite database is inspected entirely inside a browser alongside ZIP structure and application storage references. Category eligibility remains the judges’ decision.

## Evidence
The included positive fixture originates from a real PocketBase 0.36.1 built-in backup with synthetic data. Its negative counterpart removes a single attachment while preserving an identical database. The application shows the database passing and attachment check failing.

## Inspiration
A backup file is easy to treat as reassurance. But a valid SQLite database can still refer to an attachment absent from the archive. RestoreLantern makes that gap visible without asking a maintainer to upload a client backup to a third-party service.

## What it does
Choose a built-in PocketBase backup ZIP, or try either synthetic example. The app checks archive structure, opens data.db for SQLite integrity inspection, reads supported file-field metadata and reconciles each reference with an archive entry. It separates database integrity, local attachment presence and unverified application recovery. Results can be exported as JSON or standalone printable HTML, including SHA-256, checker version, time and all attachment references.

## How it was built
New project work was created during the submission period. The runtime combines vanilla JavaScript, Vite, fflate, sql.js/SQLite WebAssembly and a dedicated Web Worker. Standard pre-existing libraries are disclosed in package.json, package-lock.json and public/THIRD-PARTY-NOTICES.txt. The worker limits input size, declared expansion, entry and reference counts, and runtime; it rejects unsupported or ambiguous archives. The interface uses scoped status labels and safe text rendering. No remote AI inference is required to inspect a backup.

## How Kiro was used
Kiro CLI 3.8.2 authenticated through the participant's official Google device flow. The initial scanner, fixture generation, base UI and first tests were prepared with Codex. Kiro then wrote requirements, design and tasks for a substantive new feature: standalone printable HTML evidence export. It implemented src/report.js, the download action and seven initial report tests.

Independent review added two failing invariant tests: any failed check or attachment must dominate the overall report label, and a static inspection must never claim overall PASS. Kiro corrected aggregation and updated its specs. The complete suite now passes 21 tests. Genuine specs, red/green outputs and Kiro logs are in the public repository. No custom agent, hook, Crew, MCP or property-based testing usage is claimed. See docs/KIRO-USAGE.md for the precise division of work.

## Challenges and accomplishments
The main challenge was giving useful evidence without implying a restore guarantee. The complete and negative fixtures have identical databases, yet attachment presence differs. That makes the failure repeatable and easy for judges to inspect. A separate review caught a misleading report aggregation and the fix was verified with real failing-then-passing tests. Both examples, a real HTML download and a narrow responsive viewport were checked in the browser. A clean public clone passed installation, tests and build, and GitHub Actions Verify succeeded.

## What was learned
Database validity, archive entry presence and recoverability are different claims. Keeping them separate improved both the implementation and the interface. Explicit Kiro acceptance criteria made the report feature reviewable; independent invariant tests exposed a case the initial tests missed.

## What's next
Validate more real-world PocketBase versions and backup layouts, then evaluate a local batch/CLI workflow for maintainers who perform recurring checks. Paid demand is unvalidated; this free prototype does not establish subscription revenue. External storage, file contents, hooks, authenticity, compatibility and a live restore still need separate verification.

## Built with
JavaScript, Vite, fflate, sql.js, SQLite WebAssembly, Web Workers, Node.js tests, PocketBase synthetic fixtures, Kiro CLI, Codex.

## Judge testing instructions
1. Open the working app in a desktop browser with WebAssembly and Web Worker support. No login is needed.
2. Choose Complete example. Expect database PASS, attachment PASS and recovery UNVERIFIED.
3. Choose Missing attachment. Expect database PASS, attachment FAIL, recovery UNVERIFIED and one missing file reference.
4. Download HTML or JSON. The report describes the currently displayed result; review metadata and individual outcomes.
5. To verify source: npm ci, npm test, npm run build. The .kiro folder is at the repository root.

## Remaining gate
The 129.2-second English narrated demo is public and reviewed. Devpost draft 1334575 is filled: English story, Frankenstein category, public app/source/video, Kiro provenance, judge instructions, the owner's survey answers, branded cover and four captioned gallery images. Preview: https://devpost.com/software/restorelantern. Only final owner review and submission approval remain; the competition entry has not been submitted.

## Media provenance
The cover and comparison artwork use AI-generated visuals. The comparison is labeled as illustrated. Two original application captures are supplied separately, with synthetic data and explicit PASS/FAIL/UNVERIFIED results. Narration uses ElevenLabs George; English captions are burned into the video. See media/README.md.

## Demo script — target 120–150 seconds
0–15s: “A backup can contain a healthy database and still lose the files your application needs. This is RestoreLantern.”
15–40s: Open complete sample. Explain separate database, file-presence and unverified recovery results.
40–80s: Open missing sample. Show the same database still passes; one attachment is missing. Expand the reference row.
80–100s: Download evidence report. Explain archive SHA-256 and local-only processing.
100–120s: Explain actual Kiro contribution only after it exists; show genuine specs and reviewed change.
120–140s: State boundaries: version scope, external storage, content verification and live restore remain unverified. End with the product name.

Code and application publication have been authorized and completed. Public video publication was authorized after the owner received the review copy. Do not submit the competition entry without the owner's final approval.

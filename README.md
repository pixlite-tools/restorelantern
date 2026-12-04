# RestoreLantern

**The database survived. Did the attachments?**

RestoreLantern inspects a PocketBase built-in ZIP backup in a browser worker. It checks SQLite integrity and compares local attachment references with archive entries. No backup upload, account, API key or AI inference is required to run the application.

## Run

Requires Node.js 20+ and npm.

```sh
npm ci
npm run dev
```

Build with `npm run build`; serve the `dist` directory over HTTP on localhost or HTTPS in production. Workers and WebAssembly must be supported. Opening index.html through file:// is unsupported. All assets, including SQLite WASM, are served locally; there are no CDN dependencies.

## Demonstration

1. Choose **Complete example**. Database and attachment-presence checks pass; full recovery remains UNVERIFIED.
2. Choose **Missing attachment**. The identical database passes SQLite integrity, but a referenced file is absent.
3. Download the JSON evidence report, or the standalone printable HTML report (all references, no scripts or external assets, print CSS). Both include checks, references, version, time and SHA-256 of the inspected archive.

Both examples contain synthetic data. They originate from an actual PocketBase 0.36.1 built-in backup. The negative fixture omits exactly one attachment, leaving data.db unchanged. See public/samples/manifest.json. The synthetic superuser is disposable; never deploy these fixtures as a real backend.

## Boundaries

- Validated fixture version: PocketBase 0.36.1. Other versions are not certified.
- ZIP must contain data.db at its root, with `_collections.fields` metadata.
- Limits: 25 MiB input, 20 MiB database, 80 MiB declared expanded entries, 5,000 ZIP entries, 10,000 records per file collection, 50,000 attachment references, 20-second worker timeout.
- Encrypted, multipart, ZIP64, traversal paths, duplicate paths, inconsistent ZIP metadata and nonempty data.db-wal are refused.
- Presence means an archive entry exists; file contents are not validated. A missing entry may be held in external S3 storage.
- External storage, view-collection file references, custom hooks, archive authenticity and a live application restore are outside scope.
- The overall result never declares that an application is recoverable. PASS applies only to its named check.
- The HTML report is generated in the browser from the structured result and is a static check, not a restore.
- Reports contain collection names, record IDs and filenames. Review before sharing.

## Verification

`npm test` runs the real complete/missing fixture regression and malformed-archive cases. `scripts/browser-check.cjs` exercises the built application, both samples, mobile overflow and unexpected network traffic. Browser QA requires Playwright and Chromium; set CHROME_PATH if not installed in the normal location.

To regenerate synthetic fixtures, download PocketBase 0.36.1 from its official GitHub release and set POCKETBASE_BIN to its executable path, then run `python3 scripts/make-fixtures.py`. It starts only a disposable localhost backend on port 18091 and removes its data on completion.

## Architecture

Main thread handles file selection, cancellation and safe text rendering. A dedicated worker parses ZIP metadata and opens only data.db with sql.js (SQLite WebAssembly). Queries run in query-only mode with trusted_schema disabled. SQL identifiers are quoted. The worker returns structured evidence; choosing another file cancels stale work.

## Kiro provenance

The initial scanner was prepared with Codex. Kiro CLI 3.8.2 created the printable-report feature specs, implemented its export and tests, and corrected failure aggregation after two independent regression tests exposed a defect. See [actual contribution and evidence](docs/KIRO-USAGE.md). No custom agent, hook or MCP use is claimed.

## Published application

https://restorelantern.bemajestic117.chatgpt.site

## Demo video

https://www.youtube.com/watch?v=hYJkJ9GJnlU

## Project presentation

Devpost draft preview: https://devpost.com/software/restorelantern

![RestoreLantern cover](docs/media/restorelantern-cover-premium.png)

Cover artwork is AI-generated. [Media provenance and original captures](docs/media/README.md) distinguish presentation illustrations from actual application evidence.

## License

MIT for project source. Dependencies retain their respective licenses; see [third-party notices](public/THIRD-PARTY-NOTICES.txt). No affiliation with PocketBase is implied.

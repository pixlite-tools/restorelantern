# Verification — 4 December 2026

## Passed
- Real PocketBase 0.36.1 built-in ZIP with a synthetic file record; negative fixture omits one attachment, with an identical data.db.
- 21 final tests: 12 scanner cases and 9 printable-report cases.
- Actual red/green audit: two report invariants failed before Kiro's correction, then passed.
- Production Vite build passed with pinned patched dependencies.
- npm dependency audit: zero reported vulnerabilities at this check; not a general security certification.
- Actual browser: complete example shows SQLite PASS / attachment PASS / recovery UNVERIFIED; missing example shows SQLite PASS / attachment FAIL / recovery UNVERIFIED.
- Actual HTML download verified from the current displayed result.
- Current responsive UI tested in an iframe with 390px outer width / 375px content viewport; body width equalled viewport width, with no horizontal overflow.
- Prior browser network check of the initial implementation observed no requests outside localhost. Current report code has no external resource references and uses an offline CSP.
- Both fixture reports rendered to A4 PDF with the actual print CSS via WeasyPrint. Negative fixture: one page, visually inspected without clipping. This validates that renderer, not every user's browser.

## Limits and remaining checks
- Chrome's native print dialog did not appear in the cloud browser; that exact dialog is not verified.
- No physical iPhone, Safari or low-memory device benchmark was performed.
- No broad penetration test, full restore, S3-content test or multi-version PocketBase certification.
- Public deployment verified in the cloud browser: the missing-attachment example produced SQLite PASS, attachment FAIL and recovery UNVERIFIED, confirming the worker/WASM paths work on the host. Browser extension log errors were unrelated to the application.
- Public GitHub source clone installed, passed all 21 tests and built successfully. GitHub Actions Verify run 47390313377 completed successfully for app commit adf0301cba8c47bd6bca4a2c956277309a80077a.
- No conversion, willingness-to-pay or revenue evidence exists for this prototype.

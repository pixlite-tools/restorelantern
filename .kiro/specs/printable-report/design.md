# Printable HTML Evidence Report: Design

## Components
- `src/report.js` (new, pure, no DOM): exports `escapeHtml(value)` and `renderReport(result)` returning an HTML string. Importable from Node tests.
- `src/main.js`: adds a click handler on `#download-html` that calls `renderReport(result)`, wraps it in a `Blob` of type `text/html;charset=utf-8`, and downloads it as `RestoreLantern-report.html` through a temporary object URL. Mirrors the existing JSON download.
- `index.html`: add `<button id="download-html">Download HTML report</button>` next to the JSON button. Both buttons get explicit `aria-label`s. The existing button text stays "Download report ↓" semantics but is renamed to "Download JSON report" for clarity.
- `src/style.css`: small wrapper style for the button group.

## Report structure
1. Header: title, "Static archive check. Not a restore." notice.
2. Summary: overall status badge (text), time, checker version, schema version, archive SHA-256, records scanned.
3. Warnings: privacy (names, IDs, filenames; review before sharing) and scope (static check only; not a live restore; external S3, file contents, hooks, authenticity not verified; a missing entry may be external).
4. Checks: one block per check with status label, title, detail.
5. Attachment references: counts (total, present, missing), then a table with every row. Empty list renders an explicit "No attachment references were found" line.
6. Overall wording: FAIL reads "One or more checks failed"; otherwise "No check failed. Recovery is UNVERIFIED." Never "recoverable", "restored" or "success".

## Overall status derivation (failure dominance)
`renderReport` does not trust `result.status`. Overall is FAIL if `result.status`, any `checks[].status` or any `files[].status` is FAIL. Otherwise overall is always UNVERIFIED, even when PASS, missing or unknown status was supplied. PASS is shown only beside individual checks and references.

## Safety
- Every dynamic value passes through `escapeHtml` (`& < > " '`) and `String()`. Statuses are mapped through an allowlist (unknown becomes UNVERIFIED) before use in class names.
- No `<script>`, `<link>`, `<img>`, `url()`, or `http(s)://` in output. A CSP `<meta>` (`default-src 'none'; style-src 'unsafe-inline'`) is embedded.
- Missing or malformed fields are rendered as "unknown" rather than throwing.

## Print CSS
`@media print` rules: `tr{break-inside:avoid}`, `thead{display:table-header-group}`, `td{overflow-wrap:anywhere;word-break:break-word}`, `table-layout:fixed`, sections `break-inside:avoid`, badges keep text labels in grayscale.

## Tests (`tests/report.test.js`)
Injected collection/filename/record strings are escaped; no script/external URL in output; all references (e.g. 1,000) are present; empty lists; real healthy fixture (UNVERIFIED overall, no recovery claim) and missing fixture (FAIL, Missing row); print CSS and SHA/time/version present. Regression tests: a FAIL in a check or a file dominates supplied PASS, UNVERIFIED, FAIL, missing and unknown overall values; supplied PASS never renders overall PASS.

# RestoreLantern — submission draft (not submitted)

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

## What remains
Public GitHub source, verified public deployment, a narrated demo under three minutes, and participant approval for final submission. Kiro report-export work and its reviewed correction are documented.

## Demo script — target 120–150 seconds
0–15s: “A backup can contain a healthy database and still lose the files your application needs. This is RestoreLantern.”
15–40s: Open complete sample. Explain separate database, file-presence and unverified recovery results.
40–80s: Open missing sample. Show the same database still passes; one attachment is missing. Expand the reference row.
80–100s: Download evidence report. Explain archive SHA-256 and local-only processing.
100–120s: Explain actual Kiro contribution only after it exists; show genuine specs and reviewed change.
120–140s: State boundaries: version scope, external storage, content verification and live restore remain unverified. End with the product name.

Application publication has been authorized. The source repository and video links must be filled only after their actual creation. Final competition submission is not authorized.

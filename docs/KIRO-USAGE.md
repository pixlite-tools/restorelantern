# Actual Kiro development evidence

Kiro CLI **3.8.2** authenticated with the participant's Google account through the official device flow on 4 December 2026. Development ran in the assistant's isolated workspace; the participant did not need to install anything on a personal computer.

## Honest division of work
The initial scanner, PocketBase fixture generator, first tests, base UI and steering instructions were prepared with Codex. They are not Kiro-generated. Kiro was then used for a new, scoped feature: standalone printable HTML evidence export. The final UI polish and independent verification were performed with Codex.

## Spec to implementation
Kiro read the existing source and wrote requirements, design and tasks under `.kiro/specs/printable-report/` before implementing the feature. It added `src/report.js`, seven initial report tests, and the HTML button wiring. The feature exports all references, SHA-256 and check metadata locally, escapes untrusted values, includes an offline CSP and print CSS, and preserves explicit recovery limitations. The existing JSON export remains available.

## Review-driven correction
Independent Codex review added two failing invariant tests: failure must dominate all overall labels, and a static report must never declare overall PASS. The before-fix run had seven passing report tests and two failures. A second Kiro session repaired the aggregation and updated its specs. The resulting full suite passed **21 tests** (12 scanner, 9 report tests), and production build succeeded.

The attempted CLI resume failed with a session ownership error; a fresh follow-up Kiro session completed the narrow fix. No failed resume is counted as a contribution.

## Evidence and limits
- `qa/evidence/kiro-feature.log` and `kiro-audit.log`: actual tool progress and final summaries, without credentials.
- `qa/report-audit-before-fix.txt` and `report-audit-after-fix.txt`: real red/green regression outputs.
- `qa/unit-tests.txt`: final full test run.
- Browser review confirmed both example outcomes and a real HTML download. Printing and latest responsive refinements are tracked separately in `qa/QA-SUMMARY.md`.

No fabricated Kiro activity, custom agent, hook or MCP use is claimed. Using Kiro for these additions does not guarantee eligibility or a particular judging score; the organizers evaluate sufficiency.

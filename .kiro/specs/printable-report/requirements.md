# Printable HTML Evidence Report: Requirements

Scope: one new feature added to the existing Codex-prepared RestoreLantern app. The existing JSON export stays unchanged.

## User story
As a person checking a PocketBase backup, I want a standalone printable HTML report of the check result so that I can keep or hand over the evidence without sharing the backup.

## Acceptance criteria (EARS)
1. WHEN a check result is displayed, THE app SHALL offer a "Download HTML report" button, and the existing JSON download SHALL remain available.
2. WHEN the button is activated, THE app SHALL generate the report in the browser from the current structured result only, with no network request or upload.
3. THE report SHALL be one self-contained English HTML document: no external URLs, assets, fonts, images or scripts; CSS is embedded.
4. THE report SHALL show the overall status and each check status separately as PASS, FAIL or UNVERIFIED, with text labels (not color alone).
4a. WHEN the supplied overall status, any check, or any attachment reference is FAIL, THE report overall SHALL be FAIL. OTHERWISE the report overall SHALL be UNVERIFIED, whatever overall status was supplied (including PASS), because this static checker cannot show application recovery.
5. THE report SHALL show the archive SHA-256, check time and checker version.
6. THE report SHALL list every attachment reference (not only the 200 shown in the UI) with collection, record, field, filename and Present/Missing status.
7. WHEN there are no attachment references, THE report SHALL say so explicitly.
8. THE report SHALL escape all untrusted strings (collection, record, field, filename, check text) so injected markup or script is inert.
9. THE report SHALL state privacy warnings (contains collection names, record IDs, filenames; review before sharing) and scope warnings (archive entries and SQLite only; no external storage, file contents, hooks or live restore).
10. THE report SHALL NOT state or imply that the application was successfully recovered or is recoverable, including when the overall result is not FAIL.
11. WHEN printed, THE report SHALL wrap long filenames, avoid splitting rows across pages, and repeat table headers.
12. THE button SHALL be a keyboard-operable native button with an accessible name, and SHALL do nothing when no result exists.

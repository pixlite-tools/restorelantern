# Security and privacy

Backup contents remain on the device. The application has no upload endpoint, analytics, remote fonts or runtime AI API. Run from trusted localhost or HTTPS; a malicious hosting operator could modify JavaScript, so inspect source or self-host for sensitive backups.

Inputs are untrusted. ZIP metadata is checked before extracting the database. Unsafe, duplicate and encrypted entries are refused. A worker isolates expensive checks and is terminated after 20 seconds. This is not a complete defense against malicious browser-engine or SQLite vulnerabilities; do not inspect hostile archives on a sensitive device.

Only data.db is decompressed. Attachment checks compare names and metadata, not content. SQLite is opened in memory, query-only with trusted_schema disabled. No archive entries are written to the filesystem.

No account credentials belong in this repository. Example backups contain synthetic records and a disposable synthetic superuser. Reports may expose filenames and record IDs.

For a suspected defect, do not upload a real backup to a public issue. Provide a minimal synthetic reproducer.

The application includes a meta Content-Security-Policy restricting scripts and connections to its own origin, with WebAssembly compilation explicitly permitted. public/_headers is supplied for hosts that support that format; enforcement of those additional response headers is host-dependent.

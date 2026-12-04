const STATUSES = new Set(['PASS', 'FAIL', 'UNVERIFIED']);
export const escapeHtml = value => String(value ?? '').replace(/[&<>"'`]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' })[c]);
const text = value => value === undefined || value === null || value === '' ? 'unknown' : escapeHtml(value);
const status = value => STATUSES.has(value) ? value : 'UNVERIFIED';
const badge = value => { const s = status(value); return `<span class="badge ${s.toLowerCase()}">${s}</span>`; };

const CSS = `
*{box-sizing:border-box}body{font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#111;margin:0 auto;padding:24px;max-width:960px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:17px;margin:0 0 8px}section{margin:0 0 20px}
.notice{border:2px solid #111;padding:10px 12px;margin:12px 0}.notice ul{margin:6px 0 0;padding-left:20px}
.badge{display:inline-block;border:1.5px solid #111;border-radius:4px;padding:1px 7px;font-size:12px;font-weight:700;letter-spacing:.4px}
.fail{background:#ffe3d6}.pass{background:#dff3e8}.unverified{background:#fff1c9}
dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;margin:0}dt{font-weight:700}dd{margin:0;overflow-wrap:anywhere;word-break:break-word}
.check{border:1px solid #777;padding:8px 10px;margin:0 0 8px;break-inside:avoid;page-break-inside:avoid}.check h3{font-size:14px;margin:0 0 4px}.check p{margin:4px 0 0;overflow-wrap:anywhere}
table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #777;padding:5px 7px;text-align:left;vertical-align:top;overflow-wrap:anywhere;word-break:break-word}th{background:#eee}
@media print{body{padding:0;max-width:none;font-size:11pt}section{break-inside:auto}h2{break-after:avoid;page-break-after:avoid}thead{display:table-header-group}tr,.check,.notice{break-inside:avoid;page-break-inside:avoid}.badge{background:none!important}@page{margin:14mm}}
`;

export function renderReport(result) {
  const r = result && typeof result === 'object' ? result : {};
  const checks = Array.isArray(r.checks) ? r.checks : [];
  const files = Array.isArray(r.files) ? r.files : [];
  // Failure dominates; otherwise a static check can never be better than UNVERIFIED.
  const anyFail = r.status === 'FAIL' || checks.some(c => c?.status === 'FAIL') || files.some(f => f?.status === 'FAIL');
  const overall = anyFail ? 'FAIL' : 'UNVERIFIED';
  const present = files.filter(f => f?.status === 'PASS').length;
  const missing = files.filter(f => f?.status === 'FAIL').length;
  const verdict = overall === 'FAIL' ? 'One or more checks failed. Review the items marked FAIL.' : 'No check failed. Application recovery is UNVERIFIED.';
  const checkHtml = checks.length ? checks.map(c => `<div class="check"><h3>${badge(c?.status)} ${text(c?.title)}</h3><p>${text(c?.detail)}</p></div>`).join('\n') : '<p>No checks were recorded.</p>';
  const rowHtml = files.map(f => {
    const s = f?.status === 'PASS' ? 'Present' : f?.status === 'FAIL' ? 'Missing' : 'Unverified';
    return `<tr><td>${text(f?.collection)}</td><td>${text(f?.record)}</td><td>${text(f?.field)}</td><td>${text(f?.filename)}</td><td>${badge(f?.status)} ${s}</td></tr>`;
  }).join('\n');
  const refs = files.length
    ? `<p>${files.length} reference${files.length === 1 ? '' : 's'}: ${present} present, ${missing} missing. All references are listed.</p>
<table><thead><tr><th>Collection</th><th>Record</th><th>Field</th><th>Filename</th><th>Archive entry</th></tr></thead><tbody>
${rowHtml}
</tbody></table>`
    : '<p>No attachment references were found in the scanned collections.</p>';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>RestoreLantern backup check report</title>
<style>${CSS}</style></head><body>
<header><h1>RestoreLantern backup check report</h1>
<p>Static check of a PocketBase backup archive. This is not a restore.</p></header>
<section aria-labelledby="summary"><h2 id="summary">Summary</h2>
<p>Overall: ${badge(overall)} ${escapeHtml(verdict)}</p>
<dl><dt>Archive SHA-256</dt><dd>${text(r.archiveSHA256)}</dd>
<dt>Checked at</dt><dd>${text(r.checkedAt)}</dd>
<dt>Checker version</dt><dd>${text(r.checkerVersion)}</dd>
<dt>Report schema</dt><dd>${text(r.schemaVersion)}</dd>
<dt>Records scanned</dt><dd>${text(r.scannedRecords)}</dd></dl></section>
<section class="notice" aria-labelledby="warnings"><h2 id="warnings">Privacy and scope warnings</h2><ul>
<li>Privacy: this report contains collection names, record IDs, field names and file names from the backup. Review it before sharing.</li>
<li>Scope: only archive entries and the SQLite database were inspected. A PASS applies only to the check it is shown beside.</li>
<li>Not verified: file contents, external (for example S3) storage, custom hooks, archive authenticity, version compatibility and a live restore. A missing entry may be stored externally.</li>
<li>This report does not show that an application can be recovered from this backup.</li></ul></section>
<section aria-labelledby="checks"><h2 id="checks">Checks</h2>
${checkHtml}</section>
<section aria-labelledby="refs"><h2 id="refs">Attachment references</h2>
${refs}</section>
</body></html>
`;
}

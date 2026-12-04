import { unzipSync } from 'fflate';

const LIMITS = { input: 25 * 1024 * 1024, output: 80 * 1024 * 1024, entries: 5000, database: 20 * 1024 * 1024 };
export function safePath(path) {
  return typeof path === 'string' && path.length > 0 && path.length < 1024 && !/[\\\u0000-\u001f:]/.test(path) && !path.startsWith('/') && !path.split('/').some(part => part === '..' || part === '.');
}
export function inspectZip(bytes) {
  if (bytes.byteLength > LIMITS.input) throw Error('Archive exceeds the 25 MiB limit.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50 && i + 22 + view.getUint16(i + 20, true) === bytes.length) { end = i; break; }
  }
  if (end < 0) throw Error('This file is not a complete ZIP archive.');
  const count = view.getUint16(end + 10, true);
  const size = view.getUint32(end + 12, true);
  let offset = view.getUint32(end + 16, true);
  if (view.getUint16(end + 4, true) || view.getUint16(end + 6, true) || count === 65535 || view.getUint16(end + 8, true) !== count || offset + size !== end || count > LIMITS.entries) throw Error('Unsupported multipart, ZIP64 or oversized ZIP directory.');
  const entries = new Map();
  let expanded = 0;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || view.getUint32(offset, true) !== 0x02014b50) throw Error('Invalid ZIP directory.');
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const compressed = view.getUint32(offset + 20, true);
    const uncompressed = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const next = offset + 46 + nameLength + extraLength + commentLength;
    if (next > end || localOffset + 30 > view.getUint32(end + 16, true)) throw Error('Invalid ZIP entry bounds.');
    const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLength);
    const name = new TextDecoder('utf-8', { fatal: true }).decode(nameBytes);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const localName = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(localOffset + 30, localOffset + 30 + localNameLength));
    if (view.getUint32(localOffset, true) !== 0x04034b50 || localName !== name || flags !== view.getUint16(localOffset + 6, true) || method !== view.getUint16(localOffset + 8, true) || localOffset + 30 + localNameLength + localExtraLength + compressed > view.getUint32(end + 16, true)) throw Error('ZIP entry metadata is inconsistent.');
    expanded += uncompressed;
    if (!safePath(name) || entries.has(name) || flags & 1 || ![0,8].includes(method) || uncompressed === 0xffffffff || expanded > LIMITS.output) throw Error('Archive contains an unsafe, duplicate, encrypted or oversized entry.');
    entries.set(name, { size: uncompressed, crc: view.getUint32(offset + 16, true) });
    offset = next;
  }
  if (offset !== end) throw Error('ZIP directory length is inconsistent.');
  return entries;
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function rows(db, query) {
  const result = db.exec(query)[0];
  return result ? result.values.map(row => Object.fromEntries(result.columns.map((name, index) => [name, row[index]]))) : [];
}
const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
export function checkArchive(SQL, bytes) {
  const entries = inspectZip(bytes);
  if (!entries.has('data.db')) throw Error('Expected data.db at the ZIP root. Select a PocketBase built-in backup.');
  if (entries.get('data.db').size > LIMITS.database) throw Error('Database exceeds the 20 MiB limit.');
  if ((entries.get('data.db-wal')?.size ?? 0) > 0) throw Error('This backup has a nonempty SQLite WAL. Checkpoint it with PocketBase before using this checker.');
  const data = unzipSync(bytes, { filter: entry => entry.name === 'data.db' });
  if (data['data.db'].length !== entries.get('data.db').size) throw Error('Database size does not match the ZIP directory.');
  if (crc32(data['data.db']) !== entries.get('data.db').crc) throw Error('Database ZIP checksum does not match.');
  const db = new SQL.Database(data['data.db']);
  try {
    db.run('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
    const integrity = db.exec('PRAGMA integrity_check;')[0]?.values;
    const checks = [{ id:'sqlite', title:'Database integrity', status: integrity?.length === 1 && integrity[0][0] === 'ok' ? 'PASS' : 'FAIL', detail: 'SQLite integrity_check completed.' }];
    if (checks[0].status === 'FAIL') return { status:'FAIL', checks, files:[], scannedRecords:0 };
    const tables = rows(db, "SELECT name,type FROM sqlite_master WHERE type IN ('table','view')");
    if (!tables.some(t => t.name === '_collections' && t.type === 'table')) throw Error('Unsupported database: PocketBase collection metadata is missing.');
    const fields = rows(db, 'PRAGMA table_info(_collections)').map(f => f.name);
    if (!['id','name','type','fields'].every(f => fields.includes(f))) throw Error('Unsupported PocketBase schema. This release is validated with PocketBase 0.36.1.');
    const collections = rows(db, 'SELECT id,name,type,fields FROM _collections');
    const files = [];
    let scannedRecords = 0;
    let collectionCount = 0;
    for (const collection of collections) {
      const schema = JSON.parse(collection.fields);
      if (!Array.isArray(schema)) throw Error('Invalid PocketBase field metadata.');
      const fileFields = schema.filter(f => f.type === 'file');
      if (!fileFields.length) continue;
      if (collection.type === 'view') {
        checks.push({ id:'view', title:'View collection', status:'UNVERIFIED', detail:'File references from view collections are outside this release’s scope.' });
        continue;
      }
      if (!safePath(collection.id) || collection.id.includes('/') || !tables.some(t => t.name === collection.name && t.type === 'table')) throw Error('Collection storage metadata is invalid.');
      collectionCount++;
      const records = rows(db, 'SELECT ' + ['id',...fileFields.map(f=>f.name)].map(quote).join(',') + ' FROM ' + quote(collection.name) + ' LIMIT 10001');
      if (records.length > 10000) throw Error('A file collection exceeds the 10,000 record limit.');
      scannedRecords += records.length;
      for (const record of records) {
        for (const field of fileFields) {
          let values = record[field.name];
          if (values === '' || values === null) continue;
          if (field.maxSelect > 1) {
            try { values = JSON.parse(values); } catch { throw Error('Invalid file-list data.'); }
            if (!Array.isArray(values)) throw Error('Unsupported file-list data.');
          } else values = [values];
          for (const name of values) {
            if (!safePath(name) || name.includes('/') || !safePath(record.id) || record.id.includes('/')) throw Error('Unsafe file reference.');
            const path = 'storage/' + collection.id + '/' + record.id + '/' + name;
            if (files.length >= 50000) throw Error('Backup exceeds the 50,000 attachment reference limit.');
            files.push({ collection:collection.name, record:record.id, field:field.name, filename:name, status:entries.has(path) ? 'PASS':'FAIL' });
          }
        }
      }
    }
    checks.push({ id:'files', title:'Referenced local attachments', status: files.some(f=>f.status==='FAIL') ? 'FAIL' : files.length ? 'PASS':'UNVERIFIED', detail:`${files.filter(f=>f.status==='PASS').length} present · ${files.filter(f=>f.status==='FAIL').length} missing · ${collectionCount} file collections scanned.` });
    checks.push({ id:'scope', title:'Application recovery and external storage', status:'UNVERIFIED', detail:'This checks archive entries and SQLite only. External S3 files, file-content correctness, custom hooks and a live restore are not verified. A missing entry may be stored externally.' });
    return { status:checks.some(c=>c.status==='FAIL') ? 'FAIL':'UNVERIFIED', checks, files, scannedRecords };
  } finally { db.close(); }
}

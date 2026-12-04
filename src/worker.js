import initSqlJs from 'sql.js';
import { checkArchive } from './check.js';
self.onmessage = async ({ data }) => {
  try {
    const SQL = await initSqlJs({ locateFile:()=>'/sql-wasm.wasm' });
    const bytes = new Uint8Array(data);
    const result = checkArchive(SQL, bytes);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    self.postMessage({ result:{ ...result, schemaVersion:1, checkerVersion:'0.1.0', checkedAt:new Date().toISOString(), archiveSHA256:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('') } });
  } catch (error) { self.postMessage({error:error.message || 'The archive could not be checked.'}); }
};

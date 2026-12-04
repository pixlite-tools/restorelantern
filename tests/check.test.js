import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initSqlJs from 'sql.js';
import {zipSync,unzipSync,strToU8} from 'fflate';
import {checkArchive,inspectZip,safePath} from '../src/check.js';
const SQL=await initSqlJs();
const healthy=new Uint8Array(readFileSync(new URL('../public/samples/healthy.zip',import.meta.url)));
const missing=new Uint8Array(readFileSync(new URL('../public/samples/missing-attachment.zip',import.meta.url)));
test('real built-in PocketBase backup passes database and selected file checks',()=>{
 const r=checkArchive(SQL,healthy);assert.equal(r.checks[0].status,'PASS');assert.equal(r.files.length,1);assert.equal(r.files[0].status,'PASS');assert.equal(r.status,'UNVERIFIED');
});
test('missing attachment fails despite the identical healthy database',()=>{
 assert.deepEqual(unzipSync(healthy)['data.db'],unzipSync(missing)['data.db']);
 const r=checkArchive(SQL,missing);assert.equal(r.checks[0].status,'PASS');assert.equal(r.files[0].status,'FAIL');assert.equal(r.status,'FAIL');
});
test('unsafe paths are rejected',()=>{for(const p of ['../x','/x','x/../a','x\\a','C:x','x\u0000z','x/./a']) assert.equal(safePath(p),false);assert.equal(safePath('storage/abc/report.txt'),true);});
test('path traversal archive fails before SQLite',()=>assert.throws(()=>inspectZip(zipSync({'../escape':strToU8('x')})),/unsafe/));
test('non ZIP and truncated ZIP fail',()=>{assert.throws(()=>inspectZip(new Uint8Array(9)),/ZIP/);assert.throws(()=>inspectZip(healthy.slice(0,-10)),/ZIP/);});
test('nonempty WAL is refused instead of checking incomplete database',()=>{const files=unzipSync(healthy);files['data.db-wal']=strToU8('pending');assert.throws(()=>checkArchive(SQL,zipSync(files)),/WAL/);});
test('spoofed local filename fails',()=>{const bytes=zipSync({'data.db':strToU8('x')});bytes[30]=120;assert.throws(()=>inspectZip(bytes),/inconsistent/);});
test('declared expansion limit rejects a tiny compressed bomb',()=>{const bytes=zipSync({'data.db':new Uint8Array(1024)});const view=new DataView(bytes.buffer);for(let i=0;i<bytes.length-46;i++){if(view.getUint32(i,true)===0x02014b50){view.setUint32(i+24,100*1024*1024,true);break;}}assert.throws(()=>inspectZip(bytes),/oversized/);});
test('corrupt database checksum is refused before SQL queries',()=>{
 const bytes=zipSync({'data.db':unzipSync(healthy)['data.db']},{level:0});
 bytes[30+'data.db'.length+100]^=1;
 assert.throws(()=>checkArchive(SQL,bytes),/checksum/);
});
test('missing database yields actionable error',()=>assert.throws(()=>checkArchive(SQL,zipSync({'example.txt':strToU8('hello')})),/data.db at the ZIP root/));
test('multi-file PocketBase metadata reconciles all references',()=>{
 const db=new SQL.Database(unzipSync(healthy)['data.db']);
 const row=db.exec("SELECT id,fields FROM _collections WHERE name='reports'")[0].values[0];
 const schema=JSON.parse(row[1]);schema.find(f=>f.name==='attachment').maxSelect=3;
 db.run('UPDATE _collections SET fields=? WHERE id=?',[JSON.stringify(schema),row[0]]);
 db.run('UPDATE reports SET attachment=?',[JSON.stringify(['first.txt','second.txt'])]);
 const id=db.exec('SELECT id FROM reports')[0].values[0][0];
 const files={'data.db':db.export(),['storage/'+row[0]+'/'+id+'/first.txt']:strToU8('first')};db.close();
 const r=checkArchive(SQL,zipSync(files));assert.equal(r.files.length,2);assert.equal(r.files[0].status,'PASS');assert.equal(r.files[1].status,'FAIL');
});
test('unsafe file reference fails even inside a valid SQLite database',()=>{
 const db=new SQL.Database(unzipSync(healthy)['data.db']);db.run('UPDATE reports SET attachment=?',['../escape']);const bytes=db.export();db.close();
 assert.throws(()=>checkArchive(SQL,zipSync({'data.db':bytes})),/Unsafe file reference/);
});

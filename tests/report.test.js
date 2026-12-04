import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initSqlJs from 'sql.js';
import {checkArchive} from '../src/check.js';
import {renderReport,escapeHtml} from '../src/report.js';
const SQL=await initSqlJs();
const load=n=>new Uint8Array(readFileSync(new URL('../public/samples/'+n+'.zip',import.meta.url)));
const meta={schemaVersion:1,checkerVersion:'0.1.0',checkedAt:'2026-12-04T10:00:00.000Z',archiveSHA256:'ab'.repeat(32)};
const full=r=>({...r,...meta});
const SCRIPT='<script>alert(1)</script>';
test('escapes injected markup in every untrusted field',()=>{
 const evil='"><img src=x onerror=alert(1)>'+SCRIPT;
 const html=renderReport(full({status:'FAIL',scannedRecords:1,checks:[{id:'x',title:evil,status:'FAIL',detail:evil}],files:[{collection:evil,record:evil,field:evil,filename:evil+'.txt',status:'FAIL'}]}));
 assert.ok(!html.includes('<script'));assert.ok(!html.includes('<img'));assert.ok(!html.includes('onerror=alert(1)>'));
 assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
 assert.equal(escapeHtml(`&<>"'`),'&amp;&lt;&gt;&quot;&#39;');
});
test('unknown status values cannot inject class names',()=>{
 const html=renderReport(full({status:'x" onload="y',checks:[{title:'t',detail:'d',status:'"><b>'}],files:[]}));
 assert.ok(!html.includes('onload="y'));assert.ok(!html.includes('<b>'));assert.match(html,/badge unverified/);
});
test('lists every reference, not only the first 200',()=>{
 const files=Array.from({length:1234},(_,i)=>({collection:'c',record:'r'+i,field:'f',filename:'file-'+i+'.bin',status:i%2?'PASS':'FAIL'}));
 const html=renderReport(full({status:'FAIL',scannedRecords:1234,checks:[],files}));
 assert.equal(html.split('<tr><td>').length-1,1234);
 assert.ok(html.includes('file-0.bin')&&html.includes('file-1233.bin'));assert.match(html,/1234 references: 617 present, 617 missing/);
});
test('empty lists render explicit text and valid structure',()=>{
 const html=renderReport(full({status:'UNVERIFIED',scannedRecords:0,checks:[],files:[]}));
 assert.match(html,/No attachment references were found/);assert.match(html,/No checks were recorded/);assert.ok(!html.includes('<table'));
 assert.doesNotThrow(()=>renderReport(undefined));assert.doesNotThrow(()=>renderReport({}));
});
test('complete real fixture: UNVERIFIED overall, evidence fields, no recovery claim',()=>{
 const html=renderReport(full(checkArchive(SQL,load('healthy'))));
 assert.match(html,/Overall: <span class="badge unverified">UNVERIFIED<\/span>/);
 assert.match(html,/badge pass">PASS/);assert.ok(html.includes('ab'.repeat(32)));assert.ok(html.includes('2026-12-04T10:00:00.000Z'));assert.ok(html.includes('0.1.0'));
 assert.ok(html.includes('Present'));assert.ok(!html.includes('Missing</td>'));
 assert.match(html,/recovery is UNVERIFIED/);assert.match(html,/does not show that an application can be recovered/);
 assert.doesNotMatch(html,/successful|successfully|fully recover|is recoverable|restore (succeeded|complete)/i);
});
test('failing real fixture reports FAIL and the missing attachment',()=>{
 const r=checkArchive(SQL,load('missing-attachment'));const html=renderReport(full(r));
 assert.match(html,/Overall: <span class="badge fail">FAIL<\/span>/);assert.match(html,/badge fail">FAIL<\/span> Missing/);
 assert.ok(html.includes(escapeHtml(r.files[0].filename)));assert.ok(html.includes('1 reference: 0 present, 1 missing'));
});
test('report is standalone and print-ready',()=>{
 const html=renderReport(full(checkArchive(SQL,load('healthy'))));
 assert.doesNotMatch(html,/https?:\/\/|<script|<link|<img|<iframe|url\(|@import/i);
 assert.match(html,/@media print/);assert.match(html,/break-inside:avoid/);assert.match(html,/overflow-wrap:anywhere/);assert.match(html,/table-header-group/);
 assert.match(html,/Content-Security-Policy/);assert.match(html,/Review it before sharing/);assert.match(html,/not a restore/);
});
test('failure dominance holds across all supplied overall status values',()=>{
 for(const overall of ['PASS','UNVERIFIED','FAIL',undefined,'unexpected']){
  for(const source of ['checks','files']){
   const r={status:overall,checks:[{title:'Database',detail:'Integrity check',status:'PASS'}],files:[{collection:'reports',record:'r1',field:'f',filename:'x.txt',status:'PASS'}]};
   r[source][0].status='FAIL';
   const html=renderReport(full(r));
   assert.match(html,/Overall: <span class="badge fail">FAIL<\/span>/,`${source} failure must dominate ${overall}`);
   assert.doesNotMatch(html,/No check failed/);
  }
 }
});
test('overall report never claims PASS for a static inspection',()=>{
 const html=renderReport(full({status:'PASS',checks:[{status:'PASS',title:'Database',detail:'ok'}],files:[]}));
 assert.match(html,/Overall: <span class="badge unverified">UNVERIFIED<\/span>/);
});

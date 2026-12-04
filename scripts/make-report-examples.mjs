import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import initSqlJs from 'sql.js';
import {checkArchive} from '../src/check.js';
import {renderReport} from '../src/report.js';
const SQL=await initSqlJs();
for(const name of ['healthy','missing-attachment']){
 const bytes=new Uint8Array(readFileSync(new URL('../public/samples/'+name+'.zip',import.meta.url)));
 const result={...checkArchive(SQL,bytes),schemaVersion:1,checkerVersion:'0.1.0',checkedAt:new Date().toISOString(),archiveSHA256:createHash('sha256').update(bytes).digest('hex')};
 writeFileSync(new URL('../qa/'+name+'-report.html',import.meta.url),renderReport(result));
 writeFileSync(new URL('../qa/'+name+'-report.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
}

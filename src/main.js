import { renderReport } from './report.js';
const byId = id => document.getElementById(id);
let worker;
let timeout;
let result;
let sampleController;
let generation = 0;
function stop() {
  generation++;
  sampleController?.abort();
  sampleController = null;
  worker?.terminate();
  worker = null;
  clearTimeout(timeout);
  byId('progress').hidden = true;
}
function fail(message) {
  stop();
  byId('results').hidden = true;
  result = null;
  byId('error').textContent = message;
  byId('error').hidden = false;
}
function textElement(tag, content, className) {
  const element = document.createElement(tag);
  element.textContent = content;
  if (className) element.className = className;
  return element;
}
function render(data) {
  result = data;
  byId('verdict').replaceChildren(textElement('strong', data.status === 'FAIL' ? 'A check needs your attention' : 'Checks completed · recovery remains unverified'),textElement('p', `${data.scannedRecords} record${data.scannedRecords === 1 ? '' : 's'} scanned. Review each result before relying on this backup.`));
  byId('verdict').className = data.status === 'FAIL' ? 'verdict failed' : 'verdict pending';
  byId('checks').replaceChildren();
  for (const check of data.checks) {
    const card = document.createElement('article');
    card.append(textElement('span', check.status, 'status '+check.status.toLowerCase()), textElement('h3',check.title), textElement('p',check.detail));
    byId('checks').append(card);
  }
  byId('files').replaceChildren();
  for (const file of data.files.slice(0,200)) {
    const row = document.createElement('tr');
    const identity = document.createElement('td');
    identity.append(textElement('strong',file.collection),textElement('small',file.record));
    const attachment = document.createElement('td');
    attachment.append(textElement('strong',file.field),textElement('small',file.filename));
    const state = document.createElement('td');
    state.append(textElement('span',file.status === 'PASS' ? 'Present':'Missing', 'status '+file.status.toLowerCase()));
    row.append(identity,attachment,state);
    byId('files').append(row);
  }
  byId('attachment-section').hidden = !data.files.length;
  byId('reference-count').textContent = data.files.length > 200 ? `Showing the first 200 of ${data.files.length} references. Download the report for the complete list.` : `${data.files.length} attachment reference${data.files.length === 1 ? '' : 's'}.`;
  byId('results').hidden = false;
  byId('results-title').focus();
}
async function inspect(file) {
  stop();
  const current = generation;
  byId('error').hidden = true;
  byId('results').hidden = true;
  result = null;
  if (file.size > 25*1024*1024) return fail('Choose a ZIP file smaller than 25 MiB.');
  byId('progress').hidden = false;
  timeout = setTimeout(()=>fail('The check reached its 20-second limit. Try a smaller backup.'),20000);
  try {
    const buffer = await file.arrayBuffer();
    if (generation !== current) return;
    worker = new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
    worker.onmessage = event => {
      if (generation !== current) return;
      if (event.data.error) return fail(event.data.error);
      stop();
      render(event.data.result);
    };
    worker.onerror = ()=>{if(generation === current) fail('The browser could not complete this check. Try a smaller supported archive.');};
    worker.postMessage(buffer,[buffer]);
  } catch { if (generation === current) fail('The selected file could not be read.'); }
}
byId('file').addEventListener('change', event=>{if(event.target.files[0]) inspect(event.target.files[0]);event.target.value='';});
byId('cancel').addEventListener('click',stop);
for (const button of document.querySelectorAll('[data-sample]')) button.addEventListener('click',async()=>{
  stop();
  const current = generation;
  sampleController = new AbortController();
  byId('progress').hidden = false;
  timeout = setTimeout(()=>fail('The example took too long to load. Try selecting a local ZIP.'),20000);
  byId('results').hidden = true;
  byId('error').hidden = true;
  try {
    const response = await fetch('/samples/'+button.dataset.sample+'.zip',{signal:sampleController.signal});
    if (!response.ok) throw Error('Example unavailable.');
    const blob = await response.blob();
    if (generation === current) inspect(blob);
  } catch (error) {if (generation === current && error.name !== 'AbortError') fail('The example could not be loaded.');}
});
function save(content,type,name){
  const url = URL.createObjectURL(new Blob([content],{type}));
  const link = document.createElement('a');
  link.href=url; link.download=name; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
byId('download').addEventListener('click',()=>{
  if (result) save(JSON.stringify(result,null,2),'application/json','RestoreLantern-report.json');
});
byId('download-html').addEventListener('click',()=>{
  if (result) save(renderReport(result),'text/html;charset=utf-8','RestoreLantern-report.html');
});

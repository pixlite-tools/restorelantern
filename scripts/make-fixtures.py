"""Generate a real PocketBase 0.36.1 built-in ZIP backup, then remove one attachment."""
import os
import hashlib
import json
from pathlib import Path
import secrets
import subprocess
import tempfile
import time
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BINARY = Path(os.environ.get('POCKETBASE_BIN', '/tmp/restorelantern-pocketbase/pocketbase'))

def request(path, data=None, token=None, content_type='application/json'):
    headers = {'Content-Type': content_type}
    if token:
        headers['Authorization'] = token
    if data is not None and not isinstance(data, bytes):
        data = json.dumps(data).encode()
    req = urllib.request.Request('http://127.0.0.1:18091' + path, data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=20) as response:
        raw = response.read()
        return json.loads(raw) if raw else None

with tempfile.TemporaryDirectory(prefix='restorelantern-fixture-') as directory:
    data_dir = Path(directory) / 'pb_data'
    password = secrets.token_urlsafe(24)
    subprocess.run([str(BINARY), 'superuser', 'create', 'demo@example.test', password, '--dir', str(data_dir)], check=True, stdout=subprocess.DEVNULL)
    log = open(Path(directory) / 'server.log', 'w')
    process = subprocess.Popen([str(BINARY), 'serve', '--http=127.0.0.1:18091', '--dir', str(data_dir)], stdout=log, stderr=log)
    try:
        for _ in range(80):
            try:
                request('/api/health')
                break
            except OSError:
                time.sleep(0.1)
        token = request('/api/collections/_superusers/auth-with-password', {'identity':'demo@example.test', 'password':password})['token']
        collection = request('/api/collections', {'name':'reports', 'type':'base', 'fields':[{'name':'title','type':'text'}, {'name':'attachment','type':'file','maxSelect':1,'maxSize':1048576}]}, token)
        boundary = 'RestoreLanternSyntheticFixture'
        body = (f'--{boundary}\r\nContent-Disposition: form-data; name="title"\r\n\r\nSynthetic handover\r\n'
                f'--{boundary}\r\nContent-Disposition: form-data; name="attachment"; filename="handover.txt"\r\nContent-Type: text/plain\r\n\r\nSynthetic handover evidence.\r\n'
                f'--{boundary}--\r\n').encode()
        record = request('/api/collections/reports/records', body, token, f'multipart/form-data; boundary={boundary}')
        request('/api/backups', {'name':'healthy.zip'}, token)
        backup = data_dir / 'backups' / 'healthy.zip'
        for _ in range(100):
            if backup.exists():
                try:
                    with zipfile.ZipFile(backup) as archive:
                        entries = {item.filename:archive.read(item) for item in archive.infolist() if not item.is_dir()}
                    break
                except zipfile.BadZipFile:
                    pass
            time.sleep(0.1)
        else:
            raise RuntimeError('Built-in backup did not complete')
        expected = f"storage/{collection['id']}/{record['id']}/{record['attachment']}"
        assert expected in entries, (expected, list(entries))
        output = ROOT / 'public' / 'samples'
        output.mkdir(parents=True, exist_ok=True)
        for name, missing in [('healthy',False), ('missing-attachment',True)]:
            with zipfile.ZipFile(output / f'{name}.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
                for path, content in entries.items():
                    if not (missing and path == expected):
                        archive.writestr(path, content)
        manifest = {'pocketbaseVersion':'0.36.1', 'origin':'PocketBase built-in POST /api/backups', 'removedAttachment':expected, 'databaseSHA256':hashlib.sha256(entries['data.db']).hexdigest(), 'files':list(entries), 'privacy':'All records and attachments are synthetic. Backup contains a disposable synthetic superuser.'}
        (output / 'manifest.json').write_text(json.dumps(manifest, indent=2))
        print(json.dumps(manifest, indent=2))
    finally:
        process.terminate()
        process.wait(timeout=10)
        log.close()

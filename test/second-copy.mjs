// The "Open second copy" button of a built exe. node test/second-copy.mjs <exe>
import { spawn, execSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p2pchat-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const p = spawn(process.argv[2], ['--remote-debugging-port=9361'], { env: { ...process.env, P2PCHAT_HOME: tmp }, stdio: 'ignore' }); await wait(4000);
const t = (await (await fetch('http://127.0.0.1:9361/json')).json()).find((x) => x.type === 'page'), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'host.call("secondCopy")' } })); await wait(4000);
console.log(fs.readdirSync(tmp)); const pids = execSync('powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name=\'Yapyard.exe\'\\" | ? { $_.CommandLine -match \'--profile=Test-friend\' -and $_.CommandLine -notmatch \'--type=\' } | % ProcessId"').toString().trim();
console.log('second copy running:', !!pids); if (pids) process.kill(+pids.split(/\s+/)[0]); p.kill(); await wait(1500); fs.rmSync(tmp, { recursive: true, force: true }); process.exit();

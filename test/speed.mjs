// How much work the app makes: opening, showing new messages, being idle. Numbers only, nothing fails here.
// node test/speed.mjs [exe or -] "" [more arguments for the app]
import { execFileSync } from 'node:child_process';
import { Copy, finish, step, wait } from './copy.mjs';
const a = new Copy('mara', 9591, process.argv.slice(4));
const ps = () => { const r = JSON.parse(execFileSync('powershell', ['-NoProfile', '-Command', `$all=Get-CimInstance Win32_Process; $ids=@(${a.p.pid}); $ids+=@($all|?{$_.ParentProcessId -eq ${a.p.pid}}|%{$_.ProcessId}); $p=Get-Process -Id $ids -ErrorAction SilentlyContinue; @{cpu=($p|measure CPU -Sum).Sum; mb=($p|measure PrivateMemorySize64 -Sum).Sum/1MB; n=@($p).Count}|ConvertTo-Json`])); return r; };
const met = async () => Object.fromEntries((await a.cmd('Performance.getMetrics')).result.metrics.map((m) => [m.name, m.value]));
const work = async (name, n, f) => { const x = await met(), t = Date.now(); await f(); await wait(400); const y = await met(), d = (k) => ((y[k] - x[k]) * 1000 / n).toFixed(1); step(name, `per change: script ${d('ScriptDuration')} ms, layout ${d('LayoutDuration')} ms, style ${d('RecalcStyleDuration')} ms, all ${d('TaskDuration')} ms`); };
await finish([a], async () => {
  const t = Date.now(); await a.open(); step('open, ms', Date.now() - t); await a.cmd('Performance.enable');
  await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.click('Create server'); await a.until('!!document.querySelector(".comp")');
  const say = (n, gap) => a.js(`(async()=>{const v=await host.call('view',localStorage.srv);for(let i=0;i<${n};i++){await host.call('say',v.server.id,v.server.channel.id,'message '+i+' with **bold** text and @Mara, '+'words '.repeat(i%30));if(${gap})await new Promise(r=>setTimeout(r,${gap}))}})()`);
  await say(100, 0); await wait(500); await work('100 messages on screen', 30, () => say(30, 60));
  await say(2000, 0); await wait(800); for (let i = 0; i < 12; i++) { await a.js('document.querySelector(".msgs").scrollTop=0'); await wait(250); } step('loaded', await a.js('document.querySelectorAll(".m").length')); await a.js('(b=>{b.scrollTop=b.scrollHeight})(document.querySelector(".msgs"))'); await wait(500);
  await work('very long list', 20, () => say(20, 120)); await work('typing in a very long list', 40, async () => { await a.js('document.querySelector(".comp textarea").focus()'); for (let i = 0; i < 40; i++) await a.cmd('Input.insertText', { text: 'a' }); });
  step("types", execFileSync("powershell",["-NoProfile","-Command",`Get-CimInstance Win32_Process|?{$_.ParentProcessId -eq ${a.p.pid} -or $_.ProcessId -eq ${a.p.pid}}|%{$t=[regex]::Match($_.CommandLine,"--type=([\\w-]+)(.*utility-sub-type=([\\w.]+))?"); $g=Get-Process -Id $_.ProcessId; "$($t.Groups[1].Value) $($t.Groups[3].Value) $([int]($g.PrivateMemorySize64/1MB)) MB cpu $($g.CPU)"}`]).toString());
  await wait(3000); const x = ps(); await wait(10000); const y = ps(); step('idle', `${((y.cpu - x.cpu) * 10).toFixed(2)}% of one core, ${Math.round(y.mb)} MB in ${y.n} processes`);
});

// Only in the simulator's test copy (never in Yapyard.ipa): asks the test on the same Mac what to run and sends the answer back.
(() => {
  const at = 'http://127.0.0.1:9777', log = []; window.testLog = log;
  for (const k of ['error', 'warn']) { const was = console[k].bind(console); console[k] = (...a) => { log.push(k + ' ' + a.map((x) => x?.stack ?? x?.message ?? String(x)).join(' ').slice(0, 500)); was(...a); }; }
  addEventListener('error', (e) => log.push('page error ' + (e.error?.stack ?? e.message))); addEventListener('unhandledrejection', (e) => log.push('unhandled ' + (e.reason?.stack ?? e.reason)));
  const page = Math.random().toString(36).slice(2);
  (async () => { for (;;) try {
    const j = await (await fetch(`${at}/next?page=${page}`)).json(); if (!j.id) continue;
    let a; try { let v = (0, eval)(j.code); v = await v; a = { id: j.id, v: v === undefined ? null : v }; } catch (e) { a = { id: j.id, e: String(e?.stack ? e.message + '\n' + e.stack : e?.message ?? e) }; }
    fetch(at + '/answer', { method: 'POST', body: JSON.stringify(a) }).catch(() => {});
  } catch { await new Promise((r) => setTimeout(r, 300)); } })();
})();

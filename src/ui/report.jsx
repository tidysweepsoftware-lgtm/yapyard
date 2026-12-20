// Reporting a problem, a message, a person or a server, and the community rules.
import { useEffect, useState } from 'preact/hooks';
import { Check, Dialog, Icon, call } from './base.jsx';
import { AREAS, LONGEST, MAIL, REASONS, RULES } from '../core/report.js';

const TITLE = { problem: () => 'Report a problem', message: () => 'Report this message', person: (o) => `Report ${o.name}`, server: (o) => `Report ${o.server}` };
export function Report({ about, close, block }) {
  const bad = about.kind !== 'problem', l = bad ? REASONS : AREAS, [why, setWhy] = useState(''), [note, setNote] = useState(''), [quote, setQuote] = useState(true), [open, setOpen] = useState(false), [text, setText] = useState(''), [say, setSay] = useState(null), [err, setErr] = useState(''), [rules, setRules] = useState(false);
  const o = { ...about, why: why === '' ? -1 : Number(why), note, quote: about.kind === 'message' && quote }, key = JSON.stringify(o);
  useEffect(() => { if (open) call('reportText', o).then(setText, (e) => setErr(e.message)); }, [open, key]);
  const go = async (how) => { setErr(''); setSay(null); if (why === '') return setErr(bad ? 'Choose what is wrong first.' : 'Choose what it is about first.'); if (!bad && !note.trim()) return setErr('Write what happened first.'); try { const r = await call('sendReport', o, how); setSay(how === 'copy' ? <>Copied. Paste it into an email to <b>{MAIL}</b>.</> : r.whole ? <>Your email program opens with the report. Press Send there. If nothing opens, use Copy and write to <b>{MAIL}</b>.</> : <>Your email program opens. The report is long, so paste it there with <b>Ctrl+V</b>, then press Send.</>); } catch (e) { setErr(e.message); } };
  return <Dialog title={TITLE[about.kind](about)} onClose={close}><div class="rep">
    {bad && <p>For anything that breaks the <a href="#rules" onClick={(e) => { e.preventDefault(); setRules(true); }}>community rules</a>. {about.name ?? 'Nobody in the server'} is not told.</p>}
    <label class="field"><span>{bad ? 'What is wrong?' : 'What is it about?'}</span><span class="sel"><select value={why} autofocus onChange={(e) => { setWhy(e.target.value); setErr(''); }}><option value="" disabled>Choose</option>{l.map((x, i) => <option value={i} key={x}>{x}</option>)}</select><Icon n="down" s={16} /></span></label>
    {bad && why === '0' && <p class="warn"><Icon n="help" s={16} /><span>If a child is in danger, call the police first. Do not copy or send such pictures to anyone, also not to us.</span></p>}
    <label class="field"><span>{bad ? 'Anything we should know? (optional)' : 'What happened?'}</span><textarea rows="4" maxlength={LONGEST} value={note} placeholder={bad ? '' : 'What did you do, and what went wrong?'} onInput={(e) => setNote(e.target.value)} /></label>
    {about.kind === 'message' && about.text && <Check on={quote} set={setQuote}>Add the text of the message</Check>}
    <button type="button" class="lnk" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide the report' : 'See the whole report'}</button>{open && <pre>{text}</pre>}
    <p class="note">{bad ? 'There is no server of ours with your chats, so we cannot look into them or delete something on other PCs. ' + (about.srv ? 'The host of the server can delete messages and remove people.' : 'Blocking stops private messages from this person at once.') : 'It goes to TidySweep Software as your own email. Yapyard keeps no log and sends nothing by itself.'}</p>
    {err && <p class="err" role="alert">{err}</p>}{say && <p class="done" role="status">{say}</p>}
    <div class="acts">{block && <button type="button" class="btn" onClick={block}>Block private messages</button>}<button type="button" class="btn" onClick={() => go('copy')}>Copy</button><button type="button" class="btn pri" onClick={() => go('mail')}>Write the email</button></div></div>{rules && <Rules close={() => setRules(false)} />}</Dialog>;
}
export const Rules = ({ close }) => <Dialog title="Community rules" onClose={close}><div class="rules"><p>Yapyard is for friends. These rules count for every message, picture, file, sound and call.</p><ol>{RULES.map(([t, d]) => <li key={t}><strong>{t}</strong><p>{d}</p></li>)}</ol>
  <h2>Who looks after it</h2><p>The host of a server decides who is in it, can delete messages and can remove people. You can block private messages from anyone.</p><p>You can report a message, a person or a server to TidySweep Software with a right click. We read every report.</p><p>If someone is in danger, call the police first.</p></div></Dialog>;

/** The page in the settings. */
export function Reports() {
  const [at, setAt] = useState(''), close = () => setAt('');
  return <><div class="row"><div><strong>Report a problem</strong><p>Something does not work, or you have an idea. You write it here and send it as an email.</p></div><button class="btn pri" onClick={() => setAt('problem')}>Report a problem</button></div>
    <div class="row"><div><strong>Report a message, a person or a server</strong><p>Right-click the message, the person or the icon of the server, then choose Report.</p></div></div>
    <div class="row"><div><strong>Community rules</strong><p>What is not allowed in Yapyard, and who looks after it.</p></div><button class="btn" onClick={() => setAt('rules')}>Read the rules</button></div>
    <div class="row"><div><strong>What we get</strong><p>Only the email you send: what you wrote, the version of Yapyard and the version of Windows. Like with every email, we see your email address. Yapyard keeps no log.</p></div></div>
    {at === 'problem' && <Report about={{ kind: 'problem' }} close={close} />}{at === 'rules' && <Rules close={close} />}</>;
}

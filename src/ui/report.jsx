// Reporting a problem, a message, a person or a server, and the community rules.
import { useEffect, useState } from 'preact/hooks';
import { Check, Dialog, Form, Icon, OS, Seg, call } from './base.jsx';
import { AREAS, LONGEST, MAIL, REASONS, URGENT } from '../core/report.js';
import { AGE, DATED, EDITION, HOST, RULES, TERMS, THEN } from '../core/rules.js';

const TITLE = { problem: () => 'Report a problem', message: () => 'Report this message', person: (o) => `Report ${o.name}`, server: (o) => `Report ${o.server}` };
export function Report({ about, close, block }) {
  const bad = about.kind !== 'problem', l = bad ? REASONS : AREAS, [why, setWhy] = useState(''), [note, setNote] = useState(''), [quote, setQuote] = useState(true), [open, setOpen] = useState(false), [text, setText] = useState(''), [say, setSay] = useState(null), [err, setErr] = useState(''), [rules, setRules] = useState(false);
  const o = { ...about, why: why === '' ? -1 : Number(why), note, quote: about.kind === 'message' && quote }, key = JSON.stringify(o);
  useEffect(() => { if (open) call('reportText', o).then(setText, (e) => setErr(e.message)); }, [open, key]);
  const go = async (how) => { setErr(''); setSay(null); if (why === '') return setErr(bad ? 'Choose what is wrong first.' : 'Choose what it is about first.'); if (!bad && !note.trim()) return setErr('Write what happened first.'); try { const r = await call('sendReport', o, how); setSay(how === 'copy' ? <>Copied. Paste it into an email to <b>{MAIL}</b>.</> : r.whole ? <>Your email program opens with the report. Press Send there. If nothing opens, use Copy and write to <b>{MAIL}</b>.</> : <>Your email program opens. The report is long, so paste it there with <b>Ctrl+V</b>, then press Send.</>); } catch (e) { setErr(e.message); } };
  return <Dialog title={TITLE[about.kind](about)} onClose={close}><div class="rep">
    {bad && <p>For anything that breaks the <a href="#rules" onClick={(e) => { e.preventDefault(); setRules(true); }}>community rules</a>. {about.name ?? 'Nobody in the server'} is not told.</p>}
    <label class="field"><span>{bad ? 'What is wrong?' : 'What is it about?'}</span><span class="sel"><select value={why} autofocus onChange={(e) => { setWhy(e.target.value); setErr(''); }}><option value="" disabled>Choose</option>{l.map((x, i) => <option value={i} key={x}>{x}</option>)}</select><Icon n="down" s={16} /></span></label>
    {bad && why !== '' && URGENT.includes(Number(why)) && <p class="warn"><Icon n="help" s={16} /><span>{why === '0' ? 'If a child is in danger, call the police first. Do not copy or send such pictures to anyone, also not to us.' : 'If someone is in danger now, call the emergency number or the police first. We may read your email only later.'}</span></p>}
    <label class="field"><span>{bad ? 'Anything we should know? (optional)' : 'What happened?'}</span><textarea rows="4" maxlength={LONGEST} value={note} placeholder={bad ? '' : 'What did you do, and what went wrong?'} onInput={(e) => setNote(e.target.value)} /></label>
    {about.kind === 'message' && about.text && <Check on={quote} set={setQuote}>Add the text of the message</Check>}
    <button type="button" class="lnk" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide the report' : 'See the whole report'}</button>{open && <pre>{text}</pre>}
    <p class="note">{bad ? 'There is no server of ours with your chats, so we cannot look into them or delete something on other PCs. ' + (about.srv ? 'The host of the server can delete messages and remove people.' : 'Blocking stops private messages from this person at once.') : 'It goes to TidySweep Software as your own email. Yapyard keeps no log and sends nothing by itself.'}</p>
    {err && <p class="err" role="alert">{err}</p>}{say && <p class="done" role="status">{say}</p>}
    <div class="acts">{block && <button type="button" class="btn" onClick={block}>Block private messages</button>}<button type="button" class="btn" onClick={() => go('copy')}>Copy</button><button type="button" class="btn pri" onClick={() => go('mail')}>Write the email</button></div></div>{rules && <Rules close={() => setRules(false)} />}</Dialog>;
}
const L = ({ of }) => <ul>{of.map((x) => <li key={x}>{x}</li>)}</ul>;
/** The community rules and the terms of use, in one window with two pages. */
export function Rules({ close, terms }) {
  const [at, setAt] = useState(terms ? 'terms' : 'rules');
  return <Dialog title={at === 'terms' ? 'Terms of use' : 'Community rules'} onClose={close}><div class="rules" key={at}><Seg label="What to read" value={at} options={[['rules', 'Community rules'], ['terms', 'Terms of use']]} set={setAt} />
    {at === 'rules' ? <><p>Yapyard is for friends. These rules count for every message, picture, file, sound, call, camera and shared screen, in servers and in private chats. The lists are examples, not everything.</p><ol>{RULES.map(([t, d, no]) => <li key={t}><strong>{t}</strong><p>{d}</p><p class="no">Not allowed:</p><L of={no} /></li>)}</ol>
      <h2>If you have a server</h2><p>You are its host, and you answer for it.</p><L of={HOST} /><h2>What happens when someone breaks the rules</h2><L of={THEN} /></>
      : <>{TERMS.map(([t, ps], i) => <section key={t}><h2>{i + 1}. {t}</h2>{ps.map((x) => <p key={x}>{x}</p>)}</section>)}<h2>Contact</h2><p>TidySweep Software, {MAIL}</p></>}
    <p class="note">Last changed on {DATED}.</p></div></Dialog>;
}
/** Asked once on every PC before Yapyard connects to anybody, and again when the meaning of the rules or terms changes. */
export const agreed = () => localStorage.agreed === EDITION;
export function Agree({ done }) {
  const [old, setOld] = useState(false), [yes, setYes] = useState(false), [read, setRead] = useState(''), open = (t) => (e) => { e.preventDefault(); setRead(t); };
  useEffect(() => { call('needAnswer').catch(() => {}); }, []);
  return <div class="hello"><div class="card agree"><h1>{localStorage.agreed ? 'The rules have changed' : 'Before you start'}</h1><p>Yapyard connects you directly with your friends. No company sits in between, so everybody has to look after it.</p>
    <ul><li><strong>You answer for what you share.</strong> Your messages, files, calls and streams come from you, not from TidySweep Software.</li><li><strong>We cannot see or delete chats.</strong> They are only on your PC and the PCs of your friends.</li><li><strong>Join only people you trust.</strong> Your PCs connect directly.</li><li><strong>Never harm anyone.</strong> Content that harms children, threats, hate, scams and anything illegal are not allowed.</li></ul>
    <Form button="Agree and continue" go={async () => { if (!old) throw new Error(`You must be at least ${AGE} to use Yapyard. Tick the first box if you are.`); if (!yes) throw new Error('Tick the second box if you agree.'); localStorage.agreed = EDITION; done(); }}>
      <Check on={old} set={setOld}>I am at least {AGE}, or older if my country asks for it. If I am not an adult yet, a parent or guardian agrees too.</Check>
      <Check on={yes} set={setYes}><span class="txt">I agree to the <a href="#rules" onClick={open('rules')}>community rules</a> and the <a href="#terms" onClick={open('terms')}>terms of use</a>.</span></Check></Form>
    <button class="lnk" onClick={() => call('quitApp')}>I do not agree, close Yapyard</button></div>{read && <Rules terms={read === 'terms'} close={() => setRead('')} />}</div>;
}

/** The page in the settings. */
export function Reports() {
  const [at, setAt] = useState(''), close = () => setAt('');
  return <><div class="row"><div><strong>Report a problem</strong><p>Something does not work, or you have an idea. You write it here and send it as an email.</p></div><button class="btn pri" onClick={() => setAt('problem')}>Report a problem</button></div>
    <div class="row"><div><strong>Report a message, a person or a server</strong><p>Right-click the message, the person or the icon of the server, then choose Report.</p></div></div>
    <div class="row"><div><strong>Community rules</strong><p>What is not allowed in Yapyard, what a host has to do, and what happens then.</p></div><button class="btn" onClick={() => setAt('rules')}>Read the rules</button></div>
    <div class="row"><div><strong>Terms of use</strong><p>Who may use Yapyard, and who is responsible for what.</p></div><button class="btn" onClick={() => setAt('terms')}>Read the terms</button></div>
    <div class="row"><div><strong>What we get</strong><p>Only the email you send: what you wrote, the version of Yapyard and the version of {OS}. Like with every email, we see your email address. Yapyard keeps no log.</p></div></div>
    {at === 'problem' && <Report about={{ kind: 'problem' }} close={close} />}{(at === 'rules' || at === 'terms') && <Rules terms={at === 'terms'} close={close} />}</>;
}

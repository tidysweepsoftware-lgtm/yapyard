// Reports to TidySweep Software: a problem with the app, or a message, person or server that breaks the community rules.
// Yapyard keeps no log and sends nothing by itself. The person sees the whole report and sends it as an email.
export const MAIL = 'tidysweepsoftware@gmail.com';
export const AREAS = ['Voice and calls', 'Screen share and camera', 'Finding or reaching friends', 'Messages and files', 'My devices and backup', 'Updates and installing', 'The app closed or froze', 'An idea', 'Something else'];
export const REASONS = ['Harm to a child', 'Threats, violence or terror', 'Someone could harm themselves', 'Bullying or harassment', 'Hate', 'Sexual content', 'Private pictures or information', 'Blackmail', 'Scam or false name', 'Harmful file or attack', 'Drugs, weapons or other illegal trade', 'My work, shared without permission', 'Other illegal content', 'Something else'];
/** Where a person may be in danger right now. */
export const URGENT = [0, 1, 2, 7];
export const LONGEST = 4000;
const line = (x, n = 200) => String(x ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n), pick = (l, i) => l[Number.isInteger(i) && l[i] ? i : l.length - 1];

/** The whole report as text. @param o { kind: 'problem'|'message'|'person'|'server', why, note, quote, server, name, pub, srv, msg, at, text, files }, facts { version, windows } */
export function reportText(o, facts) {
  const bad = ['message', 'person', 'server'].includes(o.kind), note = String(o.note ?? '').trim().slice(0, LONGEST), t = [`Yapyard report: ${bad ? `a ${o.kind}` : 'a problem'}`, `About: ${pick(bad ? REASONS : AREAS, o.why)}`];
  if (bad) {
    if (o.name) t.push(`Person: ${line(o.name)}`); if (o.pub) t.push(`Account: ${line(o.pub)}`); if (o.server) t.push(`Server: ${line(o.server)}`); if (o.srv) t.push(`Server number: ${line(o.srv)}`);
    if (o.kind === 'message') { if (Number.isFinite(o.at)) t.push(`Written: ${new Date(o.at).toISOString().slice(0, 16).replace('T', ' ')} UTC`); if (o.msg) t.push(`Message number: ${line(o.msg)}`); if (o.files?.length) t.push(`Files in it: ${o.files.length}`); if (o.quote && o.text) t.push('', 'The message:', String(o.text).slice(0, LONGEST)); }
  }
  if (note) t.push('', bad ? 'What is wrong:' : 'What happened:', note);
  return [...t, '', `Yapyard ${line(facts.version)}, ${line(facts.windows)}`].join('\n');
}
/** The address that opens the email program. Windows takes only about 2000 characters, so a long report has to be pasted. */
export function mailLink(text) {
  const head = `mailto:${MAIL}?subject=${encodeURIComponent(text.split('\n')[0])}&body=`, full = head + encodeURIComponent(text.replace(/\n/g, '\r\n'));
  return full.length <= 1900 ? { url: full, whole: true } : { url: head + encodeURIComponent('Please paste the report here (Ctrl+V). Yapyard has copied it for you.\r\n\r\n'), whole: false };
}

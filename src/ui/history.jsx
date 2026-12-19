// The window that brings old messages over from Discord. The work itself runs in the background, so it can be closed.
import { useEffect, useState } from 'preact/hooks';
import { Check, Dialog, Field, Form, Icon, Seg, call, list } from './base.jsx';

const many = (n, one, more) => `${n.toLocaleString()} ${n === 1 ? one : more}`;
export function OldMessages({ srv, close }) {
  const [st, setSt] = useState(null), [token, setToken] = useState(''), [bot, setBot] = useState(null), [from, setFrom] = useState(''), [c, setC] = useState(null), [on, setOn] = useState(new Set()), [days, setDays] = useState(30), [files, setFiles] = useState(true), [no, setNo] = useState('');
  useEffect(() => { let live = true, t; const f = async () => { const s = await call('oldState'); if (!live) return; setSt(s); t = setTimeout(f, 400); }; f(); return () => { live = false; clearTimeout(t); }; }, []);
  // The token is not kept: closing this window throws it away, unless the work is running.
  useEffect(() => () => { call('oldForget'); }, []);
  const web = (url) => () => call('open', url), connect = async (t) => { const b = await call('oldConnect', t); setBot(b); setToken(''); setFrom(b.servers.find((g) => g.name === srv.name)?.id ?? b.servers[0]?.id ?? ''); };
  const look = async () => { const r = await call('oldChannels', srv.id, from), had = new Set(c?.channels.map((x) => x.id)); setOn((o) => new Set(r.channels.filter((x) => had.has(x.id) ? o.has(x.id) : !(x.hidden && x.open)).map((x) => x.id))); setC(r); };
  const shell = (kids) => <Dialog title="Bring Discord messages" onClose={close}>{kids}</Dialog>;
  if (!st) return shell(null);
  const stay = () => { throw new Error(''); }, here = st.srv === srv.id;

  if (st.st === 'read' || st.st === 'save') return shell(<>
    <p role="status">{!here ? 'Messages are being brought over into another server right now.' : st.st === 'read' ? `Reading on Discord. ${many(st.n, 'message', 'messages')} so far.` : `Saving ${many(st.n, 'message', 'messages')}${st.pics ? ` and ${many(st.pics, 'file', 'files')}` : ''}.`}</p>
    {st.st === 'save' ? <progress value={st.part} /> : <progress />}
    <p class="note">You can close this window. It goes on while Yapyard is open.</p><button class="btn" onClick={() => call('oldStop')}>Stop</button></>);
  if (st.st === 'done' && here) return shell(<>
    <p role="status"><strong>{st.n ? `${many(st.n, 'message is', 'messages are')} here now${st.pics ? `, with ${many(st.pics, 'file', 'files')}` : ''}.` : st.fixed ? `Link previews were added to ${many(st.fixed, 'message', 'messages')}.` : st.twice ? 'Nothing new. All messages of this time are already here.' : 'There were no messages in this time.'}</strong></p>
    {st.n > 0 && st.fixed > 0 && <p class="note">Link previews were added to {many(st.fixed, 'older message', 'older messages')}.</p>}
    {st.n > 0 && st.twice > 0 && <p class="note">{many(st.twice, 'message was', 'messages were')} already here.</p>}
    {st.missed > 0 && <p class="note">{many(st.missed, 'file was', 'files were')} not copied. The message says which one.</p>}
    {st.closed.length > 0 && <p class="note">The bot may not read {list(st.closed)}.</p>}
    {st.cut.length > 0 && <p class="note">There were too many messages, so only the newest came from {list(st.cut)}.</p>}
    <p class="note">You can now remove the bot from your Discord server and delete it on Discord’s developer page. Yapyard has not kept its token.</p>
    <button class="btn pri" onClick={() => { call('oldDone'); close(); }}>Done</button></>);

  if (!bot) return shell(<Form key="a" button="Connect" go={() => connect(token).then(stay)}>
    {st.st === 'bad' && here && <p class="err" role="alert">{st.err || 'Stopped. What is already here stays. You can start again, and nothing comes twice.'}</p>}
    <p>Discord gives messages only to a bot, so you make a small one of your own. It is free and takes about 3 minutes.</p>
    <ol class="note"><li>Open <button type="button" class="inl" onClick={web('https://discord.com/developers/applications')}>Discord’s developer page</button>, choose <b>New Application</b> and give it any name.</li><li>Open <b>Bot</b> on the left, turn on <b>Message Content Intent</b> and save.</li><li>On the same page, press <b>Reset Token</b>, copy the token and paste it here.</li></ol>
    <Field label="Bot token" type="password" value={token} autofocus onInput={(e) => setToken(e.target.value)} />
    <p class="note">Treat the token like a password and never send it to anyone. Yapyard uses it only on this PC and forgets it afterwards.</p></Form>);
  if (!bot.content) return shell(<Form key="b" button="Check again" go={() => connect().then(stay)}>
    <p>{bot.name} cannot read messages yet. Open <button type="button" class="inl" onClick={web(bot.page)}>its Bot page</button>, turn on <b>Message Content Intent</b> and save.</p></Form>);
  if (!c) return shell(<Form key="c" button={bot.servers.length ? 'Show channels' : 'Check again'} go={async () => {
    if (!bot.servers.length) { await connect(); return stay(); }
    await look(); stay();
  }}>
    {bot.servers.length ? <><p>Which Discord server should the messages come from?</p><div class="tree" role="radiogroup" aria-label="Discord server">{bot.servers.map((g) => <label class="check" key={g.id}><input type="radio" name="guild" checked={g.id === from} onChange={() => setFrom(g.id)} /><span>{g.name}</span></label>)}</div></> : <p>{bot.name} is not in a server yet.</p>}
    <p class="note">{bot.servers.length ? 'Not in the list? ' : ''}<button type="button" class="inl" onClick={web(bot.invite)}>Add the bot to your server</button>, then come back here{bot.servers.length ? <> and <button type="button" class="inl" onClick={() => connect().catch(() => {})}>look again</button></> : ''}. It may only read, and you need to be allowed to manage the Discord server.</p></Form>);

  const flip = (ids, v) => { const n = new Set(on); for (const i of ids) v ? n.add(i) : n.delete(i); setOn(n); }, cats = [...new Set(c.channels.map((x) => x.cat))], leak = c.channels.some((x) => on.has(x.id) && x.hidden && x.open), fresh = c.channels.filter((x) => on.has(x.id) && !x.to).length;
  return shell(<Form key="d" button={`Bring messages from ${on.size} ${on.size === 1 ? 'channel' : 'channels'}`} go={async () => { if (!on.size) throw new Error('Choose at least one channel.'); await call('oldStart', srv.id, { ids: [...on], days, files }); setBot(null); setC(null); setSt(await call('oldState')); stay(); }}>
    <div class="field"><span>How far back</span><Seg label="How far back" value={days} set={setDays} options={[[7, '1 week'], [30, '1 month'], [90, '3 months']]} /></div>
    <div class="tree">{cats.map((k) => { const l = c.channels.filter((x) => x.cat === k); return <div key={k}><Check on={l.some((x) => on.has(x.id))} set={(v) => flip(l.map((x) => x.id), v)}><b>{k || 'No category'}</b></Check>{l.map((x) => <Check key={x.id} on={on.has(x.id)} set={(v) => flip([x.id], v)}><Icon n={x.hidden ? 'lock' : 'hash'} s={16} />{x.name}{x.hidden && x.open ? <small>private on Discord</small> : !x.to ? <small>new channel</small> : null}</Check>)}</div>; })}</div>
    <p class="note">Is a private channel missing? Discord hides it from the bot. On Discord, open <b>Edit Channel</b>, <b>Permissions</b>, add your bot there and allow <b>View Channel</b>. Then <button type="button" class="inl" onClick={() => look().catch((e) => setNo(e.message))}>look again</button>.</p>
    {no && <p class="err" role="alert">{no}</p>}
    {leak && <p class="err" role="alert">A chosen channel is private on Discord, but its channel here is open to everyone in {srv.name}. Everyone here will be able to read those messages.</p>}
    {fresh > 0 && <p class="note">Channels that do not exist here yet are created. Private ones are only open to you at first.</p>}
    <Check on={files} set={setFiles}>Also copy pictures and files up to 10 MB</Check>
    <p class="note">Every member’s PC gets a copy of the messages, so tell the people who wrote them. Each message shows its Discord name and date. Not included: {list([...c.left, 'custom emoji pictures'])}.</p></Form>);
}

// What people see of the relay: nothing while it works, and a clear choice when it does not.
import { useEffect, useState } from 'preact/hooks';
import { Dialog, Form } from './base.jsx';
import * as relay from './relay.js';

export const useRelay = () => { const [, n] = useState(0); useEffect(() => { const off = relay.onRelay(() => n((x) => x + 1)), t = setInterval(() => n((x) => x + 1), 5000); return () => { off(); clearInterval(t); }; }, []); return relay.now; };
export function RelayCard({ ask }) {
  const r = useRelay();
  if (r.direct) return <div class="upd" role="status"><div><strong>Connected directly</strong></div><small>People in your servers can find out your IP address. This ends by itself when the relay works again and you are not in a call.</small><button class="btn" onClick={relay.hide}>Hide my IP address now</button></div>;
  if (!relay.trouble() || Date.now() - r.since < 8000) return null;
  return <div class="upd" role="status"><div><strong>The relay is not available</strong></div><small>It keeps your IP address hidden. Yapyard keeps trying. Friends you are connected to now may stay connected.</small><button class="btn" onClick={ask}>Connect without it</button></div>;
}
export const DirectDialog = ({ close }) => <Dialog title="Connect without the relay?" onClose={close}><Form button="Connect directly" go={async () => { await relay.goDirect(); close(); }}>
  <p>Your IP address can then be found out by members of your servers, by people you removed, and by anyone who has an invite link, even an old one. It shows roughly where you live and who your internet provider is.</p>
  <p>Friends must choose this too, or you cannot reach each other. Calls and chats stay encrypted. Yapyard hides your address again by itself when the relay works again and you are not in a call.</p></Form></Dialog>;

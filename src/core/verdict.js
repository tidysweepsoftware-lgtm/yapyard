// Turns what the connection check found into plain words and one next step. Pure, so every case can be tested.
/** @param f { online, helpers, firewall, others, udp, strict, v6, vpn, router: { found, double, did, no }, walled } */
export function verdict(f) {
  const l = [], add = (k, st, t, d) => l.push({ k, st, t, d }), vpn = f.vpn ? ` A VPN is on (${f.vpn}). Try without it.` : '';
  if (!f.online) { add('net', 'bad', 'Internet', 'This PC is offline.'); return { head: 'This PC is offline', text: 'Check the cable or the Wi-Fi. Yapyard connects by itself when it is back.', fix: null, list: l }; }
  add('net', f.helpers ? 'ok' : 'bad', 'Finding friends', f.helpers ? 'The public helpers answer.' : 'None of the public helpers can be reached.');
  // Through the relay, the firewall and the router hardly matter: everything goes out from here, nothing has to come in.
  if (f.relay) {
    const st = { ok: ['ok', 'It works, so your IP address stays hidden.'], wait: ['hint', 'Yapyard is asking for a pass.'], nopass: ['bad', 'Our server gives out no pass right now. Yapyard keeps asking.'], down: ['bad', 'It does not answer from this network. Yapyard keeps trying.'] }[f.relay]; add('relay', st[0], 'Relay', st[1]);
    if (f.vpn) add('vpn', 'hint', 'VPN', `${f.vpn} is on. Some VPNs block calls.`);
    const say = (head, text) => ({ head, text, fix: null, list: l });
    if (!f.helpers) return say('The helpers cannot be reached', `Yapyard needs them only to find your friends. A firewall, a VPN or a filter in this network may block them.${vpn}`);
    if (st[0] === 'bad') return say('The relay is not available', `Yapyard goes on by itself when it is back. If it stays like this, you can choose to connect without it, at the bottom left.${vpn}`);
    if (f.walled) return say('Your side looks fine', `The problem is probably on your friend’s side. They need the newest version of Yapyard.${vpn}`);
    return say('Your connection looks fine', 'Friends can reach this PC, and your IP address stays hidden.');
  }
  if (f.firewall !== 'other') add('fw', f.firewall === 'blocked' ? 'bad' : f.others.length ? 'hint' : 'ok', 'Windows Firewall', f.firewall === 'blocked' ? 'It blocks Yapyard. That happens when its question at the first start was closed or answered with Cancel.' : { open: 'It lets Yapyard through.', some: 'It lets Yapyard through.', off: 'It is off.', none: 'It has no rule for Yapyard yet. That is usually fine.', unknown: 'It could not be read.' }[f.firewall] + (f.others.length ? ` ${f.others.join(' and ')} is on too and may block Yapyard. Allow Yapyard there.` : ''));
  add('udp', f.udp ? f.strict ? 'hint' : 'ok' : 'bad', 'Direct connections', !f.udp ? 'This network lets nothing through directly. That is common at schools, at work, in hotels and with some VPNs.' : f.strict ? 'Your router makes it hard for friends to reach this PC.' : 'They work from here.');
  const r = f.router, way = r.found && !r.double && !r.no; add('rt', way ? 'ok' : f.strict ? 'hint' : 'ok', 'Router', r.double ? 'Your provider puts several homes behind one address, so a path in your router does not help.' : way ? r.did ? 'It has opened a path for Yapyard.' : 'It can open a path for Yapyard. That happens by itself when it is needed.' : f.strict ? 'It does not let apps open a path. Turning on UPnP in the router’s settings can help.' : 'It does not let apps open a path. From here that is usually not needed.');
  if (f.vpn) add('vpn', 'hint', 'VPN', `${f.vpn} is on. A VPN often blocks direct connections.`);
  const out = (head, text, fix = null) => ({ head, text, fix, list: l });
  if (f.firewall === 'blocked') return out('Windows Firewall blocks Yapyard', 'Press the button. Windows asks for permission once, choose Yes there.', 'firewall');
  if (!f.udp) return out('This network blocks direct connections', `Another connection helps, for example a phone hotspot.${vpn}`);
  if (!f.helpers) return out('The helpers cannot be reached', `Yapyard needs them only to find your friends. A firewall, a VPN or a filter in this network may block them.${vpn}`);
  if (!f.walled) return out('Your connection looks fine', 'Friends can reach this PC.' + (f.strict && !way ? ' Only with friends who also have a strict router it can fail.' : ''));
  const allow = ['none', 'some'].includes(f.firewall) ? 'firewall' : null;
  if (f.strict && !way) return out('Your router makes it hard to connect', `It works when your friend’s router is less strict. Otherwise one of you needs another connection, for example a phone hotspot.${vpn}`, allow);
  if (way && !r.did) return out('Opening a path in your router', 'Yapyard tries again with it.', null);
  return out('Your side looks fine', `The problem is probably on your friend’s side. Their Yapyard checks that too and shows them what to do. They need version 1.0.1 or newer.${vpn}${allow ? ' To be sure, you can also allow Yapyard in Windows Firewall here.' : ''}`, allow);
}

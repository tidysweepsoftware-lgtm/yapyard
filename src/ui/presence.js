// How a person is there: online, away, do not disturb, or shown as offline. The PC and the phone use the same words.
export const MODES = [['on', 'Online'], ['away', 'Away'], ['dnd', 'Do not disturb'], ['off', 'Appear offline']];
const NAME = { away: 'Away', dnd: 'Do not disturb' };
/** What others read about a person. An older Yapyard sends no state, so it counts as online. */
export const there = (p) => !p.online ? 'Offline' : NAME[p.state] ?? 'Online';
/** The same with the person's own words behind it. */
export const line = (p) => !p.online || !p.status ? there(p) : p.state ? `${there(p)} · ${p.status}` : p.status;
export const mine = (me) => me.hide ? 'Appearing offline' : line({ ...me, online: true });
/** The class of the small dot on a face. */
export const dot = (p) => `dot ${!p.online ? 'off' : p.state ?? ''}`;

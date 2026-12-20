// The page What's new, its button above the question mark, and the dot that says there is something to read.
import { useEffect } from 'preact/hooks';
import { Icon, Text } from './base.jsx';
import { KINDS, newsFor } from '../core/news.js';

const LIST = newsFor(SHOP), OPEN = 3;
/** Remembers on this PC up to which version the page was read. Someone who is new here has nothing to catch up on. */
export const newsRead = () => { localStorage.news = LIST[0].v; };
const day = (d) => new Date(d + 'T12:00').toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });

export function NewsButton({ open }) {
  const fresh = localStorage.news !== LIST[0].v;
  return <button class="srv help news" title="What’s new" aria-label="What’s new" aria-description={fresh ? 'There is something new' : undefined} onClick={open}><b><Icon n="horn" s={22} /></b>{fresh && <i />}</button>;
}
/** The newest versions are open, older ones are one line each until somebody clicks them. */
export function News({ version }) {
  useEffect(newsRead, []);
  return <div class="newsl">{LIST.map((e, i) => <details key={e.v} open={i < OPEN}><summary><Icon n="down" s={16} /><h2>{e.v}</h2><span>{e.t}</span>{e.v === version && <b>You have this version</b>}<time datetime={e.d}>{day(e.d)}</time></summary>
    <div>{KINDS.map(([k, t]) => e[k].length > 0 && <section key={k} class={k}><h3>{t}</h3><ul>{e[k].map((x) => <li key={x}><Text x={x} /></li>)}</ul></section>)}{e.note && <p>{e.note}</p>}</div></details>)}</div>;
}

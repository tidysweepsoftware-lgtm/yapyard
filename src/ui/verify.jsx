import { useState } from 'preact/hooks';
import { call } from './base.jsx';

export function VerifyFriend({ pub }) {
  const [number, setNumber] = useState('');
  return <details style={{ margin: '10px 0', minWidth: 0 }} onToggle={async e => {
    if (!e.currentTarget.open || number) return;
    try { setNumber(await call('safetyNumber', pub)); }
    catch { setNumber('Could not load this code.'); }
  }}>
    <summary style={{ cursor: 'pointer', padding: '12px 0' }}>Verify identity</summary>
    <p>Compare every group in person or on a separate call you trust. If they differ, stop and check who you’re talking to.</p>
    <code style={{ display: 'block', lineHeight: 1.7, whiteSpace: 'normal', overflowWrap: 'anywhere', userSelect: 'text' }}>{number}</code>
    <p class="note">This checks your two accounts. It does not allow direct connections.</p>
  </details>;
}

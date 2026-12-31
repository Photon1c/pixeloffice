// Memory Board + Turn-taking + Side channels — port of Phalanstère upgrade-3
// Zordon's #1 memory that sticks, #2 turn-taking, #3 side channels, #4 tools/limits

import React, { useEffect, useState } from 'react';
import { loadMemory, addMemory, clearMemory, memorySummary, loadDoc, saveDoc, MemoryEntry, seedIfEmpty } from '../utils/phalanstere/memory';
import { globalTurnQueue } from '../utils/phalanstere/turnTaking';

export function PhalanstereMemoryPanel({ seed = 'pixel-office-phalanstere' }: { seed?: string }) {
  const [entries, setEntries] = useState<MemoryEntry[]>(() => loadMemory(seed));
  useEffect(() => { seedIfEmpty(seed).then(setEntries); }, [seed]);
  const [doc, setDoc] = useState(() => loadDoc(seed));
  const [text, setText] = useState('');
  const [type, setType] = useState<'note' | 'decision' | 'meeting'>('decision');
  const [speak, setSpeak] = useState<{ current: any; queue: any[] }>(() => ({ current: globalTurnQueue.current, queue: globalTurnQueue.queue }));

  useEffect(() => {
    const unsub = globalTurnQueue.onChange((cur, q) => setSpeak({ current: cur, queue: q }));
    return unsub;
  }, []);

  const add = () => {
    if (!text.trim()) return;
    const next = addMemory(seed, { author: 'visitor', text: text.trim(), type });
    setEntries(next);
    setText('');
  };

  const save = () => {
    saveDoc(seed, doc);
  };

  return (
    <div style={{ padding: 12, background: '#0a1023', borderRadius: 8, color: '#a0a0b0', fontSize: 12 }}>
      <h3 style={{ margin: '0 0 8px', color: '#7fd7ff' }}>📋 House Memory (Phalanstère Blackboard)</h3>
      <p style={{ opacity: 0.6, fontSize: 11 }}>Decisions stick after reload. Meeting agreed answers auto-log. This is Zordon's "no blackboard" fix.</p>

      <div style={{ maxHeight: 200, overflow: 'auto', background: '#050814', padding: 8, borderRadius: 6, margin: '8px 0' }}>
        {entries.length ? entries.slice(-20).reverse().map(e => (
          <div key={e.id} style={{ marginBottom: 6, borderLeft: `3px solid ${e.type === 'decision' ? '#2ebf5a' : e.type === 'meeting' ? '#ff8a3c' : '#555'}`, paddingLeft: 6 }}>
            <b>{e.type} · {e.author}</b> <small>{new Date(e.at).toLocaleString()}</small>
            <div>{e.text}</div>
          </div>
        )) : <span style={{ opacity: 0.5 }}>Empty board. Add "We agreed to keep library open until 22:00".</span>}
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <select value={type} onChange={e => setType(e.target.value as any)} style={{ padding: 4 }}>
          <option value="note">note</option>
          <option value="decision">decision</option>
          <option value="meeting">meeting</option>
        </select>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Add decision/note" style={{ flex: 1, padding: 4 }} />
        <button onClick={add} style={{ background: '#d93a1c', color: 'white', border: 0, borderRadius: 4, padding: '4px 8px' }}>Add</button>
        <button onClick={() => { if (confirm('Clear board?')) { clearMemory(seed); setEntries([]); } }} style={{ background: 'transparent', color: '#aaa' }}>Clear</button>
      </div>

      <h4>📄 Shared Doc (single file, everyone sees it)</h4>
      <textarea value={doc} onChange={e => setDoc(e.target.value)} rows={4} style={{ width: '100%', fontFamily: 'monospace', fontSize: 11 }} placeholder="House rules, todo, etc." />
      <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
        <button onClick={save} style={{ background: '#2f8fe8', color: 'white', border: 0, borderRadius: 4, padding: '4px 8px' }}>Save doc</button>
        <span style={{ opacity: 0.5, fontSize: 10 }}>Governance: adding a roommate? Log decision first (see docs/governance.md)</span>
      </div>

      <h4 style={{ marginTop: 12 }}>🎤 Turn-taking (token / queue)</h4>
      <p style={{ fontSize: 11, opacity: 0.7 }}>{speak.current ? `${speak.current.name} has the floor` : 'No one has floor'} — Queue: {speak.queue.length ? speak.queue.map((s: any) => s.name).join(' → ') : 'empty'}</p>
      <p style={{ fontSize: 10, opacity: 0.5 }}>Green glow = has floor. Whisper = private side channel, bypasses token, not logged to board.</p>

      <details style={{ marginTop: 8 }}>
        <summary>Context injected to LLM (last 8)</summary>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 10, background: '#000', padding: 6, borderRadius: 4 }}>{memorySummary(entries, 8) || '(empty)'}</pre>
      </details>
    </div>
  );
}

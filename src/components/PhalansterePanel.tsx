// Phalanstère × Pixel Office Panel — keeps 2D pixel look, adds customization + multiagents from Phalanstère
// Tip from user: this one keeps the 2D Pixel Office look but implements the customization and multiagents from the original Phalanstere.

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { phalanstereToPixelOffice, examplePhalanstereConfig } from '../utils/phalanstere/phalanstereAdapter';
import { normalize } from '../utils/phalanstere/config';

export function PhalansterePanel() {
  const [raw, setRaw] = useState(() => JSON.stringify(examplePhalanstereConfig(), null, 2));
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const parsed = useMemo(() => {
    try {
      const obj = JSON.parse(raw);
      const { config, notes } = normalize(obj);
      const adapted = phalanstereToPixelOffice(config);
      setError(null);
      return { config, adapted, notes };
    } catch (e: any) {
      setError(e.message || String(e));
      return null;
    }
  }, [raw]);

  // Draw 2D mini-map of Phalanstère rooms (keeps pixel office look)
  useEffect(() => {
    if (!parsed || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rooms = parsed.adapted.rooms;
    if (!rooms.length) return;

    // Compute bounds
    const xs = rooms.map(r => r.x);
    const ys = rooms.map(r => r.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs.map((x,i) => x + rooms[i].width));
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys.map((y,i) => y + rooms[i].height));
    const pad = 20;
    const w = maxX - minX + pad*2;
    const h = maxY - minY + pad*2;

    canvas.width = Math.min(800, w);
    canvas.height = Math.min(600, h);
    const scale = Math.min(canvas.width / w, canvas.height / h, 1);

    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-minX + pad, -minY + pad);

    // Draw rooms
    for (const room of rooms) {
      const isStudio = room.type === 'studio';
      const isZordon = room.agents.some((a:any) => (a.name||'').toLowerCase() === 'zordon');
      ctx.fillStyle = isStudio ? (isZordon ? '#2f8fe8aa' : '#f0f0ff') : 
                      room.type === 'library' ? '#e8f5e9' :
                      room.type === 'meeting' ? '#fff3e0' :
                      room.type === 'kitchen' ? '#fff8e1' :
                      '#fafafa';
      ctx.strokeStyle = isZordon ? '#2f8fe8' : '#ccc';
      ctx.lineWidth = isZordon ? 3 : 1;
      ctx.fillRect(room.x, room.y, room.width, room.height);
      ctx.strokeRect(room.x, room.y, room.width, room.height);

      ctx.fillStyle = '#333';
      ctx.font = '12px monospace';
      ctx.fillText(`${room.id} ${room.type}`, room.x + 4, room.y + 14);
      if (room.agents.length) {
        ctx.fillStyle = '#d93a1c';
        ctx.fillText(room.agents.map((a:any) => a.name).join(', '), room.x + 4, room.y + 28);
      }
      if (isZordon) {
        // Energy tube glow
        ctx.fillStyle = '#7fd7ff88';
        ctx.fillRect(room.x + 120, room.y - 10, 20, 80);
      }
    }

    ctx.restore();

    // Border
    ctx.strokeStyle = '#ddd';
    ctx.strokeRect(0,0,canvas.width,canvas.height);
  }, [parsed]);

  return (
    <div style={{ padding: 12, maxWidth: 900 }}>
      <h2>🏠 Phalanstère → Pixel Office (2D)</h2>
      <p style={{ opacity: 0.7, fontSize: 13 }}>
        2D Pixel Office look, but building + residents are customizable like Phalanstère.
        Paste JSON below, or use the Mixed house example (13 residents, Muse + Zordon on <code>muse-spark-1.1</code>).
        Fixed homes like <code>L1-1</code> and <code>near: ["library","meeting"]</code> are honoured. Zordon's tube is blue glow.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
        <div>
          <label style={{ display: 'block', marginTop: 8 }}>
            Config JSON
            <textarea value={raw} onChange={e => setRaw(e.target.value)} rows={22} style={{ width: '100%', fontFamily: 'monospace', fontSize: 11 }} />
          </label>
          {error && <p style={{ color: '#b3260b' }}>{error}</p>}
          {parsed && (
            <>
              <p>Notes: {parsed.notes.join(' ') || 'OK'}</p>
              <p>Rooms: {parsed.adapted.rooms.length} (studios: {parsed.adapted.rooms.filter(r => r.type === 'studio').length}), Agents: {parsed.adapted.agents.length}</p>
            </>
          )}
        </div>
        <div>
          <h3>2D Preview (pixel look)</h3>
          <canvas ref={canvasRef} style={{ border: '1px solid #ccc', width: '100%', maxWidth: 400, background: '#fff' }} />
          <p style={{ fontSize: 11, opacity: 0.6 }}>Studio = light blue, library green, meeting orange, kitchen yellow, Zordon blue glow. Each block: C=central, L/R=wings, floor 0=ground.</p>

          {parsed && (
            <>
              <h4>Agents (multiagent roster)</h4>
              <ul style={{ fontSize: 12, maxHeight: 200, overflow: 'auto' }}>
                {parsed.adapted.agents.map((a: any) => (
                  <li key={a.id}>{a.name} — {a.provider}/{a.model} — near: {(a.near || []).join(',') || 'any'} — home: {a.home || 'auto'} — role: {a.role?.slice(0,40)}</li>
                ))}
              </ul>
              <h4>Rooms</h4>
              <ul style={{ fontSize: 11, maxHeight: 150, overflow: 'auto' }}>
                {parsed.adapted.rooms.slice(0, 30).map(r => (
                  <li key={r.id}>{r.id} — {r.type} — {r.label} — agents: {r.agents.map((a:any) => a.name).join(', ') || 'none'}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <p style={{ marginTop: 12, fontSize: 12, opacity: 0.6 }}>
        Next: wire <code>phalanstereToPixelOffice()</code> into <code>drawOffice.ts</code> &amp; <code>agentLogic.ts</code>,
        add provider routing like Phalanstère's <code>lines.js</code> (Meta direct <code>api.meta.ai/v1/responses</code> with <code>MUSE_API_KEY</code>).
        See <code>docs/active/phalanstere-integration.md</code>.
      </p>
    </div>
  );
}

// Phalanstère Office — 2D pixel look, customizable building + multiagents from Phalanstère
// Implements the tip: keep 2D Pixel Office look but implement customization and multiagents from original Phalanstere.

import React, { useEffect, useRef, useState } from 'react';
import { phalanstereToPixelOfficeRooms } from '../utils/phalanstere/pixelOfficeAdapter';
import { PhalanstereMemoryPanel } from './PhalanstereMemoryPanel';
import { globalTurnQueue } from '../utils/phalanstere/turnTaking';
import { addMemory } from '../utils/phalanstere/memory';
import { examplePhalanstereConfig } from '../utils/phalanstere/phalanstereAdapter';
import { normalize } from '../utils/phalanstere/config';

type Props = {
  rawConfig?: any;
  onConfigChange?: (cfg: any) => void;
};

export function PhalanstereOffice({ rawConfig, onConfigChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [configText, setConfigText] = useState(() => JSON.stringify(rawConfig || examplePhalanstereConfig(), null, 2));
  const [parsed, setParsed] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const [time, setTime] = useState(0);

  // Parse config
  useEffect(() => {
    try {
      const obj = JSON.parse(configText);
      const { config, notes } = normalize(obj);
      const layout = phalanstereToPixelOfficeRooms(config);
      setParsed({ config, layout, notes });
      setError(null);
      onConfigChange?.(config);
    } catch (e: any) {
      setError(e.message);
    }
  }, [configText]);

  // Simple animation loop for agent bobbing / Zordon tube glow
  useEffect(() => {
    let raf: number;
    const loop = () => {
      setTime(t => t + 0.016);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Draw office
  useEffect(() => {
    if (!parsed || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { rooms, objects, agents } = parsed.layout;
    const roomEntries = Object.entries(rooms) as [string, any][];

    // Canvas size
    canvas.width = 1200;
    canvas.height = 800;

    // Clear
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw rooms
    for (const [id, room] of roomEntries) {
      const isStudio = id.startsWith('C') || id.startsWith('L') || id.startsWith('R'); // actually check type via label
      const roomType = (rooms as any)[id]?.type || (Object.values(parsed.layout.rooms) as any).find((r:any) => r.id === id)?.type || 'studio';
      // Find original slot type
      const isZordonRoom = parsed.layout.rooms ? false : false; // we have agents in layout, check objects for tube
      const hasZordon = objects.some((o:any) => o.roomId === id && o.type === 'energy_tube');

      // Room background
      const wallColor = hasZordon ? '#0a2a4a' : '#0a1023';
      ctx.fillStyle = wallColor;
      ctx.fillRect(room.x, room.y, room.width, room.height);

      // Floor strip
      ctx.fillStyle = '#080c18';
      ctx.fillRect(room.x, room.y + room.height * 0.7, room.width, room.height * 0.3);

      // Border
      ctx.strokeStyle = hasZordon ? '#2f8fe8' : '#2a3548';
      ctx.lineWidth = hasZordon ? 3 : 2;
      ctx.strokeRect(room.x, room.y, room.width, room.height);

      // Label
      ctx.fillStyle = hasZordon ? '#7fd7ff' : '#4a5a6a';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillText(room.label.toUpperCase().slice(0, 24), room.x + 6, room.y + 14);

      // Objects
      const roomObjs = objects.filter((o: any) => o.roomId === id);
      for (const obj of roomObjs) {
        const ox = room.x + obj.x;
        const oy = room.y + obj.y;
        const ow = obj.width || 40;
        const oh = obj.height || 40;

        if (obj.type === 'energy_tube') {
          // Zordon tube - blue glow
          const bob = Math.sin(time * 2.2) * 4;
          ctx.fillStyle = 'rgba(127, 215, 255, 0.25)';
          ctx.fillRect(ox, oy + bob, ow, oh);
          ctx.strokeStyle = '#2f8fe8';
          ctx.lineWidth = 2;
          ctx.strokeRect(ox, oy + bob, ow, oh);
          // Glow
          ctx.shadowColor = '#2f8fe8';
          ctx.shadowBlur = 10;
          ctx.strokeRect(ox, oy + bob, ow, oh);
          ctx.shadowBlur = 0;
        } else if (obj.type === 'desk') {
          ctx.fillStyle = '#8b7355';
          ctx.fillRect(ox, oy + room.height * 0.7 - oh, ow, oh);
          ctx.fillStyle = '#a0826d';
          ctx.fillRect(ox, oy + room.height * 0.7 - oh, ow, 6);
        } else if (obj.type === 'bookshelf') {
          ctx.fillStyle = '#5d4e37';
          ctx.fillRect(ox, oy, ow, oh);
          // Books
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = ['#b22222', '#228b22', '#4169e1'][i % 3];
            ctx.fillRect(ox + 4 + i * 10, oy + 5, 6, oh / 2);
          }
        } else if (obj.type === 'table') {
          if (obj.spriteId === 'table_oval') {
            ctx.fillStyle = '#6b5b4f';
            ctx.beginPath();
            ctx.ellipse(ox + ow / 2, oy + oh / 2 + room.height * 0.35, ow / 2, oh / 2, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#6b5b4f';
            ctx.fillRect(ox, oy + room.height * 0.35, ow, oh / 2);
          }
        } else {
          ctx.fillStyle = 'rgba(100,100,100,0.5)';
          ctx.fillRect(ox, oy, ow, oh);
        }
      }

      // Agents in room
      const roomAgents = (parsed.layout as any).rooms ? [] : []; // agents stored separately, need to find which agents belong to this room id
      // Actually agents are assigned to slot.id, so find agents whose home or current room matches
      // For simplicity, show all agents that were allocated to this slot
      const slotAgents = (parsed.layout as any).rooms ? [] : parsed.config ? [] : [];
    }

    // Draw agents (from phalanstere plan, not Pixel Office INITIAL_AGENTS)
    // For demo, place agents in their allocated studio
    const allRooms = Object.values(rooms) as any[];
    for (const agent of parsed.layout.agents) {
      // Find studio where this agent lives
      const homeRoomId = agent.home || Object.keys(rooms).find(id => {
        // find room that has this agent in its original slot.agents (we need to map)
        return false;
      });

      // For 2D demo, distribute agents across rooms based on affinity: near library/meeting etc.
      // Simplified: place Zordon near library/meeting rooms
      let targetRoom: any = null;
      if ((agent.name || '').toLowerCase() === 'zordon') {
        // Find library or meeting
        const libs = allRooms.filter((r: any) => r.label.toLowerCase().includes('library') || r.label.toLowerCase().includes('meeting'));
        targetRoom = libs[0] || allRooms[0];
      } else {
        // Random studio
        const studios = allRooms.filter((r: any) => r.label.toLowerCase().includes('studio'));
        const idx = Math.abs(agent.id.split('.').reduce((a: number, b: string) => a + b.charCodeAt(0), 0)) % studios.length;
        targetRoom = studios[idx] || allRooms[0];
      }

      if (!targetRoom) continue;

      const isSelected = selectedAgent?.id === agent.id;
      const isZordon = (agent.name || '').toLowerCase() === 'zordon';

      const ax = targetRoom.x + targetRoom.width / 2 + Math.sin(time * 0.5 + agent.id.charCodeAt(0)) * 10;
      const ay = targetRoom.y + targetRoom.height * 0.7 + (isZordon ? -30 : 0);

      // Body
      const bob = isZordon ? Math.sin(time * 2.2) * 4 : Math.abs(Math.sin(time * 3 + agent.id.charCodeAt(0))) * 2;
      ctx.fillStyle = isZordon ? '#1a6fb5' : `hsl(${(agent.id.charCodeAt(0) * 30) % 360}, 60%, 60%)`;
      if (isZordon) {
        // Floating head + tube glow handled in objects, draw head as circle
        ctx.beginPath();
        ctx.arc(ax, ay + bob - 15, 12, 0, Math.PI * 2);
        ctx.fill();
        // Eyepiece
        ctx.fillStyle = '#9ff6ff';
        ctx.fillRect(ax - 8, ay + bob - 18, 16, 4);
      } else {
        ctx.fillRect(ax - 8, ay + bob - 20, 16, 20);
      }

      // Name
      ctx.fillStyle = isSelected ? '#fff' : '#aaa';
      ctx.font = '10px JetBrains Mono';
      ctx.fillText(agent.name, ax - 20, ay + bob + 15);

      // Speaking indicator
      if (isSelected) {
        ctx.strokeStyle = '#2ebf5a';
        ctx.lineWidth = 2;
        ctx.strokeRect(ax - 12, ay + bob - 24, 24, 28);
      }
    }

  }, [parsed, time, selectedAgent]);

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!parsed || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvasRef.current.width / rect.width);
    const y = (e.clientY - rect.top) * (canvasRef.current.height / rect.height);

    // Find clicked agent
    for (const agent of parsed.layout.agents) {
      // Approximate hit test - use same logic as draw
      const allRooms = Object.values(parsed.layout.rooms) as any[];
      let targetRoom: any = null;
      if ((agent.name || '').toLowerCase() === 'zordon') {
        const libs = allRooms.filter((r: any) => r.label.toLowerCase().includes('library') || r.label.toLowerCase().includes('meeting'));
        targetRoom = libs[0] || allRooms[0];
      } else {
        const studios = allRooms.filter((r: any) => r.label.toLowerCase().includes('studio'));
        const idx = Math.abs(agent.id.split('.').reduce((a: number, b: string) => a + b.charCodeAt(0), 0)) % studios.length;
        targetRoom = studios[idx] || allRooms[0];
      }
      if (!targetRoom) continue;
      const ax = targetRoom.x + targetRoom.width / 2;
      const ay = targetRoom.y + targetRoom.height * 0.7;
      if (Math.hypot(x - ax, y - ay) < 30) {
        setSelectedAgent(agent);
        return;
      }
    }
    setSelectedAgent(null);
  };

  return (
    <div style={{ display: 'flex', gap: 12, padding: 12 }}>
      <div style={{ flex: 1 }}>
        <canvas ref={canvasRef} width={1200} height={800} onClick={handleCanvasClick} style={{ width: '100%', border: '1px solid #333', background: '#050814', cursor: 'pointer' }} />
        <p style={{ fontSize: 12, opacity: 0.6 }}>Click an agent to select. Zordon glows blue, has energy tube. Building: {parsed?.layout?.dims?.floors} floors, {parsed?.layout?.dims?.centralBays} central bays, {parsed?.layout?.dims?.wingBays} wing bays. Total rooms: {parsed ? Object.keys(parsed.layout.rooms).length : 0}</p>
      </div>
      <div style={{ width: 360, maxHeight: '80vh', overflow: 'auto', fontSize: 12, background: '#0a1023', padding: 12, borderRadius: 8 }}>
        <PhalanstereMemoryPanel seed="pixel-phalanstere-office" />
        <hr style={{ margin: '12px 0', opacity: 0.2 }} />
        <h3>Config</h3>
        <textarea value={configText} onChange={e => setConfigText(e.target.value)} rows={20} style={{ width: '100%', fontFamily: 'monospace', fontSize: 10 }} />
        {error && <p style={{ color: 'orange' }}>{error}</p>}
        {parsed && (
          <>
            <p>Notes: {parsed.notes.join(' ')}</p>
            <h4>Selected: {selectedAgent ? `${selectedAgent.name} (${selectedAgent.provider}/${selectedAgent.model})` : 'none'}</h4>
            {selectedAgent && <p>Role: {selectedAgent.role?.slice(0, 200)}</p>}
            <h4>Agents</h4>
            <ul>
              {parsed.layout.agents.map((a: any) => (
                <li key={a.id} style={{ cursor: 'pointer', color: selectedAgent?.id === a.id ? '#2ebf5a' : undefined }} onClick={() => setSelectedAgent(a)}>
                  {a.name} — {a.provider}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

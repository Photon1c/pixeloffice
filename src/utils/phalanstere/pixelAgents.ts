// Convert Phalanstère agents to Pixel Office Agent type
// Keeps 2D look, but uses Phalanstère provider/model/role customization

import { Agent, AgentRole, AgentMood } from '../../types';
import { PROVIDERS } from './config';
import { CELL_WIDTH, CELL_HEIGHT } from '../layout';

function providerToColor(provider: string): string {
  const p = PROVIDERS[provider];
  if (!p) return '#8888ff';
  // Convert 0xRRGGBB to #RRGGBB
  return '#' + p.color.toString(16).padStart(6, '0');
}

function roleToAgentRole(roleText: string, name: string): AgentRole {
  const r = (roleText + ' ' + name).toLowerCase();
  if (/executive|mentor|chair|zordon/.test(r)) return 'executive';
  if (/custodian|security|guard/.test(r)) return 'custodian';
  if (/clerk|plan|review|code/.test(r)) return 'clerk';
  if (/archivist|research|doc|summar/.test(r)) return 'archivist';
  return 'specialist';
}

function randomMood(): AgentMood {
  const moods: AgentMood[] = ['happy', 'neutral', 'thinking', 'excited', 'tired'];
  return moods[Math.floor(Math.random() * moods.length)];
}

export function phalanstereAgentsToPixelAgents(
  phalanstereAgents: any[],
  rooms: Record<string, { x: number; y: number; width: number; height: number }>,
): Agent[] {
  const roomIds = Object.keys(rooms);
  const agents: Agent[] = [];

  for (let i = 0; i < phalanstereAgents.length; i++) {
    const pa = phalanstereAgents[i];

    // Find home room if specified, else distribute
    let targetRoomId = pa.home && rooms[pa.home] ? pa.home : null;
    if (!targetRoomId) {
      // Use near affinity: find room whose label includes near type
      if (pa.near?.length) {
        const nearTypes = pa.near as string[];
        const match = roomIds.find(id => nearTypes.some(n => id.toLowerCase().includes(n) || rooms[id].label?.toLowerCase().includes(n)));
        if (match) targetRoomId = match;
      }
    }
    if (!targetRoomId) {
      targetRoomId = roomIds[i % roomIds.length];
    }

    const room = rooms[targetRoomId];
    const x = room ? room.x + room.width / 2 + (Math.random() * 40 - 20) : 100 + i * 30;
    const y = room ? room.y + room.height * 0.7 : 100 + i * 20;

    const isZordon = (pa.name || '').toLowerCase() === 'zordon';

    agents.push({
      id: pa.id || `ph-${i}`,
      name: pa.name,
      color: providerToColor(pa.provider),
      role: roleToAgentRole(pa.role || '', pa.name),
      status: 'idle' as any,
      visibility: 'public' as any,
      mood: isZordon ? 'thinking' : randomMood(),
      x,
      y,
      targetX: x,
      targetY: y,
      dir: Math.random() > 0.5 ? 'right' : 'left',
      frame: 0 as any,
      mode: isZordon ? 'standing' : 'idle-wander',
      deskIndex: i,
      currentZone: targetRoomId,
      // Extra Phalanstère metadata preserved for LLM routing
      _phalanstere: pa,
    } as any);
  }

  return agents;
}

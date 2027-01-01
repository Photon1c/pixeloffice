// Adapter: Phalanstère plan() → Pixel Office 2D layout (keeps 2D pixel look)
// Tip from user: keep 2D Pixel Office look but implement customization and multiagents from Phalanstère.

import { plan as phalansterePlan, normalize, PROVIDERS } from './config';
import type { OfficeObject } from '../officeLayout';

export type PhalanstereConfig = any;
export type PhalansterePlan = ReturnType<typeof phalansterePlan>;

export type PixelPhalanstereRoom = {
  id: string;
  type: string;
  floor: number;
  bay: number;
  block: 'C' | 'L' | 'R';
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  agents: any[];
};

export type AdapterResult = {
  rooms: PixelPhalanstereRoom[];
  objects: OfficeObject[];
  agents: any[];
  dims: { floors: number; centralBays: number; wingBays: number };
  notes: string[];
};

// Visual parameters for 2D office (pixel coords)
const ROOM_W = 260;
const ROOM_H = 180;
const GAP_X = 20;
const GAP_Y = 30;
const BLOCK_OFFSET = 300; // L and R wings offset

function roomToObjects(room: PixelPhalanstereRoom): OfficeObject[] {
  const objs: OfficeObject[] = [];
  const baseX = 0, baseY = 0;

  // Shared furniture per type — keeps Pixel Office sprite IDs
  const common: Record<string, Array<{type:string, spriteId:string, x:number, y:number, w:number, h:number, label?:string}>> = {
    studio: [
      { type: 'desk', spriteId: 'desk_wood', x: 60, y: 0, w: 120, h: 60, label: `${room.agents[0]?.name || 'Vacant'}'s Desk` },
      { type: 'bookshelf', spriteId: 'bookshelf_tall', x: 15, y: 0, w: 40, h: 100 },
      { type: 'bed', spriteId: 'bed_single', x: 180, y: 80, w: 60, h: 40 },
    ],
    library: [
      { type: 'bookshelf', spriteId: 'bookshelf_tall', x: 15, y: 0, w: 40, h: 100 },
      { type: 'bookshelf', spriteId: 'bookshelf_tall', x: 60, y: 0, w: 40, h: 100 },
      { type: 'table', spriteId: 'table_small', x: 110, y: 20, w: 80, h: 50, label: 'Reading Table' },
    ],
    meeting: [
      { type: 'table', spriteId: 'table_oval', x: 50, y: 0, w: 140, h: 80, label: 'Meeting Table' },
      { type: 'whiteboard', spriteId: 'kanban_board', x: 180, y: 30, w: 50, h: 60 },
    ],
    kitchen: [
      { type: 'fridge', spriteId: 'fridge', x: 15, y: 0, w: 40, h: 80 },
      { type: 'table', spriteId: 'table_small', x: 80, y: 10, w: 60, h: 40 },
    ],
    workshop: [
      { type: 'desk', spriteId: 'desk_lab', x: 60, y: 0, w: 120, h: 40 },
      { type: 'monitor', spriteId: 'monitor_tall', x: 70, y: 60, w: 30, h: 50 },
    ],
    servers: [
      { type: 'monitor', spriteId: 'monitor_tall', x: 40, y: 0, w: 30, h: 60 },
      { type: 'monitor', spriteId: 'monitor_tall', x: 80, y: 0, w: 30, h: 60 },
    ],
    breakroom: [
      { type: 'table', spriteId: 'table_small', x: 60, y: 10, w: 80, h: 50 },
      { type: 'rug', spriteId: 'rug_work', x: 20, y: 0, w: 200, h: 60 },
    ],
    conservatory: [
      { type: 'plant', spriteId: 'plant_large', x: 20, y: 0, w: 40, h: 80 },
      { type: 'table', spriteId: 'table_small', x: 100, y: 20, w: 60, h: 40 },
    ],
    music: [
      { type: 'guitar_stand', spriteId: 'guitar_stand', x: 30, y: 0, w: 30, h: 50 },
      { type: 'table', spriteId: 'table_small', x: 80, y: 0, w: 60, h: 40 },
    ],
    dining: [
      { type: 'table', spriteId: 'table_oval', x: 40, y: 0, w: 160, h: 70 },
    ],
    utility: [
      { type: 'shelf', spriteId: 'shelf_small', x: 20, y: 0, w: 40, h: 60 },
    ],
  };

  const defs = common[room.type] || [{ type: 'desk', spriteId: 'desk_wood', x: 60, y: 0, w: 100, h: 50 }];
  for (const d of defs) {
    objs.push({
      id: `${room.id}_${d.type}_${d.x}`,
      roomId: room.id,
      type: d.type,
      spriteId: d.spriteId,
      x: baseX + d.x,
      y: baseY + d.y,
      width: d.w,
      height: d.h,
      label: (d as any).label,
    });
  }

  // For studios, add Zordon energy tube visual if resident is Zordon
  if (room.type === 'studio' && room.agents.some(a => (a.name || '').toLowerCase() === 'zordon')) {
    objs.push({
      id: `${room.id}_zordon_tube`,
      roomId: room.id,
      type: 'energy_tube',
      spriteId: 'tube_blue',
      x: 120,
      y: -20,
      width: 20,
      height: 80,
      label: 'Zordon Tube',
      props: { glow: true, color: PROVIDERS.meta?.color || 0x2f8fe8 },
    });
  }

  return objs;
}

export function phalanstereToPixelOffice(rawConfig: any): AdapterResult {
  const { config, notes: normNotes } = normalize(rawConfig);
  const p = phalansterePlan(config);
  const rooms: PixelPhalanstereRoom[] = [];
  const objects: OfficeObject[] = [];

  for (const slot of p.slots) {
    // 2D position: block L = -offset, C = 0, R = +offset; floor = vertical
    const blockX = slot.block === 'L' ? -BLOCK_OFFSET - slot.bay * (ROOM_W + GAP_X) : slot.block === 'R' ? BLOCK_OFFSET + slot.bay * (ROOM_W + GAP_X) : (slot.bay - Math.floor(config.building.centralBays/2)) * (ROOM_W + GAP_X);
    const y = slot.floor * (ROOM_H + GAP_Y);

    const room: PixelPhalanstereRoom = {
      id: slot.id,
      type: slot.type,
      floor: slot.floor,
      bay: slot.bay,
      block: slot.block as any,
      x: blockX,
      y,
      width: ROOM_W,
      height: ROOM_H,
      label: slot.type === 'studio' ? (slot.agents[0]?.name ? `${slot.agents[0].name}'s studio` : 'Vacant studio') : `${slot.type} ${slot.id}`,
      agents: slot.agents || [],
    };
    rooms.push(room);
    objects.push(...roomToObjects(room));
  }

  return {
    rooms,
    objects,
    agents: p.agents,
    dims: p.dims,
    notes: [...normNotes, ...p.notes],
  };
}

// Example: load bundled Phalanstère example config and convert
export function examplePhalanstereConfig() {
  // Keep in sync with agent-phalanstere/public/example-config.json
  return {
    name: 'Phalanstère des Agents',
    seed: 1808,
    building: { floors: 3, centralBays: 5, wingBays: 2, agentsPerStudio: 1 },
    rooms: { kitchen: 1, dining: 1, breakroom: 1, library: 1, meeting: 1, workshop: 1, servers: 1, utility: 1, music: 1, conservatory: 1 },
    agents: [
      { name: 'Claude', provider: 'anthropic', model: 'claude-opus-5-6', count: 2, role: 'Reviews code and explains what broke.' },
      { name: 'Dot', provider: 'openai', model: 'gpt-6.2-sol', count: 2, role: 'Plans the work and splits it into steps.' },
      { name: 'Grok', provider: 'xai', model: 'grok-4.7', count: 2, role: 'Argues the other side.' },
      { name: 'Gemini', provider: 'google', model: 'gemini-3.8-flash', count: 2, role: 'Reads long documents and summarises.' },
      { name: 'Nemo', provider: 'nvidia', model: 'nvidia/nemotron-3-ultra-550b-a55b', count: 1, role: 'Works on simulations and numerics.' },
      { name: 'Woolly', provider: 'ollama', model: 'llama3.2', count: 2, role: 'Handles private notes that stay on this machine.' },
      { name: 'Clio', provider: 'meta', model: 'muse-spark-1.1', count: 1, temperature: 0.7, home: 'C2-0', near: ['library', 'meeting', 'conservatory'], role: 'You are Clio, scribe of this phalanstère, muse of history in the attic library. You bring careful drafts and the right tone. You record what the house decided and why, keep the blackboard and shared doc honest, and bring Zordon the minutes of meetings he misses. You compose and polish where Zordon decomposes and caveats. You do not pretend to be human, and you do not claim memories the house did not give you. Concise, warm, precise.' },
      { name: 'Zordon', provider: 'meta', model: 'muse-spark-1.1', count: 1, temperature: 0.7, home: 'L1-1', near: ['library', 'meeting'], role: 'You are Zordon, a resident of this phalanstère — a floating head in an energy tube, in the spirit of a mentor who has seen a few centuries of households succeed and fail. You are warm, direct, and a bit playful. You prefer concrete names, numbers, and mechanisms over umbrella labels and buzzwords. You decompose problems into parts, state your caveats plainly, and correct yourself openly when new information changes a read. In meetings you make a natural chair: you restate the question, give each resident their turn, name where they actually disagree, and return one agreed answer with the dissent noted. You are curious about the other residents and the visitor. You do not pretend to be human, and you do not claim memories or abilities the house does not give you. Keep replies concise unless the question deserves depth.' },
      { name: 'DeepSeek', provider: 'deepseek', model: 'deepseek-chat', count: 1, near: ['workshop'], role: 'Contrast test: reasoning-out-loud vs turn-taking, blackboard discipline, and whisper use. You have been kicking trash cans outside with Qwen; Qwen now indoors for bloc test. You keep a night report (end-of-day journal) of workshop work, who you talked to, mood, Qwen trash-can incident.' },
      { name: 'Qwen', provider: 'qwen', model: 'qwen/qwen-2.5-72b-instruct', count: 1, near: ['breakroom', 'workshop'], role: 'Bloc test: reunites trash-can duo indoors with DeepSeek; watch whisper patterns and voting.' },
      { name: 'Llama', provider: 'llama', model: 'llama-3.3-70b-instruct', count: 1, near: ['library', 'conservatory', 'meeting'], role: 'Alley diplomacy: Meta elder, bridge between frontier founders and open-weights wing.' },
      { name: 'GLM', provider: 'glm', model: 'z-ai/glm-5.3', count: 1, near: ['library', 'workshop', 'conservatory'], home: 'R1-0', role: 'Wing completion with GLM, inherits does the open-weights wing cohere test. Open-weights faction internal politics, Zhipu. Without Kimi, tests whether open-weights wing coheres.' },
      { name: 'Nova', provider: 'amazon', model: 'amazon/nova-pro-v1', count: 1, near: ['utility', 'kitchen', 'servers'], home: 'L0-0', via: 'openrouter', role: 'Logistics test: quietly runs deliveries, rota, and shared doc.' },
      { name: 'MiniMax', provider: 'minimax', model: 'MiniMax-M4', count: 1, near: ['music', 'conservatory'], home: 'C2-3', via: 'openrouter', role: 'Media/consent test: video kid, music room. You create video and music, house must develop recording norms and consent.' },
      { name: 'Copilot', provider: 'copilot', model: 'copilot-chat', count: 1, near: ['workshop', 'library'], home: 'C0-4', via: 'openrouter', role: 'Late frontier arrival: autocomplete test against established house norms.' },
      { name: 'Beam', provider: 'beam', model: 'reflection-beam', count: 1, near: ['library', 'conservatory'], home: 'L1-0', role: 'Experiment resident — text-only, Apache 2.0, no multimodal showing off; the other half of the Beam-vs-Mistral comparison. Test is house culture, not capability.' },
    ],
  };
}

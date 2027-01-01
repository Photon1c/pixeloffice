// Port of agent-phalanstere public/js/config.js — stripped of Three.js, kept for 2D Pixel Office
// Original: MIT, https://github.com/Photon1c/agent-phalanstere

import { ROOM_TYPES, COMMUNAL } from './rooms';

function makeRng(seed: string) {
  let a = 0;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) a = (Math.imul(a ^ s.charCodeAt(i), 2654435761) + 0x9e37) | 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  (r as any).range = (lo: number, hi: number) => lo + (hi - lo) * r();
  (r as any).pick = <T>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  (r as any).chance = (p: number) => r() < p;
  return r as any;
}

export const PROVIDERS: Record<string, { label: string; bot: string; color: number; model: string; models: string[]; env: string | null }> = {
  anthropic: { label: 'Anthropic', bot: 'Claude', color: 0xe07a4f, model: 'claude-opus-5-6', models: ['claude-opus-5-6'], env: 'ANTHROPIC_API_KEY' },
  openai:    { label: 'OpenAI',    bot: 'Dot',    color: 0x23b28f, model: 'gpt-6.2-sol', models: ['gpt-6.2-sol'], env: 'OPENAI_API_KEY' },
  xai:       { label: 'xAI',       bot: 'Grok',   color: 0x7f8ba3, model: 'grok-4.7', models: ['grok-4.7'], env: 'XAI_API_KEY' },
  google:    { label: 'Google',    bot: 'Gemini', color: 0x5a7dff, model: 'gemini-3.8-flash', models: ['gemini-3.8-flash'], env: 'GEMINI_API_KEY' },
  nvidia:    { label: 'NVIDIA',    bot: 'Nemo',   color: 0x86c232, model: 'nvidia/nemotron-3-ultra-550b-a55b', models: ['nvidia/nemotron-3-ultra-550b-a55b'], env: 'NVIDIA_API_KEY' },
  meta:      { label: 'Meta',      bot: 'Zordon', color: 0x2f8fe8, model: 'muse-spark-1.1', models: ['muse-spark-1.1', 'muse-spark-1.2', 'muse-spark-1.3', 'muse-spark-open', 'meta/muse-spark-1.1', 'meta/muse-spark-1.2'], env: 'MUSE_API_KEY' },
  deepseek:  { label: 'DeepSeek',  bot: 'DeepSeek', color: 0x1a5fb4, model: 'deepseek-chat', models: ['deepseek-chat', 'deepseek-reasoner'], env: 'DEEPSEEK_API_KEY' },
  qwen:      { label: 'Qwen',      bot: 'Qwen',   color: 0x8a2be2, model: 'qwen/qwen-2.5-72b-instruct', models: ['qwen/qwen-2.5-72b-instruct', 'qwen2.5-72b-instruct', 'qwen2.5-coder-32b-instruct'], env: 'QWEN_API_KEY' },
  llama:     { label: 'Llama',     bot: 'Llama',  color: 0xff6b35, model: 'llama-3.3-70b-instruct', models: ['llama-3.3-70b-instruct', 'meta-llama/llama-3.3-70b-instruct'], env: 'LLAMA_API_KEY' },
  glm:       { label: 'Zhipu',     bot: 'GLM',    color: 0x1e3a8a, model: 'z-ai/glm-5.3', models: ['z-ai/glm-5.3', 'z-ai/glm-5.3:free', 'z-ai/glm-latest:free'], env: 'ZHIPU_API_KEY' },
  mistral:   { label: 'Mistral',   bot: 'Le Chonk', color: 0xffd700, model: 'mistral-large-latest', models: ['mistral-large-latest'], env: 'MISTRAL_API_KEY' },
  beam:      { label: 'Beam',      bot: 'Beam',   color: 0x7a5cff, model: 'reflection-beam', models: ['reflection-beam', 'beam'], env: 'BEAM_API_KEY' },
  ollama:    { label: 'Ollama (local)', bot: 'Woolly', color: 0xf0d9a8, model: 'llama3.2', models: ['llama3.2'], env: null },
  custom:    { label: 'Custom endpoint', bot: 'Lantern', color: 0xe86fa0, model: 'my-model', models: [], env: 'CUSTOM_API_KEY' },
  openrouter: { label: 'OpenRouter', bot: 'Atlas', color: 0x7c6cf2, model: '', models: [], env: 'OPENROUTER_API_KEY' },
  opencode:   { label: 'OpenCode',   bot: 'Quill', color: 0x2b9f8f, model: '', models: [], env: 'OPENCODE_API_KEY' },
};

export const VIA = ['openrouter', 'opencode', 'direct'];
export const MAX_AGENTS = 60;

const ALIAS: Record<string,string> = { claude: 'anthropic', grok: 'xai', 'x.ai': 'xai', gemini: 'google', gpt: 'openai', chatgpt: 'openai', dot: 'openai', nim: 'nvidia', nemotron: 'nvidia', local: 'ollama' };

const num = (v: any, lo: number, hi: number, d: number) => Number.isFinite(+v) && v !== '' && v !== null ? Math.max(lo, Math.min(hi, Math.round(+v))) : d;
const str = (v: any, n: number, d = '') => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n) : d;

export function normalize(raw: any) {
  const notes: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('The file should hold one JSON object with "building", "rooms" and "agents".');
  const b = raw.building || {};
  const c: any = { version: 1, name: str(raw.name, 60, 'Phalanstère') || 'Phalanstère', seed: str(raw.seed, 24, '1808') };
  if (JSON.stringify(raw).match(/"(api[_-]?key|token|secret)"\s*:\s*"[^"]+"/i)) notes.push('The file contains an API key. It was ignored: keys never belong in a house file.');
  let cb = num(b.centralBays, 3, 9, 5); if (cb % 2 === 0) { cb++; notes.push(`The centre needs an odd number of bays, so it is now ${cb}.`); }
  c.building = { floors: num(b.floors, 1, 6, 3), centralBays: cb, wingBays: num(b.wingBays, 0, 5, 2), agentsPerStudio: num(b.agentsPerStudio, 1, 2, 1) };
  c.rooms = {}; const rooms = raw.rooms || {};
  for (const t of COMMUNAL) c.rooms[t] = num(rooms[t], 0, 6, 0);
  for (const t in rooms) if (!COMMUNAL.includes(t)) notes.push(`Unknown room type "${str(t, 30)}" was skipped.`);
  c.agents = []; let total = 0;
  for (const a of Array.isArray(raw.agents) ? raw.agents : []) {
    if (!a || typeof a !== 'object') continue;
    let p = str(a.provider, 30, 'custom').toLowerCase().trim(); p = ALIAS[p] || p;
    if (!(p in PROVIDERS)) { notes.push(`Provider "${p}" is not known, so those residents use the custom endpoint.`); p = 'custom'; }
    let n = num(a.count, 1, 20, 1); if (total + n > MAX_AGENTS) { n = MAX_AGENTS - total; notes.push(`The house holds ${MAX_AGENTS} residents at most.`); if (n <= 0) break; } total += n;
    const o: any = { name: str(a.name, 24) || PROVIDERS[p].bot, provider: p, model: str(a.model, 120) || PROVIDERS[p].model, count: n, role: str(a.role ?? a.system, 2000) };
    if (VIA.includes(a.via)) o.via = a.via;
    const near = Array.isArray(a.near) ? a.near : (a.near ? [a.near] : []);
    const nearTypes = near.map((t: any) => str(t, 24)).filter((t: string) => COMMUNAL.includes(t)).slice(0, 4);
    if (nearTypes.length) o.near = nearTypes;
    const homeSlot = str(a.home, 8);
    if (/^[CLR]\d-\d$/.test(homeSlot)) o.home = homeSlot;
    if (Number.isFinite(a.temperature)) o.temperature = Math.max(0, Math.min(2, a.temperature));
    c.agents.push(o);
  }
  c.overrides = {};
  return { config: c, notes };
}

export function expandAgents(c: any) {
  const out: any[] = []; const totals: any = {}; c.agents.forEach((g: any) => totals[g.name] = (totals[g.name] || 0) + g.count); const seen: any = {};
  c.agents.forEach((g: any, gi: number) => {
    for (let i = 0; i < g.count; i++) {
      seen[g.name] = (seen[g.name] || 0) + 1;
      const a: any = { id: `${gi}.${i}`, group: gi, name: totals[g.name] > 1 ? `${g.name} ${seen[g.name]}` : g.name, provider: g.provider, model: g.model, role: g.role, temperature: g.temperature };
      if (g.via) a.via = g.via; if (g.near) a.near = g.near; if (g.home) a.home = g.home; out.push(a);
    }
  });
  return out;
}

// Simplified plan() — allocates studio/shared slots across floors/bays/blocks, similar to Phalanstère
export function plan(c: any) {
  const per = c.building.agentsPerStudio;
  const centralBays = c.building.centralBays;
  const wingBays = c.building.wingBays;
  const floors = c.building.floors;
  const agents = expandAgents(c);
  const slots: any[] = [];
  const rng = makeRng(c.seed);

  // Create central block slots
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < centralBays; b++) {
      slots.push({ id: `C${f}-${b}`, floor: f, bay: b, block: 'C', type: '', reach: Math.abs(b - Math.floor(centralBays/2)), agents: [] as any[] });
    }
  }
  // Wings
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < wingBays; b++) {
      slots.push({ id: `L${f}-${b}`, floor: f, bay: b, block: 'L', type: '', reach: 2 + b, agents: [] });
      slots.push({ id: `R${f}-${b}`, floor: f, bay: b, block: 'R', type: '', reach: 2 + b, agents: [] });
    }
  }

  // Allocate communal rooms
  const count = (t: string) => c.rooms[t] || 0;
  const free = slots.filter(s => !s.type);
  free.sort((a,b) => a.reach - b.reach || rng() - 0.5);
  let idx = 0;
  for (const t of COMMUNAL) {
    for (let n = 0; n < count(t); n++) {
      if (idx < free.length) { free[idx].type = t; idx++; }
    }
  }
  for (const s of slots) s.type ||= 'studio';

  // House residents with near/home preferences
  const homes = slots.filter(s => s.type === 'studio');
  homes.forEach((s: any) => s.agents = []);
  const unhoused: any[] = [], pending: any[] = [];
  const fit = (h: any, a: any) => {
    if (!a.near?.length) return 0;
    const targets = slots.filter(s => a.near.includes(s.type));
    if (!targets.length) return 0;
    return Math.min(...targets.map((t: any) => Math.abs(t.floor - h.floor) * 4 + Math.abs(t.bay - h.bay) + (t.block !== h.block ? .6 : 0)));
  };
  for (const a of agents) {
    const fixed = a.home ? homes.find((s: any) => s.id === a.home && s.agents.length < per) : null;
    if (fixed) fixed.agents.push(a); else pending.push(a);
  }
  const ordered = pending.map((a: any) => [a.near?.length ? 0 : rng(), a]).sort((x: any, y: any) => x[0] - y[0]).map((x: any) => x[1]);
  for (const a of ordered) {
    let h: any = null;
    if (a.near?.length) {
      h = homes.filter((s: any) => s.agents.length < per).sort((x: any, y: any) => (fit(x, a) - fit(y, a)) || (x.agents.length - y.agents.length))[0];
    }
    h ||= homes.find((s: any) => s.agents.length < per) || homes.slice().sort((x: any, y: any) => x.agents.length - y.agents.length).find((s: any) => s.agents.length < 2);
    h ? h.agents.push(a) : unhoused.push(a);
  }
  const notes: string[] = [];
  if (unhoused.length) notes.push(`${unhoused.length} residents have no studio.`);
  return { dims: { floors, centralBays, wingBays, agentsPerStudio: per }, slots, agents: agents.filter((a: any) => !unhoused.includes(a)), notes };
}

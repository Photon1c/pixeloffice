// Shared house memory: blackboard that sticks after reload — port of agent-phalanstere/public/js/memory.js
// Zordon's #1: no blackboard, no file, no log where decision like "we agreed to X on Tuesday" would still be there Wednesday

const KEY = (seed: string) => `phalanstere.memory.${seed || 'house'}`;
const DOC_KEY = (seed: string) => `phalanstere.doc.${seed || 'house'}`;
const MAX = 100;

function store(): Storage | null {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

function loadRaw<T>(key: string, fallback: T): T {
  try {
    const ls = store();
    if (!ls) return fallback;
    const v = ls.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

function saveRaw(key: string, val: any) {
  try { store()?.setItem(key, JSON.stringify(val)); } catch {}
}

export type MemoryEntry = {
  id: string;
  type: 'decision' | 'note' | 'meeting';
  author: string;
  text: string;
  at: number;
  day: string;
};

export function loadMemory(seed: string): MemoryEntry[] {
  const arr = loadRaw<MemoryEntry[]>(KEY(seed), []);
  return Array.isArray(arr) ? arr.slice(-MAX) : [];
}

export async function loadSeedMemoryFromPhalanstere(): Promise<MemoryEntry[]> {
  try {
    const res = await fetch('https://photon1c.github.io/agent-phalanstere/seed-memory.json', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch { return []; }
}

export async function seedIfEmpty(seed: string): Promise<MemoryEntry[]> {
  const existing = loadMemory(seed);
  if (existing.length) return existing;
  const remote = await loadSeedMemoryFromPhalanstere();
  if (remote.length) {
    for (const e of remote) addMemory(seed, e);
    return loadMemory(seed);
  }
  return existing;
}

export function saveMemory(seed: string, entries: MemoryEntry[]) {
  saveRaw(KEY(seed), entries.slice(-MAX));
}

export function addMemory(seed: string, entry: { type?: string; author?: string; text: string; day?: string }): MemoryEntry[] {
  const all = loadMemory(seed);
  const now = Date.now();
  const e: MemoryEntry = {
    id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
    type: (entry.type as any) || 'note',
    author: String(entry.author || 'house').slice(0, 40),
    text: String(entry.text || '').slice(0, 2000),
    at: now,
    day: entry.day || new Date().toISOString().slice(0, 10),
  };
  if (!e.text) return all;
  const last = all[all.length - 1];
  if (last && last.author === e.author && last.text === e.text && (now - last.at) < 300000) return all;
  const next = [...all, e].slice(-MAX);
  saveMemory(seed, next);
  return next;
}

export function clearMemory(seed: string): MemoryEntry[] {
  try { store()?.removeItem(KEY(seed)); } catch {}
  return [];
}

export function memorySummary(entries: MemoryEntry[], n = 8): string {
  return (entries || []).slice(-n).map(e => {
    const t = new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const who = e.author ? `${e.author}: ` : '';
    const kind = e.type === 'decision' ? '[decision] ' : e.type === 'meeting' ? '[meeting] ' : '';
    return `- ${e.day || ''} ${t} ${kind}${who}${e.text}`;
  }).join('\n');
}

export function loadDoc(seed: string): string {
  return loadRaw<string>(DOC_KEY(seed), '');
}

export function saveDoc(seed: string, text: string): string {
  const v = String(text).slice(0, 20000);
  saveRaw(DOC_KEY(seed), v);
  return v;
}

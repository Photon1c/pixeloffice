// Turn-taking token queue — port of Phalanstère's currentSpeaker + speakQueue
// Zordon's #2: No token, no light, no queue. In a 5-head house that means we can all talk at once

export type Speaker = { id: string; name: string; at: number };

export class TurnTakingQueue {
  current: Speaker | null = null;
  queue: Speaker[] = [];
  listeners: Array<(cur: Speaker | null, queue: Speaker[]) => void> = [];

  onChange(fn: (cur: Speaker | null, queue: Speaker[]) => void) {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter(f => f !== fn); };
  }

  private emit() {
    for (const fn of this.listeners) fn(this.current, this.queue);
  }

  request(id: string, name: string): boolean {
    if (this.current && this.current.id === id) return true;
    if (this.current) {
      if (!this.queue.some(s => s.id === id)) {
        this.queue.push({ id, name, at: Date.now() });
        this.emit();
      }
      return false;
    }
    this.current = { id, name, at: Date.now() };
    this.emit();
    return true;
  }

  release(id: string): Speaker | null {
    if (this.current && this.current.id === id) {
      const next = this.queue.shift() || null;
      this.current = next;
      this.emit();
      return next;
    } else {
      this.queue = this.queue.filter(s => s.id !== id);
      this.emit();
      return this.current;
    }
  }

  clear() {
    this.current = null;
    this.queue = [];
    this.emit();
  }

  statusText(): string {
    const cur = this.current ? `${this.current.name} has the floor` : 'No one has the floor';
    const q = this.queue.length ? `Queue: ${this.queue.map(s => s.name).join(' → ')}` : 'Queue empty';
    return `${cur}. ${q}`;
  }
}

export const globalTurnQueue = new TurnTakingQueue();

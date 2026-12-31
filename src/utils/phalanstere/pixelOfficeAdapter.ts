// Adapter that converts Phalanstère plan into Pixel Office's ROOMS + OFFICE_LAYOUT format
// so drawOffice.ts can render it with 2D pixel sprites, keeping Pixel Office look.

import { plan as phalansterePlan, normalize, PROVIDERS } from './config';
import { ROOM_GRID, CELL_WIDTH, CELL_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT, STATUS_BAR_HEIGHT } from '../layout';
import type { OfficeObject } from '../officeLayout';

export type PhalansterePixelOfficeLayout = {
  rooms: Record<string, { x: number; y: number; width: number; height: number; label: string; zoneId: string; heightRatio?: number }>;
  objects: OfficeObject[];
  agents: any[];
  dims: { floors: number; centralBays: number; wingBays: number };
  notes: string[];
};

function roomTypeToZoneId(type: string): string {
  // Map Phalanstère room types to Pixel Office zones
  const map: Record<string,string> = {
    kitchen: 'kitchen',
    breakroom: 'lobby',
    library: 'archives',
    meeting: 'conference',
    workshop: 'zeroClaw',
    servers: 'dataNodes',
    dining: 'openOffice',
    music: 'gym',
    conservatory: 'missionCtrl',
    utility: 'sherlobster',
    studio: 'openOffice',
    executive: 'executive',
  };
  return map[type] || 'openOffice';
}

function objectsForRoomType(roomId: string, type: string, agents: any[]): OfficeObject[] {
  const objs: OfficeObject[] = [];
  const isZordon = agents.some((a:any) => (a.name||'').toLowerCase() === 'zordon');

  if (type === 'studio') {
    objs.push(
      { id: `${roomId}_desk`, roomId, type: 'desk', spriteId: 'desk_wood', x: 60, y: 0, width: 120, height: 60, label: agents[0]?.name ? `${agents[0].name}'s Desk` : 'Vacant' },
      { id: `${roomId}_shelf`, roomId, type: 'bookshelf', spriteId: 'bookshelf_tall', x: 15, y: 0, width: 40, height: 100 },
    );
    if (isZordon) {
      objs.push({
        id: `${roomId}_tube`, roomId, type: 'energy_tube', spriteId: 'tube_blue', x: 130, y: -10, width: 20, height: 80, label: 'Zordon Tube', props: { glow: true }
      } as any);
    } else {
      objs.push({ id: `${roomId}_bed`, roomId, type: 'bed', spriteId: 'bed_single', x: 180, y: 80, width: 60, height: 40 });
    }
  } else if (type === 'library') {
    objs.push(
      { id: `${roomId}_shelf1`, roomId, type: 'bookshelf', spriteId: 'bookshelf_tall', x: 15, y: 0, width: 40, height: 100 },
      { id: `${roomId}_shelf2`, roomId, type: 'bookshelf', spriteId: 'bookshelf_tall', x: 65, y: 0, width: 40, height: 100 },
      { id: `${roomId}_table`, roomId, type: 'table', spriteId: 'table_small', x: 120, y: 20, width: 80, height: 50, label: 'Reading' },
    );
  } else if (type === 'meeting') {
    objs.push(
      { id: `${roomId}_table`, roomId, type: 'table', spriteId: 'table_oval', x: 50, y: 0, width: 140, height: 80, label: 'Meeting Table' },
      { id: `${roomId}_board`, roomId, type: 'whiteboard', spriteId: 'kanban_board', x: 180, y: 20, width: 50, height: 60 },
    );
  } else if (type === 'kitchen') {
    objs.push(
      { id: `${roomId}_fridge`, roomId, type: 'fridge', spriteId: 'fridge', x: 15, y: 0, width: 40, height: 80 },
      { id: `${roomId}_counter`, roomId, type: 'counter', spriteId: 'counter', x: 70, y: 0, width: 100, height: 50 },
    );
  } else if (type === 'workshop') {
    objs.push(
      { id: `${roomId}_bench`, roomId, type: 'desk', spriteId: 'desk_lab', x: 60, y: 0, width: 120, height: 40 },
      { id: `${roomId}_mon`, roomId, type: 'monitor', spriteId: 'monitor_tall', x: 70, y: 60, width: 30, height: 50 },
    );
  } else {
    objs.push({ id: `${roomId}_desk`, roomId, type: 'desk', spriteId: 'desk_wood', x: 60, y: 0, width: 100, height: 50 });
  }

  return objs;
}

export function phalanstereToPixelOfficeRooms(rawConfig: any): PhalansterePixelOfficeLayout {
  const { config, notes: normNotes } = normalize(rawConfig);
  const p = phalansterePlan(config);

  const rooms: PhalansterePixelOfficeLayout['rooms'] = {};
  const objects: OfficeObject[] = [];

  // Map Phalanstère floors/bays to Pixel Office grid
  // Phalanstère floor 0 = ground (bottom row), floor 2 = top row
  // Use 5 cols x 3 rows grid but allow overflow beyond 5 cols for large bays
  const totalCols = config.building.centralBays + config.building.wingBays * 2;
  const totalRows = config.building.floors;

  // Compute cell scaling if building larger than 5x3
  const colScale = Math.max(1, totalCols / 5);
  const rowScale = Math.max(1, totalRows / 3);

  for (const slot of p.slots) {
    // Grid position: central bays centered, wings to left/right
    let col: number;
    if (slot.block === 'C') {
      // Center block: bay 0..centralBays-1 maps to col offset
      const centerStart = Math.floor((5 - config.building.centralBays / colScale) / 2);
      col = centerStart + Math.floor(slot.bay / colScale);
    } else if (slot.block === 'L') {
      col = Math.max(0, Math.floor(slot.bay / colScale));
    } else {
      col = Math.min(4, 4 - Math.floor(slot.bay / colScale));
      // For R wing, place from right
      col = 5 - 1 - Math.floor(slot.bay / colScale);
      if (config.building.wingBays > 0) {
        col = 3 + Math.floor(slot.bay / colScale); // place in cols 3-4 for R
        if (col > 4) col = 4;
      }
    }

    // Row: floor 0 = bottom (row 2), floor 2 = top (row 0)
    const row = Math.max(0, Math.min(2, 2 - Math.floor(slot.floor / rowScale)));

    // Clamp
    const c = Math.max(0, Math.min(4, col));
    const r = Math.max(0, Math.min(2, row));

    const x = c * CELL_WIDTH + 4;
    const y = r * CELL_HEIGHT + 4;
    const w = CELL_WIDTH - 8;
    const h = CELL_HEIGHT - 8;

    const label = slot.type === 'studio'
      ? (slot.agents[0]?.name ? `${slot.agents[0].name}'s studio` : 'Vacant studio')
      : `${slot.type} ${slot.id}`;

    rooms[slot.id] = {
      x, y, width: w, height: h,
      label,
      zoneId: roomTypeToZoneId(slot.type),
    };

    objects.push(...objectsForRoomType(slot.id, slot.type, slot.agents || []));
  }

  return {
    rooms,
    objects,
    agents: p.agents,
    dims: p.dims,
    notes: [...normNotes, ...p.notes],
  };
}

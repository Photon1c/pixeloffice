// 2D drawing for Phalanstère rooms in Pixel Office style (keeps pixel look)

export function drawPhalanstereRooms(
  ctx: CanvasRenderingContext2D,
  rooms: Record<string, { x: number; y: number; width: number; height: number; label: string }>,
  objects: any[],
  time: number = 0,
) {
  for (const [id, room] of Object.entries(rooms)) {
    const hasZordon = objects.some((o: any) => o.roomId === id && o.type === 'energy_tube');

    // Room background
    ctx.fillStyle = hasZordon ? '#0a2a4a' : '#0a1023';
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
    ctx.font = 'bold 9px JetBrains Mono, monospace';
    ctx.fillText(room.label.toUpperCase().slice(0, 28), room.x + 6, room.y + 14);

    // Objects
    const roomObjs = objects.filter((o: any) => o.roomId === id);
    for (const obj of roomObjs) {
      const ox = room.x + obj.x;
      const oy = room.y + obj.y;
      const ow = obj.width || 40;
      const oh = obj.height || 40;

      if (obj.type === 'energy_tube') {
        const bob = Math.sin(time * 2.2) * 3;
        ctx.fillStyle = 'rgba(127, 215, 255, 0.2)';
        ctx.fillRect(ox, oy + bob, ow, oh);
        ctx.strokeStyle = '#2f8fe8';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#2f8fe8';
        ctx.shadowBlur = 12;
        ctx.strokeRect(ox, oy + bob, ow, oh);
        ctx.shadowBlur = 0;
        // Eyepiece
        ctx.fillStyle = '#9ff6ff';
        ctx.fillRect(ox - 4, oy + bob + 20, ow + 8, 4);
      } else if (obj.type === 'desk') {
        ctx.fillStyle = '#8b7355';
        ctx.fillRect(ox, oy + room.height * 0.7 - oh, ow, oh);
        ctx.fillStyle = '#a0826d';
        ctx.fillRect(ox, oy + room.height * 0.7 - oh, ow, 6);
        if (obj.label) {
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.font = '7px JetBrains Mono';
          ctx.fillText(obj.label.slice(0, 20), ox + 2, oy + room.height * 0.7 - 4);
        }
      } else if (obj.type === 'bookshelf') {
        ctx.fillStyle = '#5d4e37';
        ctx.fillRect(ox, oy, ow, oh);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = ['#b22222', '#228b22', '#4169e1'][i % 3];
          ctx.fillRect(ox + 4 + i * 8, oy + 4, 6, oh * 0.5);
        }
      } else if (obj.type === 'table') {
        ctx.fillStyle = '#6b5b4f';
        if (obj.spriteId === 'table_oval') {
          ctx.beginPath();
          ctx.ellipse(ox + ow / 2, oy + oh / 2 + room.height * 0.35, ow / 2, oh / 2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(ox, oy + room.height * 0.35, ow, oh * 0.5);
        }
      } else {
        ctx.fillStyle = 'rgba(100,100,100,0.3)';
        ctx.fillRect(ox, oy, ow, oh);
      }
    }
  }
}

export type Sticker = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
};

export const stepSeconds = 1 / 90;

export function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

// Push touching stickers apart along the line between their centers. The
// sticker under the pointer can push its neighbors but stays in the hand.
function collide(a: Sticker, b: Sticker, held?: Sticker) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = a.radius + b.radius;
  const squared = dx * dx + dy * dy;
  if (squared >= reach * reach) return;

  const distance = Math.sqrt(squared);
  const nx = distance ? dx / distance : 1;
  const ny = distance ? dy / distance : 0;
  const share = a === held ? 0 : b === held ? 1 : .5;
  const depth = reach - distance;
  a.x -= nx * depth * share;
  a.y -= ny * depth * share;
  b.x += nx * depth * (1 - share);
  b.y += ny * depth * (1 - share);

  const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (approach <= 0) return;
  const impulse = approach * (approach > 80 ? 1.28 : 1);
  a.vx -= nx * impulse * share;
  a.vy -= ny * impulse * share;
  b.vx += nx * impulse * (1 - share);
  b.vy += ny * impulse * (1 - share);
}

export function stepPile(stickers: Sticker[], width: number, height: number, held?: Sticker) {
  for (const s of stickers) {
    if (s === held) continue;
    s.vy += 1650 * stepSeconds;
    s.vx *= .992;
    s.x += s.vx * stepSeconds;
    s.y += s.vy * stepSeconds;
  }

  // A few passes keep stacks stable when a sticker lands or is pulled out.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < stickers.length; i++) {
      for (let j = i + 1; j < stickers.length; j++) collide(stickers[i], stickers[j], held);
    }
    for (const s of stickers) {
      if (s === held) continue;
      const r = s.radius;
      if (s.x < r || s.x > width - r) {
        s.x = clamp(s.x, r, width - r);
        s.vx *= -.52;
      }
      if (s.y > height - r) {
        s.y = height - r;
        s.vy = s.vy > 85 ? -s.vy * .34 : 0;
        s.vx *= .87;
      }
      if (s.y < -r && s.vy < 0) s.vy *= -.4;
    }
  }
}

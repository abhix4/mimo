import test from 'node:test';
import assert from 'node:assert/strict';
import { stepPile } from '../src/features/landing/stickerPhysics.ts';

const sticker = (x, y) => ({ x, y, vx: 0, vy: 0, radius: 30 });

test('stickers fall, bounce and come to rest in a pile', () => {
  const lower = sticker(120, 180);
  const upper = sticker(120, 0);
  let bounced = false;
  for (let i = 0; i < 270; i++) {
    stepPile([lower, upper], 320, 400);
    if (lower.vy < 0) bounced = true;
    assert.ok(lower.y <= 370);
  }
  assert.ok(bounced);
  assert.equal(lower.y, 370);
  assert.ok(Math.abs(upper.y - 310) < 1);
});

test('a grabbed sticker pushes neighbors, then falls when released', () => {
  const held = sticker(100, 100);
  const other = sticker(145, 100);
  stepPile([held, other], 320, 400, held);
  assert.deepEqual(held, sticker(100, 100));
  assert.ok(other.x > 145);
  held.vx = -900;
  for (let i = 0; i < 270; i++) {
    stepPile([held, other], 320, 400);
    for (const piece of [held, other]) {
      assert.ok(piece.x >= piece.radius && piece.x <= 320 - piece.radius);
    }
  }
  assert.ok(held.y >= 309);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { homeGreetings, pickHomeGreeting } from '../src/features/world/greetings.ts';

test('every home greeting can be selected', () => {
  const selected = homeGreetings.map((_, index) => pickHomeGreeting(null, () => (index + .5) / homeGreetings.length));
  assert.deepEqual(selected, [...homeGreetings]);
  assert.equal(new Set(selected).size, homeGreetings.length);
});

test('a return visit excludes the last greeting from every random choice', () => {
  for (const previous of homeGreetings) {
    for (let index = 0; index < homeGreetings.length - 1; index++) {
      const next = pickHomeGreeting(previous, () => (index + .5) / (homeGreetings.length - 1));
      assert.notEqual(next, previous);
      assert.ok(homeGreetings.includes(next));
    }
  }
  assert.ok(homeGreetings.includes(pickHomeGreeting('an older greeting', () => .99)));
});

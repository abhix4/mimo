import test from 'node:test';
import assert from 'node:assert/strict';
import { canCheckIn, chooseCheckIn, followUpFor } from '../src/features/world/checkIns.ts';
import { isCheckInId } from '../../../packages/contracts/src/checkIns.ts';

test('check-ins adapt to the local day, goals and last opening', () => {
  const morning = new Date(2026, 1, 2, 9);
  assert.equal(chooseCheckIn(null, undefined, [], morning), 'morning');
  assert.equal(chooseCheckIn(null, 'morning', [], morning), 'intention');
  assert.equal(chooseCheckIn({ goals: ['Build a journaling habit'] }, undefined, [], morning), 'habit');
  assert.equal(chooseCheckIn(null, undefined, [], new Date(2026, 1, 2, 23)), 'quiet');
});

test('only broad, approved journal themes can supply a check-in', () => {
  const themes = ['Worries', 'Private title', 'Music', 'Nature'];
  assert.equal(chooseCheckIn(null, undefined, themes), 'music');
  assert.equal(chooseCheckIn(null, 'music', themes), 'nature');
  assert.equal(isCheckInId('music'), true);
  for (const value of ['Private title', '__proto__', 'toString', null, 1]) assert.equal(isCheckInId(value), false);
});

test('returning check-ins leave recent or interrupted conversations alone', () => {
  const last = { role: 'assistant', status: 'complete', created_at: 1 };
  const later = 8 * 60 * 60 * 1000 + 1;
  assert.equal(canCheckIn(last, later - 1), false);
  assert.equal(canCheckIn(last, later), true);
  assert.equal(canCheckIn({ ...last, role: 'user' }, later), false);
  assert.equal(canCheckIn({ ...last, status: 'pending' }, later), false);
});

test('follow-ups use only completed user turns and respect a request to drop the topic', () => {
  const user = content => ({ role: 'user', status: 'complete', content });
  const turns = [user('I went for a walk.'), { ...user('Was it after the exam?'), role: 'assistant' }];
  assert.equal(followUpFor(turns), 'walk');
  assert.equal(followUpFor([...turns, user('I have an interview coming up')]), 'interview');
  assert.equal(followUpFor([...turns, user('Please don’t ask about the project.')]), undefined);
  assert.equal(followUpFor([user('I have a few things in mind')]), 'followUp');
});

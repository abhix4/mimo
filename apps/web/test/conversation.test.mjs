import test from 'node:test';
import assert from 'node:assert/strict';
import { conversationReducer as reduce, initialConversation, mockReply, paginateResponse } from '../src/features/world/conversation.ts';
const send = (state, id = 'm1', conversationId = 'c1', text = 'My mind feels full') => reduce(state, { type: 'send', id, conversationId, text, createdAt: 1 });
const finish = (state, id = 'm1') => reduce(state, { type: 'reply', id, reply: mockReply(state.pending?.text ?? '') });

test('thinking accepts one submission and commits exactly one matching reply', () => {
  let state = send(initialConversation);
  assert.ok(state.pending);
  assert.equal(state.conversations[0].moments.length, 0);
  state = send(state, 'duplicate');
  assert.equal(state.pending.id, 'm1');
  assert.equal(finish(state, 'stale').pending.id, 'm1');
  state = finish(state);
  assert.equal(state.pending, null);
  assert.equal(state.conversations[0].moments.length, 1);
  assert.equal(finish(state).conversations[0].moments.length, 1);
});
test('a fresh conversation cancels pending replies without creating empty memories', () => {
  const waiting = send(initialConversation);
  const reset = reduce(waiting, { type: 'new' });
  assert.equal(reset.conversations.length, 0);
  assert.deepEqual(finish(reset), reset);
});
test('completed conversations can be revisited and continued without overwriting earlier moments', () => {
  let state = finish(send(initialConversation));
  state = finish(send(state, 'm2', 'unused', 'Something small felt good'), 'm2');
  state = reduce(state, { type: 'new' });
  state = finish(send(state, 'm3', 'c2', 'A different thought'), 'm3');
  state = reduce(state, { type: 'visit', conversationId: 'c1', momentId: 'm1' });
  assert.equal(state.revisiting, true);
  assert.equal(state.momentId, 'm1');
  state = finish(send(state, 'm4', 'unused', 'Let’s take a slow breath'), 'm4');
  assert.equal(state.conversations.length, 2);
  assert.equal(state.conversations[0].moments.length, 3);
  assert.equal(state.conversations[0].moments[0].thought, 'My mind feels full');
  assert.equal(state.revisiting, false);
});
test('revisiting cancels an in-flight thought and ignores its later result', () => {
  let state = finish(send(initialConversation));
  state = send(state, 'm2');
  state = reduce(state, { type: 'visit', conversationId: 'c1', momentId: 'm1' });
  assert.equal(state.pending, null);
  assert.deepEqual(finish(state, 'm2'), state);
});
test('long mock responses are fully readable in bounded passages', () => {
  const response = mockReply('A little more, please');
  const pages = paginateResponse(response.text);
  assert.ok(pages.length >= 4);
  assert.ok(pages.every(page => page.length <= 190));
  assert.equal(pages.join(' ').replace(/\s+/g, ' '), response.text.replace(/\s+/g, ' '));
  assert.ok(response.suggestions.length);
});
test('empty/oversized thoughts are rejected and unknown memories cannot be opened', () => {
  assert.equal(send(initialConversation, 'm1', 'c1', '  '), initialConversation);
  assert.equal(send(initialConversation, 'm1', 'c1', 'x'.repeat(2001)), initialConversation);
  assert.equal(reduce(initialConversation, { type: 'visit', conversationId: 'missing', momentId: 'missing' }), initialConversation);
});

test('failed requests release thinking without adding a reply and can be retried', () => {
  const pending = send(initialConversation);
  assert.equal(reduce(pending, { type: 'failed', id: 'stale' }), pending);
  const failed = reduce(pending, { type: 'failed', id: 'm1' });
  assert.equal(failed.pending, null);
  assert.equal(failed.conversations[0].moments.length, 0);
  const retry = send(failed, 'retry');
  assert.equal(retry.pending.id, 'retry');
  assert.equal(finish(retry, 'retry').conversations[0].moments.length, 1);
});

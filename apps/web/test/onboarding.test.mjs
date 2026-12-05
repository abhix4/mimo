import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, onboardingReducer as reduce, canContinue, finalStep } from '../src/features/onboarding/state.ts';
const answer = (state, field, value) => reduce(state, { type: 'answer', field, value });
const next = state => reduce(state, { type: 'next' });
const skip = state => reduce(state, { type: 'skip' });
const atReason = () => skip(skip(next(answer(initialState, 'name', 'Alex'))));

test('every question can be skipped and the flow stops at the welcome screen', () => {
  let state = initialState;
  assert.equal(canContinue(state), false);
  assert.equal(next(state).step, 0);
  for (let step = 0; step < finalStep; step++) { state = skip(state); assert.equal(state.step, step + 1); }
  assert.equal(canContinue(state), true);
  assert.equal(next(state).step, finalStep);
});
test('back navigation preserves answers and allows changes', () => {
  let state = atReason();
  state = next(answer(state, 'reason', 'calm'));
  state = reduce(state, { type: 'back' });
  assert.equal(state.step, 3);
  assert.equal(state.answers.reason, 'calm');
  assert.equal(state.direction, -1);
  state = next(answer(state, 'reason', 'memories'));
  assert.equal(state.answers.reason, 'memories');
});
test('skip clears only the current answer, including gender self-description', () => {
  let state = answer(atReason(), 'reason', 'calm');
  state = skip(state);
  assert.equal(state.answers.reason, '');
  assert.equal(state.answers.name, 'Alex');
  state = skip(next(answer(initialState, 'name', 'Alex')));
  state = answer(answer(state, 'gender', 'Self-describe'), 'genderDescription', 'My own words');
  state = skip(state);
  assert.equal(state.answers.gender, '');
  assert.equal(state.answers.genderDescription, '');
});
test('optional age and gender are validated when provided', () => {
  let state = next(answer(initialState, 'name', 'Alex'));
  assert.equal(canContinue(state), true);
  assert.equal(canContinue(answer(state, 'age', '0')), false);
  assert.equal(canContinue(answer(state, 'age', '25.5')), false);
  assert.equal(canContinue(answer(state, 'age', '121')), false);
  state = next(answer(state, 'age', '25'));
  assert.equal(state.answers.age, '25');
  assert.equal(canContinue(answer(state, 'gender', 'Self-describe')), false);
  assert.equal(canContinue(answer(answer(state, 'gender', 'Self-describe'), 'genderDescription', 'My own words')), true);
});
test('blank/oversized names do not advance; restart clears answers', () => {
  assert.equal(canContinue(answer(initialState, 'name', '  ')), false);
  assert.equal(canContinue(answer(initialState, 'name', 'x'.repeat(41))), false);
  assert.equal(next(answer(initialState, 'name', '  Alex  ')).answers.name, 'Alex');
  assert.equal(reduce(initialState, { type: 'back' }).step, 0);
  assert.deepEqual(reduce(atReason(), { type: 'reset' }), initialState);
});

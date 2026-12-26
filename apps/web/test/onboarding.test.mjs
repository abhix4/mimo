import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, onboardingReducer as reduce, canContinue, finalStep } from '../src/features/onboarding/state.ts';
const answer = (state, field, value) => reduce(state, { type: 'answer', field, value });
const next = state => reduce(state, { type: 'next' });
const skip = state => reduce(state, { type: 'skip' });
const atReason = () => next(answer(initialState, 'name', 'Alex'));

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
  assert.equal(state.step, 1);
  assert.equal(state.answers.reason, 'calm');
  assert.equal(state.direction, -1);
  state = next(answer(state, 'reason', 'memories'));
  assert.equal(state.answers.reason, 'memories');
});
test('skip clears only the current question, including all optional profile fields', () => {
  let state = answer(atReason(), 'reason', 'calm');
  state = skip(state);
  assert.equal(state.answers.reason, '');
  assert.equal(state.answers.name, 'Alex');
  state = reduce(answer(atReason(), 'reason', 'memories'), { type: 'back' });
  state = answer(state, 'age', '25');
  state = answer(answer(state, 'gender', 'Self-describe'), 'genderDescription', 'My own words');
  state = skip(state);
  assert.deepEqual(state.answers, { ...initialState.answers, reason: 'memories' });
});
test('optional age and gender are validated when provided', () => {
  let state = answer(initialState, 'name', 'Alex');
  assert.equal(canContinue(state), true);
  assert.equal(canContinue(answer(state, 'age', '0')), false);
  assert.equal(canContinue(answer(state, 'age', '25.5')), false);
  assert.equal(canContinue(answer(state, 'age', '121')), false);
  state = answer(state, 'age', '25');
  state = answer(state, 'gender', 'Self-describe');
  assert.equal(canContinue(state), false);
  assert.equal(next(state).step, 0);
  state = answer(state, 'genderDescription', 'My own words');
  assert.equal(canContinue(state), true);
  assert.equal(next(state).answers.age, '25');
  assert.equal(answer(state, 'gender', 'Non-binary').answers.genderDescription, '');
  assert.equal(canContinue(answer(initialState, 'age', '25')), true);
});
test('the four questions preserve preferences when reviewing from the welcome screen', () => {
  let state = atReason();
  state = next(answer(state, 'reason', 'feelings'));
  state = next(answer(state, 'expression', 'writing'));
  state = next(answer(state, 'tone', 'gentle'));
  assert.equal(state.step, 4);
  assert.equal(state.step, finalStep);
  const reviewed = next(answer(reduce(state, { type: 'back' }), 'tone', 'playful'));
  assert.deepEqual(reviewed.answers, { ...state.answers, tone: 'playful' });
});
test('blank/oversized names do not advance; restart clears answers', () => {
  assert.equal(canContinue(answer(initialState, 'name', '  ')), false);
  assert.equal(canContinue(answer(initialState, 'name', 'x'.repeat(41))), false);
  assert.equal(next(answer(initialState, 'name', '  Alex  ')).answers.name, 'Alex');
  assert.equal(reduce(initialState, { type: 'back' }).step, 0);
  assert.deepEqual(reduce(atReason(), { type: 'reset' }), initialState);
});

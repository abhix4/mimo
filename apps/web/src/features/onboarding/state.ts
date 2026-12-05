export interface Answers { name: string; age: string; gender: string; genderDescription: string; reason: string; expression: string; tone: string }
export interface OnboardingState { step: number; direction: number; answers: Answers }
export const initialState: OnboardingState = { step: 0, direction: 1, answers: { name: '', age: '', gender: '', genderDescription: '', reason: '', expression: '', tone: '' } };
export const fields = ['name', 'age', 'gender', 'reason', 'expression', 'tone'] as const;
export const finalStep = fields.length;
export type Action = { type: 'answer'; field: keyof Answers; value: string } | { type: 'next' | 'back' | 'skip' | 'reset' };
export function isValidAge(age: string) { return age === '' || (Number.isInteger(Number(age)) && Number(age) >= 1 && Number(age) <= 120); }
export function createInitialState(answers: Partial<Answers> = {}): OnboardingState { return { ...initialState, answers: { ...initialState.answers, ...answers } }; }
export function canContinue(state: OnboardingState) {
  if (state.step === finalStep) return true;
  const field = fields[state.step];
  if (field === 'age') return isValidAge(state.answers.age);
  if (field === 'gender') return state.answers.gender !== 'Self-describe' || !!state.answers.genderDescription.trim();
  const value = state.answers[field];
  return !!value.trim() && (field !== 'name' || value.trim().length <= 40);
}
export function onboardingReducer(state: OnboardingState, action: Action): OnboardingState {
  if (action.type === 'reset') return createInitialState();
  if (action.type === 'answer') return { ...state, answers: { ...state.answers, [action.field]: action.value } };
  if (action.type === 'back') return { ...state, direction: -1, step: Math.max(0, state.step - 1) };
  if (state.step >= finalStep) return state;
  if (action.type === 'skip') return { ...state, direction: 1, step: state.step + 1, answers: { ...state.answers, [fields[state.step]]: '', ...(fields[state.step] === 'gender' ? { genderDescription: '' } : {}) } };
  if (!canContinue(state)) return state;
  return { ...state, direction: 1, step: state.step + 1, answers: { ...state.answers, name: state.answers.name.trim() } };
}

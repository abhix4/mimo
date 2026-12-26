export interface Answers { name: string; age: string; gender: string; genderDescription: string; reason: string; expression: string; tone: string }
export interface OnboardingState { step: number; direction: number; answers: Answers }
const emptyDetails = { name: '', age: '', gender: '', genderDescription: '' };
export const initialState: OnboardingState = { step: 0, direction: 1, answers: { ...emptyDetails, reason: '', expression: '', tone: '' } };
export const fields = ['name', 'reason', 'expression', 'tone'] as const;
export const finalStep = fields.length;
export type Action = { type: 'answer'; field: keyof Answers; value: string } | { type: 'next' | 'back' | 'skip' | 'reset' };
export function isValidAge(age: string) { return age === '' || (Number.isInteger(Number(age)) && Number(age) >= 1 && Number(age) <= 120); }
export function createInitialState(answers: Partial<Answers> = {}): OnboardingState { return { ...initialState, answers: { ...initialState.answers, ...answers } }; }
export function canContinue({ step, answers }: OnboardingState) {
  if (step === finalStep) return true;
  const field = fields[step];
  if (field !== 'name') return !!answers[field];
  if (!isValidAge(answers.age)) return false;
  if (answers.gender === 'Self-describe' && !answers.genderDescription.trim()) return false;
  const name = answers.name.trim();
  return name.length <= 40 && !!(name || answers.age || answers.gender);
}
export function onboardingReducer(state: OnboardingState, action: Action): OnboardingState {
  if (action.type === 'reset') return createInitialState();
  if (action.type === 'answer') {
    const answers = { ...state.answers, [action.field]: action.value };
    if (action.field === 'gender' && action.value !== 'Self-describe') answers.genderDescription = '';
    return { ...state, answers };
  }
  if (action.type === 'back') return { ...state, direction: -1, step: Math.max(0, state.step - 1) };
  if (state.step >= finalStep) return state;
  if (action.type === 'skip') {
    const field = fields[state.step];
    const cleared = field === 'name' ? emptyDetails : { [field]: '' };
    return { ...state, direction: 1, step: state.step + 1, answers: { ...state.answers, ...cleared } };
  }
  if (!canContinue(state)) return state;
  return { ...state, direction: 1, step: state.step + 1, answers: { ...state.answers, name: state.answers.name.trim() } };
}

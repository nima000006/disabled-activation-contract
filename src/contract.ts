export type Probe = 'pointer' | 'enter' | 'space' | 'implicit';
export type FocusPolicy = 'skip' | 'discoverable';
export type ScenarioId = 'enabled' | 'native' | 'aria-only' | 'pointer-only' | 'guarded' | 'form-aria' | 'form-guarded';
export interface Scenario {
  id: ScenarioId;
  title: string;
  detail: string;
  intendedDisabled: boolean;
  focusPolicy: FocusPolicy;
  native: boolean;
  aria: boolean;
  pointerOnly: boolean;
  guarded: boolean;
  form: boolean;
}
export const scenarios: readonly Scenario[] = [
  { id: 'enabled', title: 'Enabled reference', detail: 'A regular button provides the positive control.', intendedDisabled: false, focusPolicy: 'discoverable', native: false, aria: false, pointerOnly: false, guarded: false, form: false },
  { id: 'native', title: 'Native disabled', detail: 'The browser handles both focus and activation.', intendedDisabled: true, focusPolicy: 'skip', native: true, aria: false, pointerOnly: false, guarded: false, form: false },
  { id: 'aria-only', title: 'ARIA only', detail: 'Disabled semantics without an action guard.', intendedDisabled: true, focusPolicy: 'discoverable', native: false, aria: true, pointerOnly: false, guarded: false, form: false },
  { id: 'pointer-only', title: 'Pointer-only guard', detail: 'ARIA + pointer-events: none; keyboard still works.', intendedDisabled: true, focusPolicy: 'discoverable', native: false, aria: true, pointerOnly: true, guarded: false, form: false },
  { id: 'guarded', title: 'Discoverable + guard', detail: 'ARIA plus a guard at the action boundary.', intendedDisabled: true, focusPolicy: 'discoverable', native: false, aria: true, pointerOnly: false, guarded: true, form: false },
  { id: 'form-aria', title: 'Form ARIA only', detail: 'Enter in the input can implicitly submit the form.', intendedDisabled: true, focusPolicy: 'discoverable', native: false, aria: true, pointerOnly: false, guarded: false, form: true },
  { id: 'form-guarded', title: 'Form submit guard', detail: 'A submit guard blocks direct and implicit submission.', intendedDisabled: true, focusPolicy: 'discoverable', native: false, aria: true, pointerOnly: false, guarded: true, form: true },
];
export type Observation = { focusedByTab: boolean; semanticDisabled: boolean; activations: Partial<Record<Probe, number>> };
export type Check = { key: string; expected: string; observed: string; passes: boolean | null };
export function probesFor(scenario: Scenario): readonly Probe[] {
  return scenario.form ? ['pointer', 'enter', 'space', 'implicit'] : ['pointer', 'enter', 'space'];
}
export function evaluateContract(scenario: Scenario, observation: Observation): Check[] {
  const wantsFocus = scenario.focusPolicy === 'discoverable';
  const checks: Check[] = [
    { key: 'Tab focus', expected: wantsFocus ? 'reachable' : 'skipped', observed: observation.focusedByTab ? 'reachable' : 'skipped', passes: wantsFocus === observation.focusedByTab },
    { key: 'Disabled semantics', expected: scenario.intendedDisabled ? 'disabled' : 'enabled', observed: observation.semanticDisabled ? 'disabled' : 'enabled', passes: scenario.intendedDisabled === observation.semanticDisabled },
  ];
  for (const probe of probesFor(scenario)) {
    const count = observation.activations[probe];
    const expected = scenario.intendedDisabled ? 0 : 1;
    checks.push({ key: probe, expected: String(expected), observed: count === undefined ? 'not measured' : String(count), passes: count === undefined ? null : count === expected });
  }
  return checks;
}
export function summarize(checks: readonly Check[]): 'pass' | 'fail' | 'unmeasured' {
  if (checks.some(c => c.passes === false)) return 'fail';
  return checks.every(c => c.passes === true) ? 'pass' : 'unmeasured';
}

import { createRequire } from 'node:module';

const data = createRequire(import.meta.url)('./java-week09-traces.json');
export const labs = data.map(lab => ({
  build: scenario => ({ ...lab.models[scenario], code: lab.code }),
}));

export class Experiment {
  constructor(index, key, snapshot) {
    this.lab = labs[index];
    this.key = key;
    this.s = snapshot?.state || { scenario: 0, step: 0 };
    this.passed = Boolean(snapshot?.passed);
    this.feedback = snapshot?.feedback || null;
  }

  complete() { return this.passed; }

  apply(action, value) {
    const state = this.s;
    if (action === 'field:scenario') {
      const scenario = this.key.scenarios.findIndex(item => item.id === value);
      if (scenario < 0) return false;
      state.scenario = scenario;
    } else if (action === 'check') {
      if (!value.trim() || this.feedback) return false;
      const { answer: expected, explanation: why } = this.key.scenarios[state.scenario];
      this.passed = value.trim().toLowerCase() === expected.toLowerCase();
      this.feedback = { ok: this.passed, earned: Number(this.passed), possible: 1, submitted: value, expected, why };
      return true;
    } else if (value) return false;
    else if (action === 'next' && this.feedback && state.step < this.lab.build(state.scenario).steps.length - 1) {
      state.step++;
      return true;
    } else if (action === 'prev' && state.step > 0) {
      state.step--;
      return true;
    } else if (action === 'reset') state.scenario = 0;
    else if (action !== 'retry') return false;
    state.step = 0;
    this.passed = false;
    this.feedback = null;
    return true;
  }
}

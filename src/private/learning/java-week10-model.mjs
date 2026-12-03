import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export function makeTraceExperiment(data, insensitive) {
const { matches } = require('../../lib/javaWeek10Feedback');

  function view(index, state) {
    const scenario = data[index][state.scenario];
    return { frame: scenario.frames[state.step], lastStep: scenario.frames.length - 1 };
  }

  class Experiment {
    constructor(index, key, snapshot) {
      this.index = index;
      this.key = key;
      this.s = snapshot?.state || { scenario: 0, step: 0 };
      this.passed = Boolean(snapshot?.passed);
      this.feedback = snapshot?.feedback || null;
    }

    complete() { return this.passed; }

    apply(action, value) {
      const state = this.s;
      if (action === 'field:scenario') {
        const scenario = data[this.index].findIndex(item => item.id === value);
        if (scenario < 0) return false;
        state.scenario = scenario;
      } else if (action === 'check') {
        if (!value.trim() || this.feedback) return false;
        const scenario = this.key.scenarios.find(item => item.id === data[this.index][state.scenario].id);
        if (!scenario) return false;
        const { answer: expected, explanation: why, acceptedAlternatives } = scenario;
        this.passed = matches(value, expected, acceptedAlternatives, !insensitive.test(expected));
        this.feedback = { ok: this.passed, earned: Number(this.passed), possible: 1, submitted: value, expected, why };
        return true;
      } else if (value) return false;
      else if (action === 'next' && state.step < view(this.index, state).lastStep) {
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
  return { view, Experiment };
}

export const { view, Experiment } = makeTraceExperiment(
  require("./java-week10-traces.json"), /^(?:null|false|true|[+-]?\d+)$/i,
);

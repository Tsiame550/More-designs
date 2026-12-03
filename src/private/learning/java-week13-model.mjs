import { createRequire } from 'node:module';
import { makeTraceExperiment } from './java-week10-model.mjs';

export const { view, Experiment } = makeTraceExperiment(
  createRequire(import.meta.url)('./java-week13-traces.json'),
  /^(?:yes|no|true|false|pass|fail|Compilation error)$/i,
);

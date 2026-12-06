import assert from 'node:assert/strict';
import test from 'node:test';
import { equivalentMath } from '../equivalence.mjs';

test('accepts exact equivalent rational and linear expressions', () => {
  for (const [answer, expected] of [
    ['0.75', '3/4'], ['6/8', '3/4'], ['2a+3a', '5a'], ['6+3y', '3y+6'],
    ['27cm²', '27 cm²'], ['−3', '-3'], ['7 000', '7000'],
  ]) assert.equal(equivalentMath(answer, expected), true, answer);
});

test('leaves incompatible units, malformed expressions and other variables to review', () => {
  for (const [answer, expected] of [
    ['1/0', '1'], ['27cm', '27 cm²'], ['70', '70%'], ['5b', '5a'], ['1 2', '12'],
    ['a(a+1)', 'a'], ['0.33', '1/3'],
  ]) assert.equal(equivalentMath(answer, expected), false, answer);
});

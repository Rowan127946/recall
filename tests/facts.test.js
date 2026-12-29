import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanFact, titleOf } from '../js/facts.js';
import { parseNumber } from '../js/numbers.js';
import { addDays, isDay, daysBetween } from '../js/dates.js';

const ok = { answer: 'Yes', questions: [{ level: 'recall', text: 'Why?' }] };

test('one question and an answer are enough', () => {
  const { fact, problems } = cleanFact(ok, '2026-12-29');
  assert.deepEqual(problems, []);
  assert.equal(fact.due, '2026-12-29');
  assert.equal(titleOf(fact), 'Why?');
});
test('a missing question or answer is explained', () => {
  assert.deepEqual(cleanFact({}).problems, ['Write a question.', 'Write the answer.']);
  assert.deepEqual(cleanFact({ answer: 'x', questions: [{ level: 'use', text: ' ' }] }).problems, ['Question 1 has no text.']);
});
test('multiple choice needs a right and a wrong option', () => {
  const q = o => cleanFact({ answer: 'x', questions: [{ level: 'recognise', text: 'q', ...o }] }).problems.length;
  assert.equal(q({ right: 'a', wrong: ['b', ''] }), 0);
  assert.equal(q({ right: 'a', wrong: [] }), 1);
  assert.equal(q({ right: 'a', wrong: ['a'] }), 1);
});
test('a number question needs a number', () => {
  const q = value => cleanFact({ answer: 'x', questions: [{ level: 'use', kind: 'number', text: 'q', value }] }).problems.length;
  assert.equal(q('3.086e16'), 0);
  assert.equal(q('big'), 1);
});
test('reads numbers as people write them', () => {
  for (const [text, want] of [['412530', 412530], ['412 530', 412530], ['412,530', 412530], ['3,26', 3.26], ['3.086e16', 3.086e16], ['3.086 × 10^16', 3.086e16], ['3.086×10¹⁶', 3.086e16], ['10⁻²⁶', 1e-26], ['−5', -5], ['.5', 0.5], ['0', 0]])
    assert.equal(parseNumber(text), want, text);
  for (const text of ['', 'abc', '12 km', '1.2.3', 'e5']) assert.equal(parseNumber(text), null, text);
});
test('dates', () => {
  assert.equal(addDays('2026-12-29', 3), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
  assert.ok(!isDay('2026-02-30'));
});

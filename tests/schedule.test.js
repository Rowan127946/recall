import test from 'node:test';
import assert from 'node:assert/strict';
import { waitFor, nextState, levelToAsk, pickQuestion } from '../js/schedule.js';

const D = '2026-12-29';
const ask = (level, step, result, due = D) => nextState({ level, step, due }, result, D);

test('waits: same day, 1, 3, 7, 21, 60 days, then double', () =>
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(waitFor), [0, 1, 3, 7, 21, 60, 120, 240, 480]));
test('right every time follows the whole list and gets harder', () => {
  let f = { step: 0, level: 'recognise', due: D }, seen = [];
  for (let i = 0; i < 7; i++) { f = nextState(f, 'right', f.due); seen.push(`${f.due} ${f.level}`); }
  assert.deepEqual(seen, ['2026-12-30 recall', '2027-01-02 reverse', '2027-01-09 use', '2027-01-30 use', '2027-03-31 use', '2027-07-29 use', '2028-03-25 use']);
});
test('partly right repeats the same wait and level', () => assert.deepEqual(ask('reverse', 3, 'partly'), { step: 3, level: 'reverse', due: '2027-01-05' }));
test('partly right on the first day comes back tomorrow, then follows the list', () => {
  const f = ask('recognise', 0, 'partly');
  assert.deepEqual(f, { step: 0, level: 'recognise', due: '2026-12-30' });
  assert.equal(nextState(f, 'right', '2026-12-30').due, '2026-12-31');
});
test('wrong is back tomorrow, one level easier, then 3 days', () => {
  const f = ask('use', 5, 'wrong');
  assert.deepEqual(f, { step: 1, level: 'reverse', due: '2026-12-30' });
  assert.equal(nextState(f, 'right', '2026-12-30').due, '2027-01-02');
  assert.equal(ask('recognise', 0, 'wrong').level, 'recognise');
});
test('a late answer counts from the day it is given', () => assert.equal(ask('recall', 2, 'right', '2026-12-01').due, '2027-01-05'));
test('asked early, only a wrong answer changes the schedule', () => {
  const later = '2027-02-01';
  for (const r of ['right', 'partly']) assert.deepEqual(ask('use', 5, r, later), { step: 5, level: 'use', due: later });
  assert.equal(ask('use', 5, 'wrong', later).due, '2026-12-30');
});
test('a missing level uses the nearest one', () => {
  const at = (level, ...have) => levelToAsk({ level, questions: have.map(l => ({ level: l })) });
  assert.equal(at('recall', 'recall', 'use'), 'recall');
  assert.equal(at('recognise', 'reverse', 'use'), 'reverse');
  assert.equal(at('use', 'recognise', 'recall'), 'recall');
  assert.equal(at('recall', 'reverse', 'recognise'), 'recognise');
});
test('a fact with gaps still reaches its hardest question', () => {
  let f = { step: 0, level: 'recognise', due: D, questions: [{ level: 'recognise' }, { level: 'use' }] }, asked = [];
  for (let i = 0; i < 4; i++) { asked.push(levelToAsk(f)); f = { ...f, ...nextState(f, 'right', f.due) }; }
  assert.deepEqual(asked, ['recognise', 'recognise', 'use', 'use']);
});
test('wordings take turns', () => {
  const fact = { level: 'recall', questions: ['a', 'b', 'c'].map(text => ({ level: 'recall', text })) };
  const past = [], order = [];
  for (let i = 0; i < 6; i++) { const q = pickQuestion(fact, past); order.push(q.text); past.unshift({ level: 'recall', question: q.text, at: i }); }
  assert.equal(order.join(''), 'abcabc');
});

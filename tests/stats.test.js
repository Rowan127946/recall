import test from 'node:test';
import assert from 'node:assert/strict';
import { countResults, groupAnswers, selectRows } from '../js/stats.js';

const row = (name, asked, right, partly, wrong, createdAt, more = {}) => ({ fact: { name, topic: 'Stars', type: 'unit', source: '', answer: '', keyPoints: [], questions: [], createdAt, ...more }, count: { asked, right, partly, wrong } });
const rows = [row('A', 4, 1, 1, 2, 1), row('B', 0, 0, 0, 0, 3), row('C', 10, 9, 0, 1, 2, { topic: 'Galaxies', type: 'formula', answer: 'Tully and Fisher' })];
const names = v => selectRows(rows, v).map(r => r.fact.name).join('');

test('counts each result and the percent right', () => {
  const c = countResults(['right', 'right', 'partly', 'wrong', 'right', 'wrong'].map(result => ({ result })));
  assert.deepEqual(c, { asked: 6, right: 3, partly: 1, wrong: 2, percent: 50 });
});
test('a fact never asked has no percent', () => assert.equal(countResults([]).percent, null));
test('only wrong answers give 0 percent, not empty', () => assert.equal(countResults([{ result: 'wrong' }]).percent, 0));
test('answers are grouped by fact, newest first', () => {
  const g = groupAnswers([{ factId: 'x', at: 1 }, { factId: 'y', at: 2 }, { factId: 'x', at: 3 }]);
  assert.deepEqual(g.get('x').map(a => a.at), [3, 1]);
  assert.equal(g.get('y').length, 1);
});
test('every sort order', () => {
  for (const [sort, want] of Object.entries({ 'Most wrong': 'ACB', 'Most right': 'CAB', 'Weakest percent': 'ACB', 'Newest': 'BCA', 'Oldest': 'ACB', 'Most asked': 'CAB', 'Least asked': 'BAC' }))
    assert.equal(names({ sort }), want, sort);
});
test('search and filters', () => {
  assert.equal(names({ search: 'fisher tully' }), 'C');
  assert.equal(names({ topic: 'Stars' }), 'BA');
  assert.equal(names({ type: 'formula' }), 'C');
  assert.equal(names({ topic: 'Stars', type: 'formula' }), '');
});

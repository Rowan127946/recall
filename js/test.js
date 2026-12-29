// The Test screen: start page, one question at a time, marking, and the summary.
import { h, richText, confirmBox } from './dom.js';
import { RESULTS, titleOf, newId } from './facts.js';
import { nextState, pickQuestion } from './schedule.js';
import { buildSession, whatIsDue, secondsFor } from './session.js';
import { markChoice, markNumber, markPoints } from './marking.js';
import { store, answersOf, recordAnswer, onChange } from './store.js';
import { toDay, showDay, daysBetween } from './dates.js';

const root = document.getElementById('test');
let go = () => {};
// The running test: { ids, at, done: [{ id, name, result }] }. null when there is none.
let run = null;
// The question on screen: { fact, question, options, typed, unit, checked, result, note, ticks }
let now = null;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const button = (text, onclick, main, props = {}) => h('button', { class: 'btn' + (main ? ' main' : ''), onclick, ...props }, text);

// --- Start page
function drawStart(done) {
  const today = toDay();
  const { reviews, fresh, waiting } = whatIsDue(store.facts, store.answers, store.settings, today);
  const total = reviews.length + fresh.length;
  const next = buildSession(store.facts, store.answers, store.settings, today);
  const minutes = Math.max(1, Math.round(next.reduce((t, f) => t + secondsFor(f, answersOf(f.id)), 0) / 60));
  const later = store.facts.map(f => f.due).filter(d => d > today).sort()[0];
  root.className = '';
  root.replaceChildren(
    done ? summary(done) : '',
    h('h1', {}, `Due today: ${total}`),
    total ? h('p', {}, `${reviews.length} to review, ${fresh.length} new`) : h('p', {}, !store.facts.length ? 'Add some facts first.' : later ? `Next: ${showDay(later)}` : 'Nothing is due.'),
    waiting ? h('p', { class: 'hint' }, `${plural(waiting, 'more new fact')} will wait for another day. You can change the daily limit in Settings.`) : '',
    h('div', { class: 'go' }, total ? button('Start', () => begin(next.map(f => f.id)), true, { id: 'start' }) : !store.facts.length ? button('Add', () => go('add'), true) : '',
      total ? h('span', { class: 'lab' }, `${plural(next.length, 'question')}, about ${plural(minutes, 'minute')}`) : ''));
  root.scrollTop = 0;
}

function summary(done) {
  const count = r => done.filter(d => d.result === r).length;
  const again = done.filter(d => d.result !== 'right');
  return h('div', { class: 'summary' }, h('h1', {}, 'Test finished'),
    h('div', { class: 'stat' }, Object.entries(RESULTS).map(([k, n]) => h('div', {}, h('strong', {}, String(count(k))), n))),
    again.length ? [h('h2', { class: 'sec' }, 'To look at again'), again.map(d => h('button', { class: 'line serif', onclick: () => go('open', d.id) }, richText(d.name), h('small', {}, RESULTS[d.result])))] : '');
}

// --- Running a test
function begin(ids) {
  run = { ids, at: -1, done: [] };
  advance();
}
// Called from the Library. Keeps the order of the list.
export async function testList(ids) {
  if (run && !await confirmBox('A test is already running. End it and start this one? Answers so far are saved.', 'Start this one')) return false;
  begin(ids);
  return true;
}
function advance() {
  now = null;
  while (++run.at < run.ids.length) {
    const fact = store.facts.find(f => f.id === run.ids[run.at]);
    if (!fact) continue; // deleted while the test was open
    const question = pickQuestion(fact, answersOf(fact.id));
    now = { fact, question, typed: '', unit: '', checked: false, result: null, note: '', ticks: new Set(),
      options: question.kind === 'choice' ? shuffle([question.right, ...question.wrong]) : [] };
    return drawQuestion();
  }
  finish();
}
function finish() {
  const { done } = run;
  run = now = null;
  drawStart(done.length ? done : null);
}
const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };

const isPaper = () => now.question.kind === 'open' && now.fact.type === 'formula';

// The line at the top: one star per question, the current one larger.
function progress() {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('id', 'scale');
  svg.setAttribute('aria-hidden', 'true');
  const add = (tag, props) => { const e = document.createElementNS(NS, tag); for (const k in props) e.setAttribute(k, props[k]); svg.append(e); };
  const n = run.ids.length, x = i => n === 1 ? '50%' : `${1 + 98 * i / (n - 1)}%`;
  if (n > 1) add('line', { x1: '1%', x2: '99%', y1: 11, y2: 11 });
  for (let i = 0; i < n; i++) if (n <= 30 || i === run.at) add('circle', { cx: x(i), cy: 11, r: i === run.at ? 7 : 4, class: i <= run.at ? 'past' : '' });
  return h('div', { id: 'bar' }, h('button', { id: 'end', onclick: finish }, 'End'), svg, h('span', {}, `${run.at + 1} of ${n}`));
}

function drawQuestion() {
  const { question: q } = now;
  root.className = 'run' + (now.checked ? ' done' : '');
  root.replaceChildren(progress(), richText(q.text, 'h1', { id: 'q' }), h('div', { id: 'body' }, now.checked ? answerView() : askView()));
  if (now.checked) paintResult();
  root.scrollTop = 0;
  // On a laptop, type straight away. On a tablet, wait for a tap so the keyboard does not jump up.
  if (!now.checked && matchMedia('(pointer:fine)').matches) root.querySelector('textarea,input')?.focus();
}

function askView() {
  const { question: q } = now;
  const unknown = button("I don't know", () => { now.typed = now.unit = ''; check('wrong'); });
  if (q.kind === 'choice') return h('div', { class: 'opts' }, now.options.map(o => h('button', { onclick: () => { now.typed = o; check(); } }, richText(o))));
  if (isPaper()) return h('div', {}, h('p', { class: 'lab' }, 'Work it out on paper.'), h('div', { class: 'go' }, button('Show answer', () => check(), true, { id: 'check' })));
  if (q.kind === 'number') {
    const enter = e => { if (e.key === 'Enter') { e.preventDefault(); check(); } };
    return h('div', {}, h('div', { class: 'num' },
      h('input', { id: 'value', 'aria-label': 'Number', placeholder: 'Number', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', onkeydown: enter, oninput: e => { now.typed = e.target.value; } }),
      h('input', { id: 'unit', 'aria-label': 'Unit', placeholder: 'Unit', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', onkeydown: enter, oninput: e => { now.unit = e.target.value; } })),
    h('div', { class: 'go' }, button('Check', () => check(), true, { id: 'check' }), unknown));
  }
  return h('div', {}, h('textarea', { id: 'answer', 'aria-label': 'Your answer', autocomplete: 'off', oninput: e => { now.typed = e.target.value; } }),
    h('div', { class: 'go' }, button('Check', () => check(), true, { id: 'check' }), unknown));
}

function check(forced) {
  const { question: q, fact } = now;
  document.activeElement?.blur(); // puts the on-screen keyboard away
  now.checked = true;
  const mark = q.kind === 'choice' ? markChoice(q, now.typed)
    : q.kind === 'number' ? markNumber(q, now.typed, now.unit)
    : { result: null, note: '' }; // words and formulas: you mark them
  now.result = forced ?? mark.result;
  now.note = forced ? '' : mark.note;
  if (!forced && q.kind === 'open' && !isPaper() && !now.typed.trim() && fact.keyPoints.length) now.result = 'wrong';
  drawQuestion();
}

function answerView() {
  const { question: q, fact } = now;
  const typed = `${now.typed} ${now.unit}`.trim();
  const main = q.kind === 'choice' ? q.right : q.kind === 'number' ? `${q.value} ${q.unit}`.trim() : q.answer || fact.answer;
  const paper = isPaper();
  const canTick = q.kind === 'open' && !paper && fact.keyPoints.length > 0;
  return h('div', {},
    h('div', { class: 'two' + (paper ? ' one' : '') },
      !paper && h('div', {}, h('h3', {}, 'Your answer'), q.kind === 'choice' ? richText(typed || 'No answer', 'p', { class: 'serif' }) : h('p', { class: 'serif text' }, typed || 'No answer'), now.note && h('p', { class: 'hint' }, now.note)),
      h('div', {}, h('h3', {}, 'Reference answer'), richText(main, 'div', { class: 'serif ref' }), main !== fact.answer && richText(fact.answer, 'div', { class: 'serif more' }))),
    canTick && [h('p', { class: 'lab top' }, 'Tick what you included'), fact.keyPoints.map((k, i) => h('button', { class: 'tick', role: 'checkbox', 'data-k': i, onclick: () => {
      now.ticks.has(i) ? now.ticks.delete(i) : now.ticks.add(i);
      now.result = markPoints(now.ticks.size, fact.keyPoints.length).result;
      paintResult();
    } }, h('span', { class: 'box' }), richText(k)))],
    paper && fact.keyPoints.length > 0 && [h('p', { class: 'lab top' }, 'A right answer needs'), h('ul', { class: 'serif needs' }, fact.keyPoints.map(k => h('li', {}, richText(k))))],
    h('div', { class: 'go' },
      h('div', { class: 'res', role: 'group', 'aria-label': 'Result' }, Object.entries(RESULTS).map(([r, name]) => h('button', { 'data-r': r, onclick: () => { now.result = r; paintResult(); } }, name))),
      h('span', { class: 'lab', id: 'comes' }),
      button('Next', next, true, { id: 'next' })),
    h('p', { id: 'failed', role: 'alert' }));
}

function comesBack() {
  const today = toDay(), { due } = nextState(now.fact, now.result, today), n = daysBetween(today, due);
  if (now.fact.due > today && now.result !== 'wrong') return `Asked early. Still due ${showDay(due)}`;
  return n === 1 ? 'Comes back tomorrow' : `Comes back in ${n} days`;
}
function paintResult() {
  for (const b of root.querySelectorAll('[data-k]')) b.setAttribute('aria-checked', String(now.ticks.has(+b.dataset.k)));
  for (const b of root.querySelectorAll('[data-r]')) b.setAttribute('aria-pressed', String(b.dataset.r === now.result));
  root.querySelector('#comes').textContent = now.result ? comesBack() : 'Mark your answer';
  root.querySelector('#next').disabled = !now.result;
}

// Saves the final result, which may be your own choice, and moves on.
let saving = false;
async function next() {
  if (saving || !now?.result) return;
  saving = true;
  try {
    const { question: q, result } = now, day = toDay();
    const fact = store.facts.find(f => f.id === now.fact.id); // it may have been edited or deleted since
    if (fact) {
      await recordAnswer(
        { id: newId(), factId: fact.id, at: Date.now(), day, result, level: q.level, question: q.text, typed: `${now.typed} ${now.unit}`.trim() },
        { ...fact, ...nextState(fact, result, day) });
      run.done.push({ id: fact.id, name: titleOf(fact), result });
    }
    advance();
  } catch (e) {
    const box = root.querySelector('#failed');
    if (box) box.textContent = `Not saved. The device reported: ${e?.message ?? e}`;
  } finally { saving = false; }
}

export function initTest(navigate) {
  go = navigate;
  onChange(() => { if (!run) drawStart(); });
}

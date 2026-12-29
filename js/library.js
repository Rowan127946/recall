// The Library: the list of facts, and one open fact.
import { h, dot, richText, importNotes, confirmBox } from './dom.js';
import { TYPES, LEVELS, RESULTS, titleOf } from './facts.js';
import { SORTS, selectRows, countResults } from './stats.js';
import { store, rows, answersOf, deleteFact, onChange } from './store.js';
import { showDay, toDay } from './dates.js';

const root = document.getElementById('library');
const view = { search: '', topic: null, type: null, sort: 'Newest' };
let selected = null, go = () => {};

const tools = { topic: h('details'), type: h('details'), sort: h('details') };
let shown = []; // the facts in the list now, in order
const testButton = h('button', { class: 'btn main', id: 'testlist', onclick: () => go('testlist', shown) }, 'Test me on this list');
const body = h('tbody'), count = h('span', { id: 'count' }), none = h('div', { class: 'none' });
const head = ['Fact', 'Added', 'Asked', 'Right', 'Partly', 'Wrong', '% right', 'Due'];
const table = h('table', {}, h('thead', {}, h('tr', {}, head.map((t, i) => h('th', { class: i > 0 && i < 6 ? 'w' : '' }, t)))), body);
const item = h('article', { id: 'item' });
root.append(
  h('div', { id: 'list' },
    h('div', { class: 'tools' }, h('input', { id: 'find', type: 'search', placeholder: 'Search', 'aria-label': 'Search', autocomplete: 'off', oninput: e => { view.search = e.target.value; drawList(); } }), Object.values(tools)),
    h('div', { class: 'rows' }, table, none),
    h('div', { class: 'foot' }, count, testButton)),
  item);

// Tapping outside a menu closes it.
document.addEventListener('click', e => { for (const d of Object.values(tools)) if (!d.contains(e.target)) d.open = false; });

function menu(key, label, options) {
  tools[key].replaceChildren(h('summary', {}, h('span', {}, label)), h('div', { class: 'menu' }, options.map(([value, name, type]) =>
    h('button', { 'aria-pressed': String(view[key] === value), onclick: () => { view[key] = value; tools[key].open = false; drawMenus(); drawList(); } }, type && dot(type), name))));
}
function drawMenus() {
  const topics = [...new Set(store.facts.map(f => f.topic))].sort((a, b) => a.localeCompare(b));
  if (view.topic !== null && !topics.includes(view.topic)) view.topic = null;
  menu('topic', view.topic === null ? 'All topics' : view.topic || 'No topic', [[null, 'All topics'], ...topics.map(t => [t, t || 'No topic'])]);
  menu('type', view.type ? TYPES[view.type] : 'All types', [[null, 'All types'], ...Object.entries(TYPES).map(([k, n]) => [k, n, k])]);
  menu('sort', view.sort, Object.keys(SORTS).map(s => [s, s]));
}

const kindOf = f => TYPES[f.type] + (f.topic ? ', ' + f.topic : '');
const dueText = f => f.due <= toDay() ? 'Today' : showDay(f.due);

function drawList() {
  const list = selectRows(rows(), view);
  shown = list.map(r => r.fact.id);
  testButton.hidden = !list.length;
  body.replaceChildren(...list.map(({ fact: f, count: c }) => h('tr', { 'aria-selected': String(f.id === selected), onclick: () => openFact(f.id) },
    h('td', {}, h('button', {}, dot(f.type), h('b', {}, richText(titleOf(f))), h('small', {}, kindOf(f)),
      h('small', { class: 'cnt' }, `Added ${showDay(f.added)}. Asked\u00a0${c.asked}: ${c.right}\u00a0right, ${c.partly}\u00a0partly, ${c.wrong}\u00a0wrong`))),
    [showDay(f.added), c.asked, c.right, c.partly, c.wrong].map(v => h('td', { class: 'w' }, String(v))),
    h('td', {}, c.percent === null ? '–' : String(c.percent)),
    h('td', {}, dueText(f)))));
  table.hidden = !list.length;
  none.hidden = !!list.length;
  none.replaceChildren(store.facts.length ? 'No facts match.' : h('button', { class: 'btn main', onclick: () => go('add') }, 'Add your first fact'));
  count.textContent = list.length + (list.length === 1 ? ' fact' : ' facts') + (list.length < store.facts.length ? ` of ${store.facts.length}` : '');
}

export function questionLine(q) {
  const extra = q.kind === 'choice' ? ['Right option: ', richText(q.right), '. Wrong options: ', q.wrong.map((w, i) => [i ? '; ' : '', richText(w)])] : q.kind === 'number' ? [`${q.value} ${q.unit}, within ${q.tolerance}%`] : q.answer ? [richText(q.answer)] : [];
  return h('li', {}, richText(q.text), h('small', {}, LEVELS[q.level], extra.length ? '. ' : '', extra));
}

function drawItem() {
  const f = store.facts.find(x => x.id === selected);
  if (!f) { selected = null; root.classList.remove('open'); item.replaceChildren(); return; }
  const past = answersOf(f.id), c = countResults(past);
  item.replaceChildren(
    h('button', { id: 'back', class: 'btn', style: 'margin-bottom:18px', onclick: () => root.classList.remove('open') }, 'Back to list'),
    h('h1', {}, richText(titleOf(f))),
    h('div', { class: 'meta' }, dot(f.type), h('span', {}, kindOf(f) + (f.source ? `. Source: ${f.source}` : ''))),
    richText(f.answer, 'div', { class: 'ans serif' }),
    importNotes(f),
    h('div', { class: 'stat' }, [['Asked', c.asked], ['Right', c.right], ['Partly', c.partly], ['Wrong', c.wrong], ['% right', c.percent ?? '–']].map(([n, v]) => h('div', {}, h('strong', {}, String(v)), n))),
    f.keyPoints.length ? h('h2', { class: 'sec' }, 'Key points') : '',
    f.keyPoints.length ? h('ul', { class: 'serif' }, f.keyPoints.map(k => h('li', {}, richText(k)))) : '',
    h('h2', { class: 'sec' }, 'Questions'),
    h('ul', { class: 'serif' }, f.questions.map(questionLine)),
    h('h2', { class: 'sec' }, 'Past answers'),
    h('ul', {}, past.length ? past.map(a => h('li', {}, h('span', {}, `${showDay(a.day)}. ${RESULTS[a.result]}`), h('small', {}, richText(a.question)), a.typed && h('small', {}, `You wrote: ${a.typed}`))) : h('li', {}, 'Not asked yet')),
    h('p', {}, `Added ${showDay(f.added)}. Next due ${f.due <= toDay() ? 'today' : showDay(f.due)}.`),
    h('div', { class: 'go' },
      h('button', { class: 'btn', id: 'edit', onclick: () => go('edit', f) }, 'Edit'),
      h('button', { class: 'btn', id: 'delete', onclick: async () => {
        if (await confirmBox(`Delete “${titleOf(f)}” and its past answers? This cannot be undone.`, 'Delete')) await deleteFact(f.id);
      } }, 'Delete')));
}

export function openFact(id) {
  selected = id;
  root.classList.add('open');
  drawList();
  drawItem();
  item.scrollTop = 0;
}
export function initLibrary(navigate) {
  go = navigate;
  onChange(() => { drawMenus(); drawList(); drawItem(); });
}

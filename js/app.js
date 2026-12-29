// Starts the app: moves between screens, day and night, the backup reminder, the keyboard.
import { h } from './dom.js';
import { store, load, onChange, dueCount } from './store.js';
import { initLibrary, openFact } from './library.js';
import { initTest, testList } from './test.js';
import { startAdd, startEdit } from './add.js';
import './settings.js';
import { backupIsDue } from './backup.js';
import { toDay } from './dates.js';

const $ = id => document.getElementById(id);
const page = document.documentElement;
const SCREENS = ['add', 'test', 'library', 'settings'];

// --- Screens. The address ends in #library and so on, so the back gesture works.
function show() {
  const now = SCREENS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'library';
  for (const s of SCREENS) $(s).hidden = s !== now;
  for (const b of document.querySelectorAll('[data-go]')) b.toggleAttribute('aria-current', b.dataset.go === now);
  if (now === 'add') startAdd();
}
// extra is a fact, a fact id or a list of ids, depending on the screen
async function go(screen, extra) {
  if (screen === 'edit') {
    if (!await startEdit(extra, id => { openFact(id); go('library'); })) return;
    screen = 'add';
  }
  if (screen === 'testlist') {
    if (!await testList(extra)) return;
    screen = 'test';
  }
  if (screen === 'open') { openFact(extra); screen = 'library'; }
  location.hash = screen;
  show();
}
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => go(b.dataset.go);
addEventListener('hashchange', show);

// --- Day and night
function paintNight() {
  const night = page.classList.contains('night');
  $('night').textContent = night ? 'Day' : 'Night';
  document.querySelector('meta[name=theme-color]').content = night ? '#000000' : '#ffffff';
}
$('night').onclick = () => {
  const night = page.classList.toggle('night');
  try { localStorage.setItem('night', night ? '1' : '0'); } catch {}
  paintNight();
};
paintNight();

// --- Due count and weekly backup reminder
function paintTop() {
  $('due').textContent = `Due today: ${dueCount()}`;
  let later = '';
  try { later = localStorage.getItem('remindAfter') ?? ''; } catch {}
  $('notice').hidden = !backupIsDue(store.facts, store.lastBackup) || later === toDay();
  $('notice').replaceChildren(h('span', {}, store.lastBackup ? 'Your last backup is over a week old.' : 'You have no backup yet.'),
    h('button', { onclick: () => go('settings') }, 'Back up'),
    h('button', { onclick: () => { try { localStorage.setItem('remindAfter', toDay()); } catch {} $('notice').hidden = true; } }, 'Tomorrow'));
}
onChange(paintTop);

// --- Keep everything above the on-screen keyboard
const vv = window.visualViewport;
vv?.addEventListener('resize', () => {
  if (vv.scale > 1.01) return; // the user is zooming, not typing
  page.style.setProperty('--vh', vv.height + 'px');
  page.classList.toggle('short', vv.height <= 520);
  scrollTo(0, 0);
  const el = document.activeElement;
  if (el?.matches('input,textarea')) el.scrollIntoView({ block: 'nearest' });
});

// --- Start. Coming back to the app on a new day must refresh what is due.
initLibrary(go);
initTest(go);
let day = toDay();
document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== toDay()) { day = toDay(); load(); } });
try {
  await load();
  show();
} catch (e) {
  $('notice').hidden = false;
  $('notice').textContent = `Recall cannot open its storage on this device: ${e?.message ?? e}. Private browsing can cause this.`;
}

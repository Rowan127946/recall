// The Settings screen: test length, new facts a day, backup and restore.
import { h, confirmBox } from './dom.js';
import { makeBackup, readBackup } from './backup.js';
import * as db from './db.js';
import { store, onChange, markBackedUp, replaceAll, saveSettings } from './store.js';
import { offline, onOffline, isInstalled } from './offline.js';
import { showDay, toDay } from './dates.js';

const root = document.getElementById('settings');
let message = '';
const say = t => { message = t; draw(); };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export async function saveBackup() {
  const [facts, answers] = await Promise.all([db.allFacts(), db.allAnswers()]);
  const file = new File([makeBackup(facts, answers, store.settings)], `recall-backup-${toDay()}.json`, { type: 'application/json' });
  // On an iPad or iPhone, the share sheet lets you choose where the file goes.
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) {
      if (e.name === 'AbortError') return say('Backup cancelled.');
      download(file);
    }
  } else download(file);
  await markBackedUp();
  say(`Backup made with ${plural(facts.length, 'fact')}: ${file.name}. Keep a copy somewhere other than this device.`);
}
function download(file) {
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function restore(file) {
  const { data, problem } = readBackup(await file.text());
  if (problem) return say(`${problem} Nothing was changed.`);
  const made = data.savedAt && !isNaN(new Date(data.savedAt)) ? ` from ${showDay(toDay(new Date(data.savedAt)))}` : '';
  const ok = await confirmBox(`This backup${made} has ${plural(data.facts.length, 'fact')}. It will replace the ${plural(store.facts.length, 'fact')} on this device.`, 'Replace');
  if (!ok) return;
  await replaceAll(data);
  if (made) await markBackedUp(new Date(data.savedAt).getTime()); // that file is your latest backup
  say(`Restored ${plural(data.facts.length, 'fact')}.`);
}
const report = work => work.catch(e => say(`That did not work. The device reported: ${e?.message ?? e}`));

// Saves as soon as you leave the box. A number out of range goes back to what it was.
function numberField(key, label, low, high) {
  const step = by => report(saveSettings({ ...store.settings, [key]: Math.min(high, Math.max(low, store.settings[key] + by)) }));
  return h('div', { class: 'field' }, h('span', {}, h('label', { for: key }, label)), h('div', { class: 'step' },
    h('button', { 'aria-label': `Less: ${label}`, onclick: () => step(-1) }, '−'),
    h('input', { id: key, inputmode: 'numeric', autocomplete: 'off', value: store.settings[key], onchange: e => {
      const n = /^\d+$/.test(e.target.value.trim()) ? Number(e.target.value) : NaN;
      if (n >= low && n <= high) report(saveSettings({ ...store.settings, [key]: n })); else e.target.value = store.settings[key];
    } }),
    h('button', { 'aria-label': `More: ${label}`, onclick: () => step(1) }, '+')));
}

function installHelp() {
  if (isInstalled()) return h('p', {}, 'Installed on this device.');
  if (offline.install) return h('div', { class: 'go' }, h('button', { class: 'btn', id: 'install', onclick: offline.install }, 'Install'));
  const apple = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  return h('p', { class: 'hint' }, apple
    ? 'To install: make a backup first. Then in Safari, tap Share and choose Add to Home Screen. The installed app starts empty, so open it and restore the backup there.'
    : 'To install: open the browser menu and choose Install app or Add to Home screen.');
}

function draw() {
  const input = h('input', { type: 'file', id: 'file', accept: '.json,application/json', hidden: true, onchange: e => { const f = e.target.files[0]; if (f) report(restore(f)); e.target.value = ''; } });
  root.replaceChildren(h('h1', {}, 'Tests'),
    numberField('minutes', 'Minutes in a test', 1, 180), numberField('newPerDay', 'New facts a day, at most', 0, 500),
    h('h1', { style: 'margin-top:36px' }, 'Backup'),
    h('p', { class: 'hint' }, 'Your facts are stored only on this device. A backup file holds all facts and past answers. Restoring one replaces everything here, so you can also use it to move to another device.'),
    h('p', {}, `Last backup: ${store.lastBackup ? showDay(toDay(new Date(store.lastBackup))) : 'never'}`),
    h('div', { class: 'go' },
      h('button', { class: 'btn main', id: 'backup', disabled: !store.facts.length, onclick: () => report(saveBackup()) }, 'Back up now'),
      h('button', { class: 'btn', id: 'restore', onclick: () => input.click() }, 'Restore a backup'), input),
    h('p', { role: 'status', id: 'message' }, message),
    h('h1', { style: 'margin-top:36px' }, 'This app'),
    h('p', { id: 'offline' }, offline.state),
    installHelp());
}
onChange(draw);
onOffline(draw);

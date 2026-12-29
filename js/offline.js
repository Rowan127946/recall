// Offline use, updates and installing.
import { h } from './dom.js';

export const offline = { state: 'Getting ready for offline use…', install: null };
const listeners = [];
export const onOffline = f => listeners.push(f);
const set = change => { Object.assign(offline, change); listeners.forEach(f => f()); };

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// Android and laptops with Chrome or Edge can show an install button. iPads cannot.
addEventListener('beforeinstallprompt', e => { e.preventDefault(); set({ install: async () => { set({ install: null }); await e.prompt(); } }); });

export async function startOffline() {
  if (!('serviceWorker' in navigator)) return set({ state: 'This browser cannot store the app for offline use.' });
  try {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const watch = worker => {
      const look = () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
        if (worker.state === 'activated') set({ state: 'Ready for offline use.' });
        if (worker.state === 'redundant' && !reg.active) set({ state: 'Could not store the app for offline use. Reload the page to try again.' });
      };
      worker.addEventListener('statechange', look);
      look();
    };
    for (const w of [reg.active, reg.installing, reg.waiting]) if (w) watch(w);
    reg.addEventListener('updatefound', () => reg.installing && watch(reg.installing));
    // An installed app can stay open for days, so look for updates when you come back to it.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch { set({ state: 'Could not store the app for offline use. Reload the page to try again.' }); }
}

function offerUpdate(worker) {
  const bar = document.getElementById('update');
  bar.hidden = false;
  bar.replaceChildren(h('span', {}, 'A new version of Recall is ready.'), h('button', { onclick: () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    worker.postMessage('update');
  } }, 'Update'));
}

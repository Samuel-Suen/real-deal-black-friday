// Router, search and filters for the deal finder. Everything runs in the browser from
// the data in data.js: no network request is made by this page.

import { deals } from './data.js';
import { card, list, deal, missing, percentOff } from './views.js';

const app = document.getElementById('app');

function state() {
  return { q: '', category: 'All', store: 'All stores', minoff: 0, verdict: 'all', sort: 'off' };
}
let s = state();

function stats() {
  const stores = new Set(deals.map((d) => d.store)).size;
  const lows = deals.filter((d) => d.verdict === 'new-low').length;
  // Total saving counts the euro deals only; the six dollar deals are listed separately.
  const saving = deals.filter((d) => d.currency === 'EUR').reduce((t, d) => t + (d.was - d.price), 0);
  return { count: deals.length, stores, lows, saving: `€${saving.toLocaleString('en-US', { maximumFractionDigits: 0 })}+` };
}

function filtered() {
  const q = s.q.trim().toLowerCase();
  let out = deals.filter((d) =>
    (s.category === 'All' || d.category === s.category) &&
    (s.store === 'All stores' || d.store === s.store) &&
    percentOff(d) >= s.minoff &&
    (s.verdict === 'all' || d.verdict === s.verdict) &&
    (q === '' || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)));
  if (s.sort === 'off') out = [...out].sort((a, b) => percentOff(b) - percentOff(a));
  if (s.sort === 'save') out = [...out].sort((a, b) => (b.was - b.price) - (a.was - a.price));
  if (s.sort === 'price') out = [...out].sort((a, b) => a.price - b.price);
  return out;
}

function renderGrid() {
  const shown = filtered();
  const grid = document.getElementById('grid');
  const count = document.getElementById('count');
  if (!grid) return;
  grid.innerHTML = shown.length ? shown.map(card).join('') : '<p class="empty">No deal matches. Loosen a filter or clear the search.</p>';
  count.textContent = `Showing ${shown.length} of ${deals.length} deals`;
}

function renderList() {
  app.innerHTML = list(deals, s, stats());
  const q = document.getElementById('q');
  q.addEventListener('input', () => { s.q = q.value; renderGrid(); });
  document.getElementById('store').addEventListener('change', (e) => { s.store = e.target.value; renderGrid(); });
  document.getElementById('minoff').addEventListener('change', (e) => { s.minoff = Number(e.target.value); renderGrid(); });
  document.getElementById('verdict').addEventListener('change', (e) => { s.verdict = e.target.value; renderGrid(); });
  document.getElementById('sort').addEventListener('change', (e) => { s.sort = e.target.value; renderGrid(); });
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      s.category = chip.dataset.cat;
      document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === chip));
      renderGrid();
    });
  });
  renderGrid();
}

function render() {
  const hash = location.hash || '#/';
  const m = hash.match(/^#\/deal\/(.+)$/);
  if (m) {
    const d = deals.find((x) => x.id === decodeURIComponent(m[1]));
    if (!d) { app.innerHTML = missing(); return; }
    const related = deals.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3);
    app.innerHTML = deal(d, related);
    window.scrollTo(0, 0);
    return;
  }
  // A filtered list can be linked directly, e.g. #/?cat=Audio&verdict=new-low
  const qm = hash.match(/^#\/\?(.*)$/);
  if (qm) {
    const params = new URLSearchParams(qm[1]);
    const cat = params.get('cat');
    if (cat && deals.some((d) => d.category === cat)) s.category = cat;
    const verdict = params.get('verdict');
    if (verdict && ['new-low', 'strong', 'routine'].includes(verdict)) s.verdict = verdict;
  }
  renderList();
}

window.addEventListener('hashchange', render);
render();

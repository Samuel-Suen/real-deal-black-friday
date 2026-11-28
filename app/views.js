// HTML for each page, built from the deal data. Every value is escaped before it goes
// into the page. No network loads: everything the page shows comes from data.js.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function money(d) {
  const n = d.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return d.currency === 'EUR' ? `€${n}` : `$${n}`;
}

export function wasMoney(d) {
  const n = d.was.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return d.currency === 'EUR' ? `€${n}` : `$${n}`;
}

export function percentOff(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

export function saving(d) {
  const n = (d.was - d.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return d.currency === 'EUR' ? `€${n}` : `$${n}`;
}

export function day(iso) {
  return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
}

const VERDICT = {
  'new-low': { label: 'New low', cls: 'v-low', note: 'Lowest price measured in weeks' },
  strong: { label: 'Strong price', cls: 'v-strong', note: 'A big drop on the usual price' },
  routine: { label: 'Routine sale', cls: 'v-routine', note: 'A modest cut, nothing special' },
};

export function verdictPill(d) {
  const v = VERDICT[d.verdict];
  return `<span class="pill ${v.cls}" title="${escape(v.note)}">${v.label}</span>`;
}

const CAT_COLOR = {
  Audio: 'c-audio', TVs: 'c-tv', Laptops: 'c-laptop', Gaming: 'c-gaming',
  'Smart home': 'c-smart', Home: 'c-home', Kitchen: 'c-kitchen', Beauty: 'c-beauty',
  Wearables: 'c-wear', Phones: 'c-phone', Sport: 'c-sport', Electronics: 'c-elec',
};

export function initials(title) {
  const words = title.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean);
  return (words[0]?.[0] ?? '?') + (words[1]?.[0] ?? words[0]?.[1] ?? '');
}

export function card(d) {
  return `<article class="card">
  <a class="tile ${CAT_COLOR[d.category] || 'c-elec'}" href="#/deal/${encodeURIComponent(d.id)}" aria-label="${escape(d.title)}">
    <span class="tile-off">−${percentOff(d)}%</span>
    <span class="tile-init">${escape(initials(d.title))}</span>
    <span class="tile-cat">${escape(d.category)}</span>
  </a>
  <div class="card-body">
    <div class="card-top">${verdictPill(d)}<span class="store">${escape(d.store)}</span></div>
    <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
    <p class="price"><strong>${money(d)}</strong> <s>${wasMoney(d)}</s></p>
    <p class="save">Save ${saving(d)} · ${percentOff(d)}% off</p>
    <p class="checked">Checked ${day(d.checked)}</p>
    <a class="go" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a>
  </div>
</article>`;
}

export function list(deals, state, stats) {
  const cats = ['All', ...new Set(deals.map((d) => d.category))].sort();
  const stores = ['All stores', ...new Set(deals.map((d) => d.store))].sort();
  const catChips = cats.map((c) =>
    `<button type="button" class="chip${state.category === c ? ' on' : ''}" data-cat="${escape(c)}">${escape(c)}</button>`).join('');
  const storeOpts = stores.map((s) =>
    `<option value="${escape(s)}"${state.store === s ? ' selected' : ''}>${escape(s)}</option>`).join('');
  return `<section class="hero">
  <p class="kicker">Black Friday · Cyber Monday · 28 Nov 2026</p>
  <h1>Real deals, checked today.</h1>
  <p class="sub">Every price on this page was read at the store, or in a deals source that names
  the store, on 28 November 2026. Each deal carries a verdict: is it really a deal?</p>
  <dl class="stats">
    <div><dt>Deals checked</dt><dd>${stats.count}</dd></div>
    <div><dt>Stores</dt><dd>${stats.stores}</dd></div>
    <div><dt>New lows</dt><dd>${stats.lows}</dd></div>
    <div><dt>Total saving</dt><dd>${stats.saving}</dd></div>
  </dl>
</section>
<section class="controls">
  <label class="search">Search <input type="search" id="q" placeholder="Headphones, Dyson, TV…" value="${escape(state.q)}"></label>
  <label>Store <select id="store">${storeOpts}</select></label>
  <label>Min. discount <select id="minoff">
    ${[0, 20, 30, 40, 50].map((n) => `<option value="${n}"${state.minoff === n ? ' selected' : ''}>${n === 0 ? 'Any' : n + '% or more'}</option>`).join('')}
  </select></label>
  <label>Verdict <select id="verdict">
    <option value="all"${state.verdict === 'all' ? ' selected' : ''}>Any verdict</option>
    <option value="new-low"${state.verdict === 'new-low' ? ' selected' : ''}>New lows only</option>
    <option value="strong"${state.verdict === 'strong' ? ' selected' : ''}>Strong prices only</option>
    <option value="routine"${state.verdict === 'routine' ? ' selected' : ''}>Routine sales only</option>
  </select></label>
  <label>Sort <select id="sort">
    <option value="off"${state.sort === 'off' ? ' selected' : ''}>Biggest discount</option>
    <option value="save"${state.sort === 'save' ? ' selected' : ''}>Biggest saving</option>
    <option value="price"${state.sort === 'price' ? ' selected' : ''}>Lowest price</option>
  </select></label>
</section>
<nav class="chips" aria-label="Categories">${catChips}</nav>
<p class="count" id="count"></p>
<div class="grid" id="grid"></div>
<section class="method">
  <h2>How a deal earns its verdict</h2>
  <ul>
    <li><span class="pill v-low">New low</span> — the lowest price measured in weeks: the price history backs it, not the shop's own strike-through.</li>
    <li><span class="pill v-strong">Strong price</span> — a big drop (usually 30% or more) on the shop's usual or list price.</li>
    <li><span class="pill v-routine">Routine sale</span> — a modest cut. Worth knowing before you buy, not worth rushing for.</li>
  </ul>
  <p>Prices were read on 28 November 2026 and can change; the store's page is the final word.
  Deals in euros are from Dutch shops (Coolblue, MediaMarkt, Bol.com, Belsimpel); dollar deals are from Amazon US.</p>
</section>`;
}

export function deal(d, related) {
  const v = VERDICT[d.verdict];
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="detail-tile ${CAT_COLOR[d.category] || 'c-elec'}">
    <span class="tile-off big">−${percentOff(d)}%</span>
    <span class="tile-init big">${escape(initials(d.title))}</span>
    <span class="tile-cat">${escape(d.category)}</span>
  </div>
  <div class="detail-body">
    <div class="card-top">${verdictPill(d)}<span class="store">${escape(d.store)}</span></div>
    <h1>${escape(d.title)}</h1>
    <p class="price big"><strong>${money(d)}</strong> <s>${wasMoney(d)}</s></p>
    <p class="save">You save ${saving(d)} — ${percentOff(d)}% off the usual price.</p>
    <div class="evidence"><h2>Is it really a deal?</h2><p><strong>${v.label}.</strong> ${escape(d.evidence)}</p></div>
    <dl class="facts">
      <div><dt>Store</dt><dd>${escape(d.store)}</dd></div>
      <div><dt>Category</dt><dd>${escape(d.category)}</dd></div>
      <div><dt>Price checked</dt><dd>${day(d.checked)}</dd></div>
      <div><dt>Read in</dt><dd>${escape(d.source)}</dd></div>
    </dl>
    <a class="go big" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a>
    <p class="fine">Opens the store in a new tab. Prices can change after the check; the store's page is final.</p>
  </div>
</article>
${related.length ? `<section class="related"><h2>More in ${escape(d.category)}</h2><div class="grid">${related.map(card).join('')}</div></section>` : ''}`;
}

export function missing() {
  return `<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}

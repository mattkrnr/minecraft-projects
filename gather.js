// A gathering list for a game: pick who is playing and how long, and it adds up what to collect.
// A tab's `gather` block holds the data. Nothing here knows which game it is.
//   items: [{ id, name, trip, how, stack? }]
//   who:   [{ name, color, makes: [{ name, per, out, ult?, steps?, uses: { item: amount per craft } }] }]
//     per = how many one player uses a round (per match for an ult), out = how many one craft makes.
/** Crafts needed for each thing, and the total of each item. `sides` is how many teams have each character. */
export function gatherList(g, { sides, rounds }) {
  const need = {}, crafts = [];
  for (const c of g.who) {
    const teams = sides[c.name] ?? 2; if (!teams) continue;
    for (const m of c.makes) {
      const uses = teams * m.per * (m.ult ? g.ults(rounds) : rounds), n = Math.ceil(uses / m.out);
      crafts.push({ who: c, make: m, uses, n });
      for (const [id, amount] of Object.entries(m.uses)) need[id] = (need[id] || 0) + n * amount;
    }
  }
  return { crafts, items: g.items.filter(i => need[i.id] > 1e-9).map(i => ({ ...i, need: Math.ceil(need[i.id] - 1e-9) })) };
}
/** Ults a player can afford by the last round, but always at least one so it can be tried. */
export const ultCount = ({ cost, perRound }) => (rounds) => Math.max(1, Math.floor((rounds - 1) * perRound / cost));
export function renderGather(el, data, { saved, onSave, esc, fmt, stacks }) {
  const g = { ...data, ults: ultCount(data.ult) };
  const s = { rounds: data.rounds[0].n, sides: {}, got: {}, ...saved };
  const sideOf = (c) => s.sides[c.name] ?? 2, done = (i) => (s.got[i.id] || 0) >= i.need;
  const draw = () => {
    const { crafts, items } = gatherList(g, s), players = g.who.reduce((a, c) => a + sideOf(c), 0);
    const trips = [...new Set(g.items.map(i => i.trip))].map(t => [t, items.filter(i => i.trip === t)]).filter(t => t[1].length);
    const left = items.filter(i => !done(i)).length;
    const seg = (attr, opts, on, label) => `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button ${attr} data-v="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${esc(l)}</button>`).join('')}</div>`;
    el.innerHTML = `
      <div class="row" style="margin-bottom:10px"><span class="small muted" style="width:70px">Length</span>${seg('data-rounds', g.rounds.map(r => [r.n, r.name]), s.rounds, 'Length')}</div>
      ${g.who.map((c, i) => `<div class="row" style="margin-bottom:6px"><b style="width:70px;border-left:3px solid ${esc(c.color)};padding-left:7px">${esc(c.name)}</b>${seg(`data-who="${i}"`, [[0, 'Nobody'], [1, '1 team'], [2, 'Both']], sideOf(c), c.name)}</div>`).join('')}
      <p class="small muted">${players} character${players === 1 ? '' : 's'} stocked. ${esc(g.note)}</p>
      ${items.length ? `<div class="progress"><i style="width:${((1 - left / items.length) * 100).toFixed(1)}%"></i></div>
      <div class="small muted" style="margin:4px 0 0">${items.length - left} of ${items.length} gathered (saved on this device)</div>` : '<p>Pick at least one character.</p>'}
      ${trips.map(([t, list]) => `<h2>${esc(t)}</h2><table><tbody>${list.map(i => `<tr class="${done(i) ? 'got' : ''}"><td style="width:30px"><input type="checkbox" data-item="${esc(i.id)}" aria-label="${esc(i.name)}" ${done(i) ? 'checked' : ''}></td>
        <td><b>${esc(i.name)}</b><div class="small muted">${esc(i.how)}</div></td><td class="num"><b>${fmt(i.need)}</b>${i.need > (i.stack || 64) ? `<div class="small muted">${stacks(i.need, i.stack || 64)}</div>` : ''}</td></tr>`).join('')}</tbody></table>`).join('')}
      ${crafts.length ? `<h2>What to make</h2><table><tbody>${crafts.map(c => `<tr><td style="border-left:3px solid ${esc(c.who.color)};padding-left:8px"><b>${esc(c.make.name)}</b><div class="small muted">${esc(c.make.steps)}</div></td>
        <td class="num"><b>${c.n} ×</b><div class="small muted">makes ${fmt(c.n * c.make.out)}</div></td></tr>`).join('')}</tbody></table>` : ''}`;
    const change = (sel, f) => el.querySelectorAll(sel).forEach(b => b.addEventListener(b.type === 'checkbox' ? 'change' : 'click', () => {
      const at = [...el.querySelectorAll('button,input')].indexOf(b); f(b); onSave(s); draw(); el.querySelectorAll('button,input')[at]?.focus({ preventScroll: true });
    }));
    change('[data-rounds]', b => { s.rounds = +b.dataset.v; });
    change('[data-who]', b => { s.sides = { ...s.sides, [g.who[b.dataset.who].name]: +b.dataset.v }; });
    // Checking an item off remembers the amount, so it comes back if a bigger game needs more.
    change('[data-item]', b => { s.got = { ...s.got }; if (b.checked) s.got[b.dataset.item] = items.find(i => i.id === b.dataset.item).need; else delete s.got[b.dataset.item]; });
  };
  draw();
}

/** A plain checklist: groups of things to tick off, with an amount each if there is one. It can offer sizes, like a small and a full set.
 *  `variants: [{ name, groups }]` in place of `groups` offers several lists that share their checks, so a bigger one shows only what's still missing.
 *   { sizes?: [name], groups: [{ name, note?, items: [{ id, name, how, need?: number | [one per size], stack?, copy?, label? }] }] } */
export function renderTally(el, data, { saved, onSave, onCopy, esc, fmt, stacks }) {
  const s = { size: 0, variant: 0, got: {}, ...saved }, groups = () => (data.variants ? (data.variants[s.variant] || data.variants[0]).groups : data.groups), needOf = (i) => (Array.isArray(i.need) ? i.need[s.size] : i.need), done = (i) => (i.need == null ? !!s.got[i.id] : (s.got[i.id] || 0) >= needOf(i));
  const short = (i) => needOf(i) - (s.got[i.id] || 0), amount = (i) => `${fmt(short(i))}${short(i) > (i.stack || 64) ? ` (${stacks(short(i), i.stack || 64)})` : ''}`;
  const draw = () => {
    const all = groups().flatMap(g => g.items), n = all.filter(done).length, counted = all.some(i => i.need != null);
    el.innerHTML = `
      ${data.variants ? `<div class="seg" role="group" aria-label="Build" style="margin-bottom:10px;flex-wrap:wrap">${data.variants.map((v, k) => `<button data-variant="${k}" class="${k === s.variant ? 'on' : ''}" aria-pressed="${k === s.variant}">${esc(v.name)}</button>`).join('')}</div><br>` : ''}
      ${data.sizes ? `<div class="seg" role="group" aria-label="Size" style="margin-bottom:10px">${data.sizes.map((x, k) => `<button data-size="${k}" class="${k === s.size ? 'on' : ''}" aria-pressed="${k === s.size}">${esc(x)}</button>`).join('')}</div>` : ''}
      <div class="progress"><i style="width:${(n / all.length * 100).toFixed(1)}%"></i></div>
      <div class="row small muted" style="margin:4px 0 0"><span class="grow">${n} of ${all.length} ${counted ? 'gathered' : 'done'} (saved on this device)</span>${counted ? '<button class="btn ghost sm" data-list>Copy list</button>' : ''}<button class="btn ghost sm" data-clear>Clear checks</button></div>
      ${groups().map(g => `<h3 style="margin:18px 0 4px">${esc(g.name)}</h3>${g.note ? `<p class="small muted" style="margin:0 0 6px">${esc(g.note)}</p>` : ''}<table><tbody>${g.items.map(i => `<tr class="${done(i) ? 'got' : ''}"><td style="width:30px"><input type="checkbox" data-tick="${esc(i.id)}" aria-label="${esc(i.name)}" ${done(i) ? 'checked' : ''}></td>
        <td><b>${esc(i.name)}</b>${i.how ? `<div class="small muted">${esc(i.how)}</div>` : ''}${(i.copy || []).map(c => `<button class="cmd" data-text="${esc(c)}" aria-label="Copy: ${esc(c)}">${esc(c)}</button>`).join('')}</td>${counted ? `<td class="num"><b>${fmt(needOf(i))}</b>${needOf(i) > (i.stack || 64) ? `<div class="small muted">${stacks(needOf(i), i.stack || 64)}</div>` : ''}${s.got[i.id] && !done(i) ? `<div class="small" style="color:var(--accent)">${fmt(short(i))} more</div>` : ''}</td>` : ''}</tr>`).join('')}</tbody></table>`).join('')}`;
    const on = (sel, ev, f) => el.querySelectorAll(sel).forEach(b => b.addEventListener(ev, () => { const at = [...el.querySelectorAll('button,input')].indexOf(b); f(b); onSave(s); draw(); el.querySelectorAll('button,input')[at]?.focus({ preventScroll: true }); }));
    on('[data-variant]', 'click', b => { s.variant = +b.dataset.variant; }); on('[data-size]', 'click', b => { s.size = +b.dataset.size; }); on('[data-clear]', 'click', () => { s.got = {}; });
    on('[data-tick]', 'change', b => { s.got = { ...s.got }; const i = all.find(x => x.id === b.dataset.tick); if (b.checked) s.got[i.id] = i.need == null ? 1 : needOf(i); else delete s.got[i.id]; });
    el.querySelectorAll('[data-text]').forEach(b => b.addEventListener('click', () => onCopy(b.dataset.text)));
    el.querySelector('[data-list]')?.addEventListener('click', () => onCopy(all.filter(i => !done(i)).map(i => `${i.name}: ${amount(i)}`).join('\n')));
  };
  draw();
}

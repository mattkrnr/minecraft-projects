import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { Model } from './model.js';
import { Viewer } from './viewer.js';
import { blockInfo, baseId, searchableIds, prettyName } from './blocks.js';
import { readLitematic, writeLitematic } from './litematic.js';
import { hasGuide, loadGuide, unpackGuide, atLevel, splitPhases, upToPhase, onlyPhase, previewModel, layerMaterials, LITEMATICA_SETUP } from './guide.js';
import { loadPieces, loadExtras, pieceTags, extract, zip } from './pieces.js';
import { open as openVault } from './vault.js';
import { renderGather, renderTally } from './gather.js';
import { suggest, gradient, FAMILIES } from './palette.js';

const SUPABASE_URL = 'https://bkhhcsmbpnlgsnbzblov.supabase.co';
const SUPABASE_KEY = 'sb_publishable_JdJa4qMmvvrD96M3fDvbQA_WGQSvzfu';
const ADMIN_EMAIL = 'mattpkoerner@gmail.com'; // the database enforces this too
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } });

const LOCKED = 'locked';
const STATUSES = ['Planned', 'Building', 'Done'];
const COLS = 'id,name,description,status,location,link,design,palette,gathered,sort,updated_at';
const state = { projects: [], session: null, loaded: false, viewer: null, model: null, modelFor: null, dirty: false, calc: null, palMain: 'minecraft:deepslate_bricks', palFam: null };
const $app = document.getElementById('app');

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n).toLocaleString();
// The locked project has no database row, so nobody edits it on the site.
const isAdmin = () => route().id !== LOCKED && (state.session?.user?.email || '').toLowerCase() === ADMIN_EMAIL;
const sw = (state_, cls = '') => `<span class="sw ${cls}" style="background:${blockInfo(state_).color}"></span>`;
const shortName = (s) => { const b = baseId(s); const props = (String(s).match(/\[(.*)\]/) || [])[1]; return prettyName(b) + (props ? ` [${props}]` : ''); };
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2800);
}
function fail(error, what) {
  if (!error) return false;
  console.error(error); toast(`Couldn't ${what}: ${error.message || error}`); return true;
}
function modal(html, onMount) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  bg.addEventListener('click', (e) => { if (e.target === bg) bg.remove(); });
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  onMount?.(bg.querySelector('.modal'), close);
  return close;
}
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const fileName = (s) => String(s).replace(/[^\p{L}\p{N} ._-]/gu, '').trim().replace(/\s+/g, '_') || 'build';
function pickFile(accept) {
  return new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0]); i.click(); });
}
function stacksText(count, stack) {
  if (stack === 1) return `${fmt(count)}`;
  const s = Math.floor(count / stack), r = count % stack;
  return s ? `${fmt(s)} × ${stack}${r ? ` + ${r}` : ''}` : `${r}`;
}
const shulkers = (count, stack) => (count / (stack * 27));

// ---------- data ----------
async function loadProjects() {
  const { data, error } = await sb.from('mc_projects').select(COLS).order('sort').order('created_at');
  if (fail(error, 'load projects')) { $app.innerHTML = `<p class="muted">Couldn't load projects. Try refreshing.</p>`; return; }
  state.projects = data; state.loaded = true;
}
// What a project with several builds is showing: the picked build, at the picked level if it has levels.
const picked = (p) => p.builds.find(b => b.key === p.build);
function current(p) {
  const b = picked(p), key = `${b.key}@${p.level}`; if (p.cut?.key === key) return p.cut;
  return p.cut = { key, ...(b.levels ? atLevel(b, p.level) : { model: Model.fromJSON(b.model), guide: b.guide && unpackGuide(b.guide), places: b.places, extras: b.extras }) };
}
const extrasOf = async (p) => (p.builds ? current(p).extras || [] : loadExtras(p.design)); // sign text and container contents for downloads
const titleOf = (p) => (p.builds ? `${p.name} ${picked(p).name}${picked(p).levels ? ` Level ${p.level}` : ''}` : p.name);
async function loadModel(p) {
  if (state.modelFor === p.id && state.model) return state.model;
  if (p.id === LOCKED) { state.model = current(p).model; state.modelFor = p.id; state.dirty = false; return state.model; }
  const { data, error } = await sb.from('mc_projects').select('model').eq('id', p.id).single();
  if (fail(error, 'load the build')) return null;
  state.model = data.model ? Model.fromJSON(data.model) : p.design ? await generate(p.design) : new Model(16, 16, 16);
  state.modelFor = p.id; state.dirty = false;
  return state.model;
}
// Builds generated by code in designs/<name>.js (used until the build is first saved).
async function generate(design) {
  const mod = await import(`./designs/${design}.js`);
  const fn = Object.values(mod).find(f => typeof f === 'function' && /^build/.test(f.name));
  return fn();
}
// Designs can name the parts of a big site, so the 3D tab can list them and fly to each one.
async function designPlaces(design, p) {
  if (p?.builds) return current(p).places;
  if (!design) return [];
  try { return (await import(`./designs/${design}.js`)).places?.() || []; } catch { return []; }
}
async function saveProject(p, fields) {
  const { error } = await sb.from('mc_projects').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', p.id);
  if (fail(error, 'save')) return false;
  Object.assign(p, fields); return true;
}
async function saveModel(p) {
  if (!state.model) return;
  if (await saveProject(p, { model: state.model.toJSON() })) { state.dirty = false; toast('Build saved'); updateDirty(); }
}
window.addEventListener('beforeunload', (e) => { if (state.dirty && isAdmin()) { e.preventDefault(); e.returnValue = ''; } });

// ---------- auth ----------
function renderAuth() {
  const el = document.getElementById('auth');
  if (!state.session) {
    el.innerHTML = `<button class="btn ghost sm" id="signin">Sign in</button>`;
    el.querySelector('#signin').onclick = openSignIn;
  } else {
    el.innerHTML = `<span class="small muted hide-sm">${isAdmin() ? 'Editing' : 'View only'}</span> <button class="btn ghost sm" id="signout">Sign out</button>`;
    el.querySelector('#signout').onclick = () => sb.auth.signOut();
  }
}
function openSignIn() {
  modal(`
    <h3>Sign in</h3>
    <p class="muted small" style="margin:0 0 14px">Anyone can view projects. Signing in is only needed to edit.</p>
    <button class="btn" id="google" style="width:100%">Sign in with Google</button>
    <details style="margin-top:12px"><summary class="small muted" style="cursor:pointer">Use an email link instead</summary>
      <div style="margin-top:8px;display:grid;gap:8px">
        <input type="email" id="email" placeholder="you@email.com" autocomplete="email">
        <button class="btn ghost" id="send">Email me a sign-in link</button>
        <div id="codeBox" class="hidden" style="display:grid;gap:8px">
          <p class="small muted" style="margin:0">Tap the link in the email, or enter the 6-digit code here.</p>
          <div class="row"><input id="code" class="grow" inputmode="numeric" placeholder="123456" maxlength="10"><button class="btn" id="verify">Verify</button></div>
        </div>
      </div>
    </details>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-close>Cancel</button></div>`,
  (m, close) => {
    const redirect = location.origin + location.pathname;
    m.querySelector('#google').onclick = async () => {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect } });
      fail(error, 'start Google sign-in');
    };
    const email = m.querySelector('#email');
    m.querySelector('#send').onclick = async (e) => {
      const v = email.value.trim().toLowerCase(); if (!v) return;
      e.target.disabled = true; e.target.textContent = 'Sending…';
      const { error } = await sb.auth.signInWithOtp({ email: v, options: { emailRedirectTo: redirect } });
      e.target.disabled = false; e.target.textContent = 'Send again';
      if (fail(error, 'send the email')) return;
      m.querySelector('#codeBox').classList.remove('hidden'); toast('Email sent');
    };
    m.querySelector('#verify').onclick = async () => {
      const { error } = await sb.auth.verifyOtp({ email: email.value.trim().toLowerCase(), token: m.querySelector('#code').value.trim(), type: 'email' });
      if (!fail(error, 'verify the code')) close();
    };
  });
}

// ---------- routing ----------
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { page: parts[0] || 'projects', id: parts[1], tab: parts[2] || '3d' };
}
async function render() {
  renderAuth();
  const r = route();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (r.page === 'p' ? 'projects' : r.page)));
  if (state.viewer) { state.viewer.dispose(); state.viewer = null; }
  if (r.page === 'palette') return renderPalettePage();
  if (r.page === 'calc') return renderCalcPage();
  if (!state.loaded) await loadProjects();
  if (r.page === 'p' && r.id === LOCKED) return renderLocked(r.tab);
  if (r.page === 'p') {
    const p = state.projects.find(x => x.id === r.id);
    if (!p) { $app.innerHTML = `<p class="muted">Project not found. <a href="#/">Back to projects</a></p>`; return; }
    return renderProject(p, r.tab);
  }
  renderProjects();
}
let lastHash = location.hash;
window.addEventListener('hashchange', () => {
  const r = route();
  if (state.dirty && isAdmin() && state.modelFor && !(r.page === 'p' && r.id === state.modelFor)) {
    if (!confirm('You have unsaved changes to the build. Leave without saving?')) { history.replaceState(null, '', lastHash || '#/'); return; }
    state.dirty = false; state.model = null; state.modelFor = null;
  }
  lastHash = location.hash; render(); window.scrollTo(0, 0);
});

// ---------- Versions ----------
// Some designs come in versions. Each is still its own project, with its own build and progress, but it's
// listed in the main project's Versions tab instead of on the Projects page.
const VERSION_OF = (d) => (/^suburban-(v\d+|interior)$/.test(d || '') ? 'suburban' : d === 'party-island' ? 'party-mini' : null);
const SAME_AS = { 'suburban-interior': 'suburban-v5' }; // identical build, so it isn't listed twice
const mainOf = (p) => { const d = VERSION_OF(p.design); return (d && state.projects.find(x => x.design === d)) || null; };
const versionsOf = (p) => state.projects.filter(x => mainOf(x) === p && !state.projects.some(y => y.design === SAME_AS[x.design]))
  .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
const versionName = (p, main) => (p.name.startsWith(main.name) ? p.name.slice(main.name.length).replace(/^[\s:]+/, '') : '') || p.name;
function renderVersions(p) {
  const main = mainOf(p) || p, list = versionsOf(main);
  const card = (x, title, text) => `<a class="card ${x === p ? 'cur' : ''}" href="#/p/${x.id}">
    <div class="row"><b class="grow" style="font-size:17px">${esc(title)}</b>${x === p ? '<span class="small muted">Viewing</span>' : ''}<span class="pill ${x.status}">${x.status}</span></div>
    <p class="small muted" style="margin:6px 0 0">${esc(text)}</p>${gatherBar(x)}</a>`;
  document.getElementById('tab').innerHTML = `<p class="muted small" style="margin-top:0">Same house, different walls and floors. Each version keeps its own guide progress and materials.</p>
    <div class="cards">${card(main, 'Main', 'The house without furniture.')}${list.map(x => card(x, versionName(x, main), x.description)).join('')}</div>`;
}

// ---------- Projects list ----------
function renderProjects() {
  const list = state.projects.filter(p => !mainOf(p));
  $app.innerHTML = `
    <div class="row"><h1 class="grow">Projects</h1>${isAdmin() ? `<button class="btn" id="newP">New project</button>` : ''}</div>
    <p class="muted small" style="margin-top:0">Builds for the survival world: 3D model, materials to gather, and block palette for each.</p>
    ${list.length ? `<div class="cards">${list.map(p => `
      <a class="card" href="#/p/${p.id}">
        <div class="row"><b class="grow" style="font-size:17px">${esc(p.name)}</b><span class="pill ${p.status}">${p.status}</span></div>
        ${p.description ? `<p class="small muted" style="margin:6px 0 0">${esc(p.description)}</p>` : ''}
        ${p.location ? `<p class="small" style="margin:6px 0 0">📍 ${esc(p.location)}</p>` : ''}
        ${gatherBar(p)}${versionsOf(p).length ? `<div class="small muted" style="margin-top:8px">${versionsOf(p).length} versions</div>` : ''}
      </a>`).join('')}
      <a class="card" href="#/p/${LOCKED}"><b style="font-size:17px">🔒 ${state.vault ? esc(state.vault.name) : 'Locked project'}</b>
        <p class="small muted" style="margin:6px 0 0">${state.vault ? 'Unlocked on this device.' : 'Needs a password.'}</p></a></div>` : `<p class="muted">No projects yet.</p>`}`;
  document.getElementById('newP')?.addEventListener('click', newProject);
}
function gatherBar(p) {
  const g = p.gathered || {}; const n = Object.keys(g).filter(k => g[k] && !k.startsWith('guide:')).length;
  return n ? `<div class="small muted" style="margin-top:8px">${n} material${n === 1 ? '' : 's'} gathered</div>` : '';
}
function newProject() {
  modal(`<h3>New project</h3>
    <div class="field"><label>Name</label><input id="n" placeholder="e.g. Iron farm"></div>
    <div class="field"><label>Description</label><textarea id="d"></textarea></div>
    <div class="field"><label>Start from</label><select id="src"><option value="empty">Empty (build in the 3D editor)</option><option value="lit">A .litematic file</option><option value="json">Pasted build JSON (from Claude)</option></select></div>
    <div class="field hidden" id="jsonBox"><label>Build JSON</label><textarea id="json" placeholder='{"size":[x,y,z],"palette":["minecraft:air",…],"data":"…"}'></textarea></div>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="go">Create</button></div>`,
  (m, close) => {
    m.querySelector('#src').onchange = (e) => m.querySelector('#jsonBox').classList.toggle('hidden', e.target.value !== 'json');
    m.querySelector('#go').onclick = async () => {
      const name = m.querySelector('#n').value.trim(); if (!name) return toast('Give it a name');
      let model;
      try {
        const src = m.querySelector('#src').value;
        if (src === 'lit') { const f = await pickFile('.litematic'); if (!f) return; model = (await readLitematic(await f.arrayBuffer())).model; }
        else if (src === 'json') model = Model.fromJSON(JSON.parse(m.querySelector('#json').value));
        else { model = new Model(16, 16, 16); model.fill(0, 0, 0, 15, 0, 15, 'grass_block'); }
      } catch (e) { return toast(`Couldn't read that build: ${e.message}`); }
      const { data, error } = await sb.from('mc_projects').insert({ name, description: m.querySelector('#d').value.trim(), model: model.toJSON(), sort: state.projects.length }).select(COLS).single();
      if (fail(error, 'create the project')) return;
      state.projects.push(data); close(); location.hash = `#/p/${data.id}/3d`;
    };
  });
}

// ---------- Locked project ----------
// Kept encrypted in vault.json. Unlocking happens in the browser, and the password is remembered on this device.
const VAULT_KEY = 'mcp.vault', VAULT_GOT = 'mcp.vault.got';
async function unlock(password) {
  const res = await fetch('./vault.json'); if (!res.ok) throw new Error('load');
  const { project, tabs, builds } = await openVault(await res.json(), password);
  let gathered = {}; try { gathered = JSON.parse(localStorage.getItem(VAULT_GOT)) || {}; } catch {}
  state.vault = { ...project, id: LOCKED, tabs, builds, build: builds[0].key, level: 3, got: gathered, gathered: gathered[builds[0].key] || {} };
}
async function renderLocked(tab) {
  if (!state.vault) {
    let saved = null; try { saved = localStorage.getItem(VAULT_KEY); } catch {}
    if (saved) { $app.innerHTML = '<p class="muted">Unlocking…</p>'; try { await unlock(saved); } catch (e) { console.error(e); } if (route().id !== LOCKED) return; }
  }
  if (state.vault) return renderProject(state.vault, route().tab);
  $app.innerHTML = `<div class="row"><a href="#/" class="small muted" style="text-decoration:none">← Projects</a></div>
    <form class="card" id="lock" style="max-width:380px;margin:24px auto"><h1>🔒 Locked project</h1>
      <div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" style="width:100%"></div>
      <p class="small hidden" id="pwErr" role="alert" style="color:var(--danger)"></p><button class="btn" style="width:100%">Unlock</button></form>`;
  const form = document.getElementById('lock'), pw = form.querySelector('#pw'), btn = form.querySelector('button'), err = form.querySelector('#pwErr');
  form.onsubmit = async (e) => {
    e.preventDefault(); if (!pw.value.trim()) return;
    btn.disabled = true; btn.textContent = 'Unlocking…'; err.classList.add('hidden');
    try { await unlock(pw.value); try { localStorage.setItem(VAULT_KEY, pw.value); } catch {} if (route().id === LOCKED) render(); }
    catch (x) { btn.disabled = false; btn.textContent = 'Unlock'; err.textContent = x.name === 'OperationError' ? 'That password didn’t work.' : 'Couldn’t load the project. Try again.'; err.classList.remove('hidden'); pw.select(); }
  };
}
function lockAgain() {
  try { localStorage.removeItem(VAULT_KEY); } catch {}
  state.vault = null; if (state.modelFor === LOCKED) { state.model = null; state.modelFor = null; } location.hash = '#/';
}
function renderInfoTab(t, p) {
  const table = ([head, ...rows], text = false) => `<table style="max-width:${text ? 'none' : '460px'}"><thead><tr>${head.map((c, i) => `<th class="${i && !text ? 'num' : ''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${i && !text ? 'num' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const chars = (list) => `<div class="cards">${list.map(c => `<div class="card" style="border-top:3px solid ${esc(c.color)}"><b style="font-size:17px">${esc(c.name)}</b> <span class="small muted">${esc(c.role)}</span>
    ${c.abilities.map(([n, cost, text]) => `<div style="margin-top:10px"><div class="row"><b class="grow">${esc(n)}</b><span class="small muted">${esc(cost)} emeralds</span></div><div class="small">${esc(text)}</div></div>`).join('')}
    ${c.ult ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div class="row"><b class="grow">Ult: ${esc(c.ult[0])}</b><span class="small muted">5 diamonds</span></div><div class="small">${esc(c.ult[1])}</div>${c.ult[2] ? `<div class="small muted" style="margin-top:4px">${esc(c.ult[2])}</div>` : ''}</div>` : ''}</div>`).join('')}</div>`;
  // Text to paste into the game: a book page copies whole, a sign copies one line at a time.
  const papers = (list, kind) => `<div class="papers">${list.map(x => `<div class="paper ${kind}">${kind === 'page' ? `<div>${esc(x)}</div><button class="btn small" data-copy="${esc(x)}">Copy page</button>` : x.filter(Boolean).map(l => `<button data-copy="${esc(l)}" aria-label="Copy: ${esc(l)}">${esc(l)}</button>`).join('')}</div>`).join('')}</div>`;
  document.getElementById('tab').innerHTML = `<div style="max-width:${t.blocks.some(b => b.chars) ? 'none' : '700px'}">${t.blocks.map(b => `${b.h ? `<h2>${esc(b.h)}</h2>` : ''}${b.p ? `<p style="margin-top:0">${esc(b.p)}</p>` : ''}
    ${b.list ? `<ol class="steps">${b.list.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${b.table ? table(b.table, b.words) : ''}${b.chars ? chars(b.chars) : ''}${b.pages ? papers(b.pages, 'page') : ''}${b.signs ? papers(b.signs, 'sign') : ''}${b.gather ? '<div data-gather></div>' : ''}${b.tally ? `<div data-tally="${esc(b.tally.id)}"></div>` : ''}`).join('')}</div>`;
  document.querySelectorAll('#tab [data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast('Copied'); } catch { toast('Copy failed'); } });
  const keep = (k) => (s) => { p.got[k] = s; try { localStorage.setItem(VAULT_GOT, JSON.stringify(p.got)); } catch {} };
  for (const { tally } of t.blocks) if (tally) { const k = `tab:${t.key}:${tally.id}`;
    renderTally(document.querySelector(`#tab [data-tally="${tally.id}"]`), tally, { saved: p.got[k], esc, fmt, stacks: stacksText, onSave: keep(k), onCopy: async (x) => { try { await navigator.clipboard.writeText(x); toast('Copied'); } catch { toast('Copy failed'); } } }); }
  const el = document.querySelector('#tab [data-gather]'), key = `tab:${t.key}`;
  if (el) renderGather(el, t.blocks.find(b => b.gather).gather, { saved: p.got[key], esc, fmt, stacks: stacksText,
    onSave: keep(key) });
}

// ---------- Project page ----------
async function renderProject(p, tab) {
  const main = mainOf(p), hasVersions = versionsOf(main || p).length > 0;
  const tabs = [['3d', '3D build'], ...(hasVersions ? [['versions', 'Versions']] : []), ...(hasGuide(p.design) || p.builds?.some(b => b.guide) ? [['guide', 'Guide']] : []), ['materials', 'Materials'], ['palette', 'Palette'], ['details', 'Details'], ...(p.tabs || []).map(t => [t.key, t.name])];
  if (p.tabs) tabs.splice(tabs[1][0] === 'guide' ? 2 : 1, 0, ...tabs.splice(-p.tabs.length));
  $app.innerHTML = `
    <div class="row"><a href="${main ? `#/p/${main.id}/versions` : '#/'}" class="small muted" style="text-decoration:none">← ${main ? `${esc(main.name)} versions` : 'Projects'}</a></div>
    <div class="row" style="margin-top:4px"><h1 class="grow">${esc(p.name)}</h1>
      ${isAdmin() ? `<div class="seg status">${STATUSES.map(s => `<button data-st="${s}" class="${s} ${p.status === s ? 'on' : ''}">${s}</button>`).join('')}</div>` : `<span class="pill ${p.status}">${p.status}</span>`}
    </div>
    ${p.link ? `<div class="small"><a href="${esc(p.link)}">${esc(linkLabel(p.link))} →</a></div>` : ''}
    <div class="tabs">${tabs.map(([k, l]) => `<a href="#/p/${p.id}/${k}" class="${tab === k ? 'on' : ''}">${l}</a>`).join('')}</div>
    <div id="tab"><p class="muted">Loading build…</p></div>`;
  $app.querySelectorAll('[data-st]').forEach(b => b.onclick = async () => { if (await saveProject(p, { status: b.dataset.st })) render(); });
  const info = p.tabs?.find(t => t.key === tab); if (info) return renderInfoTab(info, p);
  if (tab === 'details') return renderDetails(p);
  if (tab === 'versions' && hasVersions) return renderVersions(p);
  // A project with several builds gets a switch above the tabs that use one.
  if (p.builds) {
    const pick = document.createElement('div'); pick.className = 'seg'; pick.style.marginBottom = '12px';
    pick.style.cssText += ';display:flex;flex-wrap:wrap;width:fit-content;max-width:100%';
    pick.innerHTML = p.builds.map(b => `<button data-build="${esc(b.key)}" class="${b.key === p.build ? 'on' : ''}">${esc(b.name)}</button>`).join('');
    pick.querySelectorAll('[data-build]').forEach(b => b.onclick = () => { p.build = b.dataset.build; p.gathered = p.got[p.build] || {}; state.model = null; state.modelFor = null; render(); });
    document.getElementById('tab').before(pick);
    if (picked(p).levels) {
      const lv = document.createElement('div'); lv.style.marginBottom = '12px';
      lv.innerHTML = `<div class="seg">${picked(p).levels.map((l, i) => `<button data-level="${i + 1}" class="${p.level === i + 1 ? 'on' : ''}">${i + 1}: ${esc(l.name)}</button>`).join('')}</div><p class="small muted" style="margin:6px 0 0">${esc(picked(p).about)} ${esc(picked(p).levels[p.level - 1].about)}</p>`;
      lv.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { p.level = +b.dataset.level; state.model = null; state.modelFor = null; render(); });
      pick.after(lv);
    }
  }
  const model = await loadModel(p); if (!model) return;
  if (route().id !== p.id || route().tab !== tab) return;
  if (tab === 'materials') return renderMaterials(document.getElementById('tab'), model, {
    gathered: p.gathered || {}, onToggle: async (id, v) => { const g = { ...(p.gathered || {}), [id]: v }; if (!v) delete g[id]; if (isAdmin()) await saveProject(p, { gathered: g }); else { p.gathered = g; if (p.id === LOCKED) try { p.got[p.build] = g; localStorage.setItem(VAULT_GOT, JSON.stringify(p.got)); } catch {} } },
    canEdit: isAdmin(), title: titleOf(p),
  });
  if (tab === 'palette') return renderProjectPalette(p, model);
  if (tab === 'guide' && (hasGuide(p.design) || p.builds)) return renderGuide(p, model);
  render3D(p, model);
}
const linkLabel = (url) => /craftorio/i.test(url) ? 'Open Craftorio planner' : url.replace(/^https?:\/\//, '');

// ---------- 3D tab ----------
const TOOLS = [['orbit', '🖐', 'Look'], ['place', '🧱', 'Place'], ['erase', '⛏', 'Break'], ['paint', '🖌', 'Paint'], ['box', '⬛', 'Box'], ['pick', '💧', 'Pick'], ['inspect', '🔍', 'Inspect']];
function render3D(p, model) {
  const admin = isAdmin(); const el = document.getElementById('tab');
  const title = titleOf(p);
  const tools = admin ? TOOLS : TOOLS.filter(t => ['orbit', 'inspect'].includes(t[0]));
  el.innerHTML = `
    <div class="toolbar">
      <div class="seg" id="tools">${tools.map(([k, i, l]) => `<button data-tool="${k}" title="${l}">${i}<span class="hide-sm"> ${l}</span></button>`).join('')}</div>
      ${admin ? `
      <div class="seg" id="brush" title="Brush size">${[1, 3, 5].map(n => `<button data-b="${n}">${n}×${n}</button>`).join('')}</div>
      <button class="blockbtn" id="blockBtn"></button>
      <label class="small row hidden" id="eraseBox" style="gap:4px"><input type="checkbox" id="boxErase"> Box clears</label>
      <button class="btn ghost sm" id="undo" title="Undo">↶</button><button class="btn ghost sm" id="redo" title="Redo">↷</button>` : ''}
      <div class="slice"><span class="small muted">Layers</span><input type="range" id="slice" min="0" value="0"><span class="small" id="sliceLbl"></span></div>
    </div>
    <div class="viewer-wrap" id="vw">
      <canvas id="cv"></canvas>
      <div class="overlay"><span class="status-line" id="statusLine">Drag to turn · scroll or pinch to zoom · right-drag or two fingers to pan</span>
        <span class="grow"></span><button class="btn ghost sm" id="fit">Fit</button><button class="btn ghost sm" id="full">⛶</button></div>
    </div>
    <div class="row" style="margin-top:10px">
      ${admin ? `<button class="btn" id="save" disabled>Saved</button>
      <button class="btn ghost sm" id="replace">Replace block…</button>
      <button class="btn ghost sm" id="importLit">Import .litematic</button>
      <button class="btn ghost sm" id="importJson">Paste JSON</button>` : ''}
      <span class="grow"></span>
      <button class="btn sm hidden" id="expPieces">Download pieces…</button>
      <button class="btn ghost sm" id="expLit">Download .litematic</button>
      <button class="btn ghost sm" id="expJson">Build JSON</button>
    </div>
    <p class="small muted" id="info"></p>
    <div id="places"></div>`;
  let viewer;
  try {
    viewer = new Viewer(el.querySelector('#cv'), model, {
      onChange: () => { state.dirty = true; updateDirty(); updateSlice(); updateInfo(); },
      onPick: (s) => { setBlock(s); setTool('place'); },
      onInspect: (h) => { status(h ? `${shortName(h.state)} at x ${h.x}, y ${h.y}, z ${h.z}` : 'Nothing there'); },
      onBoxStart: () => status('Tap the opposite corner'),
      boxErase: () => el.querySelector('#boxErase')?.checked,
    });
  } catch (e) { el.querySelector('#vw').innerHTML = `<p class="muted" style="padding:20px">3D view unavailable: ${esc(e.message)}</p>`; return; }
  state.viewer = viewer;
  const status = (t) => { el.querySelector('#statusLine').textContent = t; };
  const tips = { orbit: 'Drag to turn · scroll or pinch to zoom · right-drag or two fingers to pan', place: 'Tap a face to place', erase: 'Tap a block to break it', paint: 'Tap blocks to repaint them', box: 'Tap one corner, then the opposite corner', pick: 'Tap a block to copy its type', inspect: 'Tap a block to see what it is' };
  function setTool(t) {
    viewer.setTool(t); el.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    el.querySelector('#eraseBox')?.classList.toggle('hidden', t !== 'box'); status(tips[t]);
  }
  function setBlock(s) {
    viewer.block = s; const b = el.querySelector('#blockBtn');
    if (b) b.innerHTML = `${sw(s)}<span>${esc(shortName(s))}</span>`;
  }
  function updateSlice() {
    const r = el.querySelector('#slice'); r.max = model.sy; if (viewer.slice >= model.sy) r.value = model.sy;
    el.querySelector('#sliceLbl').textContent = +r.value >= model.sy ? 'All' : `≤ y ${r.value}`;
  }
  function updateInfo() { el.querySelector('#info').textContent = `${fmt(model.blockCount())} blocks · ${model.sx} × ${model.sy} × ${model.sz} (x × y × z)`; }
  el.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
  el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { viewer.brush = +b.dataset.b; el.querySelectorAll('[data-b]').forEach(x => x.classList.toggle('on', x === b)); });
  el.querySelector('[data-b="1"]')?.classList.add('on');
  const r = el.querySelector('#slice'); r.max = model.sy; r.value = model.sy;
  r.oninput = () => { const v = +r.value; viewer.setSlice(v >= model.sy ? Infinity : v); updateSlice(); };
  updateSlice(); updateInfo();
  setBlock(p.palette?.[0]?.id ? 'minecraft:' + baseId(p.palette[0].id) : (model.palette.find((s, i) => i && blockInfo(s).shape === undefined) || 'minecraft:stone_bricks'));
  setTool('orbit');
  el.querySelector('#blockBtn')?.addEventListener('click', () => openBlockPicker(model, p, (s) => { setBlock(s); if (['orbit', 'inspect', 'pick'].includes(viewer.tool)) setTool('place'); }));
  el.querySelector('#undo')?.addEventListener('click', () => viewer.undo());
  el.querySelector('#redo')?.addEventListener('click', () => viewer.redo());
  el.querySelector('#fit').onclick = () => viewer.fit();
  el.querySelector('#full').onclick = () => { el.querySelector('#vw').classList.toggle('full'); viewer.draw(); };
  el.querySelector('#save')?.addEventListener('click', () => saveModel(p));
  el.querySelector('#replace')?.addEventListener('click', () => openReplace(model, p, () => { viewer.snapshot(); }, () => viewer.after()));
  el.querySelector('#importLit')?.addEventListener('click', async () => {
    const f = await pickFile('.litematic'); if (!f) return;
    try { const { model: m } = await readLitematic(await f.arrayBuffer()); replaceModel(m); toast(`Imported ${fmt(m.blockCount())} blocks — press Save to keep it`); }
    catch (e) { toast(`Couldn't read that file: ${e.message}`); }
  });
  el.querySelector('#importJson')?.addEventListener('click', () => modal(`<h3>Paste build JSON</h3><p class="small muted">Replaces the current build. Use this for designs Claude generates.</p><textarea id="j" style="min-height:160px"></textarea>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="ok">Replace build</button></div>`, (m, close) => {
    m.querySelector('#ok').onclick = () => { try { replaceModel(Model.fromJSON(JSON.parse(m.querySelector('#j').value))); close(); toast('Build replaced — press Save to keep it'); } catch (e) { toast(`That JSON didn't work: ${e.message}`); } };
  }));
  function replaceModel(m) {
    viewer.snapshot(); Object.assign(model, { sx: m.sx, sy: m.sy, sz: m.sz, cells: m.cells, palette: m.palette, index: m.index });
    viewer.rebuild(); viewer.fit(); state.dirty = true; updateDirty(); updateSlice(); updateInfo();
  }
  el.querySelector('#expLit').onclick = async () => download(`${fileName(title)}.litematic`, await writeLitematic(model, title, 'Matt', { extras: await extrasOf(p) }), 'application/octet-stream');
  el.querySelector('#expJson').onclick = () => download(`${fileName(p.name)}.json`, JSON.stringify(model.toJSON()), 'application/json');
  loadPieces(p.design).then((set) => {
    const b = el.querySelector('#expPieces'); if (!b || !set) return;
    b.classList.remove('hidden'); b.onclick = () => openPieces(p, model, set);
  }).catch(e => console.error(e));
  designPlaces(p.design, p).then((list) => {
    const box = el.querySelector('#places'); if (!box || !list.length) return;
    const groups = [['spot', 'Places', '#3fb0a4'], ['afk', 'AFK spot', '#67aa17'], ['tested', 'Full designs, run on a test server', '#4caf6d'], ['works', 'Full designs, not yet tested in-game', '#4caf6d'], ['main', 'Shape only: runs from the AFK spot', '#3fb0a4'], ['hands', 'Shape only: worked by hand', '#f8c527'], ['nether', 'Shape only: Nether plot', '#c0392b'], ['room', 'Room to grow', '#e9ecec'], ['link', 'Links', '#8a35d6'], ['site', 'Factory', '#bf6a4f']];
    box.innerHTML = groups.map(([kind, label, color]) => {
      const items = list.map((x, i) => [x, i]).filter(([x]) => (x.tested ? 'tested' : x.works ? 'works' : x.kind) === kind); if (!items.length) return '';
      return `<h2>${label}</h2><div class="swatches">${items.map(([x, i]) => `<button class="swb" data-place="${i}"><span class="sw" style="background:${color}"></span>${esc(x.name)}</button>`).join('')}</div>`;
    }).join('') + `<p class="small muted">Tap a name to fly to it. Fit goes back to the whole site.</p>`;
    // The note sits right under the 3D view, so it's readable on a phone after the page scrolls up.
    const note = document.createElement('div'); note.className = 'small hidden'; note.style.margin = '12px 0'; el.querySelector('#vw').after(note);
    box.querySelectorAll('[data-place]').forEach(b => b.onclick = () => {
      const x = list[+b.dataset.place]; viewer.focus(x.lo, x.hi);
      box.querySelectorAll('[data-place]').forEach(o => o.classList.toggle('on', o === b));
      note.innerHTML = `<b>${esc(x.name)}:</b> ${esc(x.text)}${x.works ? `<br><b>To start it:</b><ol style="margin:4px 0 8px;padding-left:20px">${(x.setup || []).map(t => `<li>${esc(t)}</li>`).join('')}</ol><button class="btn ghost sm" id="partLit">Download just this farm</button> <span class="muted">Test it in creative first.</span>` : ''}`; note.classList.remove('hidden');
      // Crop the farm out of the site, so it can be pasted on its own.
      note.querySelector('#partLit')?.addEventListener('click', async () => {
        const [a, b, c] = x.lo, part = new Model(x.hi[0] - a + 1, Math.min(x.hi[1], model.sy - 1) - b + 1, x.hi[2] - c + 1);
        for (let y = 0; y < part.sy; y++) for (let z = 0; z < part.sz; z++) for (let i = 0; i < part.sx; i++) { const q = model.get(a + i, b + y, c + z); if (q) part.set(i, y, z, model.palette[q]); }
        download(`${fileName(x.name)}.litematic`, await writeLitematic(part, x.name, 'Matt', { extras: (await extrasOf(p)).map(e => ({ ...e, x: e.x - a, y: e.y - b, z: e.z - c })) }), 'application/octet-stream');
      });
      el.querySelector('#vw').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
  updateDirty();
  document.onkeydown = (e) => {
    if (route().tab !== '3d' || !admin || e.target.closest('input,textarea')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? viewer.redo() : viewer.undo(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveModel(p); }
  };
}
function updateDirty() {
  const b = document.getElementById('save'); if (!b) return;
  b.disabled = !state.dirty; b.textContent = state.dirty ? 'Save build' : 'Saved';
}

// ---------- Pieces: pick buildings or farms by category and download just those ----------
function openPieces(p, model, { list, build }) {
  const groups = [...new Set(list.map(x => x.group))], picked = new Set(), bus = new Set();
  let split = true, site = null;
  modal(`<h3>Download pieces</h3>
    <p class="small muted" style="margin:0 0 4px">Pick whole categories or single builds.</p>
    ${groups.map((g, i) => `<label class="pc-head"><input type="checkbox" data-g="${i}"><b class="grow">${esc(g)}</b><span class="small muted" data-n="${i}"></span></label>
      <div class="pc-list">${list.filter(x => x.group === g).map(x => `<div class="pc">
        <label><input type="checkbox" data-k="${x.key}"><span>${esc(x.name)}${x.shape ? ' <span class="pc-tag">Shape only</span>' : ''}${x.note ? `<br><span class="small muted">${esc(x.note)}</span>` : ''}</span></label>
        ${x.bus ? `<label class="small pc-bus"><input type="checkbox" data-bus="${x.key}"> + ${esc(x.busName)}</label>` : ''}</div>`).join('')}</div>`).join('')}
    <div class="pc-foot">
      <p class="small hidden" id="warn" style="margin:0 0 8px"><b>Shape only</b> builds are the right size but don’t work yet.</p>
      <div class="hidden" id="how"><div class="seg"><button data-s="1" class="on">Separate files</button><button data-s="0">One file</button></div>
        <p class="small muted" id="howText" style="margin:6px 0 8px"></p></div>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="go"></button></div>
    </div>`,
  (m, close) => {
    const go = m.querySelector('#go');
    const draw = () => {
      m.querySelectorAll('[data-k]').forEach(c => { c.checked = picked.has(c.dataset.k); });
      m.querySelectorAll('[data-bus]').forEach(c => { c.checked = bus.has(c.dataset.bus); });
      m.querySelectorAll('[data-g]').forEach(c => {
        const all = list.filter(x => x.group === groups[+c.dataset.g]), n = all.filter(x => picked.has(x.key)).length;
        c.checked = n === all.length; c.indeterminate = n > 0 && n < all.length; m.querySelector(`[data-n="${c.dataset.g}"]`).textContent = `${n} of ${all.length}`;
      });
      m.querySelector('#warn').classList.toggle('hidden', !list.some(x => x.shape && picked.has(x.key)));
      m.querySelector('#how').classList.toggle('hidden', picked.size < 2);
      m.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', !!+b.dataset.s === split));
      m.querySelector('#howText').textContent = split ? 'One .litematic per build, in a .zip.' : 'One .litematic with everything at its real spacing on the site.';
      go.disabled = !picked.size; go.textContent = picked.size ? `Download ${picked.size === 1 ? '1 piece' : `${picked.size} pieces`}` : 'Pick something';
    };
    const flip = (s, k, on) => { on ? s.add(k) : s.delete(k); };
    m.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { flip(picked, c.dataset.k, c.checked); if (!c.checked) bus.delete(c.dataset.k); draw(); });
    m.querySelectorAll('[data-bus]').forEach(c => c.onchange = () => { flip(bus, c.dataset.bus, c.checked); if (c.checked) picked.add(c.dataset.bus); draw(); });
    m.querySelectorAll('[data-g]').forEach(c => c.onchange = () => { for (const x of list) if (x.group === groups[+c.dataset.g]) { flip(picked, x.key, c.checked); if (!c.checked) bus.delete(x.key); } draw(); });
    m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { split = !!+b.dataset.s; draw(); });
    go.onclick = async () => {
      go.disabled = true; go.textContent = 'Making files…'; await new Promise(r => setTimeout(r, 30));
      try {
        site ||= build();
        const same = ['sx', 'sy', 'sz'].every(k => site[k] === model[k]), live = same ? model : null;
        const want = list.filter(x => picked.has(x.key)), name = (x) => x.name + (bus.has(x.key) ? ` ${x.busFile || 'with bus'}` : '');
        const extras = await extrasOf(p), lit = async (tags, n) => writeLitematic(extract(site, live, tags), n, 'Matt', { extras });
        if (split && want.length > 1) {
          const files = []; for (const x of want) files.push({ name: `${fileName(name(x))}.litematic`, data: await lit(pieceTags(x, bus.has(x.key)), name(x)) });
          download(`${fileName(p.name)}_pieces.zip`, zip(files), 'application/zip');
        } else {
          const n = want.length === 1 ? name(want[0]) : `${p.name} ${want.length} pieces`;
          download(`${fileName(n)}.litematic`, await lit(want.flatMap(x => pieceTags(x, bus.has(x.key))), n), 'application/octet-stream');
        }
        close(); toast(same ? 'Downloaded. Test it in creative first.' : 'The build was resized, so these come from the original design, without your edits.');
      } catch (e) { console.error(e); toast(`Couldn't make the file: ${e.message}`); draw(); }
    };
    draw();
  });
}
function openBlockPicker(model, p, onPick) {
  const used = [...new Set(model.palette.slice(1))];
  const projPal = (p?.palette || []).map(x => 'minecraft:' + baseId(x.id));
  const all = searchableIds().map(id => 'minecraft:' + id);
  modal(`<h3>Choose a block</h3>
    <input id="q" placeholder="Search blocks, or type an exact state like oak_stairs[facing=east]" style="width:100%" autocomplete="off">
    <div id="lists"></div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-close>Close</button></div>`,
  (m, close) => {
    const q = m.querySelector('#q');
    const btns = (arr) => arr.map(s => `<button class="swb" data-s="${esc(s)}">${sw(s)}<span>${esc(shortName(s))}</span></button>`).join('');
    const draw = () => {
      const t = q.value.trim().toLowerCase().replace(/\s+/g, '_');
      const f = (arr) => arr.filter(s => !t || s.toLowerCase().includes(t));
      const exact = t && /[\[\]=]/.test(t) ? [`minecraft:${t.replace(/^minecraft:/, '')}`] : [];
      m.querySelector('#lists').innerHTML = `
        ${exact.length ? `<h2>Exact state</h2><div class="swatches">${btns(exact)}</div>` : ''}
        ${f(projPal).length ? `<h2>Project palette</h2><div class="swatches">${btns(f(projPal))}</div>` : ''}
        ${f(used).length ? `<h2>In this build</h2><div class="swatches">${btns(f(used).slice(0, 60))}</div>` : ''}
        <h2>All blocks</h2><div class="picker-list">${btns(f(all).slice(0, 300))}</div>`;
      m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { onPick(b.dataset.s); close(); });
    };
    q.oninput = draw; draw(); setTimeout(() => q.focus(), 50);
  });
}
function openReplace(model, p, before, after) {
  const used = [...new Set(model.palette.slice(1))].filter(s => model.cells.some((v, i) => model.palette[v] === s));
  let to = null;
  modal(`<h3>Replace a block everywhere</h3>
    <div class="field"><label>Replace</label><select id="from">${used.map(s => `<option value="${esc(s)}">${esc(shortName(s))}</option>`).join('')}</select></div>
    <div class="field"><label>With</label><button class="blockbtn" id="to">Choose…</button></div>
    <label class="small row" style="gap:6px"><input type="checkbox" id="keep" checked> Keep shape and facing (stairs stay stairs, slabs stay slabs)</label>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-close>Cancel</button><button class="btn" id="go">Replace</button></div>`,
  (m, close) => {
    m.querySelector('#to').onclick = () => openBlockPicker(model, p, (s) => { to = s; m.querySelector('#to').innerHTML = `${sw(s)}<span>${esc(shortName(s))}</span>`; });
    m.querySelector('#go').onclick = () => {
      if (!to) return toast('Pick the new block');
      const from = m.querySelector('#from').value; before();
      let n = 0;
      if (m.querySelector('#keep').checked) {
        // Swap the material across its shapes too: stone_brick_stairs -> deepslate_brick_stairs, etc.
        const root = (id) => id.replace(/_planks$/, '').replace(/_block$/, '').replace(/bricks$/, 'brick').replace(/tiles$/, 'tile');
        const fromBase = baseId(from), fromRoot = root(fromBase), toRoot = root(baseId(to));
        for (const st of [...model.palette]) {
          const b = baseId(st); const props = (st.match(/\[.*\]$/) || [''])[0];
          const mt = b.match(/^(.*)_(slab|stairs|wall)$/);
          if (b === fromBase) n += model.replaceAll(st, to);
          else if (mt && mt[1] === fromRoot) n += model.replaceAll(st, `minecraft:${toRoot}_${mt[2]}${props}`);
        }
      } else n = model.replaceAll(from, to);
      after(); close(); toast(`Replaced ${fmt(n)} blocks — press Save to keep it`);
    };
  });
}

// ---------- Materials ----------
function renderMaterials(el, model, { gathered, onToggle, canEdit = true, title = 'Build' }) {
  let hideGot = false; let yFrom = 0, yTo = model.sy - 1;
  const draw = () => {
    let mats;
    if (yFrom > 0 || yTo < model.sy - 1) {
      const sub = new Model(model.sx, yTo - yFrom + 1, model.sz); sub.palette = model.palette; sub.index = model.index;
      sub.cells = model.cells.slice(model.idx(0, yFrom, 0), model.idx(0, yTo + 1, 0)); mats = sub.materials();
    } else mats = model.materials();
    const total = mats.reduce((a, m) => a + m.count, 0);
    const got = mats.filter(m => gathered[m.id]).reduce((a, m) => a + m.count, 0);
    const shown = hideGot ? mats.filter(m => !gathered[m.id]) : mats;
    el.innerHTML = `
      <div class="row">
        <div class="grow" style="min-width:220px"><b>${fmt(total)}</b> blocks · ${mats.length} types<br><span class="small muted">≈ ${fmt(Math.ceil(total / 64))} stacks · ${shulkers(total, 64).toFixed(1)} shulker boxes</span></div>
        <label class="small row" style="gap:4px"><input type="checkbox" id="hide" ${hideGot ? 'checked' : ''}> Hide gathered</label>
        <button class="btn ghost sm" id="copy">Copy list</button><button class="btn ghost sm" id="csv">CSV</button>
      </div>
      <div class="row small" style="margin:10px 0">
        <span class="muted">Layers</span> y <input type="number" id="yf" min="0" max="${model.sy - 1}" value="${yFrom}" style="width:70px"> to <input type="number" id="yt" min="0" max="${model.sy - 1}" value="${yTo}" style="width:70px">
        <span class="muted">(of 0–${model.sy - 1})</span>
      </div>
      <div class="progress"><i style="width:${total ? (got / total * 100).toFixed(1) : 0}%"></i></div>
      <div class="small muted" style="margin:4px 0 10px">${fmt(got)} of ${fmt(total)} gathered${canEdit ? '' : ' (checkmarks saved on this device)'}</div>
      <table><thead><tr><th></th><th>Block</th><th class="num">Count</th><th class="num">Stacks</th><th class="num hide-sm">Shulkers</th><th class="num">Got</th></tr></thead><tbody>
      ${shown.map(m => `<tr class="${gathered[m.id] ? 'got' : ''}"><td style="width:26px">${sw(m.id)}</td><td>${esc(m.name)}</td><td class="num">${fmt(m.count)}</td>
        <td class="num">${stacksText(m.count, m.stack)}</td><td class="num hide-sm">${shulkers(m.count, m.stack) >= 0.1 ? shulkers(m.count, m.stack).toFixed(1) : '–'}</td>
        <td class="num"><input type="checkbox" data-got="${esc(m.id)}" ${gathered[m.id] ? 'checked' : ''}></td></tr>`).join('')}
      </tbody></table>`;
    el.querySelector('#hide').onchange = (e) => { hideGot = e.target.checked; draw(); };
    const clampY = (v) => Math.max(0, Math.min(model.sy - 1, v | 0));
    el.querySelector('#yf').onchange = (e) => { yFrom = clampY(e.target.value); if (yFrom > yTo) yTo = yFrom; draw(); };
    el.querySelector('#yt').onchange = (e) => { yTo = clampY(e.target.value); if (yTo < yFrom) yFrom = yTo; draw(); };
    el.querySelectorAll('[data-got]').forEach(c => c.onchange = async () => { const id = c.dataset.got; gathered[id] = c.checked; if (!c.checked) delete gathered[id]; draw(); await onToggle(id, c.checked); });
    const lines = () => mats.filter(m => !gathered[m.id]).map(m => `${m.name}: ${fmt(m.count)} (${stacksText(m.count, m.stack)})`).join('\n');
    el.querySelector('#copy').onclick = async () => { try { await navigator.clipboard.writeText(`${title} — still to gather\n${lines()}`); toast('Copied'); } catch { toast('Copy failed'); } };
    el.querySelector('#csv').onclick = () => download(`${fileName(title)}_materials.csv`, 'Block,Count,Stack size,Stacks,Shulker boxes,Gathered\n' + mats.map(m => `"${m.name}",${m.count},${m.stack},${(m.count / m.stack).toFixed(2)},${shulkers(m.count, m.stack).toFixed(2)},${gathered[m.id] ? 'yes' : 'no'}`).join('\n'), 'text/csv');
  };
  draw();
}

// ---------- Build guide ----------
// Progress is kept in the project's `gathered` list under "guide:" keys, so it syncs like the materials checkmarks.
// Visitors get their own copy on their device.
async function renderGuide(p, model) {
  const el = document.getElementById('tab'), packed = p.builds && current(p).guide;
  if (p.builds && !packed) { el.innerHTML = '<p class="muted">This build doesn’t have a guide.</p>'; return; }
  const guide = packed ? packed : await loadGuide(p.design);
  if (route().id !== p.id || route().tab !== 'guide') return;
  if (guide.size.some((v, i) => v !== [model.sx, model.sy, model.sz][i])) {
    el.innerHTML = `<p class="muted">This build’s size has changed since the guide was written, so the phases no longer line up. Ask Claude to update the guide.</p>`; return;
  }
  const lsKey = `mcp.guide.${p.id}${p.builds && picked(p).levels ? `.${p.build}` : ''}`; // levels of one theme share progress
  let local = {}; try { local = JSON.parse(localStorage.getItem(lsKey)) || {}; } catch {}
  const get = (k) => (isAdmin() ? p.gathered || {} : local)['guide:' + k];
  const put = async (k, v) => {
    const g = { ...(isAdmin() ? p.gathered || {} : local) }; if (v) g['guide:' + k] = v; else delete g['guide:' + k];
    if (isAdmin()) { p.gathered = g; await saveProject(p, { gathered: g }); }
    else { local = g; try { localStorage.setItem(lsKey, JSON.stringify(g)); } catch {} }
  };
  const split = splitPhases(guide, model);
  const doneSteps = (ph) => ph.steps.filter((_, i) => get(`${ph.key}:${i}`)).length;
  const isDone = (ph) => doneSteps(ph) === ph.steps.length;
  const firstOpen = guide.phases.findIndex(ph => !isDone(ph));
  let cur = firstOpen < 0 ? 0 : firstOpen;
  const origin = () => String(get('origin') || '').split(',').map(v => (v === '' ? NaN : +v));
  el.innerHTML = `
    <p style="margin-top:0">${esc(guide.intro)}</p>
    <details class="card" ${guide.phases.some(doneSteps) ? '' : 'open'}><summary><b>Litematica setup</b></summary>
      <ol class="steps">${LITEMATICA_SETUP.map(([t, d]) => `<li><b>${t}.</b> ${d}</li>`).join('')}</ol></details>
    <div class="card" style="margin-top:10px"><b>Where to build it</b><p class="small" style="margin:6px 0 10px">${esc(guide.site)}</p>
      <div class="row small">${['X', 'Y', 'Z'].map((a, i) => `<label>${a} <input type="number" data-o="${i}" aria-label="Origin ${a}" value="${Number.isFinite(origin()[i]) ? origin()[i] : ''}" style="width:88px"></label>`).join('')}<span class="muted">Placement origin</span></div></div>
    <h2>Phases</h2><div class="phases" id="phs"></div>
    <div id="ph"></div>
    <div class="toolbar" style="margin:14px 0 8px"><div class="slice"><span class="small muted">Layers</span><input type="range" id="gs" min="0" max="${model.sy}" value="${model.sy}" aria-label="Show layers up to"><span class="small" id="gsl">All</span></div></div>
    <div class="viewer-wrap" id="gvw"><canvas id="gcv"></canvas><div class="overlay"><span class="status-line">Color: this phase · gray: already built</span><span class="grow"></span><button class="btn ghost sm" id="gfit">Phase</button><button class="btn ghost sm" id="gall">All</button></div></div>
    <div id="cmap"></div><div id="lists"></div>`;
  let viewer = null, half = 0;
  const layerName = (y) => { const oy = origin()[1]; return Number.isFinite(oy) ? `Layer ${y} (Y ${oy + y})` : `Layer ${y}`; };
  const drawChips = () => {
    const box = el.querySelector('#phs');
    box.innerHTML = guide.phases.map((ph, i) => `${ph.group && ph.group !== guide.phases[i - 1]?.group ? `<div class="small muted phase-group">${esc(ph.group)}</div>` : ''}<button class="${i === cur ? 'on' : ''}" data-ph="${i}" aria-pressed="${i === cur}"><span class="num">${isDone(ph) ? '✓' : i + 1}</span>${esc(ph.name)}</button>`).join('');
    box.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { cur = +b.dataset.ph; draw(); });
  };
  const drawSlice = () => { const v = +el.querySelector('#gs').value; el.querySelector('#gsl').textContent = v >= model.sy ? 'All' : `up to ${layerName(v).toLowerCase().replace('(y', '(Y')}`; };
  const drawLists = () => {
    const only = onlyPhase(model, split, cur); const mats = only.materials(); const layers = layerMaterials(only);
    const line = (m) => `${sw(m.id)} ${esc(m.name)} <span class="muted">${fmt(m.count)}</span>`;
    el.querySelector('#lists').innerHTML = `
      <div class="row" style="margin-top:20px"><h2 class="grow" style="margin:0">Materials for this phase</h2><button class="btn ghost sm" id="gcopy">Copy list</button></div>
      <table><thead><tr><th></th><th>Block</th><th class="num">Count</th><th class="num">Stacks</th></tr></thead><tbody>${mats.map(m => `<tr><td style="width:26px">${sw(m.id)}</td><td>${esc(m.name)}</td><td class="num">${fmt(m.count)}</td><td class="num">${stacksText(m.count, m.stack)}</td></tr>`).join('')}</tbody></table>
      <h2>Layer by layer</h2>
      ${layers.map(l => `<details class="layer"><summary>${layerName(l.y)} <span class="muted small">${fmt(l.total)} blocks</span></summary><div class="mats">${l.mats.map(m => `<span>${line(m)}</span>`).join('')}</div></details>`).join('')}`;
    el.querySelector('#gcopy').onclick = async () => { try { await navigator.clipboard.writeText(`${p.name}: ${guide.phases[cur].name}\n` + mats.map(m => `${m.name}: ${fmt(m.count)} (${stacksText(m.count, m.stack)})`).join('\n')); toast('Copied'); } catch { toast('Copy failed'); } };
  };
  // Autocrafter settings: where each one is, which slots to lock and what goes in each lane.
  const crafterTable = (list) => {
    if (!list) return '';
    const o = origin(), real = o.length === 3 && o.every(Number.isFinite), row = (c) => {
      const runs = []; c.lanes.forEach((item, i) => { const r = runs[runs.length - 1]; if (r && r.item === item) r.to = i + 1; else runs.push({ item, from: i + 1, to: i + 1 }); });
      return `<details class="layer"><summary>${esc(c.name)} <span class="muted small">makes ${c.makes}, at ${c.at.map((v, i) => (real ? v + o[i] : v)).join(' ')}</span></summary>
        <p style="margin:8px 0"><b>Lock slots:</b> ${c.locked.length ? c.locked.join(', ') : 'none'}</p>
        <p style="margin:8px 0">${c.small ? `<b>Barrel:</b> ${esc(c.lanes[0])}` : `<b>Lanes:</b> ${runs.map(r => `${r.from === r.to ? r.from : `${r.from}–${r.to}`} ${esc(r.item)}`).join(', ')}`}</p></details>`;
    };
    return `<h2>Crafter settings</h2><p class="small muted">Slots count left to right, top to bottom. ${real ? 'Coordinates are the crafter block itself.' : 'Coordinates count from the origin. Enter your origin above to see real ones.'}</p>
      ${[...new Set(list.map(c => c.floor))].sort().map(f => `<h3 style="margin:14px 0 4px">Floor ${f}</h3>${list.filter(c => c.floor === f).map(row).join('')}`).join('')}`;
  };
  // Sorter chests: the item list comes live from the Craftorio planner.
  let planner = null;
  const drawChestMap = async () => {
    const box = el.querySelector('#cmap'); const show = () => guide.chestMap && guide.phases[cur].key === guide.chestPhase;
    if (!show()) { box.innerHTML = guide.crafterMap ? crafterTable(guide.crafterMap(guide.phases[cur].key)) : ''; return; }
    if (!planner) { const { data, error } = await sb.from('craftorio_items').select('name,kind,building,sort').order('sort'); if (fail(error, 'load the item list')) return; planner = data; }
    if (!show()) return;
    box.innerHTML = `<h2>Chest map</h2><p class="small muted">Bay 1 is at the east end. Each bay has 8 double chests: fill them in any order. The list comes from the Craftorio planner.</p>
      ${guide.chestMap(planner).map(row => `<details class="layer"><summary>${esc(row.name)} <span class="muted small">${esc(row.feed)}</span></summary>
        ${row.bays.map((b, i) => `<p style="margin:8px 0"><b>Bay ${i + 1}:</b> ${b.length ? b.map(esc).join(', ') : '<span class="muted">empty, for later</span>'}</p>`).join('')}
        ${row.extra.length ? `<p><b>No room yet:</b> ${row.extra.map(esc).join(', ')}</p>` : ''}</details>`).join('')}`;
  };
  const draw = () => {
    const ph = guide.phases[cur]; drawChips(); drawChestMap();
    const box = el.querySelector('#ph');
    box.innerHTML = `<div class="card" style="margin-top:10px">
      <div class="row"><h3 class="grow" style="margin:0;font-size:19px">${cur + 1}. ${esc(ph.name)}</h3><button class="btn" id="gdl">Download phase ${cur + 1}</button></div>
      <p class="note"><b>Don’t get stuck:</b> ${esc(ph.access)}</p>
      ${split.swaps && cur === split.swapIn ? `<p>${fmt(split.swaps)} plain blocks get swapped in this phase. They show up as wrong blocks in Litematica, which is how you find them.</p>` : ''}
      <div class="checks">${ph.steps.map((s, i) => `<label><input type="checkbox" data-step="${i}" ${get(`${ph.key}:${i}`) ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div>
      <p><b>Check before moving on:</b> ${esc(ph.check)}</p>
      <p class="small muted" style="margin-bottom:0"><b>Gathering:</b> ${esc(ph.gather)}</p></div>`;
    box.querySelectorAll('[data-step]').forEach(c => c.onchange = () => { put(`${ph.key}:${c.dataset.step}`, c.checked); drawChips(); });
    box.querySelector('#gdl').onclick = async () => {
      const name = `${p.name} ${cur + 1} ${ph.name}`;
      download(`${fileName(name)}.litematic`, await writeLitematic(upToPhase(model, split, cur), name, 'Matt', { trim: false, extras: await extrasOf(p) }), 'application/octet-stream');
    };
    const pv = previewModel(model, split, cur); half = pv.half;
    if (viewer) { viewer.model = pv.model; viewer.rebuild(); viewer.draw(); }
    else try {
      viewer = state.viewer = new Viewer(el.querySelector('#gcv'), pv.model, { dim: (i) => i >= half });
    } catch (e) { el.querySelector('#gvw').innerHTML = `<p class="muted" style="padding:20px">3D view unavailable: ${esc(e.message)}</p>`; }
    drawLists(); aim();
  };
  // Zoom to the blocks this phase adds.
  const aim = () => {
    if (!viewer) return; const lo = [Infinity, Infinity, Infinity], hi = [-1, -1, -1];
    onlyPhase(model, split, cur).forEach((...c) => { for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], c[a]); hi[a] = Math.max(hi[a], c[a]); } });
    if (hi[0] >= 0) viewer.focus(lo, hi);
  };
  el.querySelector('#gs').oninput = (e) => { const v = +e.target.value; viewer?.setSlice(v >= model.sy ? Infinity : v); drawSlice(); };
  el.querySelector('#gfit').onclick = aim;
  el.querySelector('#gall').onclick = () => viewer?.fit();
  el.querySelectorAll('[data-o]').forEach(inp => inp.onchange = async () => {
    const v = [...el.querySelectorAll('[data-o]')].map(i => i.value.trim()); const save = put('origin', v.some(Boolean) ? v.join(',') : ''); drawSlice(); drawLists(); drawChestMap(); await save;
  });
  draw();
}

// ---------- Palette (shared UI) ----------
function paletteTool(el, { onAdd } = {}) {
  const famSet = () => (state.palFam ? new Set([state.palFam]) : null);
  const draw = () => {
    const s = suggest(state.palMain, { families: famSet() });
    const group = (title, arr, hint) => `<div class="group"><h2>${title} <span class="small muted" style="text-transform:none;letter-spacing:0">${hint}</span></h2>
      <div class="swatches">${arr.length ? arr.map(b => `<button class="swb" data-b="${b.id}">${sw(b.id)}<span>${esc(prettyName(b.id))}</span>${onAdd ? ' <b style="color:var(--accent)">+</b>' : ''}</button>`).join('') : '<span class="small muted">Nothing fits with this filter</span>'}</div></div>`;
    el.innerHTML = `
      <div class="row"><span class="sw lg" style="background:${blockInfo(state.palMain).color}"></span>
        <div class="grow"><div class="small muted">Main block</div><b>${esc(shortName(state.palMain))}</b></div>
        <button class="btn ghost" id="pickMain">Change</button></div>
      <div class="row small" style="margin-top:10px"><span class="muted">Suggest from</span>
        <select id="fam"><option value="">All building blocks</option>${FAMILIES.map(f => `<option ${state.palFam === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      ${group('Blends', s.blend, 'closest colors, for texture and variety')}
      ${group('Darker trim', s.darker, 'pillars, frames, foundations')}
      ${group('Lighter trim', s.lighter, 'window frames, bands, highlights')}
      ${group('Accents', s.accent, 'different hue for detail')}
      ${group('Windows', s.windows, '')}
      <h2>Gradient</h2>
      <div class="row"><button class="blockbtn" id="gA"></button><span class="muted">→</span><button class="blockbtn" id="gB"></button>
        <select id="gN">${[4, 5, 6, 7, 8].map(n => `<option ${n === (state.gN || 6) ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="small muted">steps</span></div>
      <div class="swatches" id="grad" style="margin-top:8px"></div>`;
    const dummy = new Model(1, 1, 1);
    el.querySelector('#pickMain').onclick = () => openBlockPicker(dummy, null, (b) => { state.palMain = 'minecraft:' + baseId(b); draw(); });
    el.querySelector('#fam').onchange = (e) => { state.palFam = e.target.value || null; draw(); };
    state.gA = state.gA || state.palMain; state.gB = state.gB || 'minecraft:quartz_block';
    const drawGrad = () => {
      el.querySelector('#gA').innerHTML = `${sw(state.gA)}<span>${esc(shortName(state.gA))}</span>`;
      el.querySelector('#gB').innerHTML = `${sw(state.gB)}<span>${esc(shortName(state.gB))}</span>`;
      const g = gradient(state.gA, state.gB, state.gN || 6, { families: famSet() });
      el.querySelector('#grad').innerHTML = g.map(b => `<button class="swb" data-b="${b.id}">${sw(b.id)}<span>${esc(prettyName(b.id))}</span>${onAdd ? ' <b style="color:var(--accent)">+</b>' : ''}</button>`).join('');
      bindAdd();
    };
    el.querySelector('#gA').onclick = () => openBlockPicker(dummy, null, (b) => { state.gA = b; drawGrad(); });
    el.querySelector('#gB').onclick = () => openBlockPicker(dummy, null, (b) => { state.gB = b; drawGrad(); });
    el.querySelector('#gN').onchange = (e) => { state.gN = +e.target.value; drawGrad(); };
    function bindAdd() {
      el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
        if (onAdd) onAdd(b.dataset.b); else { state.palMain = 'minecraft:' + b.dataset.b; draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      });
    }
    drawGrad(); bindAdd();
  };
  draw();
}
function renderPalettePage() {
  $app.innerHTML = `<h1>Palette picker</h1><p class="muted small" style="margin-top:0">Pick a main block to get blocks that go with it. Tap a suggestion to make it the main block.</p><div id="pt"></div>`;
  paletteTool(document.getElementById('pt'));
}
function renderProjectPalette(p, model) {
  const el = document.getElementById('tab'); const admin = isAdmin();
  const pal = p.palette || [];
  const ROLES = ['Main', 'Secondary', 'Trim', 'Roof', 'Floor', 'Windows', 'Accent', 'Other'];
  const usedMats = model.materials();
  el.innerHTML = `
    <div class="grid2">
      <div>
        <h2 style="margin-top:0">Project palette</h2>
        ${pal.length ? `<div style="display:grid;gap:6px">${pal.map((x, i) => `<div class="row">${sw(x.id)}<span class="grow">${esc(prettyName(baseId(x.id)))}</span>
          ${admin ? `<select data-role="${i}">${ROLES.map(r => `<option ${x.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select><button class="btn ghost sm" data-rm="${i}">✕</button>` : `<span class="small muted">${esc(x.role || '')}</span>`}</div>`).join('')}</div>`
        : `<p class="small muted">${admin ? 'Add blocks from the suggestions to plan this build’s palette.' : 'No palette set yet.'}</p>`}
        <h2>Used in the build</h2>
        <div class="swatches">${usedMats.slice(0, 40).map(m => `<button class="swb" data-main="${m.id}">${sw(m.id)}<span>${esc(m.name)}</span><span class="muted">${fmt(m.count)}</span></button>`).join('') || '<span class="small muted">Empty build</span>'}</div>
        <p class="small muted">Tap one to get suggestions for it. To swap a block across the whole build, use Replace block on the 3D tab.</p>
      </div>
      <div><h2 style="margin-top:0">Suggestions</h2><div id="pt"></div></div>
    </div>`;
  const save = async (next) => { if (await saveProject(p, { palette: next })) renderProjectPalette(p, model); };
  el.querySelectorAll('[data-role]').forEach(s => s.onchange = () => { const next = pal.map((x, i) => i === +s.dataset.role ? { ...x, role: s.value } : x); save(next); });
  el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => save(pal.filter((_, i) => i !== +b.dataset.rm)));
  el.querySelectorAll('[data-main]').forEach(b => b.onclick = () => { state.palMain = 'minecraft:' + b.dataset.main; paletteTool(el.querySelector('#pt'), opts); });
  if (state.palFor !== p.id) { state.palFor = p.id; const main = pal.find(x => x.role === 'Main') || pal[0] || usedMats[0]; if (main) state.palMain = 'minecraft:' + baseId(main.id); }
  const opts = admin ? { onAdd: (id) => { if (pal.some(x => baseId(x.id) === id)) return toast('Already in the palette'); save([...pal, { id, role: pal.length ? 'Other' : 'Main' }]); } } : {};
  paletteTool(el.querySelector('#pt'), opts);
}

// ---------- Details ----------
function renderDetails(p) {
  const el = document.getElementById('tab'); const admin = isAdmin();
  if (!admin) {
    el.innerHTML = `<div class="card">${p.description ? `<p style="margin-top:0">${esc(p.description)}</p>` : ''}${p.location ? `<p>📍 ${esc(p.location)}</p>` : ''}${p.updated_at ? `<p class="small muted" style="margin-bottom:0">Last updated ${new Date(p.updated_at).toLocaleDateString()}</p>` : ''}${p.id === LOCKED ? '<button class="btn ghost sm" id="relock">Lock on this device</button>' : ''}</div>`;
    el.querySelector('#relock')?.addEventListener('click', lockAgain);
    return;
  }
  el.innerHTML = `<div class="card" style="max-width:640px">
    <div class="field"><label>Name</label><input id="n" value="${esc(p.name)}"></div>
    <div class="field"><label>Description</label><textarea id="d">${esc(p.description)}</textarea></div>
    <div class="two"><div class="field"><label>Location in the world</label><input id="l" value="${esc(p.location)}" placeholder="e.g. X 1200, Z -340"></div>
    <div class="field"><label>Link</label><input id="k" value="${esc(p.link)}" placeholder="https://…"></div></div>
    <div class="row"><button class="btn" id="save">Save details</button><span class="grow"></span>${p.design ? `<button class="btn ghost sm" id="regen">Reset build to generated design</button>` : ''}<button class="btn danger sm" id="del">Delete project</button></div></div>`;
  el.querySelector('#regen')?.addEventListener('click', () => modal(`<h3>Reset the build?</h3><p class="muted">Replaces the saved 3D build with the generated ${esc(p.design)} design. Your edits to the build will be lost.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="yes">Reset</button></div>`, (m, close) => {
    m.querySelector('#yes').onclick = async () => { if (await saveProject(p, { model: null })) { state.model = null; state.modelFor = null; state.dirty = false; close(); toast('Build reset'); } };
  }));
  el.querySelector('#save').onclick = async () => {
    if (await saveProject(p, { name: el.querySelector('#n').value.trim() || p.name, description: el.querySelector('#d').value.trim(), location: el.querySelector('#l').value.trim(), link: el.querySelector('#k').value.trim() })) { toast('Saved'); render(); }
  };
  el.querySelector('#del').onclick = () => modal(`<h3>Delete ${esc(p.name)}?</h3><p class="muted">This removes the build, palette and gathered list. It can’t be undone.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="yes">Delete</button></div>`, (m, close) => {
    m.querySelector('#yes').onclick = async () => {
      const { error } = await sb.from('mc_projects').delete().eq('id', p.id); if (fail(error, 'delete')) return;
      state.projects = state.projects.filter(x => x.id !== p.id); close(); location.hash = '#/';
    };
  });
}

// ---------- Calculator page ----------
function renderCalcPage() {
  $app.innerHTML = `<h1>Material calculator</h1>
    <p class="muted small" style="margin-top:0">Drop a Litematica file to get the shopping list: block counts, stacks and shulker boxes. Nothing is uploaded; checkmarks stay on this device.</p>
    <div class="drop" id="drop">Drop a <b>.litematic</b> file here, or <button class="btn sm" id="choose">choose a file</button></div>
    <div id="res" style="margin-top:14px"></div>`;
  const drop = document.getElementById('drop');
  const handle = async (f) => {
    if (!f) return;
    try {
      const { model, name } = await readLitematic(await f.arrayBuffer());
      state.calc = { model, name: name || f.name.replace(/\.litematic$/, ''), key: 'mcp.calc.' + f.name };
      showCalc();
    } catch (e) { toast(`Couldn't read that file: ${e.message}`); }
  };
  document.getElementById('choose').onclick = async () => handle(await pickFile('.litematic'));
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); handle(e.dataTransfer.files[0]); };
  if (state.calc) showCalc();
}
function showCalc() {
  const { model, name, key } = state.calc; const res = document.getElementById('res');
  let gathered = {}; try { gathered = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  res.innerHTML = `<div class="row"><h2 class="grow" style="margin:0">${esc(name)}</h2>${isAdmin() ? `<button class="btn ghost sm" id="asProj">Save as project</button>` : ''}</div><div id="mt" style="margin-top:10px"></div>`;
  renderMaterials(res.querySelector('#mt'), model, { gathered, title: name, onToggle: () => { try { localStorage.setItem(key, JSON.stringify(gathered)); } catch {} } });
  res.querySelector('#asProj')?.addEventListener('click', async () => {
    const { data, error } = await sb.from('mc_projects').insert({ name, model: model.toJSON(), sort: state.projects.length }).select(COLS).single();
    if (fail(error, 'create the project')) return;
    state.projects.push(data); location.hash = `#/p/${data.id}/3d`;
  });
}

// ---------- start ----------
if (new URLSearchParams(location.search).get('from') === 'home' || document.referrer.includes('mattkrnr.github.io')) document.getElementById('homeLink').classList.remove('hidden');
sb.auth.onAuthStateChange((_e, session) => {
  const was = isAdmin(); state.session = session;
  if (was !== isAdmin() || !state.started) { state.started = true; render(); } else renderAuth();
});

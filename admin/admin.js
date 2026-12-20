// Admin panel SK Target: uređivanje sadržaja sajta na tri jezika, slike, galerija, pregled i objava.
import { SCHEMA, CONTENT_LANGS, validateContent, describePath, ValidationError, collectFiles, newsSlugs, slugify } from './lib/schema.mjs';
import { renderPage, renderArticle, newsEntries, sarajevoToUtc } from './lib/render.mjs';
import { renderPrivacy } from './lib/privacy.mjs';

/* ---------- Stanje ---------- */
const state = {
  content: null,
  sha: '',
  mode: '',
  lang: 'bs',
  fieldLang: {}, // jezik prikazan u pojedinom polju (BOS / ENG / DEU ispod polja)
  section: 'settings',
  dirty: false,
  rev: 0, // broj izmjena, da izmjena napravljena tokom čuvanja ne bude izgubljena
  saving: false,
  busy: 0,
  uploads: new Map(), // putanja -> sha bloba (učitano, još nije u sajtu)
  previews: new Map(), // putanja -> lokalni URL slike za prikaz
  open: new Set(),
  fresh: new WeakMap(), // tek dodane stavke (još nisu sačuvane) -> stanje prije dodavanja, za "Otkaži"
};
const ids = new WeakMap();
let idSeq = 0;
const idOf = (obj) => { if (!ids.has(obj)) ids.set(obj, `i${++idSeq}`); return ids.get(obj); };

/* ---------- DOM pomoćnici (sav tekst ide kroz textContent) ---------- */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v; // samo za ikone iz ovog fajla
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'title') el.dataset.tip = v; // oblačić u stilu admina umjesto browserovog
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

const ICONS = {
  settings: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2Z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  quote: '<path d="M7 7h4v5c0 3-1.5 4.5-4 5M14 7h4v5c0 3-1.5 4.5-4 5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
  handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2L15 11M3 11l4-4 3 1 3-2 8 6-3 3"/><path d="m7 7-4 4 6 6 2-2"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6Z"/><path d="m9 12 2 2 4-4"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6"/>',
};
const icon = (name, cls = 'ico') => h('span', { class: cls, 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>` });

const STAT_ICON_SRC = { trophy: '/assets/img/ui/trophy.webp', laurel: '/assets/img/ui/laurel.webp', medal: '/assets/img/ui/medal.webp', target: '/assets/img/ui/target2.webp' };
const fileUrl = (p) => (p ? state.previews.get(p) || `/${p}` : '');

/* ---------- API ---------- */
let reloginPromise = null;
async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(`/api/${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await r.json(); } catch { data = {}; }
  if (r.status === 401 && path !== 'login' && path !== 'session' && state.content) {
    // Sesija je istekla: prijava preko prozora, izmjene ostaju.
    reloginPromise ||= showLogin(true).finally(() => { reloginPromise = null; });
    await reloginPromise;
    return api(path, { method, body });
  }
  if (!r.ok) {
    const e = new Error(data.error || (r.status === 413 ? 'Fajl je prevelik.' : `Greška (${r.status}). Pokušajte ponovo.`));
    e.status = r.status;
    e.data = data;
    throw e;
  }
  return data;
}

/* ---------- Obavještenja ---------- */
let toastTimer;
function toast(text, kind = 'info', ms = 5000) {
  let el = $('.toast');
  if (!el) { el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(el); }
  el.className = `toast toast--${kind} is-visible`;
  el.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), ms);
}

function setStatus() {
  const el = $('[data-status]');
  const save = $('[data-save]');
  if (!el) return;
  let text = 'Sve je objavljeno';
  let cls = 'ok';
  if (state.saving) { text = 'Čuvam…'; cls = 'busy'; }
  else if (state.busy) { text = 'Učitavam fajlove…'; cls = 'busy'; }
  else if (state.dirty) { text = 'Nesačuvane izmjene'; cls = 'warn'; }
  el.textContent = text;
  el.dataset.tip = text;
  el.className = `status status--${cls}`;
  if (save) save.disabled = !state.dirty || state.saving || state.busy > 0;
}
function markDirty() { state.dirty = true; state.rev++; setStatus(); refreshBadges(); }
window.addEventListener('beforeunload', (e) => { if (state.dirty || state.busy) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Prijava ---------- */
function showLogin(overlay = false) {
  return new Promise((resolve) => {
    const msg = h('p', { class: 'login__msg', role: 'alert' });
    const input = h('input', { type: 'password', id: 'pw', name: 'password', autocomplete: 'current-password', required: true, maxlength: '200' });
    const eye = h('button', { type: 'button', class: 'pw__toggle', 'aria-label': 'Prikaži lozinku', onclick: () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      eye.setAttribute('aria-label', show ? 'Sakrij lozinku' : 'Prikaži lozinku');
      eye.replaceChildren(icon(show ? 'eyeOff' : 'eye'));
      input.focus();
    } }, icon('eye'));
    const btn = h('button', { class: 'btn btn--gold btn--block', type: 'submit', text: 'Prijava' });
    const form = h('form', { class: 'login__card', novalidate: true },
      h('img', { class: 'login__logo', src: '/assets/img/ui/logo-white.webp', alt: 'SK Target Travnik', width: '600', height: '216' }),
      h('h1', { text: overlay ? 'Sesija je istekla' : 'Admin panel' }),
      h('p', { class: 'login__sub', text: overlay ? 'Prijavite se ponovo. Vaše izmjene su sačuvane u ovom prozoru.' : 'Uređivanje sajta SK Target Travnik' }),
      h('label', { class: 'label', for: 'pw', text: 'Lozinka' }),
      h('div', { class: 'pw' }, input, eye),
      btn,
      msg,
    );
    const wrap = h('main', { class: overlay ? 'login login--overlay' : 'login' }, form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!input.value) { msg.textContent = 'Upišite lozinku.'; input.focus(); return; }
      btn.disabled = true;
      btn.textContent = 'Prijavljujem…';
      msg.textContent = '';
      try {
        await api('login', { method: 'POST', body: { password: input.value } });
        wrap.remove();
        resolve();
      } catch (err) {
        msg.textContent = err.message;
        input.select();
      } finally {
        btn.disabled = false;
        btn.textContent = 'Prijava';
      }
    });
    if (overlay) document.body.append(wrap);
    else $('#app').replaceChildren(wrap);
    $('#app').removeAttribute('aria-busy');
    $('#app').classList.remove('boot');
    input.focus();
  });
}

/* ---------- Pokretanje ---------- */
async function boot() {
  try {
    const r = await fetch('/api/session', { credentials: 'same-origin' });
    if (r.status === 503) {
      const d = await r.json().catch(() => ({}));
      return fatal(d.error || 'Admin nije podešen.');
    }
    if (r.status !== 200) await showLogin();
    await load();
  } catch (e) {
    fatal(e.message || 'Server nije dostupan.');
  }
}

function fatal(text) {
  $('#app').classList.remove('boot');
  $('#app').removeAttribute('aria-busy');
  $('#app').replaceChildren(h('main', { class: 'login' }, h('div', { class: 'login__card' },
    h('img', { class: 'login__logo', src: '/assets/img/ui/logo-white.webp', alt: 'SK Target Travnik', width: '600', height: '216' }),
    h('h1', { text: 'Admin nije dostupan' }),
    h('p', { class: 'login__sub', text }),
    h('button', { class: 'btn btn--gold btn--block', type: 'button', text: 'Pokušaj ponovo', onclick: () => location.reload() }),
  )));
}

async function load() {
  const data = await api('content');
  state.content = data.content;
  state.sha = data.sha;
  state.mode = data.mode;
  state.dirty = false;
  state.fresh = new WeakMap();
  const hash = location.hash.slice(1);
  if (SCHEMA.fields[hash]) state.section = hash;
  renderApp();
}

/* ---------- Vlastite kontrole (bez browserovih: padajući meni, kalendar, potvrda, oblačići) ---------- */

/* Oblačić: svaki title iz h() postaje data-tip i prikazuje se ovdje, u stilu admina. */
const tipEl = h('div', { class: 'tip', role: 'tooltip', 'aria-hidden': 'true' });
let tipTarget = null;
let tipTimer;
function showTip(target) {
  tipTarget = target;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => {
    if (tipTarget !== target || !target.isConnected) return;
    if (!tipEl.isConnected) document.body.append(tipEl);
    tipEl.textContent = target.dataset.tip;
    const r = target.getBoundingClientRect();
    const tw = tipEl.offsetWidth;
    const th = tipEl.offsetHeight;
    const below = r.top < th + 14;
    const x = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2));
    tipEl.style.left = `${x}px`;
    tipEl.style.top = `${below ? r.bottom + 8 : r.top - th - 8}px`;
    tipEl.classList.toggle('is-below', below);
    tipEl.classList.add('is-on');
  }, 350);
}
function hideTip() { clearTimeout(tipTimer); tipTarget = null; tipEl.classList.remove('is-on'); }
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch') return;
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (t && t.dataset.tip) { if (t !== tipTarget) showTip(t); } else if (tipTarget) hideTip();
});
document.addEventListener('focusin', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && t.matches(':focus-visible') && t.dataset.tip) showTip(t); else hideTip(); });
['pointerdown', 'scroll', 'keydown'].forEach((ev) => window.addEventListener(ev, hideTip, true));

/* Potvrda u stilu admina (umjesto window.confirm). Vraća Promise<boolean>. */
function confirmDialog(text, okLabel, cancelLabel = 'Odustani') {
  return new Promise((resolve) => {
    const back = document.activeElement;
    const cancel = h('button', { class: 'btn btn--ghost', type: 'button' }, cancelLabel);
    const ok = h('button', { class: 'btn btn--gold', type: 'button' }, okLabel);
    const card = h('div', { class: 'dlg__card', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': text },
      h('p', { class: 'dlg__text', text }), h('div', { class: 'dlg__btns' }, cancel, ok));
    const dlg = h('div', { class: 'dlg' }, card);
    const done = (v) => {
      dlg.classList.remove('is-open');
      document.removeEventListener('keydown', onKey, true);
      setTimeout(() => dlg.remove(), 250);
      if (back && back.focus) back.focus({ preventScroll: true });
      resolve(v);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); done(false); }
      else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === ok ? cancel : ok).focus(); }
    };
    cancel.addEventListener('click', () => done(false));
    ok.addEventListener('click', () => done(true));
    dlg.addEventListener('pointerdown', (e) => { if (e.target === dlg) done(false); });
    document.addEventListener('keydown', onKey, true);
    document.body.append(dlg);
    requestAnimationFrame(() => { dlg.classList.add('is-open'); cancel.focus({ preventScroll: true }); });
  });
}

/* Zatvaranje otvorenog menija ili kalendara klikom van njega. */
function onOutside(wrap, close) {
  const fn = (e) => { if (!wrap.contains(e.target)) close(false); };
  document.addEventListener('pointerdown', fn, true);
  return () => document.removeEventListener('pointerdown', fn, true);
}

/* Padajući meni (umjesto <select>). */
function ddSelect({ id, options, value, onChange, iconSrc }) {
  let cur = value;
  let off = null;
  const ico = (v) => (iconSrc && iconSrc(v) ? h('img', { class: 'dd__ico', alt: '', src: iconSrc(v) }) : null);
  const label = h('span', { class: 'dd__label' });
  const btn = h('button', { type: 'button', id, class: 'dd__btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' }, label, icon('down', 'ico dd__chev'));
  const list = h('ul', { class: 'dd__list', role: 'listbox' });
  const wrap = h('div', { class: 'dd' }, btn, list);
  const items = () => $$('.dd__opt', list);
  const paint = () => {
    const o = options.find(([v]) => v === cur) || options[0];
    label.replaceChildren(...[ico(o[0]), h('span', { text: o[1] })].filter(Boolean));
    list.replaceChildren(...options.map(([v, l]) => h('li', {
      role: 'option', class: 'dd__opt', tabindex: '-1', 'aria-selected': String(v === cur), dataset: { v },
      onclick: () => choose(v),
    }, ico(v), h('span', { text: l }), v === cur ? icon('check', 'ico dd__tick') : null)));
  };
  const isOpen = () => wrap.classList.contains('is-open');
  const open = () => {
    if (isOpen()) return;
    wrap.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    const s = $('[aria-selected="true"]', list) || items()[0];
    if (s) s.focus({ preventScroll: true });
    off = onOutside(wrap, close);
  };
  function close(focus) {
    if (!isOpen()) return;
    wrap.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    if (off) { off(); off = null; }
    if (focus) btn.focus({ preventScroll: true });
  }
  const choose = (v) => { const changed = v !== cur; cur = v; paint(); close(true); if (changed) onChange(v); };
  btn.addEventListener('click', () => (isOpen() ? close(false) : open()));
  btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
  list.addEventListener('keydown', (e) => {
    const all = items();
    const i = all.indexOf(document.activeElement);
    const go = (k) => { e.preventDefault(); all[(k + all.length) % all.length].focus({ preventScroll: true }); };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(all.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i >= 0) choose(all[i].dataset.v); }
    else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') close(false);
  });
  paint();
  return wrap;
}

/* Datum (i vrijeme) s vlastitim kalendarom. Vrijednost: GGGG-MM-DD ili GGGG-MM-DDTHH:MM. */
const MONTHS = ['Januar', 'Februar', 'Mart', 'April', 'Maj', 'Juni', 'Juli', 'August', 'Septembar', 'Oktobar', 'Novembar', 'Decembar'];
const WEEK = ['Po', 'Ut', 'Sr', 'Če', 'Pe', 'Su', 'Ne'];
const pad2 = (n) => String(n).padStart(2, '0');
function datePicker({ id, value, withTime, onChange }) {
  const [isoD = '', isoT = ''] = String(value || '').split('T');
  const toShow = (iso) => { const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return r ? `${r[3]}.${r[2]}.${r[1]}` : ''; };
  const parseD = (s) => {
    const r = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})\.?$/.exec(s.trim());
    if (!r) return null;
    const dt = new Date(+r[3], +r[2] - 1, +r[1]);
    return dt.getDate() === +r[1] && dt.getMonth() === +r[2] - 1 ? dt : null;
  };
  const parseT = (s) => { const r = /^(\d{1,2})[:.]?(\d{2})$/.exec(s.trim()); return r && +r[1] < 24 && +r[2] < 60 ? `${pad2(+r[1])}:${r[2]}` : null; };
  const isoOf = (dt) => `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;

  const dIn = h('input', { id, type: 'text', class: 'dp__date', inputmode: 'numeric', placeholder: 'DD.MM.GGGG', maxlength: '11', autocomplete: 'off', spellcheck: 'false' });
  dIn.value = toShow(isoD);
  const tIn = withTime ? h('input', { type: 'text', class: 'dp__time', inputmode: 'numeric', placeholder: 'SS:MM', maxlength: '5', autocomplete: 'off', 'aria-label': 'Vrijeme (sati:minute)' }) : null;
  if (tIn) tIn.value = isoT.slice(0, 5);
  const calBtn = h('button', { type: 'button', class: 'btn btn--icon dp__btn', 'aria-label': 'Otvori kalendar', title: 'Kalendar', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, icon('calendar'));
  const prev = h('button', { type: 'button', class: 'cal__nav', 'aria-label': 'Prethodno' }, icon('left'));
  const next = h('button', { type: 'button', class: 'cal__nav', 'aria-label': 'Sljedeće' }, icon('right'));
  const title = h('button', { type: 'button', class: 'cal__title' });
  const week = h('div', { class: 'cal__week', 'aria-hidden': 'true' }, WEEK.map((w) => h('span', { text: w })));
  const grid = h('div', { class: 'cal__grid' });
  const todayBtn = h('button', { type: 'button', class: 'cal__today', text: 'Danas' });
  const pop = h('div', { class: 'cal', role: 'dialog', 'aria-label': 'Kalendar' }, h('div', { class: 'cal__head' }, prev, title, next), week, grid, todayBtn);
  const wrap = h('div', { class: 'dp' }, h('div', { class: 'dp__row' }, dIn, tIn, calBtn), pop);

  const emit = () => {
    const dt = parseD(dIn.value);
    const t = tIn ? parseT(tIn.value || '00:00') : null;
    dIn.classList.toggle('is-bad', !!dIn.value.trim() && !dt);
    if (tIn) tIn.classList.toggle('is-bad', !!tIn.value.trim() && !t);
    if (!dIn.value.trim()) { onChange(''); return; }
    if (!dt || (tIn && !t)) return;
    onChange(tIn ? `${isoOf(dt)}T${t}` : isoOf(dt));
  };
  dIn.addEventListener('input', emit);
  if (tIn) {
    tIn.addEventListener('input', () => {
      const digits = tIn.value.replace(/\D/g, '').slice(0, 4);
      if (/^\d{3,4}$/.test(digits) && !tIn.value.includes(':')) tIn.value = `${digits.slice(0, 2)}:${digits.slice(2)}`;
      emit();
    });
    tIn.addEventListener('blur', () => { const t = parseT(tIn.value); if (t) { tIn.value = t; tIn.classList.remove('is-bad'); } });
  }
  dIn.addEventListener('blur', () => { const dt = parseD(dIn.value); if (dt) dIn.value = toShow(isoOf(dt)); });

  const today = new Date();
  let view = 'days';
  let y = today.getFullYear();
  let m = today.getMonth();
  let sel = null;
  let off = null;
  const cell = (text, cls, onPick, label) => h('button', { type: 'button', class: `cal__cell${cls ? ` ${cls}` : ''}`, 'aria-label': label || false, onclick: onPick }, text);
  const focusFirst = () => { const f = $('.is-sel', grid) || $('.is-today', grid) || $('.cal__cell:not(.is-out)', grid); if (f) f.focus({ preventScroll: true }); };
  const render = (keep) => {
    grid.className = `cal__grid${view === 'days' ? '' : ' cal__grid--wide'}`;
    week.hidden = view !== 'days';
    const cells = [];
    if (view === 'years') {
      const start = Math.floor(y / 12) * 12;
      title.textContent = `${start} – ${start + 11}`;
      for (let k = start; k < start + 12; k++) cells.push(cell(String(k), [sel && sel.getFullYear() === k ? 'is-sel' : '', k === today.getFullYear() ? 'is-today' : ''].join(' ').trim(), () => { y = k; view = 'months'; render(true); }));
    } else if (view === 'months') {
      title.textContent = String(y);
      MONTHS.forEach((name, k) => cells.push(cell(name.slice(0, 3), sel && sel.getFullYear() === y && sel.getMonth() === k ? 'is-sel' : '', () => { m = k; view = 'days'; render(true); }, `${name} ${y}`)));
    } else {
      title.textContent = `${MONTHS[m]} ${y}`;
      const lead = (new Date(y, m, 1).getDay() + 6) % 7;
      const count = new Date(y, m + 1, 0).getDate();
      const total = Math.ceil((lead + count) / 7) * 7;
      for (let k = 0; k < total; k++) {
        const dt = new Date(y, m, k - lead + 1);
        const cls = [dt.getMonth() !== m ? 'is-out' : '', sel && dt.toDateString() === sel.toDateString() ? 'is-sel' : '', dt.toDateString() === today.toDateString() ? 'is-today' : ''].filter(Boolean).join(' ');
        cells.push(cell(String(dt.getDate()), cls, () => pick(dt), `${dt.getDate()}. ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`));
      }
    }
    grid.replaceChildren(...cells);
    if (keep) focusFirst();
  };
  const pick = (dt) => {
    dIn.value = toShow(isoOf(dt));
    if (tIn && !tIn.value.trim()) tIn.value = '00:00';
    emit();
    close(true);
  };
  const step = (dir) => {
    if (view === 'years') y += dir * 12;
    else if (view === 'months') y += dir;
    else { m += dir; if (m < 0) { m = 11; y -= 1; } if (m > 11) { m = 0; y += 1; } }
    render(false);
  };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  title.addEventListener('click', () => { view = view === 'days' ? 'months' : 'years'; render(true); });
  todayBtn.addEventListener('click', () => pick(today));
  const isOpen = () => pop.classList.contains('is-open');
  const open = () => {
    sel = parseD(dIn.value);
    const base = sel || today;
    y = base.getFullYear(); m = base.getMonth(); view = 'days';
    render(false);
    pop.classList.add('is-open');
    calBtn.setAttribute('aria-expanded', 'true');
    off = onOutside(wrap, close);
    requestAnimationFrame(focusFirst);
  };
  function close(focus) {
    if (!isOpen()) return;
    pop.classList.remove('is-open');
    calBtn.setAttribute('aria-expanded', 'false');
    if (off) { off(); off = null; }
    if (focus) calBtn.focus({ preventScroll: true });
  }
  calBtn.addEventListener('click', () => (isOpen() ? close(false) : open()));
  wrap.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    if (!e.target.classList.contains('cal__cell')) return;
    const all = $$('.cal__cell', grid);
    const i = all.indexOf(e.target);
    const cols = view === 'days' ? 7 : 4;
    const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    if (mv && all[i + mv]) { e.preventDefault(); all[i + mv].focus({ preventScroll: true }); }
  });
  return wrap;
}

/* ---------- Glavni izgled ---------- */
function renderApp() {
  const top = h('header', { class: 'top' },
    h('a', { class: 'top__brand', href: '/', target: '_blank', rel: 'noopener', title: 'Otvori sajt' },
      h('img', { src: '/assets/img/ui/logo-white.webp', alt: 'SK Target', width: '600', height: '216' }), h('span', { text: 'Admin' })),
    h('span', { class: 'status', 'data-status': true }),
    h('div', { class: 'top__actions' },
      h('button', { class: 'btn btn--ghost', type: 'button', onclick: preview, title: 'Pogledaj sajt sa izmjenama prije objave' }, icon('eye'), h('span', { text: 'Pregled' })),
      h('button', { class: 'btn btn--gold', type: 'button', 'data-save': true, onclick: save, title: 'Ctrl+S' }, icon('check'), h('span', { text: 'Sačuvaj i objavi' }), h('span', { class: 'btn__short', text: 'Sačuvaj' })),
      h('button', { class: 'btn btn--icon', type: 'button', onclick: logout, 'aria-label': 'Odjava', title: 'Odjava' }, icon('logout')),
    ),
  );
  const side = h('nav', { class: 'side', 'aria-label': 'Dijelovi sajta' },
    Object.entries(SCHEMA.fields).map(([key, f]) => h('button', {
      type: 'button', class: 'side__btn', 'aria-current': state.section === key ? 'page' : false, dataset: { section: key },
      onclick: () => { state.section = key; history.replaceState(null, '', `#${key}`); renderApp(); $('.main').scrollTo(0, 0); window.scrollTo(0, 0); },
    }, icon(f.icon || 'layout'), h('span', { class: 'side__label', text: f.label }), h('span', { class: 'badge', hidden: true }))));
  const main = h('main', { class: 'main', id: 'main' }, renderSection(state.section));
  const note = state.mode === 'local' ? h('p', { class: 'devnote', text: 'Lokalni način rada: izmjene se pišu u fajlove na ovom računaru, ne na GitHub.' }) : null;
  $('#app').classList.remove('boot');
  $('#app').removeAttribute('aria-busy');
  $('#app').replaceChildren(h('div', { class: 'shell' }, top, side, h('div', { class: 'content' }, note, main)));
  setStatus();
  refreshBadges();
}

// Broj tekstualnih polja kojima nedostaje neki od tri jezika, po sekcijama.
function missing(f, v) {
  if (!v) return 0;
  if (f.type === 'i18n') { const n = CONTENT_LANGS.filter(({ code }) => (v[code] || '').trim()).length; return n && n < CONTENT_LANGS.length ? 1 : 0; }
  if (f.type === 'object') return Object.entries(f.fields).reduce((n, [k, sub]) => n + missing(sub, v[k]), 0);
  if (f.type === 'list' && Array.isArray(v)) return v.reduce((n, it) => n + missing({ type: 'object', fields: f.item }, it), 0);
  return 0;
}
function refreshBadges() {
  $$('.side__btn').forEach((b) => {
    const key = b.dataset.section;
    const n = missing(SCHEMA.fields[key], state.content[key]);
    const badge = $('.badge', b);
    badge.hidden = !n;
    badge.textContent = n;
    badge.dataset.tip = n ? `${n} polja nemaju upisana sva tri jezika` : '';
  });
}

/* ---------- Sekcija ---------- */
function renderSection(key) {
  currentListRefresh = null;
  const f = SCHEMA.fields[key];
  const value = state.content[key];
  const head = h('header', { class: 'main__head' },
    h('h1', { text: f.label }),
    f.help ? h('p', { class: 'main__help', text: f.help }) : null,
    h('p', { class: 'main__lang', text: 'Tekst upišite na sva tri jezika: jezik mijenjate dugmadima BOS / ENG / DEU ispod polja. Bez sva tri jezika izmjene se ne mogu sačuvati.' }));
  let body;
  if (f.type === 'object') body = h('div', { class: 'panel' }, renderFields(f.fields, value, key));
  else if (f.gallery) body = renderGallery(f, value, key);
  else body = renderList(f, value, key);
  return h('section', { class: 'section', 'aria-labelledby': 'sec-title' }, head, body);
}

function renderFields(fields, obj, base) {
  return Object.entries(fields).map(([k, def]) => renderField(def, obj, k, `${base}.${k}`));
}

let uid = 0;
function renderField(def, obj, key, path) {
  const id = `f${++uid}`;
  const label = h('label', { class: 'label', for: id }, def.label, def.optional ? h('span', { class: 'opt', text: ' (nije obavezno)' }) : null);
  const help = def.help ? h('p', { class: 'help', text: def.help }) : null;
  const err = h('p', { class: 'err', role: 'alert' });
  const row = (control, extra) => h('div', { class: 'field', dataset: { path } }, label, control, extra || null, help, err);
  const set = (v) => { obj[key] = v; row.el && row.el.classList.remove('has-error'); markDirty(); };

  switch (def.type) {
    case 'i18n': {
      if (!obj[key] || typeof obj[key] !== 'object') obj[key] = { bs: '', en: '', de: '' };
      const val = obj[key];
      // Jezik se može promijeniti i odmah ispod polja (BOS / ENG / DEU), bez prebacivanja gore u zaglavlju.
      let lang = state.fieldLang[path] || 'bs';
      const counter = h('span', { class: 'count' });
      const dots = h('span', { class: 'langs', role: 'group', 'aria-label': 'Jezik ovog polja' });
      let control;
      const paintDots = () => dots.replaceChildren(...CONTENT_LANGS.map((l) => h('button', {
        type: 'button', class: `langs__dot${val[l.code] ? ' is-done' : ''}${l.code === lang ? ' is-current' : ''}`,
        'aria-pressed': String(l.code === lang), title: val[l.code] ? `${l.label}: upisano` : `${l.label}: nije upisano`, text: l.label,
        onclick: () => { lang = l.code; state.fieldLang[path] = lang; showLang(); control.focus(); },
      })));
      const update = () => { counter.textContent = `${(val[lang] || '').length}/${def.max}`; counter.classList.toggle('is-over', (val[lang] || '').length > def.max); paintDots(); };
      const showLang = () => {
        control.lang = lang;
        control.placeholder = lang !== 'bs' && val.bs ? `BOS: ${val.bs.slice(0, 140)}` : '';
        control.value = val[lang] || '';
        if (def.multiline) grow(control);
        update();
      };
      const attrs = {
        id, lang, maxlength: String(def.max + 50),
        oninput: (e) => { val[lang] = e.target.value; update(); set(val); if (def.multiline) grow(e.target); onTitleChange(); },
      };
      control = def.multiline ? h('textarea', { ...attrs, rows: '3' }) : h('input', { ...attrs, type: 'text' });
      showLang();
      if (def.multiline) requestAnimationFrame(() => grow(control));
      const el = row(control, h('div', { class: 'field__meta' }, dots, counter));
      row.el = el;
      return el;
    }
    case 'image': return imageField(def, obj, key, path, id, label, help, err);
    case 'images': return imagesField(def, obj, key, path, id, label, help, err);
    case 'pdf': return pdfField(def, obj, key, path, id, label, help, err);
    case 'select': {
      if (!def.options.some(([v]) => v === obj[key])) obj[key] = def.options[0][0];
      const control = ddSelect({ id, options: def.options, value: obj[key], iconSrc: (v) => STAT_ICON_SRC[v] || '', onChange: (v) => { set(v); onTitleChange(); } });
      const el = row(control);
      row.el = el;
      return el;
    }
    case 'list': {
      // Lista unutar sekcije (npr. odjeljci politike privatnosti).
      if (!Array.isArray(obj[key])) obj[key] = [];
      const el = h('div', { class: 'field field--list', dataset: { path } }, h('p', { class: 'label', text: def.label }), help, renderList(def, obj[key], path), err);
      row.el = el;
      return el;
    }
    case 'date': case 'datetime': {
      const el = row(datePicker({ id, value: obj[key], withTime: def.type === 'datetime', onChange: (v) => { set(v); onTitleChange(); } }));
      row.el = el;
      return el;
    }
    default: {
      const types = { email: 'email', tel: 'tel', url: 'url', date: 'date', datetime: 'datetime-local', id: 'text', text: 'text' };
      const control = h('input', {
        id, type: types[def.type] || 'text', maxlength: String((def.max || (def.type === 'url' ? 2000 : 300)) + 20),
        inputmode: def.type === 'tel' ? 'tel' : false, spellcheck: def.type === 'url' || def.type === 'id' || def.type === 'email' ? 'false' : false,
        placeholder: def.type === 'url' ? 'https://…' : def.type === 'tel' ? '+387 6x xxx xxx' : '',
        oninput: (e) => { set(e.target.value); onTitleChange(); },
      });
      control.value = obj[key] || '';
      let extra = null;
      if (def.type === 'url') {
        const open = h('a', { class: 'btn btn--icon btn--small', target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Otvori link', title: 'Otvori link' }, icon('external'));
        const sync = () => { const ok = /^https?:\/\//.test(control.value); open.hidden = !ok; if (ok) open.href = control.value; };
        control.addEventListener('input', sync);
        sync();
        const el = row(h('div', { class: 'with-btn' }, control, open));
        row.el = el;
        return el;
      }
      const el = row(control, extra);
      row.el = el;
      return el;
    }
  }
}

function grow(t) { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight + 4, 640)}px`; }

/* ---------- Slike i PDF ---------- */
function imageField(def, obj, key, path, id, label, help, err) {
  const img = h('img', { class: 'img-field__img', alt: '', src: fileUrl(obj[key]), loading: 'lazy' });
  const status = h('span', { class: 'img-field__status' });
  const input = h('input', { id, type: 'file', accept: 'image/*', class: 'sr-only' });
  const el = h('div', { class: 'field', dataset: { path } }, label,
    h('div', { class: 'img-field' },
      h('div', { class: 'img-field__preview' }, img),
      h('div', { class: 'img-field__side' },
        h('label', { class: 'btn btn--ghost', for: id }, icon('upload'), h('span', { text: obj[key] ? 'Zamijeni sliku' : 'Učitaj sliku' })),
        input,
        status,
        h('p', { class: 'hint', text: `Slika se sama smanji (najviše ${def.maxSide}px) i pretvori u WebP.` }))),
    help, err);
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    status.textContent = 'Obrađujem…';
    try {
      const up = await uploadImage(file, def);
      obj[key] = up.path;
      img.src = fileUrl(up.path);
      status.textContent = 'Učitano ✓';
      el.classList.remove('has-error');
      markDirty();
      onTitleChange();
    } catch (e) {
      status.textContent = '';
      toast(e.message, 'err', 7000);
    }
  });
  return el;
}

// Više slika u jednom polju (fotografije u članku): dodavanje više odjednom, redoslijed, brisanje.
function imagesField(def, obj, key, path, id, label, help, err) {
  if (!Array.isArray(obj[key])) obj[key] = [];
  const list = obj[key];
  const input = h('input', { id, type: 'file', accept: 'image/*', multiple: true, class: 'sr-only' });
  const status = h('span', { class: 'img-field__status', role: 'status' });
  const addLabel = h('label', { class: 'btn btn--ghost', for: id }, icon('upload'), h('span', { text: 'Dodaj fotografije' }));
  const grid = h('ol', { class: 'gallery__grid gallery__grid--sm' });
  const paint = () => {
    grid.replaceChildren(...list.map((p, i) => h('li', { class: 'tile', dataset: { path: `${path}[${i + 1}]` } },
      h('img', { src: fileUrl(p), alt: `Fotografija ${i + 1}`, loading: 'lazy' }),
      h('span', { class: 'tile__num', text: i + 1 }),
      h('div', { class: 'tile__tools' },
        h('button', { type: 'button', class: 'btn btn--icon btn--small', 'aria-label': `Pomjeri fotografiju ${i + 1} lijevo`, disabled: i === 0, onclick: () => { move(list, i, -1); markDirty(); paint(); } }, icon('left')),
        h('button', { type: 'button', class: 'btn btn--icon btn--small', 'aria-label': `Pomjeri fotografiju ${i + 1} desno`, disabled: i === list.length - 1, onclick: () => { move(list, i, 1); markDirty(); paint(); } }, icon('right')),
        deleteButton(`Obriši fotografiju ${i + 1}`, () => { list.splice(i, 1); markDirty(); paint(); })))));
    addLabel.hidden = !!def.max && list.length >= def.max;
    status.textContent = list.length ? `${list.length} / ${def.max}` : 'Još nema fotografija.';
  };
  input.addEventListener('change', async () => {
    const files = [...input.files].filter((fl) => !fl.type || fl.type.startsWith('image/'));
    input.value = '';
    const room = (def.max || 24) - list.length;
    if (files.length > room) toast(`Članak može imati najviše ${def.max} fotografija. Dodaje se ${room}.`, 'warn');
    let n = 0;
    for (const file of files.slice(0, room)) {
      status.textContent = `Učitavam ${++n}/${Math.min(files.length, room)}…`;
      try {
        const up = await uploadImage(file, def);
        list.push(up.path);
        markDirty();
        paint();
      } catch (e) { toast(e.message, 'err', 7000); }
    }
    paint();
  });
  paint();
  return h('div', { class: 'field', dataset: { path } }, label,
    h('div', { class: 'imgs__bar' }, addLabel, input, status),
    grid, help, err);
}

function pdfField(def, obj, key, path, id, label, help, err) {
  const name = h('span', { class: 'pdf__name' });
  const remove = h('button', { type: 'button', class: 'btn btn--ghost btn--small', text: 'Ukloni', onclick: () => { obj[key] = ''; paint(); markDirty(); } });
  const link = h('a', { class: 'btn btn--ghost btn--small', target: '_blank', rel: 'noopener', text: 'Otvori' });
  const input = h('input', { id, type: 'file', accept: 'application/pdf', class: 'sr-only' });
  const paint = () => {
    const v = obj[key];
    name.textContent = v ? v.split('/').pop() : 'Nema PDF-a (na sajtu piše "Uskoro")';
    remove.hidden = !v;
    link.hidden = !v;
    if (v) link.href = fileUrl(v);
  };
  paint();
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    if (file.type && file.type !== 'application/pdf') return toast('Izaberite PDF fajl.', 'err');
    if (file.size > 3.2e6) return toast('PDF je prevelik (najviše 3 MB). Smanjite ga npr. na ilovepdf.com/compress_pdf.', 'err', 9000);
    name.textContent = 'Učitavam…';
    try {
      const up = await uploadBlob(file, 'pdf', file.name);
      state.previews.set(up.path, URL.createObjectURL(file));
      obj[key] = up.path;
      paint();
      markDirty();
    } catch (e) { paint(); toast(e.message, 'err', 7000); }
  });
  return h('div', { class: 'field', dataset: { path } }, label,
    h('div', { class: 'pdf' }, icon('file'), name, link, remove, h('label', { class: 'btn btn--ghost btn--small', for: id }, icon('upload'), h('span', { text: 'Učitaj PDF' })), input),
    help, err);
}

async function decode(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* probaj preko <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

const toBlob = (canvas, type, q) => new Promise((r) => canvas.toBlob(r, type, q));

async function processImage(file, maxSide, keepAlpha) {
  let src;
  try { src = await decode(file); } catch { throw new Error(`Ne mogu otvoriti sliku "${file.name}". Probajte JPG ili PNG.`); }
  const w0 = src.width || src.naturalWidth;
  const h0 = src.height || src.naturalHeight;
  let scale = Math.min(1, maxSide / Math.max(w0, h0));
  for (let attempt = 0; attempt < 4; attempt++) {
    const w = Math.max(1, Math.round(w0 * scale));
    const hgt = Math.max(1, Math.round(h0 * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = hgt;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, w, hgt);
    const q = [0.82, 0.74, 0.66, 0.6][attempt];
    let blob = await toBlob(canvas, 'image/webp', q);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, keepAlpha ? 'image/png' : 'image/jpeg', q + 0.05);
    if (blob && blob.size <= 2.3e6) {
      if (src.close) src.close();
      const kind = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
      return { blob, kind };
    }
    scale *= 0.8;
  }
  throw new Error(`Slika "${file.name}" je prevelika i nakon smanjivanja.`);
}

const toBase64 = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1] || '');
  r.onerror = () => reject(new Error('Ne mogu pročitati fajl.'));
  r.readAsDataURL(blob);
});

async function uploadBlob(blob, kind, name) {
  state.busy++;
  setStatus();
  try {
    const data = await toBase64(blob);
    const up = await api('upload', { method: 'POST', body: { kind, name, data } });
    state.uploads.set(up.path, up.sha);
    return up;
  } finally {
    state.busy--;
    setStatus();
  }
}

async function uploadImage(file, def, nameSuffix = '') {
  if (file.type && !file.type.startsWith('image/')) throw new Error(`"${file.name}" nije slika.`);
  const { blob, kind } = await processImage(file, def.maxSide || 1600, def.keepAlpha);
  const up = await uploadBlob(blob, kind, file.name.replace(/\.[^.]+$/, '') + nameSuffix);
  state.previews.set(up.path, URL.createObjectURL(blob));
  return up;
}

/* ---------- Liste (vijesti, FAQ, sponzori…) ---------- */
function emptyItem(fields) {
  const it = {};
  for (const [k, def] of Object.entries(fields)) {
    if (def.type === 'i18n') it[k] = { bs: '', en: '', de: '' };
    else if (def.type === 'select') it[k] = def.options[0][0];
    else if (def.type === 'date') it[k] = new Date().toISOString().slice(0, 10);
    else if (def.type === 'images' || def.type === 'list') it[k] = [];
    else it[k] = '';
  }
  return it;
}

let currentListRefresh = null;
function onTitleChange() { if (currentListRefresh) currentListRefresh(); }

function renderList(f, arr, key) {
  const list = Array.isArray(arr) ? arr : (state.content[key] = []);
  const wrap = h('div', { class: 'list' });
  const titles = [];
  const paint = () => {
    titles.length = 0;
    const bar = h('div', { class: 'list__bar' },
      h('span', { class: 'list__count', text: `${list.length} ${plural(list.length)}${f.max ? ` (najviše ${f.max})` : ''}` }),
      h('button', {
        type: 'button', class: 'btn btn--gold btn--small', disabled: !!f.max && list.length >= f.max && !f.autoDrop,
        onclick: () => {
          const it = emptyItem(f.item);
          const fresh = { wasDirty: state.dirty, before: JSON.stringify(state.content), dropped: null, droppedAt: -1 };
          // Puna lista (npr. 15 vijesti): najstarija (po datumu) se sama ukloni; "Otkaži" je vraća.
          if (f.max && list.length >= f.max) {
            if (!f.autoDrop) return;
            const by = f.autoDrop;
            const oldest = list.reduce((a, b) => (String(b[by] || '') < String(a[by] || '') ? b : a));
            fresh.droppedAt = list.indexOf(oldest);
            fresh.dropped = oldest;
            list.splice(fresh.droppedAt, 1);
            state.open.delete(idOf(oldest));
            const name = (f.itemLabel && (f.itemLabel(oldest, 'bs') || '')) || '';
            toast(`Može biti najviše ${f.max}, pa je najstarija uklonjena${name ? `: „${name.slice(0, 70)}”` : ''}. „Otkaži” je vraća.`, 'warn', 9000);
          }
          state.fresh.set(it, fresh);
          if (f.newFirst) list.unshift(it); else list.push(it);
          state.open.add(idOf(it));
          markDirty();
          paint();
          const el = $(`[data-item="${idOf(it)}"]`, wrap);
          if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); const first = $('input, textarea', el); if (first) first.focus({ preventScroll: true }); }
        },
      }, icon('plus'), h('span', { text: 'Dodaj' })));
    const items = list.map((it, i) => {
      const id = idOf(it);
      const open = state.open.has(id);
      const title = h('span', { class: 'item__title' });
      const thumbSrc = it.image || it.logo || null;
      const thumb = thumbSrc !== null ? h('img', { class: 'item__thumb', alt: '', src: fileUrl(thumbSrc) }) : null;
      titles.push(() => {
        const t = f.itemLabel ? f.itemLabel(it, state.lang) || f.itemLabel(it, 'bs') : '';
        title.textContent = t || '(bez naslova)';
        title.classList.toggle('is-empty', !t);
        if (thumb) thumb.src = fileUrl(it.image || it.logo);
      });
      const path = `${key}[${i + 1}]`;
      const del = confirmButton('Obriši', () => { list.splice(i, 1); state.open.delete(id); markDirty(); paint(); });
      // Nova, još nesačuvana stavka: "Otkaži" je uklanja i vraća stanje kakvo je bilo prije dodavanja.
      const fresh = state.fresh.get(it);
      const cancel = () => {
        const at = list.indexOf(it);
        if (at < 0) return;
        list.splice(at, 1);
        if (fresh.dropped) list.splice(Math.min(fresh.droppedAt, list.length), 0, fresh.dropped);
        state.open.delete(id);
        state.fresh.delete(it);
        if (!fresh.wasDirty && JSON.stringify(state.content) === fresh.before) {
          state.dirty = false;
          state.rev++;
          clearErrors();
          setStatus();
          refreshBadges();
        } else markDirty();
        paint();
        toast('Dodavanje je otkazano.', 'ok', 3000);
      };
      const cancelBtn = (cls, text) => h('button', { type: 'button', class: `btn btn--ghost ${cls}`, onclick: cancel }, icon('x'), h('span', { text }));
      const head = h('div', { class: 'item__head' },
        h('button', { type: 'button', class: 'item__toggle', 'aria-expanded': String(open), onclick: () => { if (open) state.open.delete(id); else state.open.add(id); paint(); } },
          h('span', { class: 'item__num', text: `${i + 1}.` }), thumb, title, icon(open ? 'up' : 'down', 'ico item__chev')),
        h('div', { class: 'item__tools' },
          fresh ? cancelBtn('btn--small item__cancel', 'Otkaži') : null,
          key === 'news' ? h('button', { type: 'button', class: 'btn btn--icon btn--small', 'aria-label': 'Pregled članka', title: 'Pregled članka', onclick: () => previewArticle(it) }, icon('eye')) : null,
          h('button', { type: 'button', class: 'btn btn--icon btn--small', 'aria-label': 'Pomjeri gore', title: 'Gore', disabled: i === 0, onclick: () => { move(list, i, -1); markDirty(); paint(); } }, icon('up')),
          h('button', { type: 'button', class: 'btn btn--icon btn--small', 'aria-label': 'Pomjeri dolje', title: 'Dolje', disabled: i === list.length - 1, onclick: () => { move(list, i, 1); markDirty(); paint(); } }, icon('down')),
          del));
      const body = open ? h('div', { class: 'item__body' }, renderFields(f.item, it, path),
        fresh ? h('div', { class: 'item__foot' }, cancelBtn('', key === 'news' ? 'Otkaži dodavanje objave' : 'Otkaži dodavanje'),
          h('span', { class: 'item__foot-note', text: 'Ova stavka još nije sačuvana.' })) : null) : null;
      return h('li', { class: `item${open ? ' is-open' : ''}`, dataset: { item: id, path } }, head, body);
    });
    wrap.replaceChildren(bar, h('ol', { class: 'items' }, items));
    titles.forEach((fn) => fn());
  };
  // Više lista na istoj sekciji (npr. odjeljci i kolačići): svaka osvježava svoje naslove.
  const prevRefresh = currentListRefresh;
  currentListRefresh = () => { if (prevRefresh) prevRefresh(); titles.forEach((fn) => fn()); };
  paint();
  return wrap;
}

const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'stavka' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'stavke' : 'stavki');
function move(arr, i, d) { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; }

// Brisanje slike: odmah, bez potvrde.
function deleteButton(label, action) {
  return h('button', { type: 'button', class: 'btn btn--icon btn--danger btn--small', 'aria-label': label, title: label, onclick: action }, icon('trash'));
}

// Dugme za brisanje stavke traži drugi klik ("Sigurno?") umjesto skočnog prozora.
function confirmButton(label, action, small = true) {
  let armed = false;
  let timer;
  const btn = h('button', { type: 'button', class: `btn btn--icon btn--danger${small ? ' btn--small' : ''}`, 'aria-label': label, title: label }, icon('trash'));
  btn.addEventListener('click', () => {
    if (armed) { clearTimeout(timer); action(); return; }
    armed = true;
    btn.classList.add('is-armed');
    btn.replaceChildren(h('span', { text: 'Sigurno?' }));
    timer = setTimeout(() => { armed = false; btn.classList.remove('is-armed'); btn.replaceChildren(icon('trash')); }, 3000);
  });
  return btn;
}

/* ---------- Galerija ---------- */
function renderGallery(f, arr, key) {
  const list = Array.isArray(arr) ? arr : (state.content[key] = []);
  const wrap = h('div', { class: 'gallery' });
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, id: 'gal-input', class: 'sr-only' });
  const progress = h('p', { class: 'gallery__progress', role: 'status' });

  async function addFiles(files) {
    const imgs = [...files].filter((fl) => !fl.type || fl.type.startsWith('image/'));
    if (!imgs.length) return;
    const room = (f.max || 300) - list.length;
    if (imgs.length > room) toast(`Galerija može imati najviše ${f.max} slika. Dodaje se ${room}.`, 'warn');
    let done = 0;
    for (const file of imgs.slice(0, room)) {
      progress.textContent = `Učitavam ${done + 1}/${Math.min(imgs.length, room)}: ${file.name}`;
      try {
        const full = await uploadImage(file, f.item.src);
        const small = await uploadImage(file, f.item.thumb, '-sm');
        list.push({ src: full.path, thumb: small.path });
        markDirty();
        paint();
      } catch (e) { toast(e.message, 'err', 7000); }
      done++;
    }
    progress.textContent = done ? `Dodano ${done} ${done === 1 ? 'slika' : 'slika'}. Ne zaboravite sačuvati.` : '';
  }
  input.addEventListener('change', () => { const fl = input.files; addFiles(fl).finally(() => { input.value = ''; }); });

  const drop = h('label', { class: 'drop', for: 'gal-input' }, icon('upload'), h('strong', { text: 'Dodaj slike' }), h('span', { text: 'Kliknite ili prevucite slike ovdje. Možete izabrati više slika odjednom.' }));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); });

  const grid = h('ol', { class: 'gallery__grid' });
  function paint() {
    grid.replaceChildren(...list.map((it, i) => h('li', { class: `tile${i < 12 ? '' : ' tile--extra'}`, dataset: { path: `${key}[${i + 1}]` } },
      h('img', { src: fileUrl(it.thumb || it.src), alt: `Slika ${i + 1}`, loading: 'lazy' }),
      h('span', { class: 'tile__num', text: i + 1 }),
      h('div', { class: 'tile__tools' },
        h('button', { type: 'button', class: 'btn btn--icon btn--small', 'aria-label': `Pomjeri sliku ${i + 1} lijevo`, disabled: i === 0, onclick: () => { move(list, i, -1); markDirty(); paint(); } }, icon('left')),
        h('button', { type: 'button', class: 'btn btn--icon btn--small', 'aria-label': `Pomjeri sliku ${i + 1} desno`, disabled: i === list.length - 1, onclick: () => { move(list, i, 1); markDirty(); paint(); } }, icon('right')),
        deleteButton(`Obriši sliku ${i + 1}`, () => { list.splice(i, 1); markDirty(); paint(); })))));
    count.textContent = `${list.length} slika${f.max ? ` (najviše ${f.max})` : ''}. Slike sa tamnijim okvirom vide se tek nakon "Prikaži više".`;
  }
  const count = h('p', { class: 'list__count' });
  paint();
  wrap.append(drop, input, progress, count, grid);
  return wrap;
}

/* ---------- Čuvanje ---------- */
function clearErrors() { $$('.field.has-error, .item.has-error, .tile.has-error').forEach((el) => el.classList.remove('has-error')); $$('.err').forEach((el) => { el.textContent = ''; }); }

function showError(path, message) {
  if (!path) { toast(message, 'err', 9000); return; }
  const parts = path.split('.');
  const section = parts[0].replace(/\[\d+\]$/, '');
  let fieldPath = path;
  const last = parts[parts.length - 1];
  if (CONTENT_LANGS.some((l) => l.code === last)) { fieldPath = parts.slice(0, -1).join('.'); state.fieldLang[fieldPath] = last; }
  if (SCHEMA.fields[section]) state.section = section;
  // Otvori stavku liste u kojoj je greška.
  const m = /^(\w+)\[(\d+)\]/.exec(path);
  if (m && Array.isArray(state.content[m[1]])) { const it = state.content[m[1]][Number(m[2]) - 1]; if (it) state.open.add(idOf(it)); }
  renderApp();
  const el = $(`[data-path="${CSS.escape(fieldPath)}"]`) || (m ? $(`[data-path="${CSS.escape(`${m[1]}[${m[2]}]`)}"]`) : null);
  toast(`${describePath(path)}: ${message}`, 'err', 9000);
  if (el) {
    el.classList.add('has-error');
    const e = $('.err', el);
    if (e) e.textContent = message;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const input = $('input:not([type=file]), textarea, select', el);
    if (input) input.focus({ preventScroll: true });
  }
}

// Svaka vijest dobije adresu članka (iz upisane adrese ili iz naslova), bez kvačica i razmaka.
function fillSlugs() {
  const news = state.content.news || [];
  const slugs = newsSlugs(news);
  let changed = false;
  news.forEach((n, i) => { if (n.slug !== slugs[i]) { n.slug = slugs[i]; changed = true; } });
  return changed;
}

async function save() {
  if (!state.dirty || state.saving || state.busy) return;
  clearErrors();
  // Upisana adresa članka se očisti (npr. "Svečana akademija" → "svecana-akademija").
  (state.content.news || []).forEach((n) => { if (n.slug) n.slug = slugify(n.slug) || n.slug; });
  try {
    validateContent(state.content);
  } catch (e) {
    if (e instanceof ValidationError) return showError(e.path, e.message.split(': ').slice(1).join(': '));
    throw e;
  }
  // Tek kad je sve ispravno: vijesti bez adrese dobiju je iz naslova.
  if (fillSlugs()) renderApp();
  state.saving = true;
  const rev = state.rev;
  setStatus();
  try {
    const used = new Set(collectFiles(state.content));
    const uploads = [...state.uploads].filter(([p]) => used.has(p)).map(([path, sha]) => ({ path, sha }));
    const r = await api('save', { method: 'POST', body: { content: state.content, baseSha: state.sha, uploads } });
    state.sha = r.sha;
    uploads.forEach((u) => state.uploads.delete(u.path));
    state.fresh = new WeakMap();
    state.dirty = state.rev !== rev;
    toast(state.mode === 'local' ? 'Sačuvano i sajt je ponovo napravljen.' : 'Sačuvano. Sajt će biti ažuriran za otprilike minut.', 'ok', 7000);
  } catch (e) {
    if (e.data && e.data.path) showError(e.data.path, e.message.split(': ').slice(1).join(': ') || e.message);
    else toast(e.message, 'err', 9000);
  } finally {
    state.saving = false;
    setStatus();
  }
}

async function logout() {
  if (state.dirty && !(await confirmDialog('Imate nesačuvane izmjene. Odjaviti se ipak?', 'Odjavi se', 'Ostani'))) return;
  try { await api('logout', { method: 'POST', body: {} }); } catch { /* svejedno */ }
  state.dirty = false;
  location.reload();
}

/* ---------- Pregled prije objave ---------- */
const previewOpts = (c) => ({ cupTs: sarajevoToUtc(c.settings && c.settings.cupDate), version: `p${Date.now()}`, year: new Date().getFullYear() });

function preview() {
  let html;
  try {
    const c = state.content;
    // U sekciji Politika privatnosti pregled pokazuje tu stranicu.
    html = state.section === 'privacy' ? renderPrivacy(c, state.lang, previewOpts(c)) : renderPage(c, state.lang, previewOpts(c));
  } catch (e) {
    toast('Pregled nije moguć dok nisu popunjena sva obavezna polja.', 'err');
    return;
  }
  openPreview(html);
}

function previewArticle(item) {
  let html;
  try {
    const c = state.content;
    const entry = newsEntries(c).find((e) => e.n === item);
    html = renderArticle(c, state.lang, entry, previewOpts(c));
  } catch (e) {
    toast('Pregled članka nije moguć dok nisu popunjena obavezna polja vijesti.', 'err');
    return;
  }
  openPreview(html);
}

function openPreview(html) {
  const origin = location.origin;
  html = html.replace(/(\s(?:src|href|poster|data-src-hd|data-src-sd|data-src))="\/(?!\/)/g, `$1="${origin}/`);
  for (const [p, url] of state.previews) html = html.split(`"${origin}/${p}"`).join(`"${url}"`);
  html = html.replace(/<body([^>]*)>/, '<body$1><div class="preview-bar">Pregled · još nije objavljeno</div>');
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const w = window.open(url, '_blank');
  if (!w) toast('Browser je blokirao novi prozor. Dozvolite skočne prozore za ovu stranicu.', 'warn', 8000);
  setTimeout(() => URL.revokeObjectURL(url), 120000);
}

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && state.content) { e.preventDefault(); save(); }
});

boot();

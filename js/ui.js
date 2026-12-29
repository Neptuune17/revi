// Petits outils d'interface : création d'éléments (h), icônes SVG, toasts, dialogues, menus.
import { canSpeak, voicesLoaded, missingVoice, langName } from './util.js';

/**
 * h('button', { class: 'btn', onclick: fn, disabled: true }, 'Texte', autreNoeud)
 * - on* : écouteurs d'événements ; class, style, data-…, aria-… : attributs ;
 * - value, checked, disabled, selected, hidden, innerHTML (à éviter) : propriétés.
 */
export function h(tag, props, ...children) {
  const svgTags = new Set(['svg', 'path', 'circle', 'rect', 'line', 'polyline', 'g', 'text']);
  const el = svgTags.has(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (['value', 'checked', 'disabled', 'selected', 'hidden', 'indeterminate'].includes(k)) el[k] = v;
      else if (k === 'ref' && typeof v === 'function') v(el);
      else el.setAttribute(k === 'className' ? 'class' : k, v === true ? '' : String(v));
    }
  }
  append(el, children);
  return el;
}
function append(el, children) {
  for (const c of children) {
    if (c == null || c === false || c === true) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}
export const clear = (el) => { while (el.firstChild) el.firstChild.remove(); return el; };
/** Remplace les enfants d'un élément (ignore null/false, aplatit les tableaux). */
export function setChildren(el, ...children) { clear(el); append(el, children); return el; }
/** Ajoute des enfants (ignore null/false, aplatit les tableaux). */
export function add(el, ...children) { append(el, children); return el; }

// ---------- Icônes (traits 24x24, dessinées pour l'appli) ----------
const ICONS = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cards: '<rect x="3" y="7" width="14" height="12" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v10"/>',
  learn: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  test: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 9l1.5 1.5L13 8M9 15h6"/>',
  match: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/><path d="M10 7.5h3.5a2 2 0 0 1 2 2V13"/>',
  star: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  starFill: '<path fill="currentColor" d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  shuffle: '<path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.6 0 2.6-1.3 3.4-3M13 10c.8-1.7 1.8-3 3.5-3H20M17 4l3 3-3 3M17 14l3 3-3 3"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.6a2.6 2.6 0 1 1 3.9 2.3c-.8.5-1.3 1-1.3 1.9M12 17v.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  undo: '<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/>',
  flip: '<path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"/><path d="M18 3v3.6h-3.6M6 21v-3.6h3.6"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  cloud: '<path d="M7 18.5h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 1.6A3.3 3.3 0 0 0 7 18.5z"/>',
  text: '<path d="M5 6h14M5 11h14M5 16h9"/>',
  install: '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.5"/><path d="M12 7.5v7M9 11.8l3 3 3-3"/>',
  review: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.8v4M16 2.8v4M9 15l2.2 2.2L15.2 13"/>',
  restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4v4h4"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  folderPlus: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5h5"/>',
  home: '<path d="M4 11.2l8-6.7 8 6.7"/><path d="M6.5 9.5v10h11v-10"/>',
  folders: '<path d="M2.7 10a1.8 1.8 0 0 1 1.8-1.8h3.3l1.8 1.8h5.6a1.8 1.8 0 0 1 1.8 1.8v6.4a1.8 1.8 0 0 1-1.8 1.8H4.5a1.8 1.8 0 0 1-1.8-1.8z"/><path d="M6.5 7.5V6a1.8 1.8 0 0 1 1.8-1.8h3l1.8 1.8h5.6a1.8 1.8 0 0 1 1.8 1.8v6.7a1.8 1.8 0 0 1-1.8 1.8H17"/>',
  sort: '<path d="M7 4.5v15M3.8 16.3L7 19.5l3.2-3.2M13 6.5h7.5M13 11.5h5.5M13 16.5h3.5"/>',
  move: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M9 13.5h6M12.5 11l2.5 2.5-2.5 2.5"/>',
};
export function icon(name, size = 22, extra = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('width', size); el.setAttribute('height', size);
  el.setAttribute('fill', 'none'); el.setAttribute('stroke', 'currentColor');
  el.setAttribute('stroke-width', extra.stroke || 1.9); el.setAttribute('stroke-linecap', 'round'); el.setAttribute('stroke-linejoin', 'round');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ICONS[name] || '';
  return el;
}

// ---------- Toasts ----------
let toastHost;
export function toast(message, { action, onAction, timeout = 3600, kind } = {}) {
  if (!toastHost) { toastHost = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(toastHost); }
  const t = h('div', { class: 'toast' + (kind === 'error' ? ' error' : '') }, h('span', { class: 'msg' }, message));
  const close = () => { t.remove(); };
  if (action) t.append(h('button', { onclick: () => { close(); onAction && onAction(); } }, action));
  toastHost.append(t);
  if (timeout) setTimeout(close, timeout);
  return close;
}

// ---------- Voix manquante ----------
// Sans voix pour une langue, le navigateur lirait avec une autre voix (souvent la française) : la lecture est
// coupée (speak) et un message le signale, une fois par langue et par visite, avec un bouton « Que faire ? ».
const warnedVoices = new Set();
const joinLangs = (names) => names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} ni en ${names[names.length - 1]}`;
/**
 * Signale les langues sans voix sur l'appareil. `again` : même si déjà signalé (toucher d'un haut-parleur, choix dans l'éditeur).
 * Attend le chargement des voix ; si l'appareil n'annonce aucune voix, on ne peut rien dire et rien n'est affiché.
 */
export async function warnMissingVoices(langs, { again = false } = {}) {
  if (!canSpeak()) return;
  const todo = [...new Set((langs || []).filter(Boolean))].filter((l) => again || !warnedVoices.has(l));
  if (!todo.length || !(await voicesLoaded())) return;
  const missing = todo.filter((l) => missingVoice(l));
  if (!missing.length) return;
  missing.forEach((l) => warnedVoices.add(l));
  toast(`Pas de voix en ${joinLangs(missing.map(langName))} sur cet appareil : ces cartes ne seront pas lues à voix haute.`,
    { timeout: 9000, action: 'Que faire ?', onAction: () => voiceHelp(missing) });
}
// Aide « Que faire ? » : deux onglets, Android et iPhone, ouverts sur celui de l'appareil.
function voiceHelp(langs) {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const names = joinLangs(langs.map(langName));
  const lt = langs.includes('lt-LT');
  const step = (...parts) => h('li', { style: { marginBottom: '6px' } }, ...parts);
  const note = (t) => h('p', { class: 'small muted', style: { margin: 0 } }, t);
  const list = (...items) => h('ol', { style: { margin: 0, paddingLeft: '20px' } }, ...items);
  const guides = {
    android: () => [
      list(
        step('Paramètres : tapez « synthèse » dans la recherche, puis ouvrez « Synthèse vocale ».'),
        step('Moteur préféré : choisissez Google (« Services de reconnaissance et de synthèse vocale de Google »), à installer depuis le Play Store s’il manque.' + (lt ? ' Le moteur Samsung n’a pas le lituanien.' : '')),
        step('Engrenage à côté du moteur Google > « Installer les données vocales » > ' + names + '.'),
        step(h('strong', null, 'Redémarrez le téléphone'), ', sinon Révi ne voit pas la nouvelle voix.')),
      lt ? note('Lituanien absent chez Google : l’appli gratuite Ingutė (github.com/RobertasTa/android-lt).') : null,
    ],
    ios: () => [
      list(
        step('Réglages > Accessibilité > Lire et énoncer (ou « Contenu énoncé ») > Voix.'),
        step('Choisissez ' + names + ' et téléchargez une voix. Ajouter la langue dans « Langue et région » ne suffit pas.'),
        step(h('strong', null, 'Redémarrez l’iPhone'), ', sinon Révi ne voit pas la nouvelle voix.')),
      note('Langue absente de la liste : mettez l’iPhone à jour' + (lt ? ' (lituanien : iOS 18 ou plus récent)' : '') + ', ou écoutez ces cartes sur un autre appareil.'),
    ],
  };
  const body = h('div', { class: 'muted', style: { display: 'grid', gap: '8px' } });
  const show = (k) => setChildren(body, guides[k]());
  const tabs = segmented([['android', 'Android'], ['ios', 'iPhone']], ios ? 'ios' : 'android', show, 'Type de téléphone');
  show(ios ? 'ios' : 'android');
  confirmDialog({ title: `Ajouter une voix en ${names}`, confirm: 'OK', cancel: null,
    body: h('div', { style: { display: 'grid', gap: '14px' } }, tabs, body,
      note('Sur ordinateur : installez la voix dans les réglages du système, ou utilisez Microsoft Edge.')) });
}

// ---------- Dialogues ----------
export function confirmDialog({ title, body, confirm = 'Confirmer', cancel = 'Annuler', danger = false }) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'modal' });
    const done = (v) => { d.close(); d.remove(); resolve(v); };
    d.append(h('form', { method: 'dialog', class: 'inner', onsubmit: (e) => { e.preventDefault(); done(true); } },
      h('h2', null, title),
      body ? (typeof body === 'string' ? h('p', { class: 'muted' }, body) : body) : null,
      h('div', { class: 'btns' },
        cancel ? h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => done(false) }, cancel) : null,
        h('button', { type: 'submit', class: 'btn ' + (danger ? 'btn-danger' : 'btn-primary'), autofocus: true }, confirm))));
    // Les raccourcis des modes d'étude (espace, flèches…) ne doivent pas agir sur la page derrière.
    d.addEventListener('keydown', (e) => e.stopPropagation());
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
    document.body.append(d);
    d.showModal();
  });
}

/**
 * Demande un texte (ex. nom de dossier). validate(valeur) renvoie un message d'erreur ou null.
 * Renvoie la valeur saisie (nettoyée) ou null si annulé.
 */
export function promptDialog({ title, label, value = '', placeholder = '', confirm = 'Valider', validate }) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'modal' });
    const input = h('input', { class: 'input', value, placeholder, maxlength: 60, 'aria-label': label || title });
    const err = h('p', { class: 'small', style: { color: 'var(--red)' }, 'aria-live': 'polite' });
    const done = (v) => { d.close(); d.remove(); resolve(v); };
    d.append(h('form', { method: 'dialog', class: 'inner', onsubmit: (e) => {
      e.preventDefault();
      const v = input.value.trim();
      const msg = validate ? validate(v) : (!v ? 'Ce champ est vide.' : null);
      if (msg) { err.textContent = msg; input.focus(); return; }
      done(v);
    } },
      h('h2', null, title),
      label ? h('label', { class: 'field' }, h('span', null, label), input) : input,
      err,
      h('div', { class: 'btns' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => done(null) }, 'Annuler'),
        h('button', { type: 'submit', class: 'btn btn-primary' }, confirm))));
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
    document.body.append(d);
    d.showModal();
    requestAnimationFrame(() => { input.focus(); input.select(); });
  });
}

/** Ligne d'une liste à cocher ou à choix unique, avec une icône facultative. */
const choiceRow = (it, input) => h('label', { class: 'check' + (it.disabled ? ' disabled' : '') }, input,
  it.icon ? icon(it.icon, 20) : null,
  h('span', null, it.label, it.hint ? h('span', { class: 'small muted', style: { display: 'block' } }, it.hint) : null));
/** Insère un intertitre à chaque changement de groupe (it.group). */
function grouped(rows) {
  let last;
  return rows.flatMap(({ it, el }) => {
    const head = it.group && it.group !== last ? h('div', { class: 'checklist-group' }, it.group) : null;
    last = it.group;
    return head ? [head, el] : [el];
  });
}

/** Liste à cocher. items: [{value, label, hint, icon, group}]. Renvoie les valeurs cochées, ou null si annulé. */
export function checklistDialog({ title, body, items, confirm = 'Valider', empty = 'Rien à afficher.' }) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'modal' });
    const boxes = items.map((it) => ({ it, box: h('input', { type: 'checkbox', value: it.value }) }));
    const done = (v) => { d.close(); d.remove(); resolve(v); };
    const submit = h('button', { type: 'submit', class: 'btn btn-primary', disabled: true }, confirm);
    const sync = () => { const n = boxes.filter((b) => b.box.checked).length; submit.disabled = !n; submit.textContent = n ? `${confirm} (${n})` : confirm; };
    boxes.forEach((b) => b.box.addEventListener('change', sync));
    d.append(h('form', { method: 'dialog', class: 'inner', onsubmit: (e) => { e.preventDefault(); done(boxes.filter((b) => b.box.checked).map((b) => b.it.value)); } },
      h('h2', null, title),
      body ? (typeof body === 'string' ? h('p', { class: 'muted' }, body) : body) : null,
      items.length ? h('div', { class: 'checklist' }, grouped(boxes.map(({ it, box }) => ({ it, el: choiceRow(it, box) }))))
        : h('p', { class: 'muted' }, empty),
      h('div', { class: 'btns' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => done(null) }, 'Annuler'),
        submit)));
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
    document.body.append(d);
    d.showModal();
  });
}

/**
 * Choix unique dans une liste (boutons radio). items: [{value, label, hint, icon, disabled}].
 * Renvoie la valeur choisie (qui peut être une chaîne vide), ou null si annulé.
 */
export function choiceDialog({ title, body, items, confirm = 'Valider' }) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'modal' });
    const name = 'choice-' + Math.random().toString(36).slice(2, 8);
    const radios = items.map((it) => ({ it, radio: h('input', { type: 'radio', name, value: it.value, disabled: !!it.disabled }) }));
    const done = (v) => { d.close(); d.remove(); resolve(v); };
    const submit = h('button', { type: 'submit', class: 'btn btn-primary', disabled: true }, confirm);
    radios.forEach((r) => r.radio.addEventListener('change', () => { submit.disabled = false; }));
    d.append(h('form', { method: 'dialog', class: 'inner', onsubmit: (e) => {
      e.preventDefault();
      const picked = radios.find((r) => r.radio.checked);
      if (picked) done(picked.it.value);
    } },
      h('h2', null, title),
      body ? (typeof body === 'string' ? h('p', { class: 'muted' }, body) : body) : null,
      h('div', { class: 'checklist', role: 'radiogroup', 'aria-label': title }, radios.map(({ it, radio }) => choiceRow(it, radio))),
      h('div', { class: 'btns' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => done(null) }, 'Annuler'),
        submit)));
    d.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
    document.body.append(d);
    d.showModal();
  });
}

/** Menu déroulant ancré à un bouton. items: [{label, icon, onclick, danger}] */
export function menuButton(items, { label = 'Plus d’options', iconName = 'more' } = {}) {
  const wrap = h('div', { class: 'menu-wrap' });
  let menu = null;
  const closeMenu = () => { menu && menu.remove(); menu = null; document.removeEventListener('click', outside, true); };
  const outside = (e) => { if (!wrap.contains(e.target)) closeMenu(); };
  const btn = h('button', { class: 'icon-btn', 'aria-label': label, 'aria-haspopup': 'true', onclick: () => {
    if (menu) return closeMenu();
    menu = h('div', { class: 'menu', role: 'menu' }, items.filter(Boolean).map((it) =>
      h('button', { role: 'menuitem', class: it.danger ? 'danger' : '', onclick: () => { closeMenu(); it.onclick(); } }, it.icon ? icon(it.icon, 20) : null, it.label)));
    wrap.append(menu);
    setTimeout(() => document.addEventListener('click', outside, true));
  } }, icon(iconName));
  wrap.append(btn);
  return wrap;
}

/** Contrôle segmenté : options [[valeur, libellé]] */
export function segmented(options, value, onChange, ariaLabel) {
  const el = h('div', { class: 'seg', role: 'group', 'aria-label': ariaLabel || '' });
  const render = (val) => {
    setChildren(el, ...options.map(([v, label]) => h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: () => { render(v); onChange(v); } }, label)));
  };
  render(value);
  return el;
}

/**
 * Texte avec les lettres erronées en couleur (morceaux de util.js > answerDiff).
 * 'bad' : lettre fausse ou en trop, 'miss' : repère de lettre manquante, 'fix' : bonne lettre dans la réponse attendue.
 */
export function diffText(segs, cls = '') {
  return h('span', { class: ('diff ' + cls).trim() }, segs.map((s) => {
    if (s.k === 'miss') return h('span', { class: 'd-miss', title: 'Lettre manquante' }, h('span', { class: 'sr-only' }, '(lettre manquante)'));
    if (s.k === 'bad' || s.k === 'fix') return h('mark', { class: 'd-' + s.k }, s.t);
    return s.t;
  }));
}

export function hlbar(fraction, cls = '') {
  return h('div', { class: 'hlbar ' + cls, role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(fraction * 100) },
    h('i', { style: { width: Math.max(0, Math.min(1, fraction)) * 100 + '%' } }));
}

/** Ajuste la hauteur d'un textarea à son contenu. */
export function autoGrow(ta) {
  const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };
  ta.addEventListener('input', fit);
  requestAnimationFrame(fit);
  return ta;
}

// Rappels espacés : « À revoir aujourd'hui ». Mélange les cartes dues de toutes les séries, avec une réponse écrite pour chacune.
// Les dates sont calculées par store.js (REVIEW_INTERVALS). Une carte ratée revient une fois en fin de séance, sans effet sur sa date.
import { h, setChildren, add, icon, segmented, hlbar, diffText } from '../ui.js';
import { store } from '../store.js';
import { shuffle, ls, grade, ActiveTimer, plural, speak, canSpeak, fmtDay } from '../util.js';
import { RIGHT, pick, focusSoft, langName } from './learn.js';

const DEFAULT_MAX = 20;
const readOpts = () => ({ max: DEFAULT_MAX, answer: 'def', ...ls.get('revi.opts.review', {}) });

/** Accueil : bouton des rappels du jour, ou une ligne discrète quand ils sont terminés. null si rien n'est programmé. */
export function reviewBanner() {
  const { due, doneToday, next } = store.reviews();
  const n = Math.min(due.length, Math.max(0, readOpts().max - doneToday));
  if (n) {
    const sets = new Set(due.slice(0, n).map((d) => d.setId)).size;
    return h('a', { class: 'review-banner', href: '#/review' }, icon('review', 28),
      h('span', { class: 'txt' }, h('b', null, 'À revoir aujourd’hui'), h('span', { class: 'small' }, `${plural(n, 'carte')} de ${plural(sets, 'série')}`)),
      h('span', { class: 'n', 'aria-hidden': 'true' }, n));
  }
  if (due.length) {
    return h('div', { class: 'review-done' }, icon('check', 18),
      h('span', null, 'Rappels du jour terminés. ', h('a', { href: '#/review' }, `En revoir plus (${due.length})`)));
  }
  if (!next) return null;
  return h('div', { class: 'review-done' }, icon('check', 18), `${doneToday ? 'Rappels du jour terminés' : 'Rien à revoir aujourd’hui'}. Prochain rappel ${fmtDay(next)}.`);
}

export function reviewView(ctx) {
  ctx.setHeader({ study: true, back: '/', title: 'À revoir aujourd’hui', help: 'review' });
  const opts = readOpts();
  const saveOpts = () => ls.set('revi.opts.review', opts);
  const timer = new ActiveTimer();
  const tally = new Map(); // série -> { ok, ko, ms } de la séance
  const seen = new Set(); // cartes déjà revues pendant cette séance
  const startedWith = store.reviews().doneToday;
  let waiting = [], queue = [], pos = 0, total = 0, done = 0, right = 0, mark = 0;
  let current = null, answered = false, autoNext = null;

  const topHost = h('div', { class: 'study-top' });
  const body = h('div');
  add(ctx.main, h('details', { class: 'options panel' },
    h('summary', { style: { cursor: 'pointer', fontWeight: 700 } }, 'Options'),
    h('div', { class: 'options-grid', style: { marginTop: '14px' } },
      h('div', { class: 'opt' }, h('span', null, 'Maximum par jour'), segmented([[10, '10'], [20, '20'], [30, '30'], [50, '50']], opts.max, (v) => { opts.max = v; saveOpts(); load(); }, 'Maximum par jour')),
      h('div', { class: 'opt' }, h('span', null, 'Répondre avec'), segmented([['def', 'La définition'], ['term', 'Le terme'], ['both', 'Les deux']], opts.answer, (v) => { opts.answer = v; saveOpts(); if (current && !answered) ask(); }, 'Répondre avec')))),
  topHost, body);

  /** Reprend les rappels du jour dans la limite du maximum. */
  function load() {
    const r = store.reviews();
    // Avec un compte, la dernière réponse n'est pas forcément déjà dans store : on écarte les cartes vues pendant la séance.
    waiting = r.due.filter((d) => !seen.has(d.card.id));
    const doneToday = Math.max(r.doneToday, startedWith + seen.size);
    begin(Math.max(0, opts.max - doneToday));
  }
  function begin(n) {
    clearTimeout(autoNext);
    queue = shuffle(waiting.slice(0, n));
    waiting = waiting.slice(n);
    total = queue.length; pos = 0; done = 0; right = 0;
    ask();
  }

  function renderTop() {
    topHost.classList.toggle('hidden', !total);
    setChildren(topHost, hlbar(total ? done / total : 0), h('span', { class: 'count' }, `${done} / ${total}`));
  }

  function ask() {
    clearTimeout(autoNext);
    renderTop();
    if (pos >= queue.length) { finish(); return; }
    const item = queue[pos];
    const set = store.getSet(item.setId);
    if (!set) { pos++; ask(); return; } // série supprimée entre-temps
    const { card } = item;
    const side = opts.answer === 'both' ? (Math.random() < 0.5 ? 'def' : 'term') : opts.answer;
    const isDef = side === 'def';
    const prompt = isDef ? card.term : card.definition;
    const promptLang = isDef ? set.termLang : set.defLang;
    const answerLang = isDef ? set.defLang : set.termLang;
    answered = false;
    const input = h('input', { class: 'input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', autocorrect: 'off',
      lang: answerLang || null, placeholder: 'Votre réponse', 'aria-label': 'Votre réponse',
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!answered) submit(); else next(); } } });
    const feedback = h('div', { 'aria-live': 'polite' });
    const skip = h('button', { class: 'btn btn-ghost', style: { marginTop: '12px' }, onclick: () => { if (!answered) settle(false, {}); } }, 'Je ne sais pas');
    current = { item, input, feedback, skip, answer: isDef ? card.definition : card.term };
    const lang = answerLang ? langName(answerLang).toLowerCase() : '';
    setChildren(body,
      h('div', { class: 'review-set' }, set.title || 'Sans titre'),
      h('div', { class: 'qcard bristol' },
        h('div', { class: 'side' }, h('span', null, isDef ? 'Terme' : 'Définition'),
          canSpeak() && promptLang ? h('button', { class: 'icon-btn', 'aria-label': 'Écouter', onclick: () => speak(prompt, promptLang) }, icon('speaker', 20)) : null),
        h('div', { class: 'prompt' }, prompt)),
      h('p', { class: 'ask' }, 'Écrivez ' + (isDef ? 'la définition' : 'le terme') + (lang ? ` (${lang})` : '')),
      h('div', { class: 'answer-row' }, input, h('button', { class: 'btn btn-primary', onclick: submit }, 'Valider')),
      feedback, skip);
    requestAnimationFrame(() => input.focus({ preventScroll: true }));
  }

  function submit() {
    if (answered) return;
    const value = current.input.value;
    if (!value.trim()) { current.input.focus(); return; }
    const g = grade(value, current.answer);
    settle(g.ok, { yours: value, note: g.note, diff: g.diff });
  }

  function settle(ok, info) {
    answered = true;
    const { item, input, feedback, skip } = current;
    input.disabled = true;
    skip.classList.add('hidden');
    const { setId, card, box } = item;
    const t = tally.get(setId) || { ok: 0, ko: 0, ms: 0 };
    t[ok ? 'ok' : 'ko']++; t.ms += timer.ms - mark; mark = timer.ms;
    tally.set(setId, t);
    if (item.retry) store.recordAnswer(setId, card.id, ok); // seconde chance : compte dans les statistiques, pas dans la date
    else {
      store.recordReview(setId, card.id, ok, box);
      seen.add(card.id);
      if (ok) right++; else queue.push({ ...item, retry: true });
    }
    if (ok || item.retry) done++;
    renderTop();

    const cont = h('button', { class: 'btn btn-primary', onclick: next }, 'Continuer');
    if (ok) {
      setChildren(feedback, h('div', { class: 'feedback ok' }, h('div', { class: 'verdict' }, pick(RIGHT)),
        info.note ? h('div', { class: 'note' }, info.note) : null,
        info.note ? h('div', { class: 'row' }, cont) : null));
      if (!info.note) autoNext = setTimeout(next, 1100);
    } else {
      setChildren(feedback, h('div', { class: 'feedback ko' },
        h('div', { class: 'verdict' }, info.yours ? 'Pas tout à fait' : 'On la revoit bientôt'),
        info.yours ? h('div', null, 'Votre réponse : ', info.diff ? diffText(info.diff.yours, 'yours diffed') : h('span', { class: 'yours' }, info.yours)) : null,
        h('div', null, 'Réponse : ', info.diff ? diffText(info.diff.expected, 'expected') : h('span', { class: 'expected' }, current.answer)),
        h('div', { class: 'row' }, cont, info.yours ? h('button', { class: 'btn btn-ghost', onclick: () => override(item) }, 'En fait, j’avais juste') : null)));
      requestAnimationFrame(() => focusSoft(cont));
    }
    feedback.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function override(item) {
    const t = tally.get(item.setId);
    t.ok++; t.ko--;
    if (item.retry) store.adjustCounts(item.setId, item.card.id, 1, -1);
    else {
      store.overrideReview(item.setId, item.card.id, item.box);
      queue = queue.filter((q) => !(q.retry && q.card.id === item.card.id));
      right++; done++;
    }
    next();
  }

  function next() { clearTimeout(autoNext); if (!answered) return; pos++; ask(); }

  function finish() {
    current = null;
    const { next: nextDay } = store.reviews();
    const more = waiting.length;
    const title = total || seen.size ? 'Rappels terminés' : more ? 'Rappels du jour terminés' : 'Rien à revoir aujourd’hui';
    setChildren(body, h('div', { class: 'round-end' },
      h('div', { class: 'big' }, title),
      total ? h('p', { class: 'muted' }, `${right} sur ${total} du premier coup.` + (right < total ? ' Les cartes ratées reviennent demain.' : '')) : null,
      more ? h('p', { class: 'muted' }, `${plural(more, 'carte attend encore', 'cartes attendent encore')}. ${more > 1 ? 'Elles reviendront' : 'Elle reviendra'} demain.`)
        : !total ? h('p', { class: 'muted' }, nextDay ? `Prochain rappel ${fmtDay(nextDay)}.` : 'Maîtrisez des cartes avec le mode Apprendre : elles reviendront ici au bon moment.') : null,
      h('div', { class: 'stack', style: { maxWidth: '340px', margin: '24px auto 0' } },
        h('a', { class: 'btn btn-primary btn-lg', href: '#/' }, 'Retour à l’accueil'),
        more ? h('button', { class: 'btn', onclick: () => begin(opts.max) }, `Continuer (${Math.min(more, opts.max)})`) : null)));
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && answered && current && !e.target.closest('input, button, a, summary')) { e.preventDefault(); next(); }
  };
  document.addEventListener('keydown', onKey);
  ctx.onCleanup(() => {
    clearTimeout(autoNext); document.removeEventListener('keydown', onKey); timer.stop();
    // Une session par série révisée : elle compte dans son historique et dans le tri « Dernière révision ».
    tally.forEach((t, setId) => { if (store.getSet(setId)) store.addSession(setId, { mode: 'review', ok: t.ok, ko: t.ko, dur: Math.round(t.ms) }); });
  });

  load();
}

// « Quoi de neuf » : résume une mise à jour, une seule fois par appareil, après l'installation de la nouvelle version.
// À chaque version qui apporte quelque chose de visible : ajouter une entrée EN TÊTE de NEWS.
// Une version sans entrée (petite correction) n'affiche rien.
import { h, icon, confirmDialog } from './ui.js';
import { ls } from './util.js';
import { APP_VERSION } from './version.js';

export const NEWS = [
  { version: '1.7.0', items: [
    { icon: 'cloud', title: 'Où sont vos données ?', text: 'Dans Réglages, « Vos données » dit où elles sont enregistrées, qui les voit, comment les récupérer et les supprimer.' },
  ] },
  { version: '1.6.0', items: [
    { icon: 'help', title: 'Un « ? » sur chaque page', text: 'En haut à droite, il explique en quelques points comment utiliser la page, y compris dans les modes de révision.' },
  ] },
  { version: '1.5.0', items: [
    { icon: 'review', title: 'À revoir aujourd’hui', text: 'Les cartes maîtrisées reviennent sur l’accueil avant que vous les oubliiez, toutes séries mélangées.' },
    { icon: 'learn', title: 'Des rappels de plus en plus espacés', text: 'Après 1 jour, puis 3, 7, 16, 35 et 90 jours. En cas d’erreur, la carte revient le lendemain.' },
    { icon: 'check', title: 'Votre progression est conservée', text: 'Vos cartes déjà maîtrisées sont réparties sur plusieurs jours. Vous choisissez le maximum par jour.' },
  ] },
];

const SEEN = 'revi.seenVersion';
const newer = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;
let pending = [];

/** Au démarrage : prépare les nouveautés parues depuis la dernière version vue sur cet appareil. */
export function initNews() {
  const seen = ls.get(SEEN);
  if (seen === APP_VERSION) return;
  // Avant 1.5.0, la version vue n'était pas notée : un appareil qui a déjà servi garde d'autres clés « revi. ».
  let used = false;
  try { used = Object.keys(localStorage).some((k) => k.startsWith('revi.')); } catch { /* stockage bloqué */ }
  if (seen) pending = NEWS.filter((n) => newer(n.version, seen));
  else if (used) pending = NEWS.slice(0, 1);
  if (!pending.length) ls.set(SEEN, APP_VERSION);
}

/** Affiche les nouveautés en attente (appelé à chaque page, hors connexion et modes d'étude). */
export async function showNewsOnce() {
  if (!pending.length || document.querySelector('dialog[open]')) return;
  await newsDialog(pending);
  pending = [];
  ls.set(SEEN, APP_VERSION);
}

export function newsDialog(list = NEWS) {
  return confirmDialog({ title: 'Quoi de neuf', confirm: 'Compris', cancel: null,
    body: h('div', { class: 'news' }, list.map((n) => [
      h('h3', null, 'Version ' + n.version),
      n.items.map((it) => h('div', { class: 'news-item' }, icon(it.icon, 24), h('div', null, h('b', null, it.title), h('p', null, it.text)))),
    ])) });
}

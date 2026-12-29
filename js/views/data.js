// « Vos données » : où elles sont enregistrées, qui les voit, comment les récupérer ou les supprimer.
// Se lit aussi sans être connecté, depuis l'écran de connexion. Ces textes doivent rester exacts : les relire à chaque changement des données ou de l'accès.
import { h, add, icon } from '../ui.js';
import { store } from '../store.js';
import { glue } from '../help.js';

const TOPICS = [
  ['Où sont-elles ?', 'Chez Google (service Firebase), à Paris. Chaque appareil en garde une copie, pour fonctionner sans réseau. La connexion, avec l’adresse du compte, est gérée par Google aux États-Unis.'],
  ['Que garde Révi ?', 'Vos séries, vos dossiers, votre progression et vos records. S’y ajoute l’adresse e-mail de votre compte.'],
  ['Qui peut les voir ?', 'Chaque personne autorisée a son propre espace. Les autres utilisateurs ne voient ni vos séries ni vos résultats.'],
  ['Sur un appareil partagé ?', 'Se déconnecter ferme l’accès à l’appli, mais la copie reste dans le navigateur. Pour l’enlever, effacez les données du site dans les réglages du navigateur.'],
  ['Comment les récupérer ?', 'Dans Réglages, en un fichier que Révi sait relire.', 'Exporter une sauvegarde'],
  ['Comment les supprimer ?', 'Ouvrez une série, puis « Supprimer la série » : sa progression part avec elle. Pour tout effacer, demandez à Clément.'],
];

export function dataView(ctx) {
  const locked = store.state.requireLogin && !store.state.user;
  ctx.setHeader({ back: locked ? '/' : '/settings', title: 'Vos données', help: 'data', gate: locked });
  add(ctx.main, h('div', { class: 'page-head' }, h('h1', null, 'Vos données')),
    h('div', { class: 'stack data-page' }, TOPICS.map(([title, text, button], i) => h('section', { class: 'panel stack' },
      h('h2', null, glue(title)),
      i === 0 ? h('div', { class: 'data-map' },
        h('span', null, icon('phone', 26)), h('i'), h('span', { class: 'on' }, icon('cloud', 26)),
        h('p', null, h('strong', null, 'Cet appareil'), h('span', { class: 'small muted' }, 'une copie')),
        h('p', null, h('strong', null, 'Google'), h('span', { class: 'small muted' }, 'vos données'))) : null,
      h('p', null, glue(text)),
      button && !locked ? h('div', null, h('a', { class: 'btn', href: '#/settings' }, button)) : null))));
}

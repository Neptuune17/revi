# Révi : guide pour Claude

Appli de fiches de révision. PWA en HTML, CSS et JavaScript natif (modules ES), **sans compilation**, hors ligne d'abord, synchronisée par Firebase (projet `revi-18757`). En ligne sur https://neptuune17.github.io/revi/ (GitHub Pages).

**Ce dépôt est public** : jamais d'adresse e-mail, d'UID, de donnée d'utilisateur ni de clé secrète dans le code, la doc, les commits ou les PR. La configuration de `config.js` est publique par nature.

Ce fichier et la doc humaine portent les mêmes informations : ici en condensé, là-bas expliquées. Détails : `DOCUMENTATION.md`, dont les sections sont citées ci-dessous (§).

## À chaque modification de l'app : mettre la doc à jour

**À chaque push, la doc du dépôt doit être à jour** (demande de Clément, 27/12/2026). Relire **en entier toute la doc du dépôt** (ce fichier et tous les autres fichiers de doc), pas seulement les passages liés au changement, la comparer au code et corriger tout ce qui n'est plus juste (demande de Clément, 28/12/2026). Le faire avant de pousser, puis vérifier après le push que GitHub est à jour. Dire dans la PR que la relecture est faite, et ce qu'elle a corrigé.

À faire **dans la même PR que le code, sans que Clément le demande** :

1. Mettre à jour **ce fichier** et **la doc humaine** : les deux doivent toujours dire la même chose.
2. Corriger ou supprimer ce qui devient faux, pas seulement ajouter à la fin.
3. Écrire la doc humaine pour quelqu'un qui découvre le projet : phrases simples, pas de jargon non expliqué.
4. Si rien n'est à changer dans la doc, le dire dans la PR.

| Ce qui change | Doc humaine à mettre à jour |
| --- | --- |
| Toute version publiée | `DOCUMENTATION.md` : numéro en tête et historique (§12) |
| Mode, règle, correction, import | §6 |
| Fichier ajouté ou supprimé | §2, et `FILES` dans `sw.js` |
| Données, stockage, API du magasin | §4 |
| Accès, règles Firestore | §5 et §7 |
| Fonction visible | `README.md`, l'aide de la page (`HELP` dans `js/help.js`), et `NEWS` dans `js/news.js` (« Quoi de neuf ») |

## Commandes

```bash
python3 -m http.server 8000                    # l'appli ; vraie base Firebase dès la connexion
pip install playwright && python3 -m playwright install chromium
python3 tests/e2e.py                           # tous les modes, hors ligne compris
python3 tests/reviews.py                       # rappels espacés, « Quoi de neuf »
python3 tests/help.py                          # « ? » de chaque page
python3 tests/subfolders_cloud.py              # sous-dossiers, vrai SDK sans serveur
python3 tests/cloud_local.py                   # fusion des patchs, increment, cache
python3 tests/cloud_smoke.py                   # connexion, messages d'erreur
python3 tests/gate_smoke.py                    # connexion obligatoire, compte refusé
```

Les tests servent une copie avec leur propre `config.js` : ils ne touchent jamais au vrai projet. `cloud_local.py` et `subfolders_cloud.py` coupent eux-mêmes l'accès à Google (`cut_server` dans `_site.py`) : même résultat avec ou sans internet. Environnement de Claude : Chromium est déjà là, mais pas toujours le module Python ; remplacer la deuxième ligne par `pip install playwright==X`, X étant la version donnée par `playwright --version`. Aucune CI : les lancer avant de pousser.

## Publier

- Une branche et une PR par tâche. **Fusionner dans `main` met en ligne** : seulement avec l'accord de Clément.
- À chaque changement de l'appli, changer la version aux **deux** endroits : `APP_VERSION` (`js/version.js`) et `CACHE_VERSION` (`sw.js`). Sinon les appareils gardent l'ancienne. Inutile pour la doc seule.
- Fichier ajouté : l'ajouter à `FILES` dans `sw.js`, sinon l'appli casse hors ligne.
- Nouveauté visible : une entrée en tête de `NEWS`.
- `firestore.rules` ne se publie **pas** avec le reste : Clément le colle dans la console Firebase, avec le vrai UID à la place de `UID_DU_PROPRIETAIRE`.

## Architecture

- `js/main.js` : démarrage, routeur par ancre, connexion, service worker. `js/store.js` : magasin central et `LocalBackend`. `js/cloud.js` : `CloudBackend` (Firestore), chargé seulement si configuré.
- `js/util.js` : patchs, correction (`grade`, `answerDiff`), import de texte, voix. `js/ui.js` : `h()`, `add()`, `setChildren()`, dialogues, icônes.
- `js/views/*.js` : une vue par écran, `xxxView(ctx)` avec `ctx.main`, `params`, `setHeader`, `watch`, `onCleanup`, `go`.
- `js/views/data.js` : page « Vos données » (`#/donnees`), depuis Réglages et l'écran de connexion ; seule page lisible sans être connecté (`route()` dans `main.js`). Textes à garder exacts : les relire à chaque changement du stockage, de l'accès, de la sauvegarde ou de la suppression. Base à Paris, connexion gérée par Google aux États-Unis, copie locale gardée après la déconnexion. Ne pas y parler de l'accès du propriétaire (choix de Clément), ni écrire que personne d'autre ne peut voir les données.
- `js/help.js` : textes du « ? » de chaque page, cinq points au plus. Nouvelle page : une entrée dans `HELP` et `help` dans `setHeader`. Masqué pendant une partie d'Associer (chrono).
- `config.js` : `firebase`, `requireLogin` (activé), `allowSignup`. `vendor/firebase.js` : SDK regroupé, à reconstruire avec esbuild (§9), jamais à modifier à la main.
- Aucune dépendance chargée depuis un CDN : polices, icônes et SDK sont dans le dépôt.

Toute lecture ou écriture passe par `store`. Les modes d'étude lisent la série au démarrage et ne se redessinent pas pendant une révision.

## Données

- `users/{uid}/sets/{id}` : `title`, `folder` (chemin), `termLang`, `defLang`, `createdAt`, `updatedAt`, `cards` (**dictionnaire** : `term`, `definition`, `order`, `starred`).
- `users/{uid}/progress/{id}` : `cards` (`lvl` 0-2, `ok`, `ko`, `last`, `box`, `due`, `rev`), `sessions` (60 au plus), `best.match`.
- `users/{uid}/folders/{id}` : `name` = chemin complet, niveaux séparés par `/`.
- Sans compte : `localStorage`, clé `revi.data.v1`. Autres clés : §4.4.
- Écriture = **patch** fusionné en profondeur, avec `DELETE` et `inc(n)`. **Pas de tableau dans les documents** : une fusion le remplace en entier.
- Dossiers : comparaison sans casse ni espaces (`folderKey`) ; un dossier peut exister sans document. Ne pas relire `store.state` entre deux écritures : avec Firestore, il n'est à jour qu'à l'instantané suivant.

## Règles des modes

- **Cartes** : tri « Je sais » / « À revoir », lecture automatique ; ne change pas le niveau.
- **Apprendre** : niveau 0 QCM, 1 réponse écrite, 2 maîtrisée. Erreur : retour à 0. Manches de 7 par défaut.
- **À revoir** : intervalles 1, 3, 7, 16, 35, 90 jours ; réponse écrite ; erreur → première étape, mais la carte reste maîtrisée ; 20 par jour par défaut. Seul ce mode avance les dates. Anciennes cartes maîtrisées étalées par `planReviews()`.
- **Test** : met à jour `ok`/`ko`, pas les niveaux. **Associer** : 6 paires au plus, 1 s de pénalité par erreur, sans défilement.
- **Correction stricte** (voulue depuis 1.4.0) : lettres et accents exacts. Ignorés : casse, ponctuation, apostrophes, espaces, contenu entre parenthèses. Variantes séparées par `,` `;` `/` hors parenthèses. Ne pas réintroduire de tolérance aux fautes ; « En fait, j'avais juste » reste proposé.
- **Voix** : si l'appareil n'a pas de voix pour la langue, ne rien lire et le dire. iPhone : `unlockSpeech()` au premier toucher.
- **Import** : une seule ligne avec des « ; » (cartes séparées par « ; »), tabulations, « - », « : », « ; », « , » détectés dans cet ordre (§6).

## Sécurité

- Protection réelle : les règles Firestore, chacun sous `users/{son uid}` **et** UID dans la liste. Un compte absent de la liste voit « Ce compte n'a pas accès à Révi ».
- Ouvrir à quelqu'un : ajouter son UID dans la console (et `allowSignup: true` pour l'inscription par e-mail).
- Le contenu des cartes s'affiche toujours comme du texte, jamais comme du HTML.

## Pièges

- `append()` et `replaceChildren()` natifs affichent « null » : utiliser `add()` et `setChildren()` de `ui.js`.
- `config.js` est lu d'abord sur le réseau ; le reste vient du cache du service worker.
- Bug signalé : demander le rapport de Réglages > Diagnostic. Pannes connues : §10.

## Conventions

- Interface en français, au vouvoiement. Commentaires en français, noms de fonctions en anglais. Thèmes clair, sombre et automatique.
- Clément veut garder Révi sobre : pas de refonte visuelle sans demande.
- Limites et idées : §11. Rien sans l'accord de Clément.

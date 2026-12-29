# Révi : documentation technique

Révi est une appli de fiches de révision (cartes, Apprendre, Test, Associer) qui fonctionne sur téléphone et ordinateur, hors ligne, avec synchronisation optionnelle via Firebase.

Ce fichier sert à reprendre le projet plus tard, seul ou avec Claude : il décrit l'architecture, les données, les règles de chaque mode, la mise en ligne et le débogage.

Version documentée : **1.7.0** (29 décembre 2026).

---

## 0. Reprendre le projet avec Claude

Dans une nouvelle conversation, joignez :

1. **ce fichier** (`DOCUMENTATION.md`) ;
2. **le dossier du projet en .zip**, ou au minimum les fichiers concernés par votre demande (voir l'arborescence, section 2) ;
3. si c'est un bug : **le rapport de diagnostic** (dans l'appli : Réglages > Diagnostic > Copier le rapport), collé dans le message.

Modèle de message :

> Voici la documentation et le code de mon appli Révi. [Décrivez le problème ou la nouveauté.]
> Sur quel appareil : [iPhone / Android / PC, navigateur]. Ce que je fais : [étapes]. Ce qui se passe : [résultat]. Ce que j'attends : [résultat voulu].
> Rapport de diagnostic : [coller ici]

Si la conversation a accès au dépôt GitHub `Neptuune17/revi`, rien de tout cela n'est à joindre (sauf le rapport de diagnostic pour un bug) : Claude lit le code dans le dépôt, lance les tests et pousse ses modifications sur une branche, avec une demande de fusion (pull request) à valider. La fusion dans `main` met l'appli en ligne (GitHub Pages).

Après une modification du code, avant de remettre l'appli en ligne : **changer la version** (section 9), sinon les appareils garderont l'ancienne version en cache.

---

## 1. Vue d'ensemble

- **Type** : application web progressive (PWA). Elle s'installe sur l'écran d'accueil, s'ouvre en plein écran et marche hors ligne grâce à un service worker.
- **Sans étape de compilation** : HTML, CSS et JavaScript (modules ES natifs) servis tels quels. N'importe quel hébergeur de fichiers statiques convient (GitHub Pages, Netlify, Firebase Hosting…).
- **Aucune dépendance externe au chargement** : polices, icônes et SDK Firebase sont dans le dossier. Aucun appel à un CDN.
- **Données « local d'abord »** :
  - sans compte : tout est dans le `localStorage` de l'appareil ;
  - avec compte : Cloud Firestore, avec cache hors ligne (IndexedDB). Les modifications faites hors ligne partent au retour du réseau.
- **Synchronisation optionnelle** : tant que `config.js` contient `firebase: null`, l'appli fonctionne sans compte.
- **Connexion obligatoire (option)** : avec `requireLogin: true` dans `config.js`, l'appli n'affiche que l'écran de connexion tant qu'on n'est pas connecté (voir 7.1). **C'est le cas de l'appli en ligne** : sans compte autorisé, on ne peut pas l'utiliser.
- **Langue de l'interface** : français. Thème clair / sombre / automatique.

---

## 2. Arborescence

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique : charge `config.js`, la feuille de style et `js/main.js`. |
| `config.js` | Configuration Firebase (`window.REVI_CONFIG.firebase`). `null` = pas de synchro. |
| `manifest.webmanifest` | Nom, icônes, couleurs et mode plein écran de l'appli installée. |
| `sw.js` | Service worker : mise en cache de tous les fichiers, fonctionnement hors ligne, mises à jour. Contient `CACHE_VERSION` et la liste `FILES`. |
| `css/app.css` | Toute la mise en forme. Couleurs en variables en haut du fichier (thème clair, puis sombre). |
| `js/main.js` | Démarrage, routeur, barre du haut, connexion Firebase, migration local vers compte, service worker, journal d'erreurs. |
| `js/store.js` | Magasin de données central (`store`) et `LocalBackend` (localStorage). Toutes les lectures et écritures passent par lui. |
| `js/cloud.js` | `CloudBackend` (Firestore) et fonctions de connexion (Google, email). Chargé seulement si Firebase est configuré. |
| `js/util.js` | Outils : sentinelles `DELETE`/`inc`, fusion profonde, correction des réponses (`grade`) et repérage des lettres erronées (`answerDiff`), import de texte, formats français, minuteur, voix (`speak`, `unlockSpeech`, `voicesLoaded`, `missingVoice`), stockage sûr. |
| `js/ui.js` | Création d'éléments `h()`, `setChildren()`, `add()`, icônes SVG, toasts, dialogues (`confirmDialog`, `promptDialog`, `checklistDialog` avec intertitres, `choiceDialog` à choix unique), menus, contrôles segmentés, `diffText()` (lettres erronées en couleur). |
| `js/version.js` | `APP_VERSION`. |
| `js/news.js` | « Quoi de neuf » : liste `NEWS` des nouveautés par version, fenêtre affichée une fois après une mise à jour. |
| `js/help.js` | Aide de chaque page : textes `HELP` (cinq points au plus par page) et fenêtre `helpDialog()`, ouverte par le « ? » de la barre du haut. |
| `js/sample.js` | Série d'exemple (connecteurs logiques en anglais). |
| `js/views/home.js` | Accueil : boutons des dossiers de premier niveau, séries sans dossier, recherche (séries, cartes et dossiers), menu « Trier », écran vide, bouton « Nouveau dossier ». Exporte `deckTile`, `folderTile`, `sortSets`, `sortFolders`, `sortControl`, `sortMode`, `newFolder`, `folderPath`, `pickFolder` (fenêtre « choisir un dossier »). |
| `js/views/folder.js` | Page d'un dossier : fil d'Ariane, menu « Trier », sous-dossiers, séries, « Sous-dossier », « Nouvelle série » pré-rangée, « Ranger ici » (séries et dossiers existants), renommer, déplacer, supprimer. |
| `js/views/set.js` | Page d'une série : chemin du dossier, modes, progression, résultats (graphiques), liste des cartes, menu (copier, télécharger, déplacer dans un dossier, réinitialiser, supprimer). |
| `js/views/editor.js` | Création / modification d'une série et import de texte. Le champ « Dossier » accepte un chemin (« Allemand / Verbes »). |
| `js/views/cards.js` | Mode Cartes (dont la lecture automatique). |
| `js/views/learn.js` | Mode Apprendre. |
| `js/views/review.js` | Rappels espacés : page « À revoir aujourd'hui » (`reviewView`) et bouton de l'accueil (`reviewBanner`). |
| `js/views/test.js` | Mode Test. |
| `js/views/match.js` | Mode Associer (grille plein écran, police ajustée à chaque tuile). |
| `js/views/settings.js` | Réglages : compte, thème, installation, sauvegarde, diagnostic. Exporte aussi `loginForm()`. |
| `js/views/data.js` | Page « Vos données » (`dataView`), lisible aussi sans être connecté. |
| `js/views/gate.js` | Écran de connexion obligatoire (`gateView`) et écran « compte refusé » (`deniedView`). |
| `vendor/firebase.js` | SDK Firebase 13.0.0 (app, auth, firestore) regroupé en un seul fichier. |
| `fonts/` | Atkinson Hyperlegible Next (texte) et Kalam (annotations « stylo »). Licence SIL OFL. |
| `icons/` | Icônes de l'appli (générées par `tools/make_icons.py`). |
| `firestore.rules` | Règles de sécurité Firestore à coller dans la console Firebase, après y avoir mis le vrai UID (section 5.2). |
| `CLAUDE.md` | Les mêmes informations que cette documentation, condensées pour Claude Code, qui le lit seul au démarrage. |
| `tools/firebase-entry.js` | Liste des fonctions Firebase incluses dans `vendor/firebase.js` (pour le reconstruire). |
| `tools/make_icons.py` | Régénère les icônes PNG (Python + Pillow). |
| `tests/` | Tests automatisés dans un vrai navigateur (Playwright), voir section 10. |
| `.gitignore` | Exclut le cache Python des tests (`__pycache__/`). |

---

## 3. Architecture

### 3.1 Démarrage (`main.js > boot()`)

1. Applique le thème enregistré.
2. Lit `window.REVI_CONFIG.firebase` :
   - pas de config, ou dernier mode utilisé = local : démarre tout de suite avec `LocalBackend` ;
   - sinon : attend la session Firebase.
3. Si Firebase est configuré :
   - charge `js/cloud.js` (qui importe `vendor/firebase.js`) et initialise Firebase ;
   - écoute l'état de connexion :
     - utilisateur connecté : `CloudBackend`, puis proposition d'envoyer les séries locales dans le compte (une fois par compte et par appareil) ;
     - déconnecté : `LocalBackend`.
   - filet de sécurité : si aucune source de données n'est choisie au bout de 6 s, le mode local est utilisé.
4. Enregistre le service worker.

Deux écrans passent avant toutes les routes (`route()` dans `main.js`) :
- **compte refusé** (`deniedView`) : un compte est connecté mais Firestore refuse ses lectures (`permission-denied`, `state.accessDenied`). L'écran propose de se déconnecter ;
- **connexion obligatoire** (`gateView`) : `requireLogin` est activé et personne n'est connecté. Seule exception : la page « Vos données » (`#/donnees`), ouverte depuis l'écran de connexion.

Le routeur se relance de lui-même quand l'un de ces deux états change (connexion, déconnexion, refus).

### 3.2 Routeur

Navigation par le hash de l'adresse (`#/...`), donc aucune configuration serveur n'est nécessaire.

| Route | Vue |
|---|---|
| `#/` | Accueil |
| `#/new` | Nouvelle série |
| `#/import` | Nouvelle série avec le panneau d'import ouvert |
| `#/set/<id>` | Page de la série |
| `#/set/<id>/edit` | Modifier la série |
| `#/set/<id>/cards`, `/learn`, `/test`, `/match` | Modes d'étude |
| `#/folder/<chemin>` | Page d'un dossier, ex. `#/folder/Allemand/Verbes` (chaque niveau encodé avec `encodeURIComponent`, voir `folderPath()`) |
| `#/new?folder=<chemin>` | Nouvelle série pré-rangée dans un dossier |
| `#/review` | Rappels du jour, toutes séries confondues |
| `#/settings` | Réglages |
| `#/donnees` | Vos données |

Chaque vue est une fonction `xxxView(ctx)` qui reçoit :

- `ctx.main` : élément où dessiner ;
- `ctx.params.id` : identifiant de la série dans l'adresse ;
- `ctx.setHeader({ title, back, study, gate, help })` : barre du haut. `help` est le nom de la page dans `HELP` (`js/help.js`) et affiche le « ? » : chaque nouvelle page doit avoir le sien. `study: true` affiche une croix et masque les réglages ; `gate: true` n'affiche que le logo ;
- `ctx.watch(render)` : appelle `render` maintenant et à chaque changement de données ;
- `ctx.onCleanup(fn)` : appelée en quittant la vue (enregistrer la session, retirer les écouteurs clavier…) ;
- `ctx.go(path)` : changer de page.

Les modes d'étude ne se redessinent pas à chaque changement de données (pour ne pas interrompre une révision) : ils lisent la série au démarrage.

### 3.3 Règle d'interface importante

Les méthodes natives `append()` et `replaceChildren()` affichent le texte « null » si on leur passe `null`. Dans les vues, utiliser **`add(el, ...)`** et **`setChildren(el, ...)`** de `ui.js`, qui ignorent `null`/`false` et aplatissent les tableaux. `h(tag, props, ...enfants)` le fait déjà.

---

## 4. Données

### 4.1 Modèle

Trois collections. `sets` et `progress` partagent la même clé (l'identifiant de la série) :

**`sets/<setId>`** : la série et ses cartes.

```json
{
  "title": "Connecteurs logiques",
  "folder": "Anglais",
  "termLang": "fr-FR",
  "defLang": "en-GB",
  "createdAt": 1760710000000,
  "updatedAt": 1760710000000,
  "cards": {
    "cmgv1x2abc123": { "term": "ainsi (t)", "definition": "thus", "order": 0, "starred": false }
  }
}
```

Les cartes sont un **dictionnaire** indexé par identifiant, et non une liste : deux appareils qui modifient des cartes différentes ne s'écrasent pas. L'ordre d'affichage vient de `order`.

**`progress/<setId>`** : la progression.

```json
{
  "cards": { "cmgv1x2abc123": { "lvl": 2, "ok": 5, "ko": 1, "last": 1760710000000, "box": 1, "due": "2026-12-24", "rev": "2026-12-21" } },
  "sessions": { "xmgv1y9def456": { "mode": "test", "ok": 9, "total": 12, "score": 75, "dur": 64000, "at": 1760710000000 } },
  "best": { "match": 21400 },
  "updatedAt": 1760710000000
}
```

**`folders/<folderId>`** : les dossiers, y compris vides.

```json
{ "name": "Anglais", "createdAt": 1760710000000, "updatedAt": 1760710000000 }
{ "name": "Allemand/Verbes", "createdAt": 1760710000000, "updatedAt": 1760710000000 }
```

Une série est rangée dans un dossier par son champ texte `folder`, qui contient le **chemin** du dossier, pas son identifiant.

**Sous-dossiers (depuis 1.3.0)** : les niveaux du chemin sont séparés par `/`. `"Allemand/Verbes"` est le dossier Verbes rangé dans le dossier Allemand. Le `name` d'un document `folders` est aussi un chemin complet. Il n'y a pas de champ « parent » : la hiérarchie se lit dans le chemin, ce qui reste compatible avec les données d'avant 1.3.0 (un nom sans `/` est un dossier de premier niveau). Un nom de dossier ne peut donc pas contenir `/`.

- **Comparaison** : sans tenir compte de la casse ni des espaces autour de chaque niveau (`folderKey()`) : « allemand / verbes » rejoint « Allemand/Verbes ». `canonicalFolder()` reprend la casse des dossiers existants.
- **Arborescence** (`store._folderIndex()`, recalculée seulement quand les séries ou les dossiers changent) : fusionne les documents `folders` et les chemins cités par les séries. Les parents d'un chemin existent aussi, même sans document (« Allemand » pour « Allemand/Verbes »). Les séries d'avant 1.2.0, et celles importées depuis un fichier JSON avec `"folder": "Allemand/Verbes"`, apparaissent donc dans leur dossier même sans document.
- **Créer** (`createFolder`) : crée un document pour le dossier et pour chacun de ses parents qui n'en a pas, pour qu'ils restent visibles même vides. Un dossier qui existait déjà sans document reçoit la date de son contenu, pas celle du jour.
- **Dates** (pour le tri, depuis 1.4.0) : `folderCreatedAt(dossier)` renvoie le `createdAt` de son document le plus ancien ; pour un dossier sans document, celui du plus ancien élément qu'il contient (séries et sous-dossiers). `folderStudiedAt(dossier)` renvoie la révision la plus récente de ses séries, sous-dossiers compris (0 = jamais révisé).
- **Renommer / déplacer** (`renameFolder`, `moveFolder`, `moveFoldersInto`) : réécrit le début du chemin du dossier, de tous ses sous-dossiers et de toutes leurs séries. Seuls `name` et `updatedAt` changent : `createdAt` est conservé (un dossier sans document en reçoit un daté de son contenu). Refusé si un dossier du même nom existe déjà à la destination, ou si l'on range un dossier dans un de ses propres sous-dossiers.
- **Supprimer** (`deleteFolder`) : supprime ses documents. Rien d'autre n'est perdu : ses séries et ses sous-dossiers remontent d'un niveau (dans le dossier parent, ou sur l'accueil). Si un sous-dossier remonte à côté d'un dossier du même nom, les deux fusionnent.
- Toutes ces opérations calculent leurs écritures à partir de l'état du moment, sans relire `store.state` entre deux écritures : avec Firestore, les écritures n'arrivent dans `store.state` qu'au prochain instantané (voir `tests/subfolders_cloud.py`).

Niveaux d'une carte (`lvl`) :

| `lvl` | Signification |
|---|---|
| 0 | pas vue ou ratée |
| 1 | en cours (QCM réussi) |
| 2 | maîtrisée (réponse écrite réussie) |

Rappels espacés d'une carte maîtrisée (depuis 1.5.0) :

| Champ | Signification |
|---|---|
| `box` | étape : position dans `REVIEW_INTERVALS` (1, 3, 7, 16, 35, 90 jours) |
| `due` | jour du prochain rappel, texte `AAAA-MM-JJ` dans l'heure de l'appareil |
| `rev` | jour du dernier rappel (sert à compter les cartes déjà revues aujourd'hui, tous appareils confondus) |

`statusOf()` affiche « en cours » dès qu'une carte a reçu au moins une réponse.

Champs des sessions selon le mode :

| Mode | Champs |
|---|---|
| `cards` | `sorted`, `ok` (sues), `ko` (à revoir), `total` (vues), `dur` |
| `learn` | `ok`, `ko`, `mastered`, `total`, `dur` |
| `review` | `ok`, `ko`, `dur` (une session par série révisée) |
| `test` | `ok`, `total`, `score` (%), `dur` |
| `match` | `ms` (temps avec pénalités), `errors`, `pairs`, `dur` |

Toutes les durées sont en millisecondes. Seules les 60 dernières sessions sont gardées par série.

### 4.2 Écritures par « patch »

Toute écriture est un objet imbriqué, fusionné en profondeur dans le document : `backend.apply(collection, id, patch)`. Deux valeurs spéciales (`util.js`) :

- `DELETE` : supprime la clé (devient `deleteField()` dans Firestore) ;
- `inc(n)` : ajoute `n` à un nombre (devient `increment(n)`). Les compteurs s'additionnent même si deux appareils écrivent hors ligne en même temps.

`deepMerge()` reproduit exactement `setDoc(ref, patch, { merge: true })` de Firestore. Les deux modes se comportent donc de la même façon. Il faut éviter les tableaux dans les documents : une fusion remplace un tableau entier.

### 4.3 API du magasin (`store`)

- **Lecture** :
  - `state.sets`, `state.progress` ;
  - `getSet(id)`, `cardsOf(set)` (liste triée), `progressOf(id)`, `cardProgress(id, cardId)`, `statusOf(id, cardId)`, `sessionsOf(id)` (plus récente d'abord), `lastStudied(id)`, `folders()` (chemins), `folderList()` (tous les dossiers : `{ key, name, label, parent, depth, setIds, children }`), `folderCreatedAt(dossier)`, `folderStudiedAt(dossier)`, `getFolder(chemin)`, `subfolders(chemin)` (`''` = accueil), `folderSetIds(chemin, deep)`, `canonicalFolder(chemin)`.
- **Chemins** (fonctions exportées par `store.js`) : `splitPath`, `joinPath`, `folderKey`, `parentPath`, `baseName`, `displayPath` (« Allemand › Verbes »), `inputPath` (« Allemand / Verbes »).
- **Séries** : `createSet({...})` (renvoie l'id), `updateSet(id, {title, folder, termLang, defLang, cards})` (calcule la différence avec l'existant), `toggleStar`, `deleteSet`. Le dossier indiqué est créé s'il n'existe pas.
- **Dossiers** : `createFolder(chemin)` (renvoie le chemin exact), `renameFolder(chemin, nouveauNom)`, `moveFolder(chemin, nouveauChemin)`, `moveFoldersInto(chemins, destination)` (renvoie `{ moved, errors }`), `deleteFolder(chemin)`, `moveSetsToFolder(ids, chemin)`.
- **Progression** : `recordAnswer(id, cardId, ok, lvl?)`, `adjustCounts`, `setLevel`, `resetLearn`, `addSession(id, session, existingId?)`, `setBestMatch(id, ms)`.
- **Rappels** : `reviews()` (renvoie `{ due, doneToday, next }`), `recordReview(id, cardId, ok, box)`, `overrideReview(id, cardId, box)`, `planReviews()` (appelée à chaque arrivée de données). `recordAnswer` et `setLevel` programment le premier rappel quand une carte devient maîtrisée.
- **Sauvegarde** : `exportAll()`, `importAll(data)` (fusion ; une série sans `createdAt` en reçoit un), `copyInto(data)`. Les dossiers sont inclus.
- **État** : `mode` (`local`/`cloud`), `user`, `pending` (envois en attente), `fromCache`, `online`, `cloudConfigured`, `cloudError`, `ready`, `requireLogin`, `allowSignup`, `accessDenied`.

### 4.4 Clés `localStorage`

| Clé | Contenu |
|---|---|
| `revi.data.v1` | Données du mode local `{ sets, progress, folders }`. |
| `revi.data.v1.backup` | Copie des données locales faite au moment de leur envoi dans le compte. |
| `revi.theme` | `auto` / `light` / `dark`. |
| `revi.lastMode` | `local` / `cloud` (pour savoir s'il faut attendre Firebase au démarrage). |
| `revi.migrated.<uid>` | Séries locales déjà envoyées dans ce compte. |
| `revi.errors` | 15 dernières erreurs (affichées dans Diagnostic). |
| `revi.opts.cards` / `.learn` / `.test` | Options choisies dans chaque mode (propres à l'appareil). `revi.opts.cards.autoplay` : lecture automatique (activée par défaut). |
| `revi.opts.review` | Rappels : `max` (maximum par jour, 20 par défaut) et `answer` (`def`, `term` ou `both`). Propre à l'appareil. |
| `revi.seenVersion` | Dernière version dont les nouveautés ont été vues sur cet appareil. |
| `revi.opts.sort` | Tri des dossiers et des séries : `name`, `newest`, `oldest` ou `studied` (défaut). Un seul réglage pour l'accueil et tous les dossiers. |

### 4.5 Firestore

- La base est à Paris.
- Chemins : `users/{uid}/sets/{setId}`, `users/{uid}/progress/{setId}` et `users/{uid}/folders/{folderId}`. Les règles existantes couvrent déjà les dossiers : rien à changer dans la console.
- Règles (`firestore.rules`) : chaque utilisateur ne lit et n'écrit que sous `users/{son uid}`, et seulement si son UID est dans la liste (section 5.2).
- Cache hors ligne : `persistentLocalCache` avec gestion multi-onglets. Si IndexedDB est indisponible, l'appli bascule sur un cache en mémoire.
- `ignoreUndefinedProperties: true` : une valeur `undefined` oubliée ne fait pas échouer l'écriture.

---

## 5. Synchronisation et sécurité

### 5.1 Comportement de la synchronisation

- **Hors ligne** : les écritures sont gardées par Firestore et envoyées au retour du réseau. La pastille en haut indique l'état :
  - « Synchronisé » (vert) ;
  - « Envoi… » (jaune) ;
  - « Hors ligne » (rouge) ;
  - « Sur cet appareil » / « Non connecté » (gris).
- **Conflits** : la fusion se fait champ par champ. Sur une même carte modifiée sur deux appareils, la dernière écriture gagne. Les compteurs (`ok`, `ko`) s'additionnent.
- **Première connexion sur un appareil qui a des séries locales** : l'appli propose de les ajouter au compte. Les données locales sont alors copiées dans le compte, puis sauvegardées dans `revi.data.v1.backup` et retirées du mode local.
- **Déconnexion** : retour au mode local (vide si les séries ont été envoyées dans le compte). Le cache Firestore reste sur l'appareil.

### 5.2 Sécurité

**Ce qui est public** (dépôt GitHub et site en ligne) : le code, la configuration Firebase de `config.js` et la série d'exemple. La configuration Firebase n'est pas secrète : elle identifie le projet, sans donner accès aux données. Aucune donnée d'utilisateur n'est dans le code. Les commits GitHub portent une adresse anonyme : `@users.noreply.github.com`, ou `noreply@anthropic.com` pour ceux de Claude.

**Ce qui protège les données** : les règles Firestore. Chaque utilisateur ne lit et n'écrit que sous `users/{son uid}`, et tout le reste est refusé.

**Règles en place** : la base est réservée au compte du propriétaire grâce à une liste d'UID. Le fichier `firestore.rules` contient les mêmes règles, avec `UID_DU_PROPRIETAIRE` à la place du vrai UID, car le dépôt est public. Le vrai UID n'est que dans la console Firebase.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null
                         && request.auth.uid == uid
                         && uid in ['UID_DU_PROPRIETAIRE'];
    }
  }
}
```

- L'UID se trouve dans Firebase > Authentication > Utilisateurs.
- La fusion d'une modification ne publie pas les règles : tout changement de `firestore.rules` se recopie à la main dans la console, **avec le vrai UID**.
- Pour ouvrir l'appli à d'autres personnes, ajouter leurs UID à la liste et mettre `allowSignup: true` dans `config.js`.
- Un compte connecté mais absent de la liste voit l'écran « Ce compte n'a pas accès à Révi ».

**Audit du 17 octobre 2026**, requêtes envoyées sans compte avec la configuration publique. Toutes ont été refusées (HTTP 403 `PERMISSION_DENIED`) :
- lister les utilisateurs ;
- lire les séries ou un document d'un compte ;
- requêtes groupées sur toutes les séries et progressions ;
- écrire dans un compte ou ailleurs dans la base.

**Autres points** :
- le contenu des cartes est toujours affiché comme du texte (pas d'injection de HTML ou de script possible) ;
- aucun service tiers en dehors de Firebase, aucun pisteur ;
- la connexion par Google bénéficie de la validation en deux étapes du compte Google ;
- un inconnu qui se crée un compte ne peut ni lire ni écrire, grâce à la liste d'UID.

### 5.3 La page « Vos données »

Elle résume cette section pour les utilisateurs, en six réponses (`js/views/data.js`). **Ses textes doivent rester exacts** : les relire à chaque changement du stockage, de l'accès, de la sauvegarde ou de la suppression. Deux points faciles à oublier : la base est à Paris, mais la connexion est [gérée par Google aux États-Unis](https://firebase.google.com/support/privacy) ; et la déconnexion laisse la copie locale dans le navigateur.

---

## 6. Règles des modes

### Tri des dossiers et des séries (accueil et pages de dossier)

- Menu « Trier » à chaque niveau (affiché dès qu'il y a au moins 2 éléments à trier) :
  - **Nom (A → Z)** : ordre alphabétique à la française (`localeCompare('fr', { numeric: true, sensitivity: 'base' })` : « Leçon 2 » avant « Leçon 10 », accents et majuscules sans effet) ;
  - **Plus récentes d'abord** / **Plus anciennes d'abord** : date de création (`createdAt` ; pour un dossier, `store.folderCreatedAt`) ;
  - **Dernière révision** (par défaut, l'ordre des séries d'avant 1.4.0) : une série prend la date de sa dernière session, à défaut de sa dernière modification ; un dossier prend la date de la série la plus récemment révisée qu'il contient, sous-dossiers compris. Un dossier jamais révisé passe à la fin.
- Un seul réglage pour toute l'appli, mémorisé sur l'appareil (`revi.opts.sort`) : le changer sur une page le change partout.
- Les dossiers restent avant les séries ; chaque groupe suit le même tri. À égalité (ou date inconnue, placée à la fin), l'ordre alphabétique départage.
- Les résultats de recherche et la liste « Ranger ici » suivent aussi ce tri.
- Code : `sortSets`, `sortFolders`, `sortControl` dans `home.js`.

### Liste des cartes (page d'une série)

- Chaque carte a un haut-parleur du côté du terme et un du côté de la définition. Chacun lit son côté dans sa propre langue (`termLang` ou `defLang`). Un côté sans langue n'a pas de haut-parleur.
- Choix de la voix (`voiceFor` dans `util.js`) : la voix de la langue exacte (« en-GB »), sinon une voix de la même langue d'une autre région (« en-US »).
- Voix manquante : si l'appareil n'a aucune voix pour la langue (`missingVoice`), le navigateur lirait avec une autre voix (souvent la française). `speak` ne lit alors rien et renvoie `false`.
  - Un message le signale (`warnMissingVoices` dans `ui.js`) : à l'ouverture d'une série ou du mode Cartes, une fois par langue et par visite ; à nouveau à chaque toucher d'un haut-parleur concerné et au choix de la langue dans l'éditeur.
  - Bouton « Que faire ? » (`voiceHelp` dans `ui.js`) : deux onglets, **Android** et **iPhone**, ouverts sur celui de l'appareil, plus une ligne pour l'ordinateur (Microsoft Edge).
    - Android : Paramètres > Synthèse vocale > moteur préféré **Google** (le moteur Samsung n'a pas le lituanien) > engrenage > « Installer les données vocales » > la langue ; à défaut pour le lituanien, l'appli Ingutė.
    - iPhone : Réglages > Accessibilité > Lire et énoncer > Voix > télécharger la voix (lituanien : iOS 18 ou plus récent).
    - Dans les deux cas : **redémarrer le téléphone**. Vérifié sur un Samsung : sans redémarrage, le navigateur garde l'ancienne liste de voix et Révi ne voit pas la nouvelle.
  - Les voix se chargent après coup sur Chrome et Safari : `voicesLoaded()` attend la liste (1,5 s au plus). Si l'appareil n'annonce aucune voix, rien n'est signalé et la lecture se fait comme avant.

### Cartes

- Clic, espace ou toucher pour retourner la carte.
- Options : face visible (terme ou définition), mélanger, cartes étoilées seulement, tri.
- Avec le tri (par défaut) :
  - glisser à droite ou → : « Je sais » ;
  - glisser à gauche ou ← : « À revoir » ;
  - Z : annuler la dernière carte.
  - En fin de paquet : bouton « Revoir les N cartes ».
- Sans tri : ← → pour naviguer, glisser à gauche pour la carte suivante.
- S : mettre ou retirer l'étoile.
- Le haut-parleur lit la carte si une langue est choisie dans la série (synthèse vocale du navigateur). Le contenu entre parenthèses n'est pas lu.
- **Lecture automatique** (option, activée par défaut, mémorisée dans `revi.opts.cards`) :
  - à chaque retournement, la face qui apparaît est lue une fois l'animation terminée (`transitionend`, avec un minuteur de secours de 600 ms ; immédiatement si l'appareil réduit les animations) ;
  - la carte qui arrive (suivante, précédente, annulée, ou première du paquet) est lue aussi ;
  - chaque nouvelle lecture coupe la précédente : des retournements rapides ne s'enchaînent pas en retard ;
  - la lecture suit la face réellement affichée (option « Face visible ») ; une face sans langue n'est pas lue ;
  - série sans langue : l'option est grisée, avec une indication pour choisir la langue dans l'éditeur.
  - iPhone : Safari n'autorise la voix qu'à la suite d'un toucher. `unlockSpeech()` lance une phrase muette au premier toucher (ou à la première touche) de la séance, ce qui autorise les lectures lancées ensuite après l'animation.
- Ce mode ne change pas le niveau des cartes.

### Apprendre

- Manches de N cartes (5, 7, 10 ou 15 ; 7 par défaut). Priorité aux cartes « en cours », puis aux nouvelles.
- Niveau 0 : QCM (4 choix pris parmi les réponses des autres cartes). Niveau 1 : réponse écrite. Réussir la réponse écrite fait passer la carte au niveau 2 (maîtrisée).
- Options :
  - « QCM seulement » : deux QCM réussis suffisent ;
  - « Écrit seulement » : une réponse écrite juste suffit.
- Erreur ou « Je ne sais pas » : retour au niveau 0. La carte revient une fois en fin de manche.
- « En fait, j'avais juste » (réponse écrite) : corrige le comptage et passe la carte en maîtrisée.
- Une bonne réponse passe seule à la question suivante (0,9 s pour un QCM, 1,1 s pour une réponse écrite), sauf s’il y a une remarque à lire.
- Clavier : 1 à 4 pour les QCM, Entrée pour valider ou continuer.
- La session est enregistrée en quittant le mode ou quand tout est maîtrisé.
- « Recommencer l'apprentissage » remet tous les niveaux à 0 (l'historique est conservé).

### À revoir aujourd'hui (rappels espacés)

- Une carte maîtrisée dans Apprendre revient après 1 jour, puis 3, 7, 16, 35 et 90 jours. Elle continue ensuite tous les 90 jours.
- Toujours une réponse écrite, corrigée comme dans Apprendre. Aucune difficulté à noter soi-même.
- Erreur ou « Je ne sais pas » : retour à la première étape (rappel le lendemain). La carte reste « maîtrisée » et revient une fois en fin de séance ; cette seconde chance compte dans `ok`/`ko` mais ne change pas la date.
- « En fait, j'avais juste » : la carte est reprogrammée comme après une bonne réponse.
- Le bouton de l'accueil mélange les cartes dues de toutes les séries, dans la limite du maximum par jour (10, 20, 30 ou 50). Les plus en retard passent d'abord, puis les étapes les plus basses. Au-delà du maximum, les cartes attendent le lendemain, ou « Continuer » en fin de séance.
- « Recommencer l'apprentissage » retire les cartes de la série des rappels jusqu'à ce qu'elles soient de nouveau maîtrisées.
- Cartes maîtrisées sans date (avant 1.5.0, ou sauvegarde importée) : `planReviews()` les étale à partir d'aujourd'hui, 10 par jour, ou plus s'il en faut pour tenir en 30 jours. Avec un compte, l'étalement attend la réponse du serveur, pour ne pas écraser les dates posées par un autre appareil.
- Les modes Cartes, Test et Associer ne changent pas les dates.

### Test

- Paramètres : nombre de questions, types (vrai/faux, QCM, écrit), réponse attendue (définition, terme, les deux), cartes étoilées.
- Les types sont répartis à tour de rôle sur les questions.
- Les questions sans réponse comptent comme fausses.
- Correction détaillée. « En fait, j'avais juste » met à jour la note et la session.
- « Retravailler les erreurs » lance un test avec les cartes ratées.
- Ce mode met à jour les compteurs `ok`/`ko`, mais pas les niveaux.

### Associer

- Jusqu'à 6 paires (12 tuiles) tirées au hasard. Toucher un terme puis sa définition.
- **Grille plein écran** : pendant la partie, `main` reçoit la classe `match-play` et la grille occupe toute la hauteur sous le chrono, sans défilement (`100dvh`, avec `100vh` en secours, et marges de sécurité de l'iPhone).
  - Téléphone ou tablette à la verticale : 3 colonnes (2 jusqu'à 8 tuiles), soit 4 rangées pour 12 tuiles.
  - À l'horizontale : 4 colonnes (2 ou 3 s'il y a peu de tuiles). Sur un écran bas (téléphone couché), la barre du haut et le chrono se compactent.
  - Ordinateur : 4 colonnes centrées, 720 px de large au plus, tuiles de 150 px de haut au plus.
  - Hauteur d'une tuile plafonnée (180 px, `--tile-max`) : peu de cartes ne donnent pas des tuiles géantes.
  - Une paire trouvée devient invisible mais garde sa place : les autres tuiles ne bougent pas.
  - Police ajustée à chaque tuile (`fitTile`) : réduite tant que le texte dépasse, sans descendre sous 12 px, recalculée quand l'écran tourne ou change de taille. Un mot trop long fait d'abord réduire la police ; il n'est coupé que s'il ne tient toujours pas à 12 px.
- Une erreur ajoute 1 s de pénalité (`PENALTY` dans `match.js`). Toucher deux tuiles du même côté change simplement la sélection, sans pénalité.
- Si deux cartes ont le même terme ou la même définition, les deux associations sont acceptées.
- Le record (`best.match`) et les 5 derniers temps sont affichés.

### Correction des réponses écrites (`util.js > grade`)

Règle stricte (depuis 1.4.0), la même pour Apprendre et Test et pour toutes les langues : **seule la réponse exacte est acceptée**. Les lettres et les accents doivent être exacts.

1. Normalisation (ce qui est ignoré) :
   - majuscules (`autocapitalize="off"` coupe en plus la majuscule automatique du téléphone) ;
   - apostrophes supprimées ;
   - ponctuation et points de suspension ignorés ;
   - tirets et barres remplacés par des espaces ;
   - espaces regroupés.
2. Formes acceptées :
   - la réponse complète, avec ou sans ce qui est entre parenthèses (ex. « sollen » et « sollen (soll – sollte – hat gesollt) » pour « sollen (soll – sollte – hat gesollt) ») ;
   - si la réponse contient `,` `;` ou `/` : chacune des variantes (ex. « besides, moreover » accepte « besides »). La réponse complète est alors rappelée. Le découpage se fait **en dehors des parenthèses** : pour « devoir (conseil, ordre d'autrui) ; être censé », « devoir » et « être censé » sont acceptés, « ordre d'autrui » est refusé.
3. Tout le reste est faux : « wöllen » pour « sollen », « etre » pour « être », « schon » ou « schoen » pour « schön », « Strasse » pour « Straße ». Aucune écriture de remplacement (« ss » pour « ß », « oe » pour « ö »…).
4. Le bouton « En fait, j'avais juste » reste proposé après toute réponse écrite fausse (Apprendre et Test) : en cas de vraie faute de frappe, c'est l'utilisateur qui décide.

**Lettres erronées** (`answerDiff`) : quand la réponse fausse est proche (40 % de lettres fausses au plus, comptées sur la variante la plus proche), la correction l'aligne lettre à lettre sur la réponse attendue, en ignorant majuscules, ponctuation et contenu entre parenthèses. « Votre réponse » montre en rouge, soulignées, les lettres fausses ou en trop, et un repère rouge à la place d'une lettre manquante ; dans la réponse attendue, les bonnes lettres sont surlignées en jaune. Pour une réponse sans rapport, seule la bonne réponse est affichée.

Avant 1.4.0, les fautes d'accents et les petites fautes de frappe (distance de Levenshtein) étaient acceptées. Problème : « wöllen » passait pour « sollen » (accent retiré, puis 1 faute tolérée), alors que « wollen » est un autre mot.

### Import de texte (`util.js > detectSeparators / parseImport`)

- Détection automatique, dans cet ordre :
  1. une seule ligne contenant des `;` : les cartes sont séparées par `;` ;
  2. présence de tabulations (export Quizlet par défaut, copier-coller depuis un tableur) ;
  3. toutes les lignes contiennent « - » ;
  4. toutes les lignes contiennent « : » ;
  5. toutes les lignes contiennent « ; » ;
  6. toutes les lignes contiennent « , ».
- Les séparateurs peuvent être choisis à la main (y compris un séparateur personnalisé).
- Une ligne sans séparateur donne une carte sans définition, signalée dans l'aperçu.

---

## 7. Activer la synchronisation (Firebase), pas à pas

Gratuit (offre Spark, sans carte bancaire). Les libellés de la console peuvent légèrement varier.

1. **Créer le projet** : sur https://console.firebase.google.com, choisir « Créer un projet » et lui donner un nom (ex. `revi`). Google Analytics n'est pas nécessaire.
2. **Ajouter une application Web** : sur la page du projet, cliquer sur l'icône Web `</>`, donner un nom et ne pas cocher Firebase Hosting. Firebase affiche un bloc `const firebaseConfig = { apiKey: …, authDomain: …, projectId: …, … }`.
3. **Coller la configuration** : dans `config.js`, remplacer `firebase: null` par `firebase: { apiKey: "…", authDomain: "…", projectId: "…", storageBucket: "…", messagingSenderId: "…", appId: "…" }`. Ces valeurs ne sont pas secrètes : la sécurité vient des règles.
4. **Activer la connexion** : menu Authentication (Build / Créer), puis « Commencer ». Dans l'onglet « Méthode de connexion » :
   - activer **Adresse e-mail/Mot de passe** ;
   - activer **Google** (choisir un email d'assistance).
5. **Autoriser le site** : Authentication > Paramètres > **Domaines autorisés**, puis ajouter l'adresse du site en ligne (ex. `votrepseudo.github.io`), sans `https://` ni chemin. Nécessaire pour la connexion Google. `localhost` est déjà autorisé.
6. **Créer la base** : menu Firestore Database, puis « Créer une base de données ». Choisir l'édition standard si on vous le demande, un emplacement en Europe (ex. `eur3` ou `europe-west9` Paris) et le **mode production**.
7. **Remettre l'appli en ligne** (section 8), puis se connecter une première fois. Firebase crée alors le compte ; l'appli affiche « Ce compte n'a pas accès à Révi », c'est normal à ce stade.
8. **Copier son UID** : Authentication > Utilisateurs, colonne « UID utilisateur ».
9. **Coller les règles** : Firestore Database > onglet Règles. Remplacer tout par le contenu de `firestore.rules`, remplacer `UID_DU_PROPRIETAIRE` par l'UID copié, puis « Publier ». Sans ce remplacement, tout le monde est refusé.
10. Recharger l'appli, puis se connecter avec le **même compte** sur chaque appareil.

### 7.1 Options de `config.js`

| Option | Valeur | Effet |
|---|---|---|
| `firebase` | `null` ou l'objet `firebaseConfig` | `null` : mode local uniquement, sans synchronisation. |
| `requireLogin` | `true` / `false` (défaut `false`) | `true` : seul l'écran de connexion s'affiche tant qu'on n'est pas connecté. Ignoré si `firebase` vaut `null`. |
| `allowSignup` | `true` / `false` | Affiche « Créer un compte » (par email). Par défaut : `false` si `requireLogin` est activé, `true` sinon. La connexion Google crée toujours un compte au premier passage : c'est la liste d'UID des règles qui bloque les inconnus. |

Avec `requireLogin`, il faut une connexion internet pour se connecter la première fois sur un appareil. Ensuite, la session est gardée et l'appli fonctionne hors ligne.

---

## 8. Mise en ligne

### GitHub Pages (recommandé : gratuit, adresse stable)

1. Créer un compte sur https://github.com, puis un dépôt **public** (ex. `revi`).
2. Dans le dépôt : « Add file » > « Upload files ». Glisser **le contenu** du dossier `revi` (les fichiers et sous-dossiers, pas le dossier lui-même), puis « Commit changes ».
3. Settings > Pages > Source : « Deploy from a branch ». Choisir la branche `main` et le dossier `/ (root)`, puis enregistrer.
4. Après une minute ou deux, l'appli est en ligne à `https://votrepseudo.github.io/revi/`.

Pour mettre à jour : changer la version (section 9), puis « Upload files » à nouveau avec les fichiers modifiés (ils remplacent les anciens).

### Netlify (alternative par glisser-déposer)

- Se connecter sur https://app.netlify.com, puis glisser le dossier sur https://app.netlify.com/drop.
- Sans compte, le site est protégé par un mot de passe temporaire tant qu'il n'est pas réclamé. Selon l'offre, il peut rester privé jusqu'à ce qu'on le rende public.
- Pour mettre à jour : glisser le nouveau dossier dans « Production deploys » du projet.

### Installer sur les appareils

- **iPhone / iPad** : ouvrir l'adresse dans **Safari**, bouton Partager, puis « Sur l'écran d'accueil ».
- **Android / Chrome / Edge** : menu du navigateur, puis « Installer l'application » (ou bouton dans Réglages > Installer l'appli).

---

## 9. Publier une nouvelle version

1. Modifier le code, et mettre à jour dans la même pull request cette documentation et `CLAUDE.md`. À chaque push, relire **en entier** toute la doc du dépôt, la comparer au code et corriger ce qui n'est plus juste.
2. Changer la version aux **deux** endroits (ex. `1.0.0` devient `1.0.1`) :
   - `js/version.js` : `APP_VERSION` ;
   - `sw.js` : `CACHE_VERSION`.
3. Si la version apporte quelque chose de visible, ajouter une entrée en tête de `NEWS` dans `js/news.js` : elle s'affiche une fois, après la mise à jour (« Quoi de neuf »), et reste lisible dans Réglages > Nouveautés. Sans entrée, rien ne s'affiche.
4. Si un fichier a été ajouté, l'ajouter à la liste `FILES` de `sw.js`. Le test `tests/e2e.py` vérifie que l'appli marche hors ligne.
5. Mettre en ligne. Sur chaque appareil, un message « Une nouvelle version de Révi est prête » propose « Mettre à jour ».

`config.js` est lu en priorité sur le réseau : un changement de configuration Firebase est pris en compte au rechargement suivant, même sans changer la version.

Pour reconstruire `vendor/firebase.js` (nouvelle version de Firebase, ou besoin d'une fonction de plus) :

```bash
npm i firebase esbuild
npx esbuild tools/firebase-entry.js --bundle --format=esm --minify --target=es2020 --outfile=vendor/firebase.js
```

---

## 10. Débogage

### Outils intégrés

- **Réglages > Diagnostic** : version, mode des données, état de connexion, synchro, service worker, navigateur, taille d'écran et 15 dernières erreurs. « Copier le rapport » pour le coller à Claude.
- **Console du navigateur** (ordinateur) :
  - `revi.store.state` : toutes les données en mémoire ;
  - `revi.errors` : journal d'erreurs ;
  - `revi.export()` : sauvegarde complète ;
  - `revi.go('/settings')` : changer de page.
- Sur iPhone, la console est accessible via un Mac (Safari > Développement). Le rapport de diagnostic est plus simple.

### Problèmes fréquents

| Symptôme | Cause probable | Solution |
|---|---|---|
| Les changements mis en ligne n'apparaissent pas | Ancienne version en cache | Changer `CACHE_VERSION` et `APP_VERSION`, remettre en ligne, puis accepter « Mettre à jour » (ou fermer et rouvrir l'appli). |
| « Firebase refuse l'accès » | Règles Firestore absentes ou mal collées, ou `UID_DU_PROPRIETAIRE` pas remplacé | Section 7, étapes 8 et 9. |
| « Ce site n'est pas autorisé dans Firebase » | Domaine non autorisé | Section 7, étape 5. |
| « Cette méthode de connexion n'est pas activée » | Fournisseur non activé | Section 7, étape 4. |
| La fenêtre Google ne s'ouvre pas sur iPhone (appli installée) | Limite des fenêtres dans les PWA iOS | Utiliser la connexion par email, ou se connecter une fois depuis Safari. |
| Les séries d'un appareil n'apparaissent pas sur l'autre | Pas le même compte, ou appareil hors ligne | Vérifier l'email dans Réglages et la pastille d'état sur les deux appareils. |
| « Impossible d'enregistrer sur cet appareil » | Stockage local plein ou bloqué (navigation privée) | Quitter la navigation privée, exporter une sauvegarde, se connecter pour utiliser Firestore. |
| Une page affiche « Cette page n'a pas pu s'afficher » | Erreur JavaScript dans la vue | Copier le rapport de diagnostic (la pile d'appel y est). |
| « Ce compte n'a pas accès à Révi » | Compte connecté absent de la liste d'UID, ou règles Firestore incorrectes | Se reconnecter avec le bon compte, ou corriger l'UID dans les règles (section 5.2). |

### Tests automatisés

Le dossier `tests/` contient des scripts Playwright (Python) :

- `e2e.py` : joue chaque mode sur mobile, ordinateur et en thème sombre, et vérifie :
  - les notes et la progression ;
  - la correction stricte (`grade` testée dans le navigateur, lettres erronées) ;
  - la lecture automatique du mode Cartes (avec une fausse synthèse vocale qui enregistre les appels) ;
  - la voix manquante (rien n'est lu avec une autre voix, message et aide « Que faire ? ») ;
  - la grille d'Associer (pas de défilement, colonnes, tuiles qui ne bougent pas) ;
  - le tri des dossiers et des séries (chaque option, à l'accueil et dans un dossier, après rechargement et après un renommage) ;
  - l'import ;
  - les dossiers et sous-dossiers (créer, ranger, renommer, déplacer, supprimer) ;
  - la persistance ;
  - le service worker ;
  - le fonctionnement hors ligne.
- `reviews.py` : rappels espacés (étalement d'une progression existante, intervalles, maximum par jour, séance, écritures Firestore différées) et « Quoi de neuf » après une vraie mise à jour du service worker.
- `help.py` : ouvre le « ? » de chaque page et vérifie que l'aide est la bonne, sans effet sur la révision en cours.
- `cloud_local.py` : vérifie avec le vrai SDK Firestore (sans serveur) la fusion des patchs, `increment`, `deleteField` et le cache après rechargement.
- `cloud_smoke.py` : démarre l'appli avec une fausse configuration Firebase et vérifie le formulaire de connexion et les messages d'erreur.
- `subfolders_cloud.py` : vérifie avec le vrai SDK Firestore (sans serveur) que les opérations sur les sous-dossiers donnent le bon résultat même quand les écritures arrivent en différé.
- `gate_smoke.py` : vérifie la connexion obligatoire (toutes les pages bloquées sauf « Vos données », pas de « Créer un compte »), l'écran « compte refusé » et le message hors ligne.
- `_site.py` : utilitaire commun. Chaque test sert lui-même une copie de l'appli avec son propre `config.js`, sans jamais toucher au vrai projet Firebase.

`cloud_local.py` et `subfolders_cloud.py` coupent eux-mêmes l'accès aux serveurs de Google (`cut_server` dans `_site.py`) : ils donnent donc le même résultat avec ou sans internet. Sans cette coupure, Google répond, mais le projet de test n'existe pas : Firestore se reconnecte en boucle sans se déclarer hors ligne, et les tests échouent faute de données. Ce cas ne concerne pas l'appli en ligne, dont le projet existe.

Pour les lancer, depuis le dossier du projet (dans l'environnement de Claude, Chromium est déjà là : installer seulement `playwright`, à la version donnée par `playwright --version`, sans `playwright install`) :

```bash
pip install playwright && python3 -m playwright install chromium
python3 tests/e2e.py
python3 tests/reviews.py
python3 tests/help.py
python3 tests/subfolders_cloud.py
python3 tests/cloud_local.py
python3 tests/cloud_smoke.py
python3 tests/gate_smoke.py
```

---

## 11. Limites connues et idées

- **Rappels espacés** : pas de notification sur le téléphone, il faut ouvrir l'appli. Idée : une date d'examen par série, qui resserre les rappels avant le jour J.
- **Pas d'images ni d'audio enregistré dans les cartes** : texte seulement, plus la synthèse vocale du navigateur.
- **Pas de partage de séries** entre comptes. Idée : collection publique `shared/{id}` avec des règles en lecture seule.
- **Pas de création automatique de cartes depuis un cours** (nécessiterait un service d'IA externe).
- **Mode Associer** : pas de version à glisser-déposer (toucher-toucher uniquement). 6 paires au plus par partie.
- **Conflits** : sur une même carte modifiée simultanément hors ligne sur deux appareils, la dernière modification gagne.
- **Dossiers** : pas de glisser-déposer pour ranger (menu « Ranger ici » ou « Déplacer »). Un dossier modifié simultanément hors ligne sur deux appareils (ex. renommé sur l'un, déplacé sur l'autre) peut se retrouver en double : il suffit de déplacer ou supprimer le doublon.
- La déconnexion ne vide pas le cache Firestore de l'appareil (pensé pour des appareils personnels).
- **Tri** : réglage propre à chaque appareil (pas synchronisé). Une version synchronisée serait possible via un document `users/{uid}/prefs`, déjà couvert par les règles.
- **Lecture à voix haute** : la qualité dépend des voix installées sur l'appareil ; certaines langues peuvent manquer ou être à télécharger (le lituanien, par exemple). Elles ne sont alors pas lues, avec un message. Idée : un service de synthèse en ligne (Google Cloud, Azure) via une Cloud Function, pour les langues absentes de l'appareil.

---

## 12. Historique des versions

- **1.7.0** (29 décembre 2026) : page « Vos données ».
  - Elle dit où les données sont enregistrées, ce que Révi garde, qui peut les voir, comment les récupérer et les supprimer. Accès depuis les Réglages et depuis l'écran de connexion.
  - Le bas des Réglages n'affiche plus que la version : la phrase « dans votre propre projet Firebase » était fausse pour les autres utilisateurs.
- **1.6.0** (24 décembre 2026) : un « ? » sur chaque page.
  - Dans la barre du haut, il ouvre une aide courte propre à la page, y compris la connexion et les modes d'étude. En Associer, il s'affiche avant et après la partie, pas pendant, car le chrono tourne.
  - Quand une fenêtre est ouverte, les raccourcis clavier des modes d'étude n'agissent plus sur la page derrière.
- **1.5.0** (21 décembre 2026) : rappels espacés et « Quoi de neuf ».
  - « À revoir aujourd'hui » sur l'accueil : les cartes maîtrisées reviennent après 1, 3, 7, 16, 35 puis 90 jours, toutes séries mélangées, en réponse écrite, avec un maximum par jour.
  - Les cartes déjà maîtrisées sont étalées sur plusieurs jours. Niveaux, compteurs et records conservés.
  - Fenêtre « Quoi de neuf » une fois après chaque mise à jour, aussi accessible depuis les Réglages.
- **1.4.4** (16 novembre 2026) : aide « Que faire ? » en deux onglets, Android et iPhone, avec les étapes vérifiées sur un Samsung (moteur Google, données vocales, redémarrage).
- **1.4.3** (16 novembre 2026) : voix manquante sur l'appareil : la langue n'est plus lue avec une autre voix (le lituanien était lu à la française) ; message à l'ouverture de la série et du mode Cartes, et au choix de la langue dans l'éditeur, avec une aide « Que faire ? » selon l'appareil.
- **1.4.2** (27 octobre 2026) : liste des cartes, un haut-parleur de chaque côté (terme et définition), chacun dans sa langue ; choix de la voix plus précis ; message quand l'appareil n'a pas de voix pour la langue.
- **1.4.1** (27 octobre 2026) : lituanien (`lt-LT`) ajouté aux langues de lecture à voix haute.
- **1.4.0** (21 octobre 2026) : tri, lecture automatique, Associer plein écran, correction stricte.
  - Menu « Trier » à l'accueil et dans chaque dossier : nom, plus récentes, plus anciennes, dernière révision (par défaut). Un seul réglage pour toute l'appli, mémorisé sur l'appareil. Avec « Dernière révision », les dossiers suivent aussi ce tri (ils étaient toujours par nom avant).
  - Les dossiers renommés ou déplacés gardent leur date de création ; un dossier sans document prend celle de son contenu. Une série importée sans date en reçoit une.
  - Mode Cartes : lecture automatique de la face qui apparaît (retournement et nouvelle carte), activée par défaut, désactivable dans les options.
  - Mode Associer : la grille occupe tout l'écran sans défilement (3 colonnes à la verticale, 4 à l'horizontale et sur ordinateur), tuiles de taille plafonnée, police ajustée à chaque tuile.
  - Correction stricte des réponses écrites (Apprendre et Test) : plus de tolérance aux fautes de frappe ni aux accents. Seuls le contenu entre parenthèses, les majuscules, les espaces et la ponctuation sont ignorés. Les variantes sont découpées hors parenthèses. Lettres erronées en couleur quand la réponse est proche.
- **1.3.0** (18 octobre 2026) : sous-dossiers.
  - Un dossier peut contenir des sous-dossiers, sur autant de niveaux que voulu (ex. Allemand > Bases, Allemand > Verbes). L'accueil n'affiche que les dossiers de premier niveau.
  - Page d'un dossier : bouton « Sous-dossier », section « Sous-dossiers », fil d'Ariane vers les dossiers parents. Le bouton retour remonte d'un niveau.
  - « Ranger ici » (menu « … » du dossier) : déplace d'un coup des séries et des dossiers existants dans ce dossier, avec leur contenu.
  - « Déplacer le dossier » : le ranger dans un autre dossier ou le remettre sur l'accueil.
  - « Déplacer dans un dossier » sur la page d'une série.
  - Supprimer un dossier fait remonter ses séries et sous-dossiers d'un niveau.
  - Le bouton d'un dossier compte les séries et la progression de ses sous-dossiers, et une seconde chemise dépasse derrière s'il en contient.
  - Éditeur : un sous-dossier s'écrit « Allemand / Verbes ». La puce de la série affiche le chemin (« Allemand › Verbes »).
  - La recherche de l'accueil trouve aussi les dossiers et sous-dossiers.
  - Fichiers JSON d'import : `"folder": "Allemand/Verbes"` range la série dans un sous-dossier.
  - Un dossier créé avant 1.3.0 dont le nom contenait « / » (ex. « Histoire/Géo ») s'affiche désormais comme Histoire > Géo.
- **1.2.0** (17 octobre 2026) : dossiers.
  - Bouton « Nouveau dossier » sur l'accueil : on peut créer un dossier vide.
  - Les dossiers s'affichent en boutons sur l'accueil. Chaque bouton ouvre la page du dossier avec ses séries.
  - Page d'un dossier : nouvelle série pré-rangée, ajout de séries existantes, renommer, supprimer (les séries sont conservées).
  - Champ « Matière » de l'éditeur renommé en « Dossier ».
  - La puce du dossier sur la page d'une série ouvre le dossier, et le bouton retour y ramène.
- **1.1.0** (17 octobre 2026) :
  - option `requireLogin` : écran de connexion obligatoire ;
  - option `allowSignup` ;
  - écran « compte refusé » au lieu d'un chargement sans fin quand Firestore refuse un compte ;
  - section Sécurité dans la documentation ;
  - tests autonomes (`tests/_site.py`, `tests/gate_smoke.py`).
- **1.0.0** (17 octobre 2026) : première version.
  - Modes Cartes, Apprendre, Test, Associer.
  - Statistiques et historique.
  - Import de texte.
  - Synchronisation Firebase avec cache hors ligne.
  - PWA installable, thème sombre, diagnostic intégré.

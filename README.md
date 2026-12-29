# Révi

Appli de fiches de révision pour téléphone et ordinateur. Elle marche hors ligne et se synchronise entre appareils.

**Appli en ligne** : https://neptuune17.github.io/revi/ (accès réservé : un compte non autorisé ne voit aucune donnée)

## Ce qu'elle fait

| Mode | En bref |
|---|---|
| Cartes | Retourner les cartes, les trier (« Je sais » / « À revoir »), lecture à voix haute |
| Apprendre | QCM, puis réponse écrite, jusqu'à la maîtrise de chaque carte |
| À revoir aujourd'hui | Les cartes maîtrisées reviennent après 1, 3, 7, 16, 35 puis 90 jours |
| Test | Vrai/faux, QCM et réponses écrites, avec une note |
| Associer | Relier termes et définitions contre la montre |

Un « ? » en haut de chaque page explique comment l'utiliser.

La page « Vos données » dit où les données sont enregistrées, qui les voit, comment les récupérer et les supprimer. Elle s'ouvre depuis les Réglages, et depuis l'écran de connexion sans avoir à se connecter.

Les séries se rangent dans des dossiers et sous-dossiers. On peut importer du texte (export Quizlet, tableur) ou un fichier JSON.

## Pour commencer

Aucune compilation : ce sont des fichiers HTML, CSS et JavaScript servis tels quels.

```bash
python3 -m http.server 8000     # puis http://localhost:8000
```

Attention : cette version locale utilise le vrai projet Firebase dès qu'on se connecte. Les tests, eux, ne le touchent jamais :

```bash
pip install playwright && python3 -m playwright install chromium
python3 tests/e2e.py
```

## Publier

Fusionner dans `main` met l'appli en ligne (GitHub Pages). Avant, changer la version dans `js/version.js` **et** `sw.js`, sinon les appareils gardent l'ancienne.

Les règles de sécurité ne partent pas avec le reste : elles se collent à la main dans la console Firebase, avec le vrai UID à la place de `UID_DU_PROPRIETAIRE`.

## Où trouver quoi

| Je veux… | Lire |
|---|---|
| Comprendre l'architecture et les données | [DOCUMENTATION.md](DOCUMENTATION.md), sections 1 à 4 |
| Vérifier la sécurité et les accès | section 5 |
| Connaître les règles exactes d'un mode | section 6 |
| Installer Firebase | section 7 |
| Mettre en ligne une nouvelle version | sections 8 et 9 |
| Régler un problème | section 10 |
| Voir les limites et l'historique | sections 11 et 12 |
| Travailler avec Claude Code | [CLAUDE.md](CLAUDE.md), lu tout seul au démarrage |

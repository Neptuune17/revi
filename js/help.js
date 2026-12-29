// Aide de chaque page, ouverte par le « ? » de la barre du haut. À tenir à jour quand un écran change : cinq points au plus.
// Chaque vue indique sa page avec ctx.setHeader({ help: 'home' }). tests/help.py vérifie qu'aucune page n'est oubliée.
import { h, confirmDialog } from './ui.js';

export const HELP = {
  gate: { title: 'Se connecter', items: [
    ['Utilisez votre compte', 'Continuez avec Google, ou avec votre email et votre mot de passe. Le compte doit avoir été autorisé.'],
    ['Retrouvez vos séries partout', 'Avec le même compte, vos séries et vos résultats sont les mêmes sur le téléphone et l’ordinateur.'],
    ['Internet, la première fois', 'Il faut du réseau pour se connecter. Ensuite, Révi marche aussi hors ligne sur cet appareil.'],
  ] },
  denied: { title: 'Compte non autorisé', items: [
    ['Pourquoi ce message', 'Révi est réservée à quelques comptes, et celui-ci n’en fait pas partie.'],
    ['Que faire', 'Touchez « Se déconnecter », puis connectez-vous avec le bon compte. Si votre accès vient d’être ouvert, touchez « Réessayer ».'],
  ] },
  home: { title: 'L’accueil', items: [
    ['Ouvrez une série', 'Une série est un paquet de cartes. Touchez-la pour la réviser. La barre montre la part de cartes maîtrisées.'],
    ['Créez ou importez', '« Nouvelle série » part de zéro. « Importer » reprend une liste copiée depuis Quizlet, un tableur ou Word.'],
    ['Faites vos rappels du jour', 'Quand des cartes maîtrisées sont à revoir, « À revoir aujourd’hui » apparaît en haut.'],
    ['Rangez', '« Nouveau dossier » regroupe vos séries, par matière par exemple. « Trier » change l’ordre d’affichage.'],
  ] },
  folder: { title: 'Un dossier', items: [
    ['Ajoutez du contenu', '« Nouvelle série » et « Sous-dossier » créent directement ici.'],
    ['Rangez ce qui existe', 'Dans le menu « … », « Ranger ici » déplace des séries ou des dossiers que vous avez déjà.'],
    ['Modifiez le dossier', 'Le même menu permet de le renommer, de le déplacer ou de le supprimer. Supprimer un dossier garde ses séries : elles remontent d’un niveau.'],
  ] },
  set: { title: 'Une série', items: [
    ['Choisissez un mode', 'Cartes pour découvrir, Apprendre pour mémoriser, Test pour vous évaluer, Associer pour jouer contre la montre.'],
    ['Suivez votre progression', 'Seul le mode Apprendre rend une carte « maîtrisée ». Elle reviendra ensuite dans « À revoir aujourd’hui ».'],
    ['Marquez les cartes difficiles', 'Touchez l’étoile d’une carte. Cartes, Apprendre et Test peuvent se limiter aux cartes étoilées.'],
    ['Écoutez', 'Le haut-parleur lit un côté de la carte. Il apparaît quand la langue est choisie dans « Modifier ».'],
    ['Gérez la série', '« Modifier » change les cartes. Le menu « … » permet de copier la liste, de déplacer la série, de recommencer l’apprentissage ou de supprimer.'],
  ] },
  editor: { title: 'Créer ou modifier une série', items: [
    ['Remplissez l’essentiel', 'Il faut un titre et au moins une carte, avec un terme et sa définition. Le dossier est facultatif.'],
    ['Allez vite au clavier', 'Entrée passe au champ suivant, puis ajoute une carte à la fin de la liste.'],
    ['Importez une liste', 'Collez votre texte dans « Importer une liste ». Révi repère les séparateurs et montre un aperçu avant d’ajouter les cartes.'],
    ['Choisissez les langues', 'Elles servent à lire les cartes à voix haute.'],
    ['Enregistrez', 'Rien n’est gardé tant que vous n’avez pas touché « Enregistrer ».'],
  ] },
  cards: { title: 'Le mode Cartes', items: [
    ['Retournez la carte', 'Touchez-la pour voir l’autre côté.'],
    ['Triez', 'Glissez à droite si vous savez, à gauche si la carte est à revoir, ou utilisez les boutons. À la fin, vous pouvez reprendre seulement les cartes à revoir.'],
    ['Réglez le mode', 'Dans « Options » : côté affiché en premier, mélange, cartes étoilées, lecture automatique.'],
    ['Bon à savoir', 'Ce mode sert à découvrir les cartes. Il ne change pas leur niveau : pour cela, passez au mode Apprendre.'],
  ] },
  learn: { title: 'Le mode Apprendre', items: [
    ['Répondez en deux temps', 'Une carte commence par un choix multiple. Si vous avez juste, elle revient en réponse écrite, puis devient maîtrisée.'],
    ['En cas d’erreur', 'La carte repart du début et revient en fin de manche.'],
    ['Écrivez précisément', 'Les lettres et les accents comptent. Les majuscules, la ponctuation et le texte entre parenthèses ne comptent pas.'],
    ['Réglez le mode', 'Dans « Options » : type de questions, côté demandé, nombre de cartes par manche.'],
    ['Arrêtez quand vous voulez', 'Chaque réponse est enregistrée aussitôt.'],
  ] },
  review: { title: 'À revoir aujourd’hui', items: [
    ['À quoi ça sert', 'Les cartes maîtrisées reviennent juste avant l’oubli : après 1 jour, puis 3, 7, 16, 35 et 90 jours. Toutes vos séries sont mélangées.'],
    ['Répondez par écrit', 'Bonne réponse : la carte reviendra plus tard. Erreur : elle revient demain, mais reste maîtrisée.'],
    ['Corrigez la correction', 'Votre réponse était bonne malgré tout ? Touchez « En fait, j’avais juste ».'],
    ['Limitez la séance', 'Dans « Options », choisissez le maximum de cartes par jour. Les autres attendent le lendemain.'],
  ] },
  test: { title: 'Le mode Test', items: [
    ['Préparez le test', 'Choisissez le nombre de questions, leurs types et le côté demandé, puis « Commencer le test ».'],
    ['Répondez dans l’ordre voulu', 'Vous pouvez changer une réponse tant que vous n’avez pas validé. Une question sans réponse compte comme fausse.'],
    ['Lisez la correction', 'Vous avez une note et le détail de chaque question. « Retravailler les erreurs » relance un test avec les cartes ratées.'],
    ['Bon à savoir', 'Le test ne change pas le niveau de vos cartes.'],
  ] },
  match: { title: 'Le mode Associer', items: [
    ['Reliez les paires', 'Touchez un terme, puis sa définition. Une paire juste disparaît.'],
    ['Allez vite, sans vous tromper', 'Le chrono part dès « Commencer ». Chaque erreur ajoute 1 seconde.'],
    ['Battez votre record', 'Votre meilleur temps et les derniers sont gardés pour chaque série.'],
  ] },
  settings: { title: 'Les réglages', items: [
    ['Compte', 'La ligne d’état dit si tout est synchronisé. Hors ligne, vos modifications partent au retour du réseau.'],
    ['Installer l’appli', 'Pour ouvrir Révi depuis une icône, comme les autres applis.'],
    ['Sauvegarde', '« Exporter » crée un fichier avec vos séries et votre progression. « Importer » ajoute ses séries à celles déjà présentes.'],
    ['Vos données', 'Où elles sont enregistrées, qui les voit et comment les récupérer.'],
    ['En cas de problème', '« Copier le rapport », dans Diagnostic, rassemble les informations utiles pour trouver la panne.'],
  ] },
  data: { title: 'Vos données', items: [
    ['Ce que dit cette page', 'Où vos données sont enregistrées, ce que Révi garde, qui peut les voir, comment les récupérer et les supprimer.'],
    ['La retrouver', 'Elle s’ouvre depuis Réglages, « Vos données », et depuis l’écran de connexion.'],
  ] },
};

/** Espaces insécables : ni guillemet ni ponctuation seuls en début de ligne. */
export const glue = (t) => t.replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1');

/** Ouvre l'aide d'une page, puis rend le curseur au champ en cours de saisie. */
export async function helpDialog(page) {
  const { title, items } = HELP[page];
  const field = document.activeElement?.matches('input[type=text], textarea') ? document.activeElement : null;
  const caret = field && [field.selectionStart, field.selectionEnd];
  await confirmDialog({ title: glue(title), confirm: 'Compris', cancel: null,
    body: h('ul', { class: 'help' }, items.map(([name, text]) => h('li', null, h('b', null, glue(name)), h('p', null, glue(text))))) });
  // À la fermeture, le navigateur réactive le champ mais sans curseur : la frappe serait perdue.
  if (field?.isConnected) { field.blur(); field.focus({ preventScroll: true }); field.setSelectionRange(...caret); }
}

---
id: SPEC-02
titre: "SPEC-02 — Palette de blocs, familles, catégories et recherche"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# SPEC-02 — Palette de blocs, familles, catégories et recherche

## Contexte

La palette du panneau gauche doit classer les 75 définitions de blocs selon leur rôle, sans changer la façon d'ajouter et de glisser un bloc sur le workspace.

## Objectifs

Mettre à disposition 5 familles dépliables et 20 catégories, une recherche globale en tête du panneau et les raccourcis Favoris, Logique et E/S.

## Description

Une saisie non vide ouvre la vue de recherche et conserve le même champ. Le programme résume les instructions du projet ouvert. Les résultats restent insérables par clic ou glissement. La prise du bloc à la souris révèle les cibles, un appui long tactile donne accès au canevas. Échap ou le bouton de fermeture rendent le focus à la commande de palette. Le panneau des bibliothèques partage le catalogue et les droits du menu Outils.

### Comportement

- La recherche en haut de la palette filtre immédiatement toutes les définitions affichables par nom, identifiant, catégorie, famille ou synonyme (p. ex. PWM, I²C, moteur). Elle est insensible à la casse et aux accents ; les mots peuvent être saisis dans n'importe quel ordre. Elle ne dépend pas de la catégorie actuellement sélectionnée ; vider le champ rétablit le filtre choisi.
- La navigation présente les raccourcis Favoris, Logique et E/S au-dessus de cinq familles repliables. Une recherche masque les familles pour laisser de la place aux résultats. Cliquer sur un raccourci efface la recherche. La sélection reste dans `ui.category` et le navigateur mémorise les familles ouvertes. Sur ordinateur, les catégories et les résultats se partagent la largeur du panneau de 340 px et défilent séparément.
- Les favoris sont choisis dans la commande « Gérer les favoris » indépendante des cartes de blocs. Ils sont enregistrés localement dans le navigateur, sans modification des boutons des blocs.
- Un clic ajoute le bloc au programme. Un glisser-déposer permet de le placer directement, après un appui long sur écran tactile.
- Sur desktop (largeur supérieure à 1024 px), la palette est fermée par défaut au chargement de l'application. Un bouton accessible permet de la déplier et replier. Le panneau sort par `transform: translateX(-100%)` ; en parallèle, la zone d'édition récupère toute la largeur libérée avec une transition coordonnée. Le bouton reste utilisable quand le panneau est masqué ; les blocs restent montés et les onglets de fonctions restent accessibles.
- Sur tablette/mobile (1024 px et moins), le tiroir de palette conserve son ouverture par-dessus la zone d'édition et ses commandes d'origine, indépendamment de l'état desktop.

### Données et règles métier

Les 75 définitions sont réparties une seule fois dans ces 20 catégories :

- Programmation & logique : Programme, Conditions, Boucles, Fonctions, Machines à états.
- Données & opérations : Variables & mémoire, Mathématiques, Logique & comparaisons, Bits & conversions.
- Matériel & contrôle : Temps & temporisation, Broches & E/S, Commandes & événements, Capteurs & mesures, Actionneurs & moteurs.
- Affichage & interfaces : LED & matrices, LCD — Écriture & texte, LCD — Widgets & navigation, LCD — Personnalisation.
- Communications : Communication série, Bus de communication.

La définition `function_def` appartient à Fonctions, mais n'apparaît pas comme un bloc ordinaire de la palette : la création de fonction conserve son chemin dédié par onglets. Les autres 74 définitions apparaissent selon le filtre choisi. Les couleurs `BlockColor` restent indépendantes des catégories.

### Erreurs et cas limites

Une recherche sans résultat affiche un état vide explicite. Un stockage local indisponible n'empêche pas de parcourir ou utiliser les blocs ; seuls les préférences/favoris ne sont pas conservés après rechargement.

## Contraintes et limites

Les résultats reprennent la couleur métier de chaque bloc avec un fond atténué. Pour les blocs à un ou deux champs, l’aperçu indique les valeurs initiales disponibles. La liste montre les définitions du catalogue, indépendamment des valeurs modifiées dans le programme.

## Validation

Vérifier l'exhaustivité et l'unicité des catégories, la recherche par mot-clé et accent, la sélection de famille/catégorie, l'ajout par clic, la conservation des attributs `data-palette-key` / `data-color`, le glisser-déposer et la persistance des favoris. Tests de composants et vérifications responsive à exécuter en CI.

## Références

[BlockPalette.vue](../../app/components/BlockPalette.vue) · [blocks.ts](../../shared/data/blocks.ts) · [ui.ts](../../app/stores/ui.ts) · [components.test.ts](../../tests/components/components.test.ts)

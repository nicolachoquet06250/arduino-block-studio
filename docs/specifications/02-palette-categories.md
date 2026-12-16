---
id: SPEC-02
titre: "SPEC-02 — Palette de blocs, familles, catégories et recherche"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# SPEC-02 — Palette de blocs, familles, catégories et recherche

## Contexte

La palette du panneau gauche doit classer les 75 définitions de blocs selon leur rôle, sans changer l'apparence des cartes de blocs ni la façon d'ajouter et de glisser un bloc sur le workspace.

## Objectifs

Mettre à disposition 5 familles dépliables et 20 catégories, une recherche globale en tête de sidebar, un accès aux favoris et l'entrée « Tous les blocs ».

## Description

### Comportement

- La recherche en haut de la palette filtre immédiatement toutes les définitions affichables par nom, identifiant, catégorie, famille ou synonyme (p. ex. PWM, I²C, moteur). Elle est insensible à la casse et aux accents ; les mots peuvent être saisis dans n'importe quel ordre. Elle ne dépend pas de la catégorie actuellement sélectionnée ; vider le champ rétablit le filtre choisi.
- La navigation regroupe les catégories dans 5 familles que l'on peut déplier/replier, ainsi que « Tous les blocs » et « Favoris ». La sélection reste dans `ui.category` ; l'ouverture des familles est mémorisée. Sur les écrans larges, elle occupe une colonne gauche élargie, distincte de la liste de blocs : ses icônes restent alignées horizontalement avec leurs libellés, même lorsque ceux-ci passent sur deux lignes, sans débordement. Sur les petits écrans, le tiroir utilise une disposition empilée pour conserver la lisibilité des deux zones.
- Les favoris sont choisis dans la commande « Gérer les favoris » indépendante des cartes de blocs. Ils sont enregistrés localement dans le navigateur, sans modification des boutons des blocs.
- Un clic sur une carte ajoute le bloc ; glisser-déposer et appui tactile gardent le même comportement et les mêmes styles que précédemment.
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

Ne pas changer les styles `.paletteBlock`, `.blockLabel`, `.blockTitle` ou les familles de couleurs des blocs. Le changement concerne uniquement le classement, la navigation et la recherche.

## Validation

Vérifier l'exhaustivité et l'unicité des catégories, la recherche par mot-clé et accent, la sélection de famille/catégorie, l'ajout par clic, la conservation des attributs `data-palette-key` / `data-color`, le glisser-déposer et la persistance des favoris. Tests de composants et vérifications responsive à exécuter en CI.

## Références

[BlockPalette.vue](../../app/components/BlockPalette.vue) · [blocks.ts](../../shared/data/blocks.ts) · [ui.ts](../../app/stores/ui.ts) · [components.test.ts](../../tests/components/components.test.ts)

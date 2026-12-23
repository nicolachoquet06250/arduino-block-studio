---
id: SPEC-02
titre: "SPEC-02 — Palette de blocs, familles, catégories et recherche"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# SPEC-02 — Palette de blocs, familles, catégories et recherche

## Contexte

La palette du panneau gauche classe les 75 définitions de blocs selon leur rôle. Dans les deux thèmes, le panneau reprend le fond bleu nuit et les cartes vert foncé des maquettes Figma.

## Objectifs

Permettre de retrouver un bloc par mots-clés ou dans les 20 catégories des 5 familles. Les raccourcis donnent un accès direct aux favoris, aux conditions et aux entrées/sorties.

## Description

### Comportement

- À la première ouverture, les familles apparaissent sous les raccourcis et la palette invite à choisir une catégorie. Sa sélection dans `ui.category` replie les familles et affiche les blocs. « Toutes les catégories » redonne accès à la liste, avec les familles dépliées précédemment.
- Les raccourcis « Logique » et « E/S » ouvrent respectivement les catégories Conditions et Broches & E/S. La catégorie Logique & comparaisons reste accessible dans Données & opérations.
- La recherche filtre les 74 blocs disponibles par identifiant, nom, aperçu, catégorie, famille et synonyme. Elle ignore la casse, les accents et l’ordre des mots. Par exemple, « LED » retrouve la configuration des broches, l’écriture numérique et les matrices. Le nombre de résultats est annoncé à chaque modification.
- La recherche s’applique à toutes les catégories. Effacer le champ restaure la sélection. Choisir une catégorie ou un raccourci efface la recherche.
- La commande « Gérer les favoris » permet d’ajouter ou de retirer des favoris. Le raccourci « Favoris » affiche les blocs choisis. Le navigateur conserve les favoris et les familles dépliées.
- Les aperçus des blocs de configuration, d’écriture numérique et d’attente utilisent les valeurs initiales des définitions. Celui du bloc « Si » indique les trois parties de la comparaison. Au survol ou à la prise de focus clavier, le bord gauche reprend la couleur du bloc.
- Un clic sur une carte ajoute le bloc à la fonction active. Le glisser-déposer fonctionne à la souris ou après un appui prolongé sur écran tactile.
- Au-delà de 1024 px, la palette de 340 px est fermée au chargement. Le bouton de bascule commande la translation et la largeur disponible pour l’éditeur. Les blocs restent montés et les onglets de fonctions accessibles.
- Sur tablette et téléphone, la palette s’ouvre par-dessus l’éditeur. Cet état reste indépendant de l’ouverture sur ordinateur.

### Données et règles métier

Chaque définition appartient à une seule des 20 catégories.

| Famille | Catégories |
| --- | --- |
| Programmation & logique | Programme, Conditions, Boucles, Fonctions, Machines à états |
| Données & opérations | Variables & mémoire, Mathématiques, Logique & comparaisons, Bits & conversions |
| Matériel & contrôle | Temps & temporisation, Broches & E/S, Commandes & événements, Capteurs & mesures, Actionneurs & moteurs |
| Affichage & interfaces | LED & matrices, LCD — Écriture & texte, LCD — Widgets & navigation, LCD — Personnalisation |
| Communications | Communication série, Bus de communication |

La définition `function_def` appartient à Fonctions. La création d’une fonction passe par l’onglet dédié. Les couleurs `BlockColor` restent indépendantes des catégories.

### Erreurs et cas limites

Une recherche sans résultat affiche un message explicite. Si le stockage local est indisponible, la palette fonctionne et oublie les préférences après rechargement.

## Contraintes et limites

Chaque carte conserve son identifiant `data-palette-key` et sa couleur `data-color`. Les icônes restent à gauche du libellé et la navigation est placée au-dessus des résultats, y compris sur tablette.

## Validation

Vérifier l'exhaustivité et l'unicité des catégories, la recherche par mot-clé et accent, la sélection de famille/catégorie, l'ajout par clic, la conservation des attributs `data-palette-key` / `data-color`, le glisser-déposer et la persistance des favoris. Tests de composants et vérifications responsive à exécuter en CI.

## Références

[BlockPalette.vue](../../app/components/BlockPalette.vue) · [blocks.ts](../../shared/data/blocks.ts) · [ui.ts](../../app/stores/ui.ts) · [components.test.ts](../../tests/components/components.test.ts) · [Maquette claire](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=97-485) · [Maquette sombre](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=97-592)

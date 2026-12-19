---
id: "BLOCK-WHILE-LOOP"
titre: "Bloc — Boucle Tant que"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Boucle Tant que

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Programmation & logique  
**Catégorie :** Boucles  
**Identifiant du bloc :** `while_loop`

## Description

Répète une séquence d'instructions tant qu'une condition est vraie.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Boucle Tant que — palette gauche](images/while_loop-palette.png)

## Modes d'utilisation

### While (`while`)

Teste la condition avant la première exécution.

![Bloc Boucle Tant que en mode While](images/while_loop-while.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | while, do_while |
| Condition (`condition`) | Nombre | — | — |

**Sortie :** Aucune sortie directe.

### Do While (`do_while`)

Exécute le corps au moins une fois avant le contrôle de la condition.

![Bloc Boucle Tant que en mode Do While](images/while_loop-do_while.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | while, do_while |
| Condition (`condition`) | Nombre | — | — |

**Sortie :** Aucune sortie directe.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)

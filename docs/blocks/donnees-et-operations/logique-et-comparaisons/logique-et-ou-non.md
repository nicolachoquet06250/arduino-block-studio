---
id: "BLOCK-OP-LOGIC"
titre: "Bloc — Logique ET/OU/NON"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Logique ET/OU/NON

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Données & opérations  
**Catégorie :** Logique & comparaisons  
**Identifiant du bloc :** `op_logic`

## Description

Combine des conditions logiques à l'aide des opérateurs ET, OU ou NON.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Logique ET/OU/NON — palette gauche](images/op_logic-palette.png)

## Modes d'utilisation

### ET (`and`)

Vrai seulement si les deux entrées sont vraies.

![Bloc Logique ET/OU/NON en mode ET](images/op_logic-and.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | and, or, not |
| Entrée gauche (`left`) | Nombre | — | — |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Booléen.

### OU (`or`)

Vrai si au moins l'une des entrées est vraie.

![Bloc Logique ET/OU/NON en mode OU](images/op_logic-or.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | and, or, not |
| Entrée gauche (`left`) | Nombre | — | — |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Booléen.

### NON (`not`)

Inverse l'entrée gauche ; l'entrée droite est masquée.

![Bloc Logique ET/OU/NON en mode NON](images/op_logic-not.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | and, or, not |
| Entrée gauche (`left`) | Nombre | — | — |

**Sortie :** Booléen.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)

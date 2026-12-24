---
id: "BLOCK-BUZZER"
titre: "Bloc — Buzzer (tone)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Buzzer (tone)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Matériel & contrôle  
**Catégorie :** Actionneurs & moteurs  
**Identifiant du bloc :** `buzzer`

## Description

Déclenche ou arrête une tonalité sur une broche numérique au moyen de tone/noTone.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Buzzer (tone) — palette gauche](images/buzzer-palette.png)

## Modes d'utilisation

### Durée définie (`timed`)

Émet une tonalité pendant le nombre de millisecondes spécifié.

![Bloc Buzzer (tone) en mode Durée définie](images/buzzer-timed.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 8, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13 |
| Mode (`mode`) | Sélection | — | timed, continuous, stop |
| Fréquence (`frequency`) | Nombre | Hz | — |
| Durée (`duration`) | Nombre | ms | — |

**Sortie :** Aucune sortie directe.

### Continu (`continuous`)

Émet une tonalité sans durée limite.

![Bloc Buzzer (tone) en mode Continu](images/buzzer-continuous.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 8, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13 |
| Mode (`mode`) | Sélection | — | timed, continuous, stop |
| Fréquence (`frequency`) | Nombre | Hz | — |

**Sortie :** Aucune sortie directe.

### Arrêt (`stop`)

Interrompt la tonalité sur la broche sélectionnée.

![Bloc Buzzer (tone) en mode Arrêt](images/buzzer-stop.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 8, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13 |
| Mode (`mode`) | Sélection | — | timed, continuous, stop |

**Sortie :** Aucune sortie directe.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)

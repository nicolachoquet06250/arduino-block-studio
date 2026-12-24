---
id: "BLOCK-TIME-MILLIS"
titre: "Bloc — Chronomètre (millis)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Chronomètre (millis)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Matériel & contrôle  
**Catégorie :** Temps & temporisation  
**Identifiant du bloc :** `time_millis`

## Description

Fournit le temps depuis le démarrage de l'Arduino ou calcule le temps écoulé depuis une référence.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Chronomètre (millis) — palette gauche](images/time_millis-palette.png)

## Modes d'utilisation

### Maintenant (`now`)

Renvoie la valeur courante de millis().

![Bloc Chronomètre (millis) en mode Maintenant](images/time_millis-now.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | now, elapsed |

**Sortie :** Temps courant en ms (unsigned long).

### Temps écoulé (`elapsed`)

Renvoie millis() moins la valeur du champ Depuis.

![Bloc Chronomètre (millis) en mode Temps écoulé](images/time_millis-elapsed.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | now, elapsed |
| Depuis (`from`) | Nombre | ms | — |

**Sortie :** Durée écoulée en ms (unsigned long).

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)

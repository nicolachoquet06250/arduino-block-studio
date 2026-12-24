---
id: "BLOCK-SERIAL-BEGIN"
titre: "Bloc — Initialiser Moniteur Série"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Initialiser Moniteur Série

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Communications  
**Catégorie :** Communication série  
**Identifiant du bloc :** `serial_begin`

## Description

Démarre le port série Arduino à la vitesse sélectionnée.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Initialiser Moniteur Série — palette gauche](images/serial_begin-palette.png)

## Modes d'utilisation

### Utilisation standard

Démarre le port série Arduino à la vitesse sélectionnée.

![Bloc Initialiser Moniteur Série en mode Utilisation standard](images/serial_begin-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Débit (`baud`) | Sélection | bauds | 9600, 115200 |

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)

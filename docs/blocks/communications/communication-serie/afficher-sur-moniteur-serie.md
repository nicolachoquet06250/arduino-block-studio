---
id: "BLOCK-SERIAL-PRINT"
titre: "Bloc — Afficher sur Moniteur Série"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Afficher sur Moniteur Série

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Communications  
**Catégorie :** Communication série  
**Identifiant du bloc :** `serial_print`

## Description

Écrit une ligne dans le moniteur série via Serial.println ; {A0} peut être interpolé dans un message.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Afficher sur Moniteur Série — palette gauche](images/serial_print-palette.png)

## Modes d'utilisation

### Utilisation standard

Écrit une ligne dans le moniteur série via Serial.println ; {A0} peut être interpolé dans un message.

![Bloc Afficher sur Moniteur Série en mode Utilisation standard](images/serial_print-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Message (`msg`) | Texte | — | — |

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)

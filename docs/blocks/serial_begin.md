---
id: "BLOCK-SERIAL-BEGIN"
titre: "Bloc — Initialiser Moniteur Série"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Initialiser Moniteur Série

**Catégorie :** Moniteur série  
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

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)

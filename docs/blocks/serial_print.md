---
id: "BLOCK-SERIAL-PRINT"
titre: "Bloc — Afficher sur Moniteur Série"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Afficher sur Moniteur Série

**Catégorie :** Moniteur série  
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

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)

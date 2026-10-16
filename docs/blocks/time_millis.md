---
id: "BLOCK-TIME-MILLIS"
titre: "Bloc — Chronomètre (millis)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Chronomètre (millis)

**Catégorie :** Contrôle  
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

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)

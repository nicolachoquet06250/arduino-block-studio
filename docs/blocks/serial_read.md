---
id: "BLOCK-SERIAL-READ"
titre: "Bloc — Lire port série"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Lire port série

**Catégorie :** Moniteur série  
**Identifiant du bloc :** `serial_read`

## Description

Inspecte ou consomme des données reçues via le port série.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Lire port série — palette gauche](images/serial_read-palette.png)

## Modes d'utilisation

### Disponibilité (`available`)

Renvoie vrai si au moins un octet est présent dans le tampon série.

![Bloc Lire port série en mode Disponibilité](images/serial_read-available.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | available, read |

**Sortie :** Booléen.

### Lecture (`read`)

Consomme un octet du tampon et renvoie son code numérique ou -1 si vide.

![Bloc Lire port série en mode Lecture](images/serial_read-read.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | available, read |

**Sortie :** Entier représentant l'octet lu ; -1 si aucun octet.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)

---
id: "BLOCK-EEPROM"
titre: "Bloc Arduino — Mémoire EEPROM"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Mémoire EEPROM

## Contexte

Bloc `eeprom` proposé dans la catégorie **Contrôle** de la palette ArduinoBlock Studio.

**Catégorie :** Contrôle  
**Identifiant du bloc :** `eeprom`

## Objectifs

Lit ou écrit un octet persistant dans l'EEPROM interne de l'Arduino Uno, aux adresses 0 à 1023.

## Description

### Apparence dans la palette de gauche

![Bloc Mémoire EEPROM dans la palette](images/eeprom-palette.png)

## Modes d'utilisation

### Lecture

Renvoie l'octet présent à l'adresse désignée.

![Bloc Mémoire EEPROM en mode Lecture](images/eeprom-read.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `address` | Adresse (0–1023) | Aucune |

**Sortie :** byte.

### Écriture

Écrit toujours un octet à l'adresse fournie.

![Bloc Mémoire EEPROM en mode Écriture](images/eeprom-write.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `address` | Adresse (0–1023) | Aucune |
| `value` | Valeur (0–255) | Aucune |

**Sortie :** Aucune.

### Mise à jour

Écrit uniquement si l'octet diffère de la valeur déjà enregistrée, pour limiter l'usure.

![Bloc Mémoire EEPROM en mode Mise à jour](images/eeprom-update.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `address` | Adresse (0–1023) | Aucune |
| `value` | Valeur (0–255) | Aucune |

**Sortie :** Aucune.

### Génération C++ Arduino

Le générateur utilise : `EEPROM.read / EEPROM.write / EEPROM.update`.

## Contraintes et limites

La simulation conserve une EEPROM virtuelle au redémarrage de la simulation mais pas nécessairement après rechargement de la page ; l'EEPROM matérielle possède un nombre limité de cycles d'écriture.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)

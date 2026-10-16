---
id: "BLOCK-I2C"
titre: "Bloc Arduino — Communication I²C"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Communication I²C

## Contexte

Bloc `i2c` proposé dans la catégorie **Broches E/S** de la palette ArduinoBlock Studio.

**Catégorie :** Broches E/S  
**Identifiant du bloc :** `i2c`

## Objectifs

Permet les échanges d'octets avec un périphérique I²C maître depuis l'Arduino Uno via la bibliothèque Wire.

## Description

### Apparence dans la palette de gauche

![Bloc Communication I²C dans la palette](images/i2c-palette.png)

## Modes d'utilisation

### Initialisation

Initialise le bus I²C maître (aussi préparé automatiquement quand un bloc I²C est présent).

![Bloc Communication I²C en mode Initialisation](images/i2c-init.png)

**Entrées :**

Aucune entrée.

**Sortie :** Aucune.

### Écriture

Transmet un octet à un périphérique identifié par son adresse I²C 7 bits.

![Bloc Communication I²C en mode Écriture](images/i2c-write.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `address` | Adresse (7 bits) | Aucune |
| `value` | Octet | Aucune |

**Sortie :** Aucune.

### Demande de lecture

Demande au périphérique jusqu'à 32 octets ; le mode Lecture récupère ensuite chaque octet.

![Bloc Communication I²C en mode Demande de lecture](images/i2c-request.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `address` | Adresse (7 bits) | Aucune |
| `quantity` | Quantité (1–32) | Aucune |

**Sortie :** Aucune.

### Lecture d'un octet

Lit l'octet suivant du tampon de réception Wire s'il est disponible.

![Bloc Communication I²C en mode Lecture d'un octet](images/i2c-read.png)

**Entrées :**

Aucune entrée.

**Sortie :** int (0–255 ; -1 si aucun octet).

### Génération C++ Arduino

Le générateur utilise : `Wire.begin / beginTransmission / write / requestFrom / read`.

## Contraintes et limites

Le navigateur fournit un bus I²C pédagogique virtuel qui réémet seulement les octets transmis ; il ne peut pas émuler un capteur réel. La compilation matérielle utilise la bibliothèque Wire.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)

---
id: "SPEC-51"
titre: "SPEC-51 — Dix blocs Arduino supplémentaires"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# SPEC-51 — Dix blocs Arduino supplémentaires

## Contexte

L'application dispose d'un moteur d'expressions imbriquées typées, d'un générateur de sketches C++ pour Arduino Uno et d'une simulation pédagogique. Dix blocs supplémentaires étendent ces fonctionnalités sans requérir de C++ manuel.

## Objectifs

Intégrer dix blocs composables, avec modes, génération C++, tests et documentation visuelle capturée dans l'application Vue réelle.

## Description

| Bloc | Modes | Génération Arduino | Type de lecture |
|---|---|---|---|
| [Nombre aléatoire](../blocks/donnees-et-operations/mathematiques/nombre-aleatoire.md) | max, range | `random()` | `long` |
| [Fonctions mathématiques](../blocks/donnees-et-operations/mathematiques/fonctions-mathematiques.md) | abs, min, max, sqrt, pow, round | `math.h` | `float` |
| [Limiter une valeur](../blocks/donnees-et-operations/mathematiques/limiter-une-valeur.md) | long, float | `constrain()` | `long` / `float` |
| [Tableau](../blocks/donnees-et-operations/variables-et-memoire/tableau.md) | declare, get, set | tableau `int` global | `int` |
| [Chronomètre (micros)](../blocks/materiel-et-controle/temps-et-temporisation/chronometre-micros.md) | now, elapsed | `micros()` | `unsigned long` |
| [Mesurer une impulsion](../blocks/materiel-et-controle/capteurs-et-mesures/mesurer-une-impulsion.md) | HIGH, LOW | `pulseIn()` avec timeout | `unsigned long` |
| [Données série disponibles](../blocks/communications/communication-serie/donnees-serie-disponibles.md) | count, boolean | `Serial.available()` | `int` / `bool` |
| [Bouton avec anti-rebond](../blocks/materiel-et-controle/commandes-et-evenements/bouton-avec-anti-rebond.md) | state, pressed, released | état persistant avec `millis()` | `bool` |
| [Mémoire EEPROM](../blocks/donnees-et-operations/variables-et-memoire/memoire-eeprom.md) | read, write, update | adaptateur direct aux registres ATmega328P compatible API `EEPROM` | `int` en lecture |
| [Communication I²C](../blocks/communications/bus-de-communication/communication-i2c.md) | begin, write, read | `Wire.h`, `Wire.begin()` | `int` en lecture |

Les blocs de lecture sont utilisables comme expressions sur les champs compatibles, notamment les variables, paramètres et appels de fonction. Les blocs d'écriture et de déclaration restent des instructions. Les modes utilisés comme expressions sont limités à la lecture afin d'éviter des effets de bord implicites.

Le générateur ajoute automatiquement les entêtes requis, les tableaux globaux, les assistants d'anti-rebond et de lecture I²C, et l'initialisation du bus. La simulation conserve les octets EEPROM entre deux resets de simulation, représente des octets I²C de test et renvoie zéro pour les impulsions physiques non représentées.

## Contraintes et limites

La carte cible est Arduino Uno R3. Les accès tableau et EEPROM sont bornés. `random(min, max)` exclut `max`. `pulseIn()` peut bloquer pendant le timeout. Le bouton a un état d'anti-rebond partagé par broche et doit être lu régulièrement. La simulation pédagogique ne modélise ni la physique d'un bus I²C ni les impulsions réelles.

## Validation

- Tests unitaires dans [tenNewBlocks.test.ts](../../tests/unit/tenNewBlocks.test.ts).
- Vérification de l'intégrité des 45 fiches et des 127 captures PNG : [blockDocumentation.test.ts](../../tests/unit/blockDocumentation.test.ts).
- Contrôles CI Vitest, couverture V8, typage Vue/TypeScript, build Vite et tests Playwright.

## Références

- [Catalogue de blocs](../../shared/data/blocks.ts)
- [Générateur C++](../../app/services/arduinoCode.ts)
- [Simulateur](../../app/stores/simulator.ts)
- [Index des blocs](../blocks/README.md)

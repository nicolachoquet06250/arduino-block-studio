---
id: "SPEC-53"
titre: "Switch protégé et six fonctionnalités Arduino"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Switch protégé et six fonctionnalités Arduino

## Contexte

Les programmes ArduinoBlock Studio sont construits par blocs imbriqués, simulés et compilés localement en AVR WASM.

## Objectifs

Restreindre strictement les enfants de `switch_control` à `switch_branch`, et ajouter le convertisseur de types, le joystick analogique, l'encodeur rotatif, le moteur pas à pas, WS2812 et la machine à états.

## Description

La restriction d'imbrication est appliquée centralement au store aux ajouts, déplacements HTML5 et tactile, et à la modale enfant. Un `state_machine` accepte uniquement `state_branch`, avec conteneurs `active`, `enter`, `exit`, et actions `state_transition`.

**Convertisseur de types** (`type_converter`) : Transforme une expression typée en valeur bool, int, long, byte, char, float ou double. Modes : int, long, float, double, bool, char, byte.

**Joystick analogique** (`analog_joystick`) : Lit deux axes analogiques et le bouton actif bas d'un joystick. Modes : x, y, direction, button, angle.

**Encodeur rotatif** (`rotary_encoder`) : Interprète une entrée quadrature deux broches avec résistances pull-up. Modes : position, direction, increment, reset.

**Moteur pas à pas (STEP/DIR)** (`stepper_motor`) : Pilote un driver A4988/DRV8825 via un pas de déplacement non bloquant. Modes : setup, forward, backward, position, speed, stop, busy.

**LED RGB adressable WS2812** (`neopixel_strip`) : Pilote jusqu'à 32 pixels GRB via le SPI matériel D11/MOSI. Modes : begin, pixel, fill, brightness, show, clear, rainbow.

**Machine à états** (`state_machine`) : Contient les états d'une machine déterministe globale et leur code. Modes : standard.

**État de machine** (`state_branch`) : Décrit ce qui doit être exécuté pour un état actif, à son entrée ou à sa sortie. Modes : active, enter, exit.

**Transition d'état** (`state_transition`) : Déclenche un changement d'état ou expose l'état courant. Modes : set, reset, current.

La génération est compatible Arduino Uno ATmega328P sans librairies périphériques externes : polling du quadrature, STEP/DIR via `micros()`, envoi WS2812 encodé au SPI. Le simulateur propose des entrées virtuelles explicites.

## Contraintes et limites

Un encodeur quadrature polled peut perdre des fronts en cas d'exécution lente. Le driver moteur doit disposer de sa propre alimentation. WS2812 utilise exclusivement MOSI D11 et une codification temporelle SPI à valider sur matériel réel. La machine à états stocke un seul état global ; le convertisseur gère les types numériques et booléens mais pas les chaînes Arduino `String`.

## Validation

CI TypeScript, tests unitaires et composants, couverture >=80 %, compilation Uno AVR WASM Playwright et captures réelles de tous les modes, PR verte avant fusion.

## Références

[Instructions](../../AGENTS.md) · [Blocs](../blocks/README.md) · [Compilateur](../../src/services/arduinoCode.ts)

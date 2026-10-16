---
id: SPEC-52
titre: "Onze fonctionnalités de blocs avancés Arduino"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Onze fonctionnalités de blocs avancés Arduino

## Contexte

Extension du catalogue ArduinoBlock Studio orientée conception visuelle et compilation locale pour Arduino Uno R3 (ATmega328P).

## Objectifs

Fournir dix fonctions additionnelles et la logique binaire `|` / `&`, avec simulation, génération C++ et réutilisation des blocs d'expression.

## Description

Douze composants de palette représentent onze fonctionnalités : un élément `switch_control` et un élément `switch_branch` réalisent conjointement Switch/Case/Default. Les dix autres sont `loop_control`, `nonblocking_timer`, `external_interrupt`, `ultrasonic_distance`, `bit_manipulation`, `spi_bus`, `lcd_i2c`, `dc_motor`, `shift_register` et `bitwise_logic`.

Le `switch` génère du C++ natif avec des constantes `case`; chaque branche se termine par `break`. Le timer périodique et unique se basent sur `millis()`, le mode reset réinitialise tous les temporisateurs. Les interruptions utilisent les vecteurs AVR INT0 et INT1 sur D2/D3, la configuration atomique des registres EICRA, EIMSK et EIFR (le linker WASM n'expose pas attachInterrupt), et incrémentent un compteur volatile depuis une ISR ; aucune opération longue dans l'ISR. Les fonctions SPI utilisent les registres AVR sans `SPI.h` externe. L'écran LCD implémente directement le protocole 4 bits HD44780 via PCF8574 et `Wire`. Le HC-SR04 utilise `pulseIn`; le 74HC595 utilise `shiftOut`. Le moteur DC requiert un driver externe.

Les expressions disponibles par glisser-déposer ont des types C++ exacts : opérations bit à bit et transformations en `unsigned long`, test de bit en `bool`, HC-SR04 en `long`, interruption en `unsigned long`, SPI en `byte`.

## Contraintes et limites

La simulation est pédagogique : capteur virtuel, compteur de fronts injectés, octet SPI reçu fictif 255, état LCD/moteur/registre. Les valeurs matérielles et les timings réels nécessitent une vérification sur Arduino. Ressources Uno limitées et collisions de broches laissées à la responsabilité de l'utilisateur.

## Validation

Tests unitaires, composants, captures d'écran réelles de chaque mode, génération et compilation AVR WebAssembly en E2E, pipeline GitHub Actions vert.

## Références

[Blocs](../blocks/README.md) · [AGENTS.md](../../AGENTS.md) · [Compilateur](48-compilation-arduino-wasm.md)

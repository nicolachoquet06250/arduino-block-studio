---
id: "SKILL-BUILD-ARDUINO-SKETCH"
titre: "Compétence — build-arduino-sketch"
type: "skill"
statut: "implémenté"
mise_a_jour: "2026-10-14"
name: "build-arduino-sketch"
description: "Étendre le générateur de sketch Arduino de façon sûre et déterministe."
---

# Compétence — build-arduino-sketch

## Contexte

Compétence réutilisable dédiée à ArduinoBlock Studio. Étendre le générateur de sketch Arduino de façon sûre et déterministe.

## Objectifs

Offrir une procédure de travail ciblée que les agents peuvent découvrir à la demande.

## Description

### Quand l’activer

Étendre le générateur de sketch Arduino de façon sûre et déterministe.

### Procédure

Analyser les 11 `BlockKey`. Assurer `setup()`/`loop()`, ordre des instructions, `Servo.h` / `LedControl.h` conditionnels, séquences 8×8, noms C++ sûrs et échappement. Vérifier le code produit via tests ciblés. Ne pas supposer une compilation matérielle.

### Rendu attendu

Changement minimal, tests appropriés et liens vers les décisions/spécifications affectées.

## Contraintes et limites

Le rôle d’agent dépend de l’outil installé ; un `SKILL.md` ne déclenche pas à lui seul un processus distant.

## Validation

Vérifier les commandes adaptées et `npm run agents:check` ; rapporter les vérifications impossibles.

## Références

`src/services/arduinoCode.ts` · `tests/arduinoCode.test.ts` · `AGENTS.md`

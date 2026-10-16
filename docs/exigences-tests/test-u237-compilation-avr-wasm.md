---
id: "TEST-U237"
titre: "Exigence de test — compiler: offers a contiguous bin image but never bypasses a failed firmware check"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — compiler: offers a contiguous bin image but never bypasses a failed firmware check

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Le binaire contigu est disponible secondairement sans contourner les règles de validation.

## Description

### Exigence et résultat attendu

Le binaire contigu est disponible secondairement sans contourner les règles de validation.

### Réalisation automatisée

- Fichier de test : [`tests/unit/firmwareCompiler.test.ts`](../../tests/unit/firmwareCompiler.test.ts)
- Nom / identification : `compiler: offers a contiguous bin image but never bypasses a failed firmware check`
- Identifiant : `TEST-U237`
- Niveau : unitaire / Vitest
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Le binaire contigu est disponible secondairement sans contourner les règles de validation.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/unit/firmwareCompiler.test.ts) · [Registre](README.md)

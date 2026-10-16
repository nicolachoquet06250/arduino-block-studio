---
id: "TEST-U240"
titre: "Exigence de test — compiler store: ignores a duplicate compile action while a Worker is running"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — compiler store: ignores a duplicate compile action while a Worker is running

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Un second clic pendant la compilation ne lance pas de Worker concurrent.

## Description

### Exigence et résultat attendu

Un second clic pendant la compilation ne lance pas de Worker concurrent.

### Réalisation automatisée

- Fichier de test : [`tests/unit/compilerStore.test.ts`](../../tests/unit/compilerStore.test.ts)
- Nom / identification : `compiler store: ignores a duplicate compile action while a Worker is running`
- Identifiant : `TEST-U240`
- Niveau : unitaire / Vitest
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Un second clic pendant la compilation ne lance pas de Worker concurrent.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/unit/compilerStore.test.ts) · [Registre](README.md)

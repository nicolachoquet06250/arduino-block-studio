---
id: "E2E-C02"
titre: "Exigence de test — missing compiler assets display an error instead of a fake downloadable firmware"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — missing compiler assets display an error instead of a fake downloadable firmware

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

L'absence de ressources du compilateur entraîne une erreur visible sans faux binaire.

## Description

### Exigence et résultat attendu

L'absence de ressources du compilateur entraîne une erreur visible sans faux binaire.

### Réalisation automatisée

- Fichier de test : [`tests/e2e/compiler.spec.ts`](../../tests/e2e/compiler.spec.ts)
- Nom / identification : `missing compiler assets display an error instead of a fake downloadable firmware`
- Identifiant : `E2E-C02`
- Niveau : E2E Chromium
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : L'absence de ressources du compilateur entraîne une erreur visible sans faux binaire.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:e2e`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/e2e/compiler.spec.ts) · [Registre](README.md)

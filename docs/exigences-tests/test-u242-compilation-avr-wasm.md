---
id: "TEST-U242"
titre: "Exigence de test — compiler store: keeps manual downloads available after an automatic download exception"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — compiler store: keeps manual downloads available after an automatic download exception

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Le succès de la compilation est indépendant d'un téléchargement automatique bloqué.

## Description

### Exigence et résultat attendu

Le succès de la compilation est indépendant d'un téléchargement automatique bloqué.

### Réalisation automatisée

- Fichier de test : [`tests/unit/compilerStore.test.ts`](../../tests/unit/compilerStore.test.ts)
- Nom / identification : `compiler store: keeps manual downloads available after an automatic download exception`
- Identifiant : `TEST-U242`
- Niveau : unitaire / Vitest
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Le succès de la compilation est indépendant d'un téléchargement automatique bloqué.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/unit/compilerStore.test.ts) · [Registre](README.md)

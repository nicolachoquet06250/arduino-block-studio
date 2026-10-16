---
id: "TEST-U242"
titre: "Exigence de test — compiler store: keeps manual downloads available and handles download errors"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — compiler store: keeps manual downloads available and handles download errors

## Contexte

Le firmware Arduino Uno doit être compilé depuis le C++ généré, via le package npm local `cpp-compiler`, sans émulation de réussite ni faux binaire.

## Objectifs

Après compilation réussie, aucun fichier n'est téléchargé automatiquement ; les téléchargements manuels HEX et BIN restent disponibles, avec gestion des erreurs.

## Description

### Exigence et résultat attendu

Après compilation réussie, aucun fichier n'est téléchargé automatiquement ; les téléchargements manuels HEX et BIN restent disponibles, avec gestion des erreurs.

### Réalisation automatisée

- Fichier de test : [`tests/unit/compilerStore.test.ts`](../../tests/unit/compilerStore.test.ts)
- Nom / identification : `compiler store: keeps manual downloads available and handles download errors`
- Identifiant : `TEST-U242`
- Niveau : unitaire / Vitest
- Préconditions : dépendances et/ou stores isolés dans Vitest ; navigateur Chromium avec distribution Vite pour E2E.
- Résultat attendu : Après compilation réussie, aucun fichier n'est téléchargé automatiquement ; les téléchargements manuels HEX et BIN restent disponibles, avec gestion des erreurs.

### Traçabilité

[Spécification SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Le backend cible uniquement `arduino:avr:uno`, et ne prend pas en charge toutes les bibliothèques Arduino. Une erreur ou l'absence du compilateur interdit toute sortie prétendument compilée. Le format recommandé pour flasher l'Uno reste Intel HEX.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run typecheck`, `npm run build`, puis vérifier la CI complète.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/unit/compilerStore.test.ts) · [Registre](README.md)

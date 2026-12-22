---
id: "E2E-C04"
titre: "Exigence de test — a blocked Worker script reports a browser-level failure without inventing GCC output"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — a blocked Worker script reports a browser-level failure without inventing GCC output

## Contexte

Le compilateur Arduino Uno exécute AVR-GCC WebAssembly dans un Worker. Le backend amont remplaçait parfois les erreurs d'exécution par un message générique qui ne permettait pas de diagnostiquer le problème.

## Objectifs

Si le fichier JavaScript du Worker est bloqué, une erreur navigateur explicite remplace l'ancien message générique.

## Description

### Exigence vérifiable

Le test **E2E-C04** vérifie que le programme montre la vraie information disponible et n'invente jamais un diagnostic de GCC lorsqu'il s'agit d'un problème d'exécution JavaScript ou de réseau.

### Réalisation automatisée

- Fichier de test : [`tests/e2e/compiler.spec.ts`](../../tests/e2e/compiler.spec.ts)
- Nom / identification : `a blocked Worker script reports a browser-level failure without inventing GCC output`
- Identifiant : `E2E-C04`
- Préconditions : Chromium avec ressources AVR, puis interception de la requête du Worker dans le répertoire `_nuxt` ou `assets` du build.
- Résultat attendu : Si le fichier JavaScript du Worker est bloqué, une erreur navigateur explicite remplace l'ancien message générique.

### Traçabilité

L'exigence relève de [SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Une exception que le navigateur ne fournit pas ne peut pas être reconstruite. Les erreurs C++ disponibles via stderr sont retransmises, tandis que le fichier et la ligne JS/C++ sont affichés uniquement lorsqu'ils sont réellement transmis.

## Validation

Exécuter `npm run test:e2e:desktop`, puis `npm run test:requirements:check` et `npm run build`.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/e2e/compiler.spec.ts) · [Registre](README.md)

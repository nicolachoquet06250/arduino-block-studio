---
id: "TEST-U259"
titre: "Exigence de test — compiler: forwards a progress callback to the local diagnostic Worker adapter"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — compiler: forwards a progress callback to the local diagnostic Worker adapter

## Contexte

Le compilateur Arduino Uno exécute AVR-GCC WebAssembly dans un Worker. Le backend amont remplaçait parfois les erreurs d'exécution par un message générique qui ne permettait pas de diagnostiquer le problème.

## Objectifs

Le service transmet les messages d'avancement du Worker au store de l'application.

## Description

### Exigence vérifiable

Le test **TEST-U259** vérifie que le programme montre la vraie information disponible et n'invente jamais un diagnostic de GCC lorsqu'il s'agit d'un problème d'exécution JavaScript ou de réseau.

### Réalisation automatisée

- Fichier de test : [`tests/unit/firmwareCompiler.test.ts`](../../tests/unit/firmwareCompiler.test.ts)
- Nom / identification : `compiler: forwards a progress callback to the local diagnostic Worker adapter`
- Identifiant : `TEST-U259`
- Préconditions : Stores ou Worker factices pour provoquer un cas d'erreur contrôlé.
- Résultat attendu : Le service transmet les messages d'avancement du Worker au store de l'application.

### Traçabilité

L'exigence relève de [SPEC-48](../specifications/48-compilation-arduino-wasm.md).

## Contraintes et limites

Une exception que le navigateur ne fournit pas ne peut pas être reconstruite. Les erreurs C++ disponibles via stderr sont retransmises, tandis que le fichier et la ligne JS/C++ sont affichés uniquement lorsqu'ils sont réellement transmis.

## Validation

Exécuter `npm run test:unit`, puis `npm run test:requirements:check` et `npm run build`.

## Références

[Spécification](../specifications/48-compilation-arduino-wasm.md) · [Fichier de test](../../tests/unit/firmwareCompiler.test.ts) · [Registre](README.md)

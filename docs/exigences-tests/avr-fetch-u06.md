---
id: "AVR-FETCH-U06"
titre: "Exigence — retries HTTP 429 and transient network failures but never aborts"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — retries HTTP 429 and transient network failures but never aborts

## Contexte

Protection des ressources AVR hébergées sur GitHub Pages contre les erreurs transitoires HTTP 503.

## Objectifs

Vérifier la résilience du téléchargement de l'outillage et des en-têtes AVR sans masquer les erreurs permanentes.

## Description

- Nom / identification : `retries HTTP 429 and transient network failures but never aborts`
- Fichier de test : [`tests/unit/toolchainAssetFetch.test.ts`](../../tests/unit/toolchainAssetFetch.test.ts)

## Contraintes et limites

Le serveur distant peut rester indisponible ; une erreur permanente doit remonter au compilateur.

## Validation

`npm run test:unit`

## Références

- [Spécification](../specifications/avr-wasm-asset-retries.md)
- [Téléchargement des assets](../../vendor/cpp-compiler/dist/toolchainAssetFetch.js)

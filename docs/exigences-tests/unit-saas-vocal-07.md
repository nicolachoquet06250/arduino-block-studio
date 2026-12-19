---
id: "UNIT-SAAS-VOCAL-07"
titre: "Exigence de test — optionnel, micro jamais demandé avant le clic explicite de jonction"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — optionnel, micro jamais demandé avant le clic explicite de jonction

## Contexte

SPEC-82 : canal vocal de classe strictement optionnel, fenêtre séparée, carrés initiales aux couleurs des blocs, contour blanc gras quand on parle, aucun enregistrement.

## Objectifs

Vérifier le comportement décrit par le cas de test associé, y compris les refus serveur et l'absence d'accès micro sans clic explicite.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasVoiceChannel.test.ts`](../../tests/unit/saasVoiceChannel.test.ts)
- Nom / identification : `UNIT-SAAS-VOCAL-07: optionnel, micro jamais demandé avant le clic explicite de jonction`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), médias simulés en e2e (oscillateur WebAudio), aucune donnée réelle, aucun enregistrement audio.

## Validation

Suites Vitest unitaires/composants, build puis Playwright pour l'e2e, sur le fichier associé.

## Références

[SPEC-82](../specifications/82-canal-vocal-classe.md) · [ADR-0039](../adr/0039-canal-vocal-webrtc-signalisation-serveur-turn.md) · [Index des exigences](README.md)

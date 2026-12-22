---
id: "UNIT-SAAS-VOCAL-01"
titre: "Exigence de test — couleurs = palette exacte des blocs, stable pendant la session"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — couleurs = palette exacte des blocs, stable pendant la session

## Contexte

SPEC-82 : canal vocal de classe strictement optionnel, fenêtre séparée, carrés initiales aux couleurs des blocs, contour blanc gras quand on parle, aucun enregistrement.

## Objectifs

Vérifier le comportement décrit par le cas de test associé, y compris les refus serveur et l'absence d'accès micro sans clic explicite.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasVoiceChannel.test.ts`](../../tests/unit/saasVoiceChannel.test.ts)
- Nom / identification : `UNIT-SAAS-VOCAL-01: couleurs = palette exacte des blocs, stable pendant la session`
- Résultat attendu : les onze couleurs de la palette vocale correspondent, dans l’ordre, aux valeurs `--block-color` de [blockColors.module.css](../../app/assets/css/blockColors.module.css). Une reconnexion du même utilisateur dans la même session conserve sa couleur.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), médias simulés en e2e (oscillateur WebAudio), aucune donnée réelle, aucun enregistrement audio.

## Validation

Suites Vitest unitaires/composants, build puis Playwright pour l'e2e, sur le fichier associé.

## Références

[SPEC-82](../specifications/82-canal-vocal-classe.md) · [ADR-0039](../adr/0039-canal-vocal-webrtc-signalisation-serveur-turn.md) · [Index des exigences](README.md)

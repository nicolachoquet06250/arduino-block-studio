---
id: "UNIT-SAAS-DEPLOY-08"
titre: "Exigence de test — génération env staging sans origine dédiée omet l origine de production"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — génération env staging sans origine dédiée omet l origine de production

## Contexte

Routage du déploiement par tag demandé par Nicolas le 2026-12-18
(ADR-0034, SPEC-78) : tag « staging » = staging, pas de tag = production,
autre tag = aucun déploiement.

## Objectifs

Valider automatiquement : génération env staging sans origine dédiée omet l origine de production.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDeployRouting.test.ts`](../../tests/unit/saasDeployRouting.test.ts)
- Nom / identification : `génération env staging sans origine dédiée omet l origine de production`
- Résultat attendu : génération env staging sans origine dédiée omet l origine de production : comportement vérifié en unitaire sur la
  fonction pure de `scripts/select-deploy-environment.mjs` (et
  `scripts/generate-runtime-env.mjs` pour l'origine staging).

## Contraintes et limites

Aucun appel réseau, aucun secret réel : entrées factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-78`](../specifications/78-deploiement-alwaysdata.md) ·
[`ADR-0034`](../adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
[Index des exigences](README.md)

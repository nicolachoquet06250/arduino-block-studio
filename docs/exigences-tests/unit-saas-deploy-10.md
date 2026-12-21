---
id: "UNIT-SAAS-DEPLOY-10"
titre: "Exigence de test — installation Chromium Playwright retentée trois fois avant échec"
type: specification
statut: implémenté
mise_a_jour: 2026-12-21
---

# Exigence de test — installation Chromium Playwright retentée trois fois avant échec

## Contexte

Le 2026-12-21, le run manuel « Déployer staging » #26 sur `f08ed54` a
échoué au step `npx playwright install --with-deps chromium` en 9 s,
alors que le même commit avait passé le même job 12 min plus tôt sur le
run push. Échec transitoire apt/CDN : build, e2e, migrations et
déploiement ont été sautés.

## Objectifs

Valider automatiquement : installation Chromium Playwright retentée
trois fois avant échec, dans les trois workflows.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDeployPipelines.test.ts`](../../tests/unit/saasDeployPipelines.test.ts)
- Nom / identification : `installation Chromium Playwright retentee trois fois avant echec`
- Résultat attendu : les trois workflows préparés dans `ci/` installent
  Chromium via une boucle de 3 tentatives espacées de 15 s, avec échec
  nommé après la troisième.

## Contraintes et limites

Lecture des workflows préparés dans `ci/` uniquement (hors
commentaires) : aucun appel réseau, aucun secret réel. Les tests
passent même si `.github/workflows/` contient encore l'ancien fichier,
en attendant la copie par Nicolas. Le retry ne masque pas un échec
déterministe : après 3 tentatives, le job échoue comme avant.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-78`](../specifications/78-deploiement-alwaysdata.md) ·
[`ADR-0034`](../adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
[Index des exigences](README.md)

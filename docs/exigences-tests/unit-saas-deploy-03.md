---
id: "UNIT-SAAS-DEPLOY-03"
titre: "Exigence de test — pipeline production manuel uniquement sur environnement production"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — pipeline production manuel uniquement sur environnement production

## Contexte

Deux pipelines manuels de déploiement demandés par Nicolas le 2026-12-18
(ADR-0034 amendé, SPEC-78) : « Déployer staging » utilisant
l'environnement GitHub `staging`, « Déployer production » utilisant
l'environnement `production`, pipeline automatique checks-only. Le
routage par tag est abandonné. Nicolas a créé les environnements GitHub
« staging » et « production » : les secrets portent les mêmes noms dans
chaque environnement, sans préfixe.

## Objectifs

Valider automatiquement : pipeline production manuel uniquement sur environnement production.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDeployPipelines.test.ts`](../../tests/unit/saasDeployPipelines.test.ts)
- Nom / identification : `pipeline production manuel uniquement sur environnement production`
- Résultat attendu : `ci/deploy-production.yml` s'appelle « Déployer production », ne se déclenche que par `workflow_dispatch` (ni push, ni PR, ni tag), déclare `environment: production` sur migrate et deploy uniquement, pose `DEPLOY_ENVIRONMENT: production` et refuse une autre branche que `feat/saas-nuxt4`.

## Contraintes et limites

Lecture des workflows préparés dans `ci/` uniquement (hors commentaires) :
aucun appel réseau, aucun secret réel. Les tests passent même si
`.github/workflows/` contient encore l'ancien fichier, en attendant la
copie par Nicolas. Le comportement GitHub réel (déclenchement manuel,
secrets d'environnement, repli dépôt) n'est prouvé qu'après copie des
trois workflows et premier lancement manuel par Nicolas.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-78`](../specifications/78-deploiement-alwaysdata.md) ·
[`ADR-0034`](../adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
[Index des exigences](README.md)

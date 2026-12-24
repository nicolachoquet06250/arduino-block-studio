---
id: "UNIT-SAAS-DEPLOY-04"
titre: "Exigence de test — secrets exacts des environnements sans secret prefixe ni price id"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — secrets exacts des environnements sans secret prefixe ni price id

## Contexte

Deux pipelines manuels de déploiement demandés par Nicolas le 2026-12-18
(ADR-0034 amendé, SPEC-78) : « Déployer staging » utilisant
l'environnement GitHub `staging`, « Déployer production » utilisant
l'environnement `production`, pipeline automatique checks-only. Le
routage par tag est abandonné. Nicolas a créé les environnements GitHub
« staging » et « production » : les secrets portent les mêmes noms dans
chaque environnement, sans préfixe.

## Objectifs

Valider automatiquement : secrets exacts des environnements sans secret prefixe ni price id.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDeployPipelines.test.ts`](../../tests/unit/saasDeployPipelines.test.ts)
- Nom / identification : `secrets exacts des environnements sans secret prefixe ni price id`
- Résultat attendu : Chaque pipeline manuel référence exactement les 23 secrets posés par Nicolas dans chaque environnement (dont `NUXT_DATABASE_URL`, `NUXT_PUBLIC_APP_ORIGIN`, `NUXT_GEMINI_API_KEY` SPEC-85 et `NUXT_AWS_ACCESS_KEY_ID` / `NUXT_AWS_SECRET_ACCESS_KEY` SPEC-86 mappés vers le `.env` runtime), aucun secret préfixé `STAGING_`/`PRODUCTION_`, aucun Price ID Stripe, aucune variable d'activation staging séparée.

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

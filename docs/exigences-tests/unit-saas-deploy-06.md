---
id: "UNIT-SAAS-DEPLOY-06"
titre: "Exigence de test — migrations et secrets indispensables nommes avant transfert"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — migrations et secrets indispensables nommes avant transfert

## Contexte

Deux pipelines manuels de déploiement demandés par Nicolas le 2026-12-18
(ADR-0034 amendé, SPEC-78) : « Déployer staging » utilisant
l'environnement GitHub `staging`, « Déployer production » utilisant
l'environnement `production`, pipeline automatique checks-only. Le
routage par tag est abandonné. Nicolas a créé les environnements GitHub
« staging » et « production » : les secrets portent les mêmes noms dans
chaque environnement, sans préfixe.

## Objectifs

Valider automatiquement : migrations et secrets indispensables nommes avant transfert.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDeployPipelines.test.ts`](../../tests/unit/saasDeployPipelines.test.ts)
- Nom / identification : `migrations et secrets indispensables nommes avant transfert`
- Résultat attendu : Chaque pipeline manuel applique les migrations Drizzle sur `NUXT_DATABASE_URL` de son environnement, échoue en nommant le secret absent sans repli, vérifie les 8 secrets indispensables (dont `NUXT_PUBLIC_APP_ORIGIN` exigée depuis l'environnement) avant le transfert scp, et deploy attend checks, e2e et migrate.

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

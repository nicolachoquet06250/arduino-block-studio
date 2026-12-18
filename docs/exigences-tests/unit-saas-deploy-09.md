---
id: "UNIT-SAAS-DEPLOY-09"
titre: "Exigence de test — workflow ci sur environnements GitHub sans secret préfixé"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — workflow ci sur environnements GitHub sans secret préfixé

## Contexte

Routage du déploiement par tag demandé par Nicolas le 2026-12-18
(ADR-0034, SPEC-78) : tag « staging » = staging, pas de tag = production,
autre tag = aucun déploiement. Nicolas a créé les environnements GitHub
« staging » et « production » : les secrets portent les mêmes noms dans
chaque environnement, sans préfixe.

## Objectifs

Valider automatiquement : workflow ci utilise les environnements GitHub sans secret prefixe.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDeployRouting.test.ts`](../../tests/unit/saasDeployRouting.test.ts)
- Nom / identification : `workflow ci utilise les environnements GitHub sans secret prefixe`
- Résultat attendu : `ci/saas-nuxt4.yml` déclare l'environnement routé
  (`staging` ou `production`) sur les jobs migrate et deploy, ne contient
  aucun secret préfixé ni variable d'activation staging séparée,
  référence exactement les 20 secrets posés par Nicolas dans chaque
  environnement (dont `NUXT_DATABASE_URL` et `NUXT_PUBLIC_APP_ORIGIN`,
  aucun Price ID Stripe) et lit `SAAS_DEPLOY_ENABLED` comme variable de
  l'environnement cible via une étape gate dans chaque job.

## Contraintes et limites

Lecture du fichier workflow préparé dans `ci/` uniquement : aucun appel
réseau, aucun secret réel. Le comportement GitHub réel (secrets
d'environnement, repli dépôt) n'est prouvé qu'après copie du workflow et
pose des secrets par Nicolas.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-78`](../specifications/78-deploiement-alwaysdata.md) ·
[`ADR-0034`](../adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
[Index des exigences](README.md)

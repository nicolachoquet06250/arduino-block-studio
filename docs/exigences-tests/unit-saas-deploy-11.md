---
id: "UNIT-SAAS-DEPLOY-11"
titre: "Exigence de test — Nettoyage de .output avant le build Nuxt en CI"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — Nettoyage de .output avant le build Nuxt en CI

## Contexte

Les contrôles et les déploiements manuels exécutent `npm run build` sur GitHub Actions.

## Objectifs

Empêcher la réutilisation de fichiers issus d'une compilation antérieure sur le runner.

## Description

- Fichier de test : [`tests/unit/saasDeployPipelines.test.ts`](../../tests/unit/saasDeployPipelines.test.ts)
- Nom / identification : `nettoie uniquement .output avant le build Nuxt en CI`
- Le test vérifie l'ordre des commandes dans `prebuild` et exécute le script dans
  un dossier temporaire. Avec `CI=false`, le fichier témoin reste en place.
  Avec `CI=true`, le dossier `.output/` disparaît et un second passage réussit.
  Le fichier `.env` voisin reste intact.

## Contraintes et limites

Le test ne se connecte à aucun serveur et utilise un fichier de configuration fictif.

## Validation

Exécuter `npx vitest run tests/unit/saasDeployPipelines.test.ts`.

## Références

[Script de nettoyage](../../ci/clean-nuxt-output.mjs) · [SPEC-78](../specifications/78-deploiement-alwaysdata.md)

---
id: "E2E-DOCS-01"
titre: "Exigence de test — direct /docs/* URLs render Markdown, tables and internal navigation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — direct /docs/* URLs render Markdown, tables and internal navigation

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : direct /docs/* URLs render Markdown, tables and internal navigation.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-01: direct /docs/* URLs render Markdown, tables and internal navigation`
- Résultat attendu : Le sommaire et l’accueil se placent côte à côte sur ordinateur et se superposent verticalement sur mobile, avec un espacement de 24 px. Le lien Documentation ouvre l’index Markdown complet. La navigation interne et les métadonnées sociales fonctionnent.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

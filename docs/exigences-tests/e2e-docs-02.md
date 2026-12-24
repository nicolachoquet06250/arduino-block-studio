---
id: "E2E-DOCS-02"
titre: "Exigence de test — nested Markdown opens directly with real PNG screenshots"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — nested Markdown opens directly with real PNG screenshots

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : nested Markdown opens directly with real PNG screenshots.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-02: nested Markdown opens directly with real PNG screenshots`
- Résultat attendu : les documents imbriqués s’affichent avec leurs captures PNG chargées depuis les ressources Nuxt ou intégrées au bundle. La fiche donne accès au Markdown source.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

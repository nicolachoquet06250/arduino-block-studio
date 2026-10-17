---
id: "UNIT-DOCSWEB-01"
titre: "Exigence de test — exposes every Markdown in docs through unique nested routes and tree navigation"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — exposes every Markdown in docs through unique nested routes and tree navigation

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : exposes every Markdown in docs through unique nested routes and tree navigation.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/docsBrowser.test.ts`](../../tests/unit/docsBrowser.test.ts)
- Nom / identification : `UNIT-DOCSWEB-01: exposes every Markdown in docs through unique nested routes and tree navigation`
- Résultat attendu : toutes les assertions réussissent.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

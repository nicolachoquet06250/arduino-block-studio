---
id: "UNIT-DOCSWEB-02"
titre: "Exigence de test — resolves local documents, screenshots and source references safely"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — resolves local documents, screenshots and source references safely

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : resolves local documents, screenshots and source references safely.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/docsBrowser.test.ts`](../../tests/unit/docsBrowser.test.ts)
- Nom / identification : `UNIT-DOCSWEB-02: resolves local documents, screenshots and source references safely`
- Résultat attendu : toutes les assertions réussissent.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

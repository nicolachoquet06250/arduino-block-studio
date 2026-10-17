---
id: "COMP-DOCSWEB-03"
titre: "Exigence de test — gives a clear 404 view for an unknown documentation document"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — gives a clear 404 view for an unknown documentation document

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : gives a clear 404 view for an unknown documentation document.

## Description

### Scénario associé

- Fichier de test : [`tests/components/docsPage.test.ts`](../../tests/components/docsPage.test.ts)
- Nom / identification : `COMP-DOCSWEB-03: gives a clear 404 view for an unknown documentation document`
- Résultat attendu : toutes les assertions réussissent.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:components`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

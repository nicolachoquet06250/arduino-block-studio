---
id: "COMP-DOCSWEB-02"
titre: "Exigence de test — shows the documentation overview and filters both sections independently"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — shows the documentation overview and filters both sections independently

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : shows the documentation overview and filters both sections independently.

## Description

### Scénario associé

- Fichier de test : [`tests/components/docsPage.test.ts`](../../tests/components/docsPage.test.ts)
- Nom / identification : `COMP-DOCSWEB-02: shows the documentation overview and filters both sections independently`
- Résultat attendu : Les liens des guides et des familles correspondent aux pages du catalogue. Les deux onglets présentent leur propre champ et conservent leurs recherches au changement de section.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:components`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

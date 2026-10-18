---
id: "E2E-DOCS-03"
titre: "Exigence de test — readers can search the whole tree and return to the editor"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — readers can search the whole tree and return to the editor

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : readers can search the whole tree and return to the editor.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-03: readers can search the whole tree and return to the editor`
- Résultat attendu : sur chaque profil responsive, le bandeau de documentation montre « Arduino Block Doc » avec le pictogramme officiel et rend le mot « Doc » réellement visible, y compris sur mobile ; la recherche fonctionne et le retour vers l’éditeur rétablit « Arduino Block Studio ». 

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

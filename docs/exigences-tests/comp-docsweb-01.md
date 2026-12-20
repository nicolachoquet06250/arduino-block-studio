---
id: "COMP-DOCSWEB-01"
titre: "Exigence de test — renders documentation with the original theme, Markdown links and images"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — renders documentation with the original theme, Markdown links and images

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : renders documentation with the original theme, Markdown links and images.

## Description

### Scénario associé

- Fichier de test : [`tests/components/docsPage.test.ts`](../../tests/components/docsPage.test.ts)
- Nom / identification : `COMP-DOCSWEB-01: renders documentation with the original theme, Markdown links and images`
- Résultat attendu : la documentation présente le logo officiel avec « Arduino Block » puis « Doc », son pictogramme `brand/pictogramme.webp` (même logo/titre partout, SPEC-91), un libellé accessible et un lien vers la home (SPEC-90, plus l'éditeur ; header sans boutons Documentation / Éditeur). Les liens Markdown et les images continuent de fonctionner.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:components`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

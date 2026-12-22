---
id: "COMP-DOCSWEB-01"
titre: "Exigence de test — renders documentation with the public header, Markdown links and images"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — renders documentation with the public header, Markdown links and images

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : renders documentation with the public header, Markdown links and images.

## Description

### Scénario associé

- Fichier de test : [`tests/components/docsPage.test.ts`](../../tests/components/docsPage.test.ts)
- Nom / identification : `COMP-DOCSWEB-01: renders documentation with the public header, Markdown links and images`
- Sur une fiche, le lien vers `/` conserve le nom accessible « Arduino Block Studio — Accueil ». Il contient le pictogramme `/figma-public/pictogramme.png` avec `alt=""`, le titre « Arduino Block Studio » et le sous-titre « Documentation et référence des blocs ». Le sommaire mobile des fiches s’ouvre et se ferme. Les liens Markdown et les images continuent de fonctionner.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:components`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

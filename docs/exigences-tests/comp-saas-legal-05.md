---
id: "COMP-SAAS-LEGAL-05"
titre: "Exigence de test — chaque outil markdown et visuel, panneaux lien et image URL"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — chaque outil markdown et visuel, panneaux lien et image URL

## Contexte

Barre d'outils complète de l'éditeur légal, modes markdown et visuel :
[SPEC-84](../specifications/84-pages-legales-editables-markdown.md).

## Objectifs

Valider automatiquement : chaque outil markdown et visuel, panneaux lien et image URL.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasLegalEditor.test.ts`](../../tests/components/saasLegalEditor.test.ts)
- Nom / identification : `COMP-SAAS-LEGAL-05: chaque outil markdown et visuel, panneaux lien et image URL`
- Résultat attendu : chaque outil produit le markdown attendu ou l'appel d'édition visuelle correspondant, panneaux lien/image fonctionnels.

## Contraintes et limites

Comptes dev uniquement, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-84](../specifications/84-pages-legales-editables-markdown.md) · [Index des exigences](README.md)

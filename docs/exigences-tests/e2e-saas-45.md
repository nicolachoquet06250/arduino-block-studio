---
id: "E2E-SAAS-45"
titre: "Exigence de test — aide IA câblage SVG, Mermaid et bloc variable, paramètres bridés"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — aide IA câblage SVG, Mermaid et bloc variable, paramètres bridés

## Contexte

Génération SVG/Mermaid et réponses blocs/documentation uniquement
dans la recherche Aide / Support, autres recherches IA cantonnées à
leur rôle bridé (demandes Nicolas 2026-12-19) :
[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md),
[ADR-0044](../adr/0044-ia-aide-svg-mermaid-perimetre-bride.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : aide IA câblage SVG, Mermaid et bloc variable, paramètres bridés.

## Description

Sur téléphone, ouvrir le menu pour vérifier les rubriques et les droits de navigation.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-45: aide IA câblage SVG, Mermaid et bloc variable, paramètres bridés`
- Résultat attendu : comportement décrit par le titre, vérifié par le
  test associé (catalogues réels, artefacts uniquement dans l'aide,
  sanitisation stricte, repli code si génération invalide).

## Contraintes et limites

Modèles simulés, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md) ·
[Index des exigences](README.md)

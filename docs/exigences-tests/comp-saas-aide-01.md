---
id: "COMP-SAAS-AIDE-01"
titre: "Exigence de test — demande câblage SVG rendue sanitisée dans l’aide, source catalogue citée"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — demande câblage SVG rendue sanitisée dans l’aide, source catalogue citée

## Contexte

Génération SVG/Mermaid et réponses blocs/documentation uniquement
dans la recherche Aide / Support, autres recherches IA cantonnées à
leur rôle bridé (demandes Nicolas 2026-12-19) :
[SPEC-87](../specifications/87-ia-aide-svg-mermaid-blocs.md),
[ADR-0044](../adr/0044-ia-aide-svg-mermaid-perimetre-bride.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : demande câblage SVG rendue sanitisée dans l’aide, source catalogue citée.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasHelpAi.test.ts`](../../tests/components/saasHelpAi.test.ts)
- Nom / identification : `COMP-SAAS-AIDE-01: demande câblage SVG rendue sanitisée dans l’aide, source catalogue citée`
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

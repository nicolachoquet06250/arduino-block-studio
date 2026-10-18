---
id: "UNIT-SOCIAL-01"
titre: "Exigence de test — expose des URLs uniques de documentation et extrait des descriptions pertinentes"
type: specification
statut: implémenté
mise_a_jour: 2026-10-18
---

# Exigence de test — expose des URLs uniques de documentation et extrait des descriptions pertinentes

## Contexte

Les prévisualisations sociales doivent être lisibles depuis le HTML de GitHub Pages.

## Objectifs

Le test UNIT-SOCIAL-01 validate URLs Markdown, titre et résumé à partir du frontmatter/du contenu, ainsi que les routes README.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts)
- Nom / identification : `UNIT-SOCIAL-01: resolves every document URL and derives unique descriptions from Markdown`
- Résultat attendu : toutes les assertions réussissent.

## Contraintes et limites

Aucune API externe ou connexion à un réseau social n'est nécessaire pour la validation.

## Validation

Exécuter `npm run test:unit` et la validation GitHub Actions.

## Références

[`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts) · [Spécification Open Graph](../specifications/opengraph-social-sharing.md)

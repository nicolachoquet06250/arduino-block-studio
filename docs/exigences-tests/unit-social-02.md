---
id: "UNIT-SOCIAL-02"
titre: "Exigence de test — génère des métadonnées de partage correctes et échappées"
type: specification
statut: implémenté
mise_a_jour: 2026-10-18
---

# Exigence de test — génère des métadonnées de partage correctes et échappées

## Contexte

Les prévisualisations sociales doivent être lisibles depuis le HTML de GitHub Pages.

## Objectifs

Le test UNIT-SOCIAL-02 contrôle les tags OG/Twitter, le logo officiel PNG, la canonical, la non-duplication des tags et l’échappement HTML.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts)
- Nom / identification : `UNIT-SOCIAL-02: embeds complete OG/Twitter tags using the real app logo and safe escaping`
- Résultat attendu : toutes les assertions réussissent.

## Contraintes et limites

Aucune API externe ou connexion à un réseau social n'est nécessaire pour la validation.

## Validation

Exécuter `npm run test:unit` et la validation GitHub Actions.

## Références

[`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts) · [Spécification Open Graph](../specifications/opengraph-social-sharing.md)

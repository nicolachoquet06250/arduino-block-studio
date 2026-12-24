---
id: "E2E-SAAS-19"
titre: "Exigence de test — pages légales brouillon et liens footer"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — pages légales brouillon et liens footer

## Contexte

SPEC-80 : mentions légales, CGV/CGU, confidentialité en brouillon explicite, rien d’inventé.

## Objectifs

Liens footer vers les 3 pages, bandeau brouillon, placeholders À COMPLÉTER, rétractation L221-28.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-19: pages légales brouillon et liens footer`
- Résultat attendu : les 3 pages s’ouvrent depuis le footer avec brouillon et placeholders visibles.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [SPEC-80](../specifications/80-pages-legales-parcours-vente.md) · [Index des exigences](README.md)

---
id: "E2E-SAAS-18"
titre: "Exigence de test — première connexion, import des projets locaux sans perte"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — première connexion, import des projets locaux sans perte

## Contexte

SPEC-79 : un invité devenu client ne doit perdre aucun projet local.

## Objectifs

Projet local préexistant ignoré et préservé pendant la démo, inscription Découverte, proposition d’import, import confirmé, copie locale conservée et marquée Cloud.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-18: première connexion, import des projets locaux proposé sans perte`
- Résultat attendu : proposition visible, import confirmé, Mon projet présent en local et en cloud.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [SPEC-80](../specifications/80-pages-legales-parcours-vente.md) · [Index des exigences](README.md)

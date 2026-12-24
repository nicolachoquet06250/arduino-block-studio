---
id: "E2E-SAAS-20"
titre: "Exigence de test — parcours vente complet en doubles dev"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — parcours vente complet en doubles dev

## Contexte

SPEC-80 : inscription → plan présélectionné → Checkout → retour → plan synchronisé → facture, en doubles dev uniquement.

## Objectifs

Parcours complet depuis /abonnements jusqu’à la facture PDF et l’éditeur cloud connecté.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-20: parcours vente complet en doubles dev, inscription plan présélectionné vers facture`
- Vérifier le plan Maker actif puis attendre l’URL `/dashboard/factures` et le titre « Mes factures ». La ligne de la facture numérotée doit contenir le tarif de 9,00 €, la remise d’essai de 100 %, le net de 0,00 € et son lien PDF. L’éditeur indique que le premier projet est local et propose son import. Après confirmation, « Mon projet » apparaît dans le cloud et son état enregistré persiste au rechargement.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [SPEC-80](../specifications/80-pages-legales-parcours-vente.md) · [Index des exigences](README.md)

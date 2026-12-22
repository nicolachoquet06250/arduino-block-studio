---
id: "E2E-SAAS-20"
titre: "Exigence de test — parcours vente complet en doubles dev"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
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
- Le plan Maker est coché et le résumé de commande est visible. Après acceptation des conditions, le paiement simulé active le plan. La facture de 9,00 € est disponible en PDF puis l’éditeur confirme l’enregistrement cloud.

## Contraintes et limites

Mode dev documenté (doubles Cognito/Stripe/Abby locaux), aucune donnée réelle.

Avec un plan présélectionné, le titre « Choisir / changer d’offre » confirme l’arrivée sur la commande avant le paiement simulé.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [SPEC-80](../specifications/80-pages-legales-parcours-vente.md) · [Index des exigences](README.md)

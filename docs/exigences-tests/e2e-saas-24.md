---
id: "E2E-SAAS-24"
titre: "Exigence de test — destination préservée après connexion"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — destination préservée après connexion

## Contexte

Demande Nicolas 2026-12-17 : passer l'URL de destination finale dans
l'URL lors d'une redirection vers connexion/inscription et l'utiliser
pour la redirection après reconnexion.

## Objectifs

Page protégée déconnecté vers connexion avec destination, arrivée exacte après login, externe rejetée.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-24: page protégée déconnecté, destination préservée après connexion et inscription`
- Résultat attendu : destination interne préservée, externe rejetée.

## Contraintes et limites

Chemins internes relatifs validés uniquement, anti open-redirect.

## Validation

Exécuter les tests du fichier associé.

## Références

[SPEC-74](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)

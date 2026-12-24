---
id: "UNIT-SAAS-37"
titre: "Exigence de test — destination interne préservée"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — destination interne préservée

## Contexte

Demande Nicolas 2026-12-17 : passer l'URL de destination finale dans
l'URL lors d'une redirection vers connexion/inscription et l'utiliser
pour la redirection après reconnexion.

## Objectifs

Chemin, paramètres et ancre internes préservés.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthRedirect.test.ts`](../../tests/unit/saasAuthRedirect.test.ts)
- Nom / identification : `UNIT-SAAS-37: préserve chemin, paramètres et ancre internes`
- Résultat attendu : destination interne préservée, externe rejetée.

## Contraintes et limites

Chemins internes relatifs validés uniquement, anti open-redirect.

## Validation

Exécuter les tests du fichier associé.

## Références

[SPEC-74](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)

---
id: "UNIT-SAAS-39"
titre: "Exigence de test — présélection de plan inchangée"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — présélection de plan inchangée

## Contexte

Demande Nicolas 2026-12-17 : passer l'URL de destination finale dans
l'URL lors d'une redirection vers connexion/inscription et l'utiliser
pour la redirection après reconnexion.

## Objectifs

Suffixe plan/période inchangé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthRedirect.test.ts`](../../tests/unit/saasAuthRedirect.test.ts)
- Nom / identification : `UNIT-SAAS-39: présélection de plan inchangée`
- Résultat attendu : destination interne préservée, externe rejetée.

## Contraintes et limites

Chemins internes relatifs validés uniquement, anti open-redirect.

## Validation

Exécuter les tests du fichier associé.

## Références

[SPEC-74](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)

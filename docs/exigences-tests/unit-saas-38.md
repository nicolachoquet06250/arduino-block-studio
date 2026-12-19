---
id: "UNIT-SAAS-38"
titre: "Exigence de test — destinations externes rejetées"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — destinations externes rejetées

## Contexte

Demande Nicolas 2026-12-17 : passer l'URL de destination finale dans
l'URL lors d'une redirection vers connexion/inscription et l'utiliser
pour la redirection après reconnexion.

## Objectifs

URL absolues, protocole-relative, backslash et boucles auth rejetées.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthRedirect.test.ts`](../../tests/unit/saasAuthRedirect.test.ts)
- Nom / identification : `UNIT-SAAS-38: rejette les destinations externes et les boucles auth`
- Résultat attendu : destination interne préservée, externe rejetée.

## Contraintes et limites

Chemins internes relatifs validés uniquement, anti open-redirect.

## Validation

Exécuter les tests du fichier associé.

## Références

[SPEC-74](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)

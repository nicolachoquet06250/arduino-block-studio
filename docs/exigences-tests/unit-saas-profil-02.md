---
id: "UNIT-SAAS-PROFIL-02"
titre: "Exigence de test — enregistrer vide reste null côté serveur"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — enregistrer vide reste null côté serveur

## Contexte

Demande Nicolas le 2026-12-19 : « garde le vide si la valeur est
null », à propos du numéro de TVA intracommunautaire du profil,
optionnel. Même défaut sur les autres champs profil nullable (nom
facturé, adresse de facturation) : l'ancien PATCH convertissait null
en chaîne « null » stockée puis réaffichée.

## Objectifs

Valider automatiquement : enregistrer vide reste null côté serveur.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasProfile.test.ts`](../../tests/unit/saasProfile.test.ts)
- Nom / identification : `UNIT-SAAS-PROFIL-02: enregistrer vide reste null côté serveur`
- Résultat attendu : le patch profil transforme '', espaces, null et « null » en null pour les champs nullable.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)

---
id: "UNIT-SAAS-PROFIL-01"
titre: "Exigence de test — null en base reste vide à l'écran, jamais « null »"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — null en base reste vide à l'écran, jamais « null »

## Contexte

Demande Nicolas le 2026-12-19 : « garde le vide si la valeur est
null », à propos du numéro de TVA intracommunautaire du profil,
optionnel. Même défaut sur les autres champs profil nullable (nom
facturé, adresse de facturation) : l'ancien PATCH convertissait null
en chaîne « null » stockée puis réaffichée.

## Objectifs

Valider automatiquement : null en base reste vide à l'écran, jamais « null ».

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasProfile.test.ts`](../../tests/unit/saasProfile.test.ts)
- Nom / identification : `UNIT-SAAS-PROFIL-01: null en base reste vide à l’écran, jamais « null »`
- Résultat attendu : chaque champ nullable (nom facturé, adresse, TVA) vaut '' dans le formulaire quand la base vaut null, et la chaîne héritée « null » est aussi affichée vide.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)

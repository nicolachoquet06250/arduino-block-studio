---
id: "UNIT-SAAS-PROFIL-03"
titre: "Exigence de test — valeurs renseignées conservées, autres champs intacts"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — valeurs renseignées conservées, autres champs intacts

## Contexte

Demande Nicolas le 2026-12-19 : « garde le vide si la valeur est
null », à propos du numéro de TVA intracommunautaire du profil,
optionnel. Même défaut sur les autres champs profil nullable (nom
facturé, adresse de facturation) : l'ancien PATCH convertissait null
en chaîne « null » stockée puis réaffichée.

## Objectifs

Valider automatiquement : valeurs renseignées conservées, autres champs intacts.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasProfile.test.ts`](../../tests/unit/saasProfile.test.ts)
- Nom / identification : `UNIT-SAAS-PROFIL-03: valeurs renseignées conservées, autres champs intacts`
- Résultat attendu : les valeurs renseignées sont conservées (nettoyées), displayName null ne devient jamais « null », le nom facturé « null » hérité ne part jamais sur une facture.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)

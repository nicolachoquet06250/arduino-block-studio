---
id: "E2E-SAAS-34"
titre: "Exigence de test — profil, TVA et champs nullable vides si null, jamais « null »"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — profil, TVA et champs nullable vides si null, jamais « null »

## Contexte

Demande Nicolas le 2026-12-19 : « garde le vide si la valeur est
null », à propos du numéro de TVA intracommunautaire du profil,
optionnel. Même défaut sur les autres champs profil nullable (nom
facturé, adresse de facturation) : l'ancien PATCH convertissait null
en chaîne « null » stockée puis réaffichée.

## Objectifs

Valider automatiquement : profil, TVA et champs nullable vides si null, jamais « null ».

## Description

Sur téléphone, ouvrir le menu pour vérifier les rubriques et les droits de navigation.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-34: profil, TVA et champs nullable vides si null, jamais « null »`
- Résultat attendu : compte frais : nom facturé, TVA et adresse vides à l'écran ; enregistrer vide laisse null en API et champ vide après rechargement ; TVA saisie puis effacée revient à null.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts --project=desktop-chromium`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)

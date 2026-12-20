---
id: "E2E-SAAS-53"
titre: "Exigence de test — même taille de logo et de titre sur toutes les pages, suffixe refusé en Maker"
type: specification
statut: implémenté
mise_a_jour: "2026-12-20"
---

# Exigence de test — même taille de logo et de titre sur toutes les pages, suffixe refusé en Maker

## Contexte

Marque unique, suffixe du titre Classe & Pro et dashboard SSR
(demandes Nicolas 2026-12-20) : [SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md).

## Objectifs

Valider automatiquement : même taille de logo et de titre sur toutes les pages, suffixe refusé en Maker.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-53: même taille de logo et de titre sur toutes les pages, suffixe refusé en Maker`
- Résultat attendu : comportement décrit par le titre, vérifié par le
  test associé (même taille de logo/titre partout, suffixe réservé
  Classe & Pro / propriétaire, aucun tiret sans suffixe, onglets du
  dashboard présents dans le HTML initial SSR).

## Contraintes et limites

Comptes démo du mode dev, aucune donnée réelle. Jamais de cartes
imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) · [Index des exigences](README.md)

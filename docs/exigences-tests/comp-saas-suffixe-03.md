---
id: "COMP-SAAS-SUFFIXE-03"
titre: "Exigence de test — suffixe lu depuis la session connectée, absent déconnecté"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — suffixe lu depuis la session connectée, absent déconnecté

## Contexte

Marque unique, suffixe du titre Classe & Pro et dashboard SSR
(demandes Nicolas 2026-12-20) : [SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md).

## Objectifs

Valider automatiquement : suffixe lu depuis la session connectée, absent déconnecté.

## Description

### Scénario associé

- Fichier de test : [`tests/components/brandMark.test.ts`](../../tests/components/brandMark.test.ts)
- Nom / identification : `COMP-SAAS-SUFFIXE-03: suffixe lu depuis la session connectée, absent déconnecté`
- Résultat attendu : comportement décrit par le titre, vérifié par le
  test associé (même taille de logo/titre partout, suffixe réservé
  Classe & Pro / propriétaire, aucun tiret sans suffixe, onglets du
  dashboard présents dans le HTML initial SSR).

En salon, le header et le footer partagent un seul chargement. Un suffixe de salon vide masque le suffixe personnel. À expiration, celui-ci réapparaît.

## Contraintes et limites

Comptes démo du mode dev, aucune donnée réelle. Jamais de cartes
imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) · [Index des exigences](README.md)

---
id: "E2E-SAAS-53"
titre: "Exigence de test — dimensions de la marque par page et suffixe refusé en Maker"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — dimensions de la marque par page et suffixe refusé en Maker

## Contexte

Marque unique, suffixe du titre Classe & Pro et dashboard SSR
(demandes Nicolas 2026-12-20) : [SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md).

## Objectifs

Mesurer la marque de chaque en-tête et vérifier que le plan Maker ne permet pas de définir de suffixe.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-53: dimensions de la marque par page et suffixe refusé en Maker`
- Résultat attendu : Accueil et abonnements conservent le logo de 44 px et le titre en 17 px. Les autres pages avec logo passent de 44 et 17 px à 36 et 14 px sur mobile. La documentation emploie une marque textuelle en 16 px et un sous-titre en 12 px. Le champ de suffixe est désactivé en Maker et le serveur répond 403.

## Contraintes et limites

Comptes démo du mode dev, aucune donnée réelle. Jamais de cartes
imbriquées.

## Validation

Exécuter le scénario Playwright associé et `npm run test:requirements:check`.

## Références

[SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) · [Index des exigences](README.md)

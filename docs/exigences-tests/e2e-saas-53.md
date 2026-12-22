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
- Le navigateur doit charger et décoder le pictogramme attendu sur chaque page contrôlée, y compris dans un guide de la documentation avec un compte connecté.
- L’accueil et les abonnements conservent le logo de 44 × 44 px et le titre en 17 px. Le navigateur décode et affiche le même pictogramme (`/figma-public/pictogramme.png`) en 44 × 44 px sur tous les écrans, à la fois sur l’accueil de la documentation en visite anonyme et sur une fiche après connexion. À sa droite, le titre « Arduino Block Studio » reste en 16 px gras et le sous-titre en 12 px.
- Sur la page de connexion, dans l’éditeur, le dashboard et l’administration, le logo passe de 44 à 36 px et le titre de 17 à 14 px jusqu’à 800 px de largeur d’écran. Le champ de suffixe est désactivé en Maker et le serveur répond 403.

## Contraintes et limites

Comptes démo du mode dev, aucune donnée réelle. Jamais de cartes
imbriquées.

## Validation

Exécuter le scénario Playwright associé et `npm run test:requirements:check`.

## Références

[SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) · [Index des exigences](README.md)

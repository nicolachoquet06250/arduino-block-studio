---
id: "E2E-SAAS-51"
titre: "Exigence de test — header documentation vignette profil, brand home, aide IA lien direct documentation"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — header documentation vignette profil, brand home, aide IA lien direct documentation

## Contexte

Header documentation et liens directs aide IA (demande Nicolas
2026-12-19) : [SPEC-90](../specifications/90-header-documentation-liens-aide.md).
IA locale et Gemini simulées : aucun vrai modèle ni vraie clé.

## Objectifs

Valider automatiquement : header documentation vignette profil, brand home, aide IA lien direct documentation.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-51: header documentation vignette profil, brand home, aide IA lien direct documentation`
- Résultat attendu : Les réponses de l’aide renvoient à des liens réels du catalogue. L’en-tête de documentation montre le profil ou le lien de connexion selon la session. Un clic sur la marque ouvre `/` et affiche le titre d’accueil.

## Contraintes et limites

Modèles simulés, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter le scénario Playwright associé et `npm run test:requirements:check`.

## Références

[SPEC-90](../specifications/90-header-documentation-liens-aide.md) ·
[Index des exigences](README.md)

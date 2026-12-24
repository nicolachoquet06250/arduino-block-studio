---
id: "SPEC68-LANDING-E05"
titre: "Exigence de test — E2E-LAND-05"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — E2E-LAND-05

## Contexte

L’accueil propose les thèmes « Clair », « Système » et « Sombre » dans l’en-tête ou le menu mobile.

## Objectifs

Vérifier que les préférences système et manuelles produisent la même présentation pour un thème donné, y compris après rechargement.

## Description

Le mode « Système » suit les changements du navigateur. Les flèches du clavier et le pointeur permettent de choisir une option. Le choix manuel prime sur le système et persiste au rechargement. Revenir à « Système » rétablit le suivi automatique.

- En sombre, le fond de page, l’en-tête, l’introduction et les tarifs utilisent `#0a0f1e`. La section « Des blocs au circuit » et le bouton « Mensuel » sélectionné utilisent `#0b1220`. Le bouton « Essayer gratuitement » de l’introduction est blanc sur `#00979d`.
- En sombre au-delà de 800 px, « prennent vie » apparaît en `#14b8a6` dans le titre blanc. Jusqu’à 800 px, le titre reste entièrement blanc et le lien de câblage affiche son libellé sous la capture. Ce lien conserve la destination `/editor/?demo=1&mode=wiring`.
- Dans les deux thèmes, le séparateur entre câblage et tarifs reste visible sans bandeau « Éditeur gratuit ».
- En clair, le fond de page reste `#f6f8fb`, l’introduction `#eef7f5` et la couleur de base du titre `#0f172a`. Le libellé sous la capture reste masqué.
- En sombre, les étapes affichent « 01 », « 02 » et « 03 ». Ces numéros disparaissent en clair. Le navigateur choisit le SVG LinkedIn du pied de page correspondant au thème affiché.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-05: system theme reacts live, and a manual override survives reload`
- Identifiant : `SPEC68-LANDING-E05`

## Contraintes et limites

Le test contrôle les couleurs calculées et la visibilité des éléments dans les profils Chromium ordinateur, tablette et mobile.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)

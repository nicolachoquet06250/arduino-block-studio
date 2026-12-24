---
id: "E2E-SAAS-53"
titre: "Exigence de test — dimensions de la marque par page et suffixe refusé en Maker"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — dimensions de la marque par page et suffixe refusé en Maker

## Contexte

[BrandMark.vue](../../app/components/BrandMark.vue) adapte le visuel de la marque à chaque en-tête. Le dashboard choisit entre le logo complet et le pictogramme selon la largeur disponible.

## Objectifs

Mesurer la marque de chaque en-tête et vérifier que le plan Maker ne permet pas de définir de suffixe.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-53: dimensions de la marque par page et suffixe refusé en Maker`

1. Contrôler le chargement et le décodage des images dans le navigateur. Sur l’accueil et les abonnements, le pictogramme public mesure 44 × 44 px et les deux lignes du titre sont en 17 px.
   La connexion et l’inscription reprennent le pictogramme public de 44 × 44 px et le titre de 17 px, y compris sur mobile.
2. Dans l’éditeur, le pictogramme mesure 44 × 44 px et le titre 17 px. Jusqu’à 800 px inclus, ils passent à 36 × 36 px et 14 px.
3. Sur l’accueil de la documentation, vérifier le pictogramme public de 44 × 44 px, le titre en 16 px de graisse 800 et le sous-titre en 12 px. Vérifier aussi le pictogramme sur un guide après connexion.
4. Dans `/dashboard/preferences` et `/admin`, contrôler l’image effectivement chargée via `currentSrc`. Au-delà de 800 px, le navigateur affiche `/figma-dashboard/logo.png` en 52 × 45 px et le titre en 18 px. Jusqu’à 800 px inclus, il affiche `/figma-public/pictogramme.png` en 28 × 28 px et le titre en 15 px.
5. En Maker, le champ de suffixe est désactivé et mentionne le plan Classe & Pro. Une demande `PATCH /api/me/profile` avec le suffixe « ICARE » renvoie HTTP 403 et le code `PLAN_TITLE_SUFFIX`. Le titre reste « Arduino Block ».

## Contraintes et limites

Le scénario utilise le compte Maker de démonstration. Le contrôle des dimensions se fait sur les éléments rendus après décodage de l’image.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-53"`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) · [Index des exigences](README.md)

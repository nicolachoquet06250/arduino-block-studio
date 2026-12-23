---
id: "E2E-SAAS-33"
titre: "Exigence de test — pied de page Figma partagé entre abonnements et dashboard"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — pied de page Figma partagé entre abonnements et dashboard

## Contexte

Les abonnements et le dashboard utilisent la même variante de [AppFooter.vue](../../app/components/AppFooter.vue). Sur mobile, une barre de navigation fixe occupe le bas du dashboard.

## Objectifs

Vérifier l’alignement des liens, la hauteur du pied de page et l’accès à la documentation au bas de la page.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-33: pied de page Figma partagé entre abonnements et dashboard`

1. Ouvrir les abonnements et attendre le chargement des polices. À 320, 390 et 430 px, les mentions légales commencent à 24 px du bord gauche sous les liens sociaux. La documentation apparaît sur une ligne suivante. Les liens mesurés restent dans la largeur de l’écran.
2. À 390 px, le pied de page des abonnements mesure 188 px de haut. « Confidentialité » et « Mentions légales » sont alignés. « Documentation » commence à 24 px du bord gauche.
3. Connecter le compte Maker. À 320, 390, 412 et 430 px, retrouver les mentions légales à 24 px du bord gauche sous les réseaux sociaux. Faire défiler le dashboard jusqu’en bas et vérifier que le lien « Documentation » reste entièrement au-dessus de `#dashboard-nav`.
4. À 1 440 px, vérifier sur les deux pages que la hauteur du pied est de 113 px et que les liens vers le profil GitHub, les mentions légales et la documentation sont alignés à moins de 3 px près.

## Contraintes et limites

Le scénario fixe lui-même les largeurs de fenêtre et une hauteur de 915 px. Les mesures proviennent des rectangles des éléments rendus dans le navigateur.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-33"`.

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)

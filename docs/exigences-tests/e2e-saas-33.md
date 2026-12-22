---
id: "E2E-SAAS-33"
titre: "Exigence de test — footer mobile, liens légaux et Documentation restent à droite après retour à la ligne"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — footer mobile, liens légaux et Documentation restent à droite après retour à la ligne

## Contexte

La variante publique de `app/components/AppFooter.vue` suit les cadres Figma. La règle d’alignement à droite est conservée sur le dashboard.

## Objectifs

Valider automatiquement la géométrie réelle du footer en viewports
mobiles de 320 à 430 px puis sur ordinateur à 1440 px.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-33: footer mobile, liens légaux et Documentation restent à droite après retour à la ligne`
- Sur la page abonnements, les liens légaux commencent à 24 px du bord gauche en mobile. À 390 px, les trois liens tiennent sur une ligne et Documentation est en dessous. Le pied mesure 188 px de haut à 390 px et 113 px à 1440 px.
- Sur le dashboard mobile, chaque ligne du groupe a son bord droit
  aligné sur le bord intérieur droit du footer (composition exacte des
  lignes wrappées selon les métriques de police, alignement à droite
  invariant), Mentions légales reste sur la ligne des liens sociaux,
  Confidentialité reste dans la moitié droite ; en desktop, le groupe
  tient sur une seule ligne à droite, inchangé.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter `npm run build` puis
`npx playwright test tests/e2e/saasSmoke.spec.ts --project=desktop-chromium`
(le test fixe lui-même les viewports mobile puis desktop).

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)

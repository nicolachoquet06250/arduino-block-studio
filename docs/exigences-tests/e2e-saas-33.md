---
id: "E2E-SAAS-33"
titre: "Exigence de test — footer mobile, liens légaux et Documentation restent à droite après retour à la ligne"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — footer mobile, liens légaux et Documentation restent à droite après retour à la ligne

## Contexte

Demande Nicolas le 2026-12-19, capture à l'appui : « Dans le footer, les
liens de la 2em ligne à droite en mode mobile doivent rester à droite
même si ils retournent à la ligne ! Le retour à la ligne ne doit pas les
amener à gauche ! » Mentions légales et CGV / CGU étaient à droite, mais
Confidentialité et Documentation, retournés à la ligne, passaient à
gauche. Le footer est le composant partagé `AppFooter.vue` (home,
abonnements, dashboard via `LandingFooter` ; éditeur sans Documentation,
ligne inchangée).

## Objectifs

Valider automatiquement la géométrie réelle du footer en viewports
mobiles 360, 412 et 430 px puis desktop 1440 px.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-33: footer mobile, liens légaux et Documentation restent à droite après retour à la ligne`
- Résultat attendu : en mobile, chaque ligne du groupe a son bord droit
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

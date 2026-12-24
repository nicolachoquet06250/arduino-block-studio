---
id: "COMP-LANDING-12"
titre: "Exigence de test — toggle thème mobile dans le burger et pseudo long dans la vignette home"
type: specification
statut: implémenté
mise_a_jour: 2026-12-20
---

# Exigence de test — toggle thème mobile dans le burger et pseudo long dans la vignette home

## Contexte

Demande Nicolas 2026-12-20 : en mode mobile sur la home, le toggle de
thème couleur passe dans le menu burger et la largeur de la vignette
profil s'adapte pour que rien ne dépasse horizontalement, pseudo en
ellipsis à l'intérieur.

## Objectifs

Toggle thème mobile dans le burger et pseudo long contenu dans la vignette.

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-12: mobile theme toggle lives in the burger menu and a long pseudo stays in the chip`
- Résultat attendu : l'instance mobile du toggle est dans la navigation
  (menu burger) avec les trois crans Clair / Système / Sombre pilotant le
  thème de la page et sa persistance ; la vignette contient le pseudo
  complet (titre = pseudo entier) et le bouton de déconnexion ; le contrat
  CSS de la vignette adaptative est présent (`min-width: 0`,
  `max-width: min(100%, 280px)`, pseudo `nowrap` + `overflow: hidden` +
  `text-overflow: ellipsis`, toggle desktop masqué et ligne thème du
  burger affichée en mobile). Le rendu réel mesuré est couvert par
  E2E-LAND-07.

## Contraintes et limites

jsdom ne fait pas de mise en page : les largeurs réelles, l'ellipsis
effective et l'absence de débordement horizontal sont mesurées par
E2E-LAND-07 dans Chromium.

## Validation

Exécuter les tests du fichier associé (`npm run test:components`) et
`npm run test:requirements:check`.

## Références

[SPEC-68](../specifications/68-landing-page.md) · [E2E-LAND-07](spec68-landing-e07.md) · [Index des exigences](README.md)

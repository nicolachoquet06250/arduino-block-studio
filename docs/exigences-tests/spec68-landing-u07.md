---
id: "SPEC68-LANDING-U07"
titre: "Exigence de test — landing page: wiring editor section with real screenshot and editor link"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: wiring editor section with real screenshot and editor link

## Contexte

Nicolas a demandé une section de la landing page présentant l'éditeur de
câblage, accessible dans l'éditeur par le commutateur Blocs / Câblage en haut
au centre de l'écran.

## Objectifs

Valider le contenu de la section éditeur de câblage de la landing page.

## Description

### Exigence et résultat attendu

La section affiche son titre, mentionne le commutateur Blocs / Câblage en haut
au centre, la récupération du schéma depuis les blocs et l'export SVG, montre
la capture réelle `landing/wiring-screenshot.png`, et son bouton renvoie vers
`/editor/?mode=wiring` (arrivée directe en mode câblage).

### Réalisation automatisée

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-05: wiring editor section shows the real screenshot, the Blocs/Câblage toggle and a link to the editor`
- Identifiant : `SPEC68-LANDING-U07`
- Niveau : Vitest composants
- Préconditions : composant monté seul, sans store
- Résultat attendu : assertions du test associées validées

### Traçabilité

[Spécification SPEC-68](../specifications/68-landing-page.md).

## Contraintes et limites

Seul le contenu de la section est vérifié ici ; le rendu responsive est
couvert par SPEC68-LANDING-E02 et SPEC68-LANDING-E03.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et la CI.

## Références

[Spécification](../specifications/68-landing-page.md) · [Test](../../tests/components/landingPage.test.ts) · [Registre](README.md)

---
id: "SPEC68-LANDING-U06"
titre: "Exigence de test — landing page: trust list shows compilation and program installation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: trust list shows compilation and program installation

## Contexte

La liste de confiance sous le lien « Voir le simulateur » mentionnait
« WebSerial USB ». Nicolas a demandé de la remplacer par « Compilation » et
d'ajouter « Installation du programme ».

## Objectifs

Valider le contenu de la liste de confiance du hero.

## Description

### Exigence et résultat attendu

Le texte rendu contient « Compilation » et « Installation du programme », et
ne contient plus « WebSerial USB ».

### Réalisation automatisée

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-04: trust list under the simulator link shows compilation and program installation`
- Identifiant : `SPEC68-LANDING-U06`
- Niveau : Vitest composants
- Préconditions : composant monté seul, sans store
- Résultat attendu : assertions du test associées validées

### Traçabilité

[Spécification SPEC-68](../specifications/68-landing-page.md).

## Contraintes et limites

Seul le contenu textuel de la liste est vérifié ici ; le rendu mobile est
couvert par SPEC68-LANDING-E03.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et la CI.

## Références

[Spécification](../specifications/68-landing-page.md) · [Test](../../tests/components/landingPage.test.ts) · [Registre](README.md)

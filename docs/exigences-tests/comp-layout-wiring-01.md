---
id: "COMP-LAYOUT-WIRING-01"
titre: "Exigence de test — priorité C++ et palette masquée en câblage"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — priorité C++ et palette masquée en câblage

## Contexte

L'éditeur comprend les modes Blocs et Câblage et une barre d'onglets inspecteur.

## Objectifs

Afficher Code C++ avant Simulateur Arduino et supprimer le contrôle de palette en mode Câblage.

## Description

### Exigence vérifiable

L'ordre des onglets et la visibilité des contrôles sont cohérents avec le mode actif.

### Scénario de test

- Fichier de test : [`tests/components/layoutWiring.test.ts`](../../tests/components/layoutWiring.test.ts)
- Nom / identification : `place Code C++ avant Simulateur Arduino et cache les boutons palette en câblage`
- Préconditions : application initialisée en mode Blocs.
- Résultat attendu : C++ premier, commandes palette absentes en mode Câblage, restaurées en mode Blocs.

## Contraintes et limites

La palette ne doit pas être affichée en mode Câblage sur les formats desktop et mobile.

## Validation

`npm run test:components` et `npm run test:requirements:check`.

## Références

[Onglets](../specifications/21-onglets-sidebar.md) · [Éditeur de câblage](../specifications/64-editeur-cablage.md)

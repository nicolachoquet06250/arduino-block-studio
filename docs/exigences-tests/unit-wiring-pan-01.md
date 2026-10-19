---
id: "UNIT-WIRING-PAN-01"
titre: "Exigence de test — déplacement du fond du câblage sans déplacer les composants"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — déplacement du fond du câblage sans déplacer les composants

## Contexte

Le schéma de câblage doit être navigable sans scroll et sans modifier le positionnement des périphériques.

## Objectifs

Distinguer le glissement sur fond de grille du glissement sur un composant, sur souris et tactile.

## Description

### Exigence vérifiable

**UNIT-WIRING-PAN-01** vérifie que déplacer la grille modifie la vue mais pas les coordonnées enregistrées.

### Scénario de test

- Fichier de test : [`tests/components/wiringPan.test.ts`](../../tests/components/wiringPan.test.ts)
- Nom / identification : `déplace la vue en glissant le fond et conserve les coordonnées du circuit`
- Préconditions : un circuit chargé avec périphérique et un pointeur souris.
- Résultat attendu : le cadrage change, les positions sauvegardées ne changent pas.

## Contraintes et limites

Le déplacement tactile du fond requiert un appui long, tandis que le déplacement d'un composant demeure direct.

## Validation

`npm run test:components`, `npm run test:requirements:check` et les tests de navigateur.

## Références

[Éditeur de câblage](../specifications/64-editeur-cablage.md) · [Test](../../tests/components/wiringPan.test.ts)

---
id: "VR-STREAM-DECK-02"
titre: "Exigence de test VR — Stream Deck aligné sur le clavier"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — Stream Deck aligné sur le clavier

## Contexte

La position du clavier peut changer entre deux exports Blender de l'atelier. L'accessoire posé à sa gauche ne doit pas conserver une profondeur figée, qui le décalerait vers l'avant ou l'arrière.

## Objectifs

Déduire la position du Stream Deck de celle du clavier présent dans le FBX, en gardant une orientation diagonale de 18° vers le centre du bureau.

## Description

### Exigence vérifiable

**VR-STREAM-DECK-02** : la coordonnée Z centrale du Stream Deck suit la coordonnée Z centrale du clavier ; l'écart entre son bord droit (après rotation) et le bord gauche du clavier est de 5,5 cm lorsque le plateau le permet. Son empreinte complète reste à l'intérieur du plateau avec une marge minimale de 3,5 cm sur chaque bord. Une position de repli dépend des limites du bureau lorsqu'aucun objet clavier nommé n'est trouvé.

### Scénario de test

- Fichier de test : [`tests/unit/vrStreamDeckLayout.test.ts`](../../tests/unit/vrStreamDeckLayout.test.ts)
- Nom / identification : `aligne sa profondeur sur le clavier, garde un espace à gauche et reste sur le bureau`
- Préconditions : les limites du bureau, du clavier et du Stream Deck tourné sont exprimées en mètres dans le même repère mondial.
- Résultat attendu : placement sur la rangée du clavier, à sa gauche, en respectant les limites du plateau même en bordure.

## Contraintes et limites

La détection du clavier repose sur les noms `Clavier` ou `Keyboard` du FBX et rejette des éléments dont les dimensions sortent de la zone du plateau. Si le clavier n'est pas nommé, le placement de repli utilise un repère relatif au bureau. Un contrôle visuel sur le FBX réel reste nécessaire pour valider le style et l'orientation.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck` et `npm run vr:build`.

## Références

[Calcul d'alignement](../../vr/src/workshop/streamDeckLayout.ts) · [Chargement FBX](../../vr/src/workshop/streamDeck.ts) · [Tests](../../tests/unit/vrStreamDeckLayout.test.ts)

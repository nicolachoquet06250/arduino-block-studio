---
id: "SPEC68-LANDING-U08"
titre: "Exigence de test — landing page: initial editor mode from the mode query parameter"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: initial editor mode from the mode query parameter

## Contexte

Le bouton « Essayer l'éditeur de câblage » de la landing page doit arriver
sur l'éditeur avec le mode câblage déjà sélectionné, sans clic sur le
commutateur Blocs / Câblage.

## Objectifs

Valider la lecture du paramètre `mode` qui détermine le mode initial de
l'éditeur.

## Description

### Exigence et résultat attendu

`initialEditorMode('?mode=wiring')` vaut `'wiring'` ; sans paramètre, avec
`?mode=blocks` ou avec une valeur inconnue, il vaut `'blocks'` (comportement
inchangé).

### Réalisation automatisée

- Fichier de test : [`tests/unit/editorMode.test.ts`](../../tests/unit/editorMode.test.ts)
- Nom / identification : `editor mode: ?mode=wiring opens the wiring editor, anything else keeps blocks`
- Identifiant : `SPEC68-LANDING-U08`
- Niveau : Vitest unitaire
- Préconditions : fonction pure, aucune dépendance DOM
- Résultat attendu : assertions du test associées validées

### Traçabilité

[Spécification SPEC-68](../specifications/68-landing-page.md) et
[Spécification SPEC-64](../specifications/64-editeur-cablage.md).

## Contraintes et limites

Seule la décision du mode initial est vérifiée ici ; le parcours complet
depuis la landing est couvert par SPEC68-LANDING-E04.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check` et la CI.

## Références

[Spécification](../specifications/68-landing-page.md) · [Test](../../tests/unit/editorMode.test.ts) · [Registre](README.md)

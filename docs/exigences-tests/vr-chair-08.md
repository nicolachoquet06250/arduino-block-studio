---
id: "VR-CHAIR-08"
titre: "Exigence de test VR — ne crée plus de mur artificiel au milieu de la scène 3D"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — ne crée plus de mur artificiel au milieu de la scène 3D

## Contexte

La scène Blender contient désormais ses propres murs. L'ancien code de l'atelier Meta IWSDK créait également quatre boîtes de collision `wall-left`, `wall-right`, `wall-rear` et `wall-front` à des coordonnées fixes. Ces volumes invisibles pouvaient interdire le passage en plein milieu de la pièce après modification du FBX.

## Objectifs

Supprimer les murs artificiels de la scène et conserver les collisions calculées directement à partir des murs du modèle Blender sans affecter le plancher, le bureau ou la chaise.

## Description

### Exigence vérifiable

**VR-CHAIR-08** : aucun mur de collision à coordonnées fixes n'est généré. Les maillages FBX nommés comme murs architecturaux définissent les obstacles statiques ; les prises électriques et éléments décoratifs ne sont pas identifiés comme murs.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `ne crée plus de mur artificiel au milieu de la scène 3D`
- Préconditions : modèle FBX présent et atelier compilable.
- Résultat attendu : les quatre boîtes artificielles sont absentes, les noms de murs Blender sont reconnus et leurs matrices mondiales servent aux proxies de collision.

## Contraintes et limites

Le test automatisé vérifie la sélection des murs et l'absence de volumes fixes. La validation de la collision physique et des ouvertures de la nouvelle pièce nécessite un test en navigateur WebXR et en casque. Les nouveaux murs ajoutés au FBX doivent être exportés dans le fichier du dépôt pour figurer sur le site publié.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Chargeur FBX](../../vr/src/workshop/loadWorkshop.ts) · [Sélection des murs](../../vr/src/workshop/walls.ts) · [Tests](../../tests/unit/vrChairMotion.test.ts)

---
id: "SPEC66-C03"
titre: "Exigence de test — component: single ino/hex field routes by extension and rejects unsupported extensions"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — component: single ino/hex field routes by extension and rejects unsupported extensions

## Contexte

Demande Nicolas 2026-12-18 : le bouton « Importer .ino/.hex » de la modale
« Mes projets » repose sur un seul champ fichier acceptant les deux
extensions ([SPEC-66](../specifications/66-import-ino.md),
[SPEC-67](../specifications/67-import-hex.md)). Le comportement suit
l'extension du fichier choisi et les droits par plan restent appliqués
(import réservé Maker et Classe & Pro, refusé en démo et en Découverte,
couvert par COMP-DEMO-03 / COMP-DEMO-04).

## Objectifs

Vérifier « component: single ino/hex field routes by extension and rejects unsupported extensions » automatiquement.

## Description

- Fichier de test : [`tests/components/projectsImport.test.ts`](../../tests/components/projectsImport.test.ts)
- Nom / identification : `component: single ino/hex field routes by extension and rejects unsupported extensions`
- Identifiant : `SPEC66-C03`
- Niveau : Vitest composant
- Préconditions : modale « Mes projets » montée (`app/components/ProjectsModal.vue`), compte Maker connecté
- Résultat attendu : un `.hex` part dans la branche firmware (aperçu avec message explicite si aucun modèle embarqué), un `.txt` est refusé par une erreur claire nommant l'extension, sans aperçu ni projet créé, et un `.INO` en majuscules part dans la branche sketch

## Contraintes et limites

L'extension est lue en minuscules ; le contenu n'est jamais deviné. Aucun
projet n'est créé avant la confirmation de l'aperçu.

## Validation

Exécuter `npm run test:components` (fichier associé) et
`npm run test:requirements:check`.

## Références

[Test](../../tests/components/projectsImport.test.ts) · [Spécification](../specifications/66-import-ino.md) · [SPEC-67](../specifications/67-import-hex.md)

---
id: "VR-DEPLOY-03"
titre: "Exigence de test VR — refuse un mauvais chemin de base VR ou une ressource manquante"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — refuse un mauvais chemin de base VR ou une ressource manquante

## Contexte

ArduinoBlock Studio publie une application 2D avec GitHub Pages. Le build indépendant Meta IWSDK doit être intégré dans un sous-répertoire sans casser la distribution 2D ou modifier les règles de publication sur `main`.

## Objectifs

La base de production est /arduino-block-studio/vr/ et chaque asset référencé depuis l'index VR existe physiquement sous dist/vr/assets.

## Description

### Exigence vérifiable

**VR-DEPLOY-03** garantit le bon assemblage du site statique et la sécurité des préconditions de déploiement.

### Scénario de test

- Fichier de test : [`tests/unit/vrDeployment.test.ts`](../../tests/unit/vrDeployment.test.ts)
- Nom / identification : `refuse un mauvais chemin de base VR ou une ressource manquante`
- Préconditions : le pipeline et les scripts de validation GitHub Pages sont accessibles.
- Résultat attendu : La base de production est /arduino-block-studio/vr/ et chaque asset référencé depuis l'index VR existe physiquement sous dist/vr/assets.

## Contraintes et limites

Les tests de structure de l'artefact ne simulent pas GitHub Pages ni l'exécution d'un casque. La publication réelle reste strictement réservée au push sur `main` après succès de GitHub Actions ; la PR ne déploie rien.

## Validation

`npm run test:unit`, `npm run test:requirements:check` ; le job `assemble-site` valide les vrais fichiers des deux builds avant toute publication.

## Références

[Pipeline](../../.github/workflows/coverage.yml) · [Validateur du bundle](../../scripts/verify-pages-bundle.mjs) · [Tests](../../tests/unit/vrDeployment.test.ts) · [Guide VR](../../vr/README.md)

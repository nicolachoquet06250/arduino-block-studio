---
id: "VR-DEPLOY-01"
titre: "Exigence de test VR — accepte une distribution contenant les deux applications et les assets VR"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — accepte une distribution contenant les deux applications et les assets VR

## Contexte

ArduinoBlock Studio publie une application 2D avec GitHub Pages. Le build indépendant Meta IWSDK doit être intégré dans un sous-répertoire sans casser la distribution 2D ou modifier les règles de publication sur `main`.

## Objectifs

Le site unifié conserve l'application 2D et les ressources de l'éditeur, et expose la VR dans le sous-répertoire /vr/ avec ses scènes et assets.

## Description

### Exigence vérifiable

**VR-DEPLOY-01** garantit le bon assemblage du site statique et la sécurité des préconditions de déploiement.

### Scénario de test

- Fichier de test : [`tests/unit/vrDeployment.test.ts`](../../tests/unit/vrDeployment.test.ts)
- Nom / identification : `accepte une distribution contenant les deux applications et les assets VR`
- Préconditions : le pipeline et les scripts de validation GitHub Pages sont accessibles.
- Résultat attendu : Le site unifié conserve l'application 2D et les ressources de l'éditeur, et expose la VR dans le sous-répertoire /vr/ avec ses scènes et assets.

## Contraintes et limites

Les tests de structure de l'artefact ne simulent pas GitHub Pages ni l'exécution d'un casque. La publication réelle reste strictement réservée au push sur `main` après succès de GitHub Actions ; la PR ne déploie rien.

## Validation

`npm run test:unit`, `npm run test:requirements:check` ; le job `assemble-site` valide les vrais fichiers des deux builds avant toute publication.

## Références

[Pipeline](../../.github/workflows/coverage.yml) · [Validateur du bundle](../../scripts/verify-pages-bundle.mjs) · [Tests](../../tests/unit/vrDeployment.test.ts) · [Guide VR](../../vr/README.md)

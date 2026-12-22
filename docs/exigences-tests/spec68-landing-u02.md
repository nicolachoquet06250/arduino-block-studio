---
id: "SPEC68-LANDING-U02"
titre: "Exigence de test — COMP-LANDING-02"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — COMP-LANDING-02

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

En mode déconnecté, le bouton d’en-tête mène à `/connexion` et le bouton du contenu à `/editor/?demo=1`. Le message « Sans compte · Sans installation » figure dans l’introduction. « Fonctionnalités » pointe vers la section de la même page et le bandeau « Éditeur gratuit » relie « Abonnements » aux tarifs. Le test E2E-LAND-05 vérifie leur visibilité selon le thème et la largeur.

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-02: header CTA goes to login when disconnected, page CTA opens the demo editor`
- Identifiant : `SPEC68-LANDING-U02`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)

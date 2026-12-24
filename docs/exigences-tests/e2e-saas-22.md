---
id: "E2E-SAAS-22"
titre: "Exigence de test — home déconnectée et éditeur direct en démo"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — home déconnectée et éditeur direct en démo

## Contexte

En mode déconnecté, les actions de connexion restent accessibles sur ordinateur et dans le menu mobile. La démo fonctionne aussi en accès direct.

## Objectifs

Contrôler la destination des liens d’accueil et les limites de l’éditeur sans session.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-22: accueil déconnecté, connexion, ancre câblage et accès direct à la démo`
- Résultat attendu : L’en-tête mène à la connexion, le bouton principal à la démo et « Voir le câblage » à `#cablage`. La capture ouvre la démo en mode câblage. La compilation et le téléversement sont désactivés et le cloud reste en mode démo. Le visiteur peut simuler et avancer pas à pas. L’aperçu C++ bloque la sélection, la copie et le menu contextuel. Les exports .ino et JSON et la série USB sont absents. Aucune collection de projets n’est écrite.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

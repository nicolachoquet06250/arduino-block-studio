---
id: "COMP-LANDING-11"
titre: "Exigence de test — hero home connecté Créer un projet sans Voir le câblage"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — hero home connecté Créer un projet sans Voir le câblage

## Contexte

Demande Nicolas 2026-12-18 : « En mode connecté, le bouton "essayer
gratuitement" se transforme en "Creer un projet" et le lien "Voir le
câblage" disparaît ! », précision explicite « Mais pas en mode
déconnecté ». Le mode déconnecté reste strictement inchangé et le
bouton « Ouvrir l'éditeur de câblage » de la section branchements,
non mentionné, est conservé dans les deux modes.

## Objectifs

Hero home connecté : « Créer un projet », sans « Voir le câblage ».

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-11: connected hero becomes Créer un projet and Voir le câblage disappears`
- Résultat attendu : session connectée, bouton hero « Créer un projet » vers /dashboard?onglet=projets, plus d'« Essayer gratuitement » dans la page ni de « Voir le câblage », vignette en-tête inchangée, « Ouvrir l'éditeur de câblage » conservé vers la démo câblage.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

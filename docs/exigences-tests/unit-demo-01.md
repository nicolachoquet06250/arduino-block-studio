---
id: "UNIT-DEMO-01"
titre: "Exigence de test — déconnecté égale démo sans compilation ni téléversement"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — déconnecté égale démo sans compilation ni téléversement

## Contexte

Demande Nicolas 2026-12-17 : home sans mention « sans compte », CTA
d'en-tête déconnecté vers la connexion et vignette profil/déconnexion
connecté, bouton dans la page et liens câblage vers la démo, éditeur
déconnecté systématiquement en mode démo (compilation et téléversement
désactivés), connecté selon les droits du plan réel.

## Objectifs

Déconnecté égale démo sans compilation ni téléversement.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/editorRights.test.ts`](../../tests/unit/editorRights.test.ts)
- Nom / identification : `UNIT-DEMO-01: déconnecté = démo sans compilation, téléversement, cloud ni import`
- Résultat attendu : droits démo tous fermés sauf blocs/câblage/simulateur, message clair de création de compte/connexion.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

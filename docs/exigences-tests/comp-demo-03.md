---
id: "COMP-DEMO-03"
titre: "Exigence de test — Découverte compile, import .ino/.hex Maker+"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — Découverte compile, import .ino/.hex Maker+

## Contexte

Demande Nicolas 2026-12-17 : home sans mention « sans compte », CTA
d'en-tête déconnecté vers la connexion et vignette profil/déconnexion
connecté, bouton dans la page et liens câblage vers la démo, éditeur
déconnecté systématiquement en mode démo (compilation et téléversement
désactivés), connecté selon les droits du plan réel.

## Objectifs

Découverte compile, import .ino/.hex maker+.

## Description

### Scénario associé

- Fichier de test : [`tests/components/editorDemo.test.ts`](../../tests/components/editorDemo.test.ts)
- Nom / identification : `COMP-DEMO-03: connected Découverte can compile but sketch import stays Maker+`
- Résultat attendu : boutons compilation/USB actifs, import désactivé avec message de plan.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

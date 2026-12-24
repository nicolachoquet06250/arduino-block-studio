---
id: "COMP-DEMO-02"
titre: "Exigence de test — gardes stores compilation et téléversement en démo"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — gardes stores compilation et téléversement en démo

## Contexte

Demande Nicolas 2026-12-17 : home sans mention « sans compte », CTA
d'en-tête déconnecté vers la connexion et vignette profil/déconnexion
connecté, bouton dans la page et liens câblage vers la démo, éditeur
déconnecté systématiquement en mode démo (compilation et téléversement
désactivés), connecté selon les droits du plan réel.

## Objectifs

Gardes stores compilation et téléversement en démo.

## Description

Vérifier également le refus direct de l’export JSON et .ino, de la copie et du choix du port USB. Préserver la bibliothèque locale préexistante et vider les essais en quittant l’éditeur.

### Scénario associé

- Fichier de test : [`tests/components/editorDemo.test.ts`](../../tests/components/editorDemo.test.ts)
- Nom / identification : `COMP-DEMO-02: demo store guards refuse compile and upload even when called directly`
- Résultat attendu : compile() et upload() refusés au niveau store, aucun appel compilateur.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

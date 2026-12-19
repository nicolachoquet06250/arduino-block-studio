---
id: "E2E-SAAS-23"
titre: "Exigence de test — home connectée vignette et droits Découverte"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — home connectée vignette et droits Découverte

## Contexte

Demande Nicolas 2026-12-17 : home sans mention « sans compte », CTA
d'en-tête déconnecté vers la connexion et vignette profil/déconnexion
connecté, bouton dans la page et liens câblage vers la démo, éditeur
déconnecté systématiquement en mode démo (compilation et téléversement
désactivés), connecté selon les droits du plan réel.

## Objectifs

Home connectée vignette et droits découverte.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-23: home connectée vignette profil, Découverte compile mais import et partage refusés`
- Résultat attendu : session serveur droits Découverte, vignette home, hero connecté « Créer un projet » vers /dashboard?onglet=projets (formulaire de création visible après clic), « Voir le câblage » absent, « Ouvrir l'éditeur de câblage » conservé, compilation active, partage 403 serveur.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

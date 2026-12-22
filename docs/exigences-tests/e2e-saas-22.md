---
id: "E2E-SAAS-22"
titre: "Exigence de test — home déconnectée et éditeur direct en démo"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — home déconnectée et éditeur direct en démo

## Contexte

Demande Nicolas 2026-12-17 : home sans mention « sans compte », CTA
d'en-tête déconnecté vers la connexion et vignette profil/déconnexion
connecté, bouton dans la page et liens câblage vers la démo, éditeur
déconnecté systématiquement en mode démo (compilation et téléversement
désactivés), connecté selon les droits du plan réel.

## Objectifs

Home déconnectée et éditeur direct en démo.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-22: home déconnectée sans mention sans compte, CTA en-tête connexion, CTA page et câblage vers la démo`
- Résultat attendu : aucune mention sans compte, hrefs exacts, accès direct éditeur déconnecté en démo désactivée.

Sur mobile, vérifier le lien de connexion dans le menu ouvert et la destination du bouton réservé au grand écran.

## Contraintes et limites

Mode dev documenté pour les parcours connectés (comptes démo), aucune
donnée réelle. La compilation WASM réelle reste couverte par les specs
compilateur connectées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`,
`npm run test:components` ou build + Playwright).

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

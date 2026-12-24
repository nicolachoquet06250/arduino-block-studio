---
id: "E2E-SAAS-23"
titre: "Exigence de test — accueil connecté et droits du plan Découverte"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — accueil connecté et droits du plan Découverte

## Contexte

L’accueil connecté donne accès au profil et au formulaire de création d’un projet. La session serveur fournit les droits du plan Découverte.

## Objectifs

Vérifier la destination des liens de l’accueil et les fonctions disponibles pour un nouveau compte Découverte.

## Description

En Découverte, vérifier également la disponibilité des boutons de copie du C++ et de téléchargement du fichier .ino.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-23: home connectée vignette profil, Découverte compile mais import et partage refusés`

1. Inscrire et confirmer un compte de développement. Vérifier que la session autorise la compilation, le téléversement et le cloud. Les droits d’import de sketch, de partage et de gestion de classe sont désactivés.
2. Sur l’accueil, contrôler le lien du profil et le bouton de déconnexion. Les appels à essayer gratuitement, le lien « Voir le câblage » et la mention « Sans compte · Sans installation » disparaissent. « Ouvrir l’éditeur de câblage » reste accessible via `/editor/?demo=1&mode=wiring`.
3. Vérifier que « Créer un projet » pointe vers `/dashboard/projets#nouveau-projet`. Suivre ce lien, contrôler l’URL complète et vérifier la présence du champ « Nom du nouveau projet ».
4. Ouvrir l’éditeur connecté et vérifier que les boutons de compilation et de téléversement sont actifs. Créer un projet via l’API et vérifier que la demande de partage en lecture seule reçoit un statut HTTP 403.

## Contraintes et limites

Le scénario contrôle les droits annoncés et l’état des commandes. Il ne lance ni compilation WASM ni téléversement USB.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-23"`.

## Références

[SPEC-68](../specifications/68-landing-page.md) · [SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-75](../specifications/75-dashboard-client.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md) · [Index des exigences](README.md)

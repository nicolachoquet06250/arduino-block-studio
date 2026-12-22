---
id: "E2E-SAAS-15"
titre: "Exigence de test — lien Administration réservé au propriétaire"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — lien Administration réservé au propriétaire

## Contexte

Dans [le tableau de bord](../../app/pages/dashboard.vue), le serveur fournit le statut propriétaire via `/api/auth/session`. Le lien « Administration » apparaît dans le menu latéral et dans le menu mobile uniquement quand `session.isOwner` est vrai. La vignette du profil permet de revenir au tableau de bord depuis l’administration.

## Objectifs

Vérifier que le propriétaire peut rejoindre l’administration depuis son téléphone et que les liens disponibles suivent les droits du compte à toutes les largeurs.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-15: lien Administration réservé au propriétaire uniquement`
- Les menus à 1 440 et 390 px donnent accès aux mêmes destinations pour un même compte. À 390 px, le contenu occupe les 358 px entre les deux marges de 16 px.
- Le propriétaire dispose du raccourci « Ma classe ». Il peut atteindre « Administration » au bas du menu mobile défilant, ouvrir `/admin` et revenir au tableau de bord via son profil.
- Une cliente Maker ne voit ni l’administration ni les onglets de gestion des classes. « Factures » ouvre `/dashboard/factures` et referme le menu. Le raccourci « Mon abonnement » mène à `/dashboard/abonnement`.
- Les comptes support et finance ne voient aucun lien « Administration » dans leur tableau de bord.

## Contraintes et limites

Le serveur contrôle indépendamment l’accès à `/admin`.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-75`](../specifications/75-dashboard-client.md) · [`SPEC-76`](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)

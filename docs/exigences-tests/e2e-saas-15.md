---
id: "E2E-SAAS-15"
titre: "Exigence de test — lien Administration réservé au propriétaire"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — lien Administration réservé au propriétaire

## Contexte

Demande de Nicolas le 2026-12-17 : « si je suis proprietaire il me faudrait un lien quelque part ! Pas dans les autres roles ». Le propriétaire ne devait pas avoir à taper `/admin` à la main. Le lien « Administration » apparaît dans la sidebar du dashboard uniquement quand `session.isOwner` (statut réel renvoyé par `/api/auth/session`) est vrai ; il est invisible pour les rôles support et finance, les super admins non-propriétaires et les clients. L'accès `/admin` reste vérifié côté serveur, et l'en-tête admin offre le lien retour « Mon espace ».

## Objectifs

Valider automatiquement en navigateur réel : le propriétaire voit le lien, il mène à l'administration, le retour vers le dashboard fonctionne ; une cliente Maker et les comptes support/finance ne voient aucun lien Administration dans leur dashboard.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-15: lien Administration réservé au propriétaire uniquement`
- Résultat attendu : lien visible et fonctionnel pour le propriétaire seul, absent pour les autres rôles testés.

## Contraintes et limites

La visibilité du lien repose sur le statut propriétaire renvoyé par l'API, jamais sur un flag client modifiable ; masquer le lien ne remplace pas la vérification serveur de `/admin`, inchangée.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-75`](../specifications/75-dashboard-client.md) · [`SPEC-76`](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)

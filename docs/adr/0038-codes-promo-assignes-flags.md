---
id: "ADR-0038"
titre: "Codes promo globaux/assignés synchronisés Stripe, feature flags supprimables"
type: adr
statut: adopté
mise_a_jour: 2026-12-18
---

# ADR-0038 — Codes promo globaux/assignés synchronisés Stripe, feature flags supprimables

## Contexte

Statut : accepté (demande Nicolas, 2026-12-18). l'administration ne créait que des codes globaux sans
  péremption ni annulation, et la désactivation d'un code changeait
  le statut dans l'application sans le répercuter dans Stripe (bug
  signalé par Nicolas). Les feature flags n'étaient ni togglables en
  un clic ni supprimables, et aucun n'avait d'effet branché.

## Objectifs

Codes globaux et assignés avec péremption/annulation, statut Stripe
toujours synchronisé, feature flags togglables et supprimables.

## Description

### Décision constatée

- Code promo **global** (`assigned_user_id` nul) ou **assigné à une
  seule personne** choisie en administration. L'assignation est
  appliquée trois fois : refus serveur au Checkout
  (`PROMO_ASSIGNED_OTHER`), restriction Stripe
  `promotion_codes.customer` au client Stripe de la personne, et
  validation dans l'app avant paiement (champ code promo du
  dashboard, `POST /api/me/billing/promo/validate`).
- **Péremption optionnelle** à la création : `expires_at` du
  promotion code Stripe + `redeem_by` du coupon + refus serveur
  après échéance. Stripe ne permet pas de modifier `expires_at`
  après création : changer la date = créer un nouveau code.
- **Annulation manuelle définitive** (`cancelled_at`) distincte de
  la désactivation réversible. Un code annulé ou expiré ne peut pas
  être réactivé (409).
- **Synchronisation Stripe d'abord, base ensuite** : création,
  activation, désactivation et annulation appellent Stripe avant
  tout changement local. Si Stripe refuse, le statut local ne change
  pas, l'erreur est stockée (`stripe_sync_error`), journalisée
  (`promo.stripe_sync_failed`) et affichée. L'état Stripe constaté
  (`stripe_active`, `stripe_synced_at`) est affiché en administration.
- Checkout : code validé dans l'app appliqué via
  `discounts[promotion_code]` (saisie Stripe fermée) ; sans code,
  `allow_promotion_codes` reste ouvert pour les codes globaux saisis
  dans Stripe — un code assigné y reste bloqué par la restriction
  client Stripe. Un code ne s'applique pas à un changement de plan
  sur abonnement en cours (refus explicite).
- Feature flags : activation/désactivation en un clic (la
  désactivation coupe global **et** plans) et **suppression**
  (retour au comportement par défaut), capacité `flags` = super
  admin + propriétaire (matrice ADR-0029), audit de chaque action.
  Effets réels branchés : `classes_beta` (classes/sessions) et
  `partage_public` (visibilité partagée). Tout autre flag est
  signalé « sans effet branché » dans l'administration.
- Migration `0006_codes-promo-assignes` : `assigned_user_id`,
  `cancelled_at`, `stripe_active`, `stripe_synced_at`,
  `stripe_sync_error` sur `promo_codes`.

### Conséquences

Migration `0006_codes-promo-assignes` à appliquer au déploiement
manuel ; aucun déploiement dans ce lot.

### Autres options

- Restriction assignée seulement dans l'app : le code resterait
  utilisable par un autre compte dans le Checkout Stripe hébergé.
- Changement local puis synchronisation best-effort : c'est le bug
  d'origine, les statuts divergent silencieusement.
- Suppression physique des codes promo : perte de l'historique
  d'usage et d'audit ; l'annulation définitive suffit.

## Contraintes et limites

- La date de péremption Stripe ne se modifie pas après création.
- Un code promo ne s'applique pas à un changement de plan en cours.
- Vérification réelle Stripe à faire par Nicolas en mode test.

## Validation

Tests unitaires, composants et e2e avec double Stripe
(`UNIT/COMP-SAAS-PROMO-*`, `E2E-SAAS-29`), typecheck, build,
requirements et agents.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) ·
[ADR-0029](0029-separation-dashboard-client-super-admin.md) · [Index ADR](../README.md)

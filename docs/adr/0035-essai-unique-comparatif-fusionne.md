---
id: "ADR-0035"
titre: "Essai gratuit unique par compte et comparatif fusionné dans les cartes prix"
type: adr
statut: adopté
mise_a_jour: 2026-12-18
---

# Essai gratuit unique par compte et comparatif fusionné dans les cartes prix

## Contexte

Demande Nicolas 2026-12-18 : sur la home connectée, supprimer le lien
de navigation « Mon espace » (déjà accessible par la vignette pseudo),
désactiver le bouton du plan en cours dans la section prix, ne jamais
redonner la période d'essai lors d'un changement de plan payant après
un essai déjà passé, et fusionner le comparatif détaillé — en doublon
avec les cartes et aux informations divergentes — dans les sections
de prix.

## Objectifs

Une règle d'essai unique appliquée côté serveur et affichée de façon
cohérente, et une seule source de vérité pour les fonctionnalités par
plan, alignée sur les droits réels et les prix Stripe sélectionnés.

## Description

### Décision constatée

- **Essai unique** : un seul essai de plan payant par compte, tous
  plans confondus. L'essai est consommé dès son activation (statut
  Stripe `trialing`, `trial_start`/`trial_end`, ou double dev), pas à
  sa fin : annuler avant la fin, changer de plan pendant l'essai ou
  revenir après annulation ne le restitue jamais. Un abonnement
  payant souscrit sans essai (essai désactivé à l'époque) ne consomme
  pas l'essai. Le propriétaire (plan interne) n'est jamais éligible.
- **Persistance** : colonnes `users.trial_consumed_at` et
  `users.trial_plan_code` (migration Drizzle `0004_essai-unique-consomme`,
  backfill depuis les abonnements payants déjà passés par l'essai).
  Le webhook Stripe marque la consommation de façon idempotente
  (`markTrialConsumed`, première activation fait foi) ; le Checkout
  n'envoie `trial_period_days` que si le compte est éligible
  (`shared/saas/trial.ts`), et refuse un second Checkout du plan déjà
  en cours (409).
- **Affichage** : la session et `/api/me/subscription` exposent l'état
  d'essai décidé côté serveur ; home, `/abonnements` et dashboard ne
  promettent l'essai qu'aux éligibles et indiquent « Essai unique
  déjà utilisé » aux autres. Le bouton du plan en cours est désactivé
  (« Plan actuel », « Plan actuel — propriétaire » pour le
  propriétaire, autres plans « Inclus » désactivés chez lui).
- **Comparatif fusionné** : le tableau « Comparatif détaillé » sous
  les cartes est supprimé ; chaque carte porte la liste complète,
  dérivée par `planFeatureLines` des plafonds/droits réels exposés
  par `/api/pricing` (base propriétaire > valeurs proposées).
  Contradictions réconciliées sur les droits réels : Découverte
  3 projets cloud synchronisés (pas « 5, en local ») et historique
  5 versions (pas « — ») ; Maker historique illimité (pas 90 jours)
  et support prioritaire (pas « par email ») ; suppression des
  promesses non appliquées (30 sièges chiffrés, siège supplémentaire
  0,50 €, distribution/suivi des rendus, LED Matrix/LCD avancés,
  moniteur série avancé, facturation établissement).
- **Navigation** : lien « Mon espace » supprimé de `LandingHeader`
  (home, `/abonnements`, pages publiques) et de `SaasShell`
  (dashboard/admin), doublon évident avec la vignette pseudo présente
  dans les deux en-têtes.

### Conséquences

- Un compte ayant consommé son essai avant cette migration mais dont
  l'abonnement courant ne porte plus trace d'essai (ligne réutilisée
  par les upserts) n'est pas backfillé : limite connue, la colonne
  fait foi à partir de maintenant.
- Les plafonds affichés suivent l'administration (max projets cloud /
  versions) sans redéploiement, comme les prix.

### Autres options

- Consommer l'essai seulement à sa fin : rejeté, permettrait des
  essais en boucle par annulation anticipée.
- Garder le tableau comparatif en le corrigeant : rejeté par Nicolas,
  doublon avec les cartes.

## Contraintes et limites

Aucun appel Stripe réel en test (double dev et logique pure) ; la
migration doit être appliquée par le pipeline de déploiement manuel
avant ou avec le déploiement du code qui lit les colonnes.

## Validation

Tests unitaires `tests/unit/saasTrial.test.ts`, composants
`tests/components/pricingSection.test.ts`, e2e `E2E-SAAS-25`, suites
complètes et CI de la PR #112.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) ·
[ADR-0031](0031-prix-ttc-essai-proprietaire-base.md) ·
[ADR-0033](0033-prix-stripe-selection-dropdown-admin.md) ·
`shared/saas/trial.ts` · `app/components/landing/PricingSection.vue`

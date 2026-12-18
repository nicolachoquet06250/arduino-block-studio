---
id: "SPEC-76"
titre: "Administration super admin — pilotage de la plateforme"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-17"
---

# Administration super admin — pilotage de la plateforme

## Contexte

Le SaaS proposé en [SPEC-73](73-saas-vue-ensemble-plans.md) a besoin d'un espace de
pilotage réservé à Nicolas et aux personnes qu'il désigne : l'administration super
admin. Elle est **strictement distincte** du dashboard client
([SPEC-75](75-dashboard-client.md)), où chaque inscrit ne voit que ses propres
données. Nicolas a insisté le 2026-12-16 sur cette séparation dans les maquettes ;
elle est décidée dans
[ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md), qui contient la
matrice de permissions par rôle. Implémenté au lot 2 (routes /dashboard et /admin, propositions à valider par Nicolas pour les routes et la matrice Support/Finance).

## Objectifs

- Piloter la plateforme : indicateurs, utilisateurs, abonnements et paiements,
  plans et prix, codes promo, feature flags, support et modération.
- Réserver la désignation et la révocation des administrateurs au seul propriétaire.
- Journaliser toute action d'administration dans un journal d'audit consultable.

## Description

### Comportement

- **Accès** : compte Cognito membre d'un groupe d'administration
  ([SPEC-74](74-comptes-cognito-mfa.md)) **et** MFA TOTP enrôlé (obligatoire pour
  les super admins) ; droits vérifiés côté serveur Nuxt à chaque requête. La home
  publique et le dashboard client ne lient **jamais** vers l'administration.
- **Propriétaire** : Nicolas est le propriétaire, non révocable. Lui seul désigne
  et révoque les autres administrateurs et leur attribue un rôle.
- **Rôles** : Super admin (pilotage complet), Support (utilisateurs et
  support/modération, sans les réglages financiers), Finance (abonnements,
  paiements, factures, codes promo, sans la modération) ; le détail par écran est
  la matrice de [ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md).
- Écrans proposés (lots ultérieurs) :
  - **KPI plateforme** : inscrits, abonnés par plan, revenu récurrent, essais en
    cours, impayés, churn — agrégats calculés côté serveur depuis MySQL/Stripe.
  - **Utilisateurs** : recherche, fiche utilisateur (plan, abonnement, projets en
    nombre, état du compte), actions de support (renvoi de confirmation,
    réinitialisation MFA par le propriétaire, suspension/réactivation).
  - **Abonnements / paiements** : liste des abonnements Stripe, états, échecs de
    paiement, remboursements (qui déclenchent l'avoir Abby, voir
    [SPEC-77](77-abonnements-stripe-facturation-abby.md)).
  - **Plans & prix** : consultation des plans Découverte/Maker/Classe & Pro et de
    leurs prix Stripe ; toute modification de prix suit le processus Stripe
    (nouveau prix, jamais de modification rétroactive silencieuse) et est
    journalisée.
  - **Codes promo** : création, activation/désactivation, suivi d'usage des codes
    de réduction Stripe.
  - **Feature flags** : activation/désactivation de fonctionnalités par plan ou
    globale, sans redéploiement.
  - **Support / modération** : traitement des demandes et des contenus signalés
    (projets partagés), décisions journalisées.
  - **Journal d'audit** : qui a fait quoi, quand, sur quelle cible ; lecture seule,
    filtrable par administrateur, action et période.

### Données et règles métier

- **Toute action d'administration est journalisée** dans la table `audit_log`
  (acteur, rôle, action, cible, horodatage, détail) ; une action qui ne peut pas
  être journalisée ne doit pas aboutir.
- Les rôles sont portés par les groupes Cognito et reflétés en base
  (`super_admins`/rôles, voir le modèle complet dans
  [ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)) ; en cas de divergence, le
  serveur refuse l'accès plutôt que d'accorder le droit le plus large.
- Le propriétaire ne peut être ni révoqué ni rétrogradé, y compris par un autre
  Super admin ; seul le propriétaire désigne/révoque.
- Aucune donnée de carte bancaire ne transite ni n'est affichée : Stripe héberge le
  paiement ([SPEC-77](77-abonnements-stripe-facturation-abby.md)).

### Erreurs et cas limites

- Compte d'administration sans TOTP enrôlé : accès refusé, redirection vers
  l'enrôlement ([SPEC-74](74-comptes-cognito-mfa.md)).
- Rôle insuffisant pour un écran (par exemple Support sur les prix) : refus côté
  serveur, pas seulement masquage du menu.
- Action sensible (remboursement, suspension, révocation d'admin) : confirmation
  explicite nommant la cible, puis journalisation.

### Plans & prix et Paramètres plateforme éditables (2026-12-17, ADR-0031 ; prix Stripe 2026-12-18, ADR-0033)

« Plans & prix » : dropdown par plan payant et période listant les prix
actifs récurrents depuis l'API Stripe (montant TTC, devise, période,
produit, ID), sélection persistée en base (ID + montant = derniers prix
connus), lien nouvel onglet vers les produits/prix du dashboard Stripe
(test/live selon la clé) pour créer/modifier/archiver les prix — aucune
création/modification depuis l'application, saisie libre supprimée.
Stripe non configuré/injoignable : message clair, derniers prix connus
conservés publiquement ; prix sélectionné archivé signalé ; Découverte
0 € verrouillé. Limites par plan inchangées. « Paramètres plateforme » :
jours d'essai des plans payants. Écriture des prix et de l'essai
réservée au propriétaire (capacité `pricing`, refus serveur 403 pour
support, finance, super admin non-propriétaire et client ; lecture
conservée pour finance et super admin). Source effective affichée (base
ou secours environnement), chaque changement journalisé
(`plan.price.update`, `settings.update`).

## Contraintes et limites

- L'administration n'est pas un « dashboard client enrichi » : écrans, routes et
  droits sont séparés ([ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md)).
- Interface dans le thème du produit, comme les maquettes d'administration validées.
- Lot 1 : spec proposée, aucun écran ni groupe Cognito n'existe encore.

## Validation

Lots ultérieurs : tests Vitest de la matrice de permissions (chaque rôle × chaque
écran/action, propriétaire non révocable, journalisation systématique) et
Playwright des parcours KPI, fiche utilisateur, code promo, feature flag et audit.
Aucun de ces tests n'existe au lot 1.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-74 — Comptes Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-75 — Dashboard client](75-dashboard-client.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](77-abonnements-stripe-facturation-abby.md) ·
[ADR-0025 — Cognito eu-west-3 + MFA + groupes](../adr/0025-cognito-eu-west-3-mfa-groupes.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin (matrice de permissions)](../adr/0029-separation-dashboard-client-super-admin.md)


## Codes promo et feature flags (2026-12-18, ADR-0038)

- Codes promo globaux ou assignés à une seule personne, péremption
  optionnelle, annulation manuelle définitive, désactivation
  réversible. Toute action est répercutée dans Stripe avant le
  changement local ; l'état Stripe constaté est affiché.
- Feature flags activables, désactivables et supprimables
  (super admin + propriétaire). `classes_beta` et `partage_public`
  ont un effet réel ; les autres sont signalés sans effet branché.

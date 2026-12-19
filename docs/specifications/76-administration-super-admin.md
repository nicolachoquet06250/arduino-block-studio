---
id: "SPEC-76"
titre: "Administration super admin — pilotage de la plateforme"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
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

## Support & modération avancée (2026-12-19)

Demande Nicolas : « dans Support & modération, met moi des vrais
options de modération avancées au lieux de m'afficher juste les
comptes total contre les comptes suspendus ». L'écran ne montre plus
de compteur décoratif : il liste les comptes réels avec **recherche**
(nom, email, plan, état, rôle, insensible aux accents) et **filtre**
(tous / actifs / suspendus / administrateurs), le nombre de résultats
du filtre courant, et pour chaque compte une action réelle :

- **Suspendre** : motif obligatoire (journalisé), durée 1, 7, 30 ou
  90 jours ou sans date de fin, case de confirmation explicite nommant
  le compte et la durée avant envoi. Motif, date et échéance sont
  persistés sur le compte (`users.suspension_reason`,
  `suspended_at`, `suspended_until`, migration
  `0007_moderation-comptes`) et affichés tant que la suspension court.
  À l'échéance, la première requête du compte le réactive
  automatiquement et nettoie ces champs ; sans date de fin, seule une
  réactivation manuelle rouvre le compte. Un compte suspendu est
  refusé à la connexion et sur chaque requête, avec l'échéance dans
  le message quand il y en a une.
- **Réactiver** : motif obligatoire et confirmation explicite, champs
  de suspension nettoyés.
- **Historique des actions de modération** : entrées `user.suspend` /
  `user.reactivate` du journal d'audit (acteur, rôle, cible, motif,
  durée, date), filtrables par texte. C'est l'audit qui fait foi,
  pas un état recalculé.
- **Droits serveur** (capacité `suspend` : support, super admin,
  propriétaire ; TOTP obligatoire comme toute l'administration) : le
  propriétaire n'est jamais suspendable, l'auto-modération est
  refusée, modérer un administrateur est réservé au propriétaire,
  compte déjà suspendu / non suspendu / supprimé : refus 409 explicite,
  motif absent ou durée invalide : refus 400. L'onglet Utilisateurs
  renvoie vers cet écran (« Modérer… ») au lieu d'une suspension sans
  motif. Section plate, aucune carte imbriquée.

Validation : `UNIT-SAAS-MOD-01..02` (validation motif/durée,
échéance/expiration, recherche/filtres, refus selon droits),
`COMP-SAAS-MOD-01` (recherche, filtre, confirmation, historique),
`E2E-SAAS-38` (parcours propriétaire complet sur compte créé pour le
test, refus serveur 400/403), capture de l'écran vérifiée
visuellement, suites complètes et CI de la PR #112.

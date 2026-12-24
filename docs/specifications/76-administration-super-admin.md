---
id: "SPEC-76"
titre: "Administration super admin — pilotage de la plateforme"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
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
matrice de permissions par rôle. La [matrice effective](../../shared/saas/permissions.ts) et les [contrôles serveur](../../server/api/admin/%5B...path%5D.ts) définissent les droits.

## Objectifs

- Piloter la plateforme : indicateurs, utilisateurs, abonnements et paiements,
  plans et prix, codes promo, feature flags, support et modération.
- Réserver la désignation et la révocation des administrateurs au seul propriétaire.
- Journaliser toute action d'administration dans un journal d'audit consultable.

## Description

### Accès et navigation

L’administration exige un rôle et une MFA TOTP active. Le serveur vérifie les droits à chaque requête. Seul le propriétaire dispose du lien Administration dans son espace client. Les administrateurs désignés utilisent directement `/admin`. L’interface limite les appels et les rubriques au périmètre du rôle. Par exemple, Support accède aux comptes et à la modération, Finance aux abonnements et aux paiements. Super admin Readonly peut consulter toutes les rubriques et les éditeurs légaux. Toute écriture lui est refusée.

Les maquettes [claires](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=1-5) et [sombres](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=14-1876) partagent un bandeau d’accès restreint, la marque de l’application, le profil et le pied de page. La préférence enregistrée du compte s’applique après le chargement de la session. En mode Système, le thème suit celui de l’appareil.

Sur ordinateur, la recherche de l’en-tête cible les utilisateurs ou les projets. Jusqu’à 800 px, le menu dépliant donne accès à toutes les rubriques autorisées. La barre du bas présente les raccourcis vers la vue d’ensemble, les utilisateurs, les paiements et le support selon les droits du compte. Les liens directs `/admin?tab=…` et les boutons précédent et suivant du navigateur conservent la rubrique.

### Onze rubriques et une confirmation

| Vue | Onglet | Données et actions |
|---|---|---|
| Vue d’ensemble | `kpi` | Indicateurs courants, encaissements nets sur douze mois, répartition par plan, mouvements récents et alertes |
| Utilisateurs et clients | `users` | Filtre local, fiche compte, export CSV des résultats, ouverture de la modération ciblée |
| Abonnements et paiements | `subscriptions` | Abonnements, factures et avoirs, reprise Abby et accès à Stripe selon les droits |
| Plans et prix | `plans` | Choix des prix Stripe par période et enregistrement des limites de chaque plan |
| Codes promo | `promos` | Création, affectation, suivi, activation et annulation définitive |
| Feature flags | `flags` | Création, édition, activation globale ou par plan et suppression |
| Projets et contenu | `projects` | Métadonnées, propriétaire, date, visibilité et classe éventuelle |
| Support et modération | `support` | Filtrage des comptes et de l’historique, suspension et réactivation motivées |
| Super admins et rôles | `admins` | Accès, groupes Cognito, matrice des droits et gestion des rôles par le propriétaire |
| Journal d’audit | `audit` | Consultation, recherche et filtres par famille d’actions |
| Paramètres plateforme | `settings` | Durée effective de l’essai, désactivation avec zéro jour, environnement de facturation et accès aux réglages autorisés |
| Confirmation | Rubrique d’origine | Le dialogue affiche la cible et l’acteur avant attribution ou révocation d’un rôle, annulation définitive d’un code promo ou suppression d’un flag. Annuler ou Échap conserve la saisie et ne déclenche aucune requête d’écriture. |

Les trois éditeurs légaux restent accessibles aux rôles autorisés dans une section distincte.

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

- Sans TOTP, l’accès est refusé avec les instructions d’activation dans Sécurité ([SPEC-74](74-comptes-cognito-mfa.md)).
- Rôle insuffisant pour un écran (par exemple Support sur les prix) : refus côté
  serveur, pas seulement masquage du menu.
- Les actions sensibles demandent une confirmation précisant la cible. La suspension et la réactivation gardent leurs propres formulaires avec motif et confirmation.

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

Les montants, noms, dates et compteurs proviennent des API du projet. Les écrans de données affichent « Données d’exemple » avec le stockage de démonstration en mémoire. L’API fournit le revenu mensuel récurrent courant. Le graphique mensuel utilise les factures et avoirs disponibles. Les séries historiques de MRR et les taux de conversion et de résiliation ne sont pas fournis.

Les cadeaux d’abonnement, changements forcés de plan, remboursements internes et tickets de support montrés en exemple dans Figma n’ont pas de commande serveur dans cet espace. La durée d’essai reste le réglage de plateforme modifiable. L’émetteur des factures, la TVA, les inscriptions, les relances et la maintenance sont configurés hors de cet écran.

## Validation

Les tests de composants couvrent les rôles, la confirmation, le blocage pendant les actions et les formulaires. [E2E-SAAS-55](../exigences-tests/e2e-saas-55.md) parcourt les douze vues avec les deux thèmes, vérifie les filtres et le CSV, puis l’annulation sans écriture. [E2E-SAAS-40](../exigences-tests/e2e-saas-40.md) vérifie la lecture seule et les refus du serveur.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-74 — Comptes Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-75 — Dashboard client](75-dashboard-client.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](77-abonnements-stripe-facturation-abby.md) ·
[ADR-0025 — Cognito eu-west-3 + MFA + groupes](../adr/0025-cognito-eu-west-3-mfa-groupes.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin (matrice de permissions)](../adr/0029-separation-dashboard-client-super-admin.md)


## Codes promo et feature flags (2026-12-18, ADR-0038)

- Le compteur reprend `times_redeemed` du code Stripe à la fin de Checkout, dès l’essai, indépendamment du montant facturé. Un événement répété ou plus ancien ne peut ni augmenter artificiellement ni réduire ce compteur.
- La liste admin rattrape les utilisations antérieures, y compris les codes épuisés. En cas de panne Stripe, elle indique les compteurs non vérifiés et conserve les valeurs connues. La validation vérifie le quota auprès de Stripe avant d’accepter le code.
- La [création Stripe](https://docs.stripe.com/api/promotion_codes/create) associe le coupon via `promotion[type]=coupon` et `promotion[coupon]`. Le code, le client éventuel et les limites restent à la racine.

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

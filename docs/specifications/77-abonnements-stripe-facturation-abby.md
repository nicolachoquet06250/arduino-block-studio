---
id: "SPEC-77"
titre: "Abonnements Stripe Billing et facturation légale Abby"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-18"
---

# Abonnements Stripe Billing et facturation légale Abby

## Contexte

Les plans payants de [SPEC-73](73-saas-vue-ensemble-plans.md) (Maker 9 €/mois,
Classe & Pro 19 €/mois, annuel −20 %, essai de 14 jours envisagé) doivent être
encaissés et facturés légalement. Nicolas a décidé le 2026-12-16 : **Stripe Billing
encaisse, Abby facture**. Stripe est utilisé dès le départ en **mode test** ; les
factures légales sont émises via l'API REST Abby. La décision et le flux détaillé
sont dans [ADR-0027](../adr/0027-stripe-billing-facturation-abby.md). Implémenté au lot 3 (2026-12-17) : Checkout, portail, webhooks signés,
synchronisation base, facturation Abby idempotente avec file de reprise et
avoirs, doubles en mode dev local. Reste à brancher les vraies clés test
Stripe/Abby de Nicolas par variables d'environnement pour le test réel.

## Objectifs

- Souscription, changement de plan, annulation et moyens de paiement sans jamais
  manipuler de carte chez nous.
- Une facture légale Abby par paiement Stripe, envoyée au client et téléchargeable
  dans son dashboard, sans double émission en cas de rejeu de webhook.
- Un avoir Abby par remboursement Stripe.

## Description

L’enregistrement du profil écrit les coordonnées et une révision en attente dans la même opération locale. Le serveur envoie ensuite à Stripe le nom facturé (à défaut, le nom affiché), l’adresse e-mail du compte et les champs d’adresse renseignés dans `address` (line1, line2, postal_code, city, state, country). La migration 0012 conserve la saisie existante en première ligne. Le serveur impose FR comme pays et fr comme langue du client Stripe, de Checkout et du portail. Les clients liés sont remis en attente par la migration pour traitement à la connexion suivante.

À l’enregistrement, si la ville ou le code postal manque, le serveur interroge la Géoplateforme de l’IGN ou l’API Découpage administratif pour une commune seule. Une ambiguïté ou une panne laisse la saisie intacte. Le modèle Flash-Lite configuré côté serveur classe les positions des mots masqués, sans recevoir le nom du client, le numéro de rue, les noms propres ni le code postal. Le serveur reconstitue les fragments localement. Le quota gratuit dépend du projet Google.

Le serveur compare les valeurs de la réponse avant de confirmer l’enregistrement et ne demande l’effacement que des champs gérés par l’application. La TVA intracommunautaire utilise les Tax IDs de type `eu_vat`. Seuls les identifiants créés par l’application sont retirés lors d’un remplacement ou d’un effacement.

En cas d’échec, le tableau de bord signale la sauvegarde locale et la synchronisation en attente. Un nouvel enregistrement ou la connexion suivante relance le traitement. La migration 0011 marque les coordonnées existantes pour reprise. Les journaux d’erreur ne contiennent ni adresse ni numéro de TVA. Stripe conserve la version courante. Une restauration à une date antérieure nécessite des sauvegardes séparées de la base.

Quand Stripe est configuré, la création du profil local après vérification de l’identité déclenche la création d’un client Stripe, y compris pour le plan Découverte. Le serveur enregistre son identifiant dans `users.stripe_customer_id`. Cette opération ne crée aucun abonnement payant. Une connexion avec un identifiant déjà lié le réutilise.

Un échec de synchronisation laisse le compte accessible. À la prochaine connexion, le serveur réessaie si le lien manque. La création utilise la même clé d’idempotence par compte pour la connexion, le paiement, le portail et les promotions. Une écriture concurrente conserve le premier identifiant réel enregistré.

Le serveur conserve les paramètres initiaux dans `stripe_customer_draft` avant la première demande. En cas de perte de réponse, il réutilise ces paramètres avec la même clé, même si les coordonnées ont changé. L’enregistrement de l’identifiant Stripe efface ces données temporaires dans la même écriture. La synchronisation du profil applique ensuite les coordonnées à jour.

### Comportement

- **Souscription** : depuis le dashboard client
  ([SPEC-75](75-dashboard-client.md)), redirection vers **Stripe Checkout hébergé**
  pour le plan et la périodicité choisis (mensuel ou annuel) ; retour sur le
  dashboard avec l'état de l'abonnement relu côté serveur. Le Checkout ne
  sert qu'à la première souscription payante et au retour après annulation.
- **Changement de plan/période** (ADR-0036) : un abonnement payant en
  cours est **mis à jour sur place** (nouveau Price ID sélectionné en
  administration), effet immédiat dans les deux sens avec prorata
  Stripe — upgrade facturé tout de suite, downgrade crédité sur le solde
  Stripe — jamais de second abonnement, jamais de nouvel essai ;
  pendant l'essai, sa fin est inchangée et rien n'est prélevé. Même plan
  + même période refusé (409). Confirmation dashboard avec estimation
  du prorata quand elle est calculable honnêtement, sinon mention du
  prorata Stripe sans chiffre inventé.
- **Gestion** : **portail client Stripe hébergé** pour le moyen de paiement, le
  suivi et la résiliation. L’état affiché dans le dashboard vient de
  notre base, synchronisée par les **webhooks Stripe signés** (signature vérifiée
  côté serveur, événements non signés ou rejoués hors tolérance rejetés).
- **Retour à Découverte** — Depuis Mon abonnement, la carte gratuite et le bouton d’annulation ouvrent la même confirmation. Après vérification du titulaire, `POST /api/me/billing/cancel` programme `cancel_at_period_end=true` sur l’abonnement existant. Les droits restent acquis jusqu’à la date confirmée par Stripe, fin d’essai comprise. À échéance, les droits Découverte s’appliquent même si la notification tarde. Projets, factures et consommation de l’essai sont conservés. Une résiliation terminée peut aussi être synchronisée depuis l’identifiant Stripe du compte.
- **Retour de Checkout et reprise** — La destination Stripe de chaque environnement doit inclure `/api/stripe/webhook`. Au retour, `POST /api/me/billing/sync` vérifie la session Checkout terminée, le client, le compte, le prix et le statut courant directement chez Stripe. Dans Mon abonnement, la même route sans session recherche un abonnement actif ou en essai unique pour ce compte. En cas de doute, l’interface propose de réessayer sans payer. Cette opération récupère aussi la dernière facture soldée à 0 € si elle manque, sans créer de paiement.
- **Aucune carte chez nous** : ni saisie, ni stockage, ni transit de données de
  carte dans Nuxt ou MySQL.
- **Facturation Abby** : les factures Stripe sont **désactivées comme documents
  légaux** (elles restent la trace d'encaissement côté Stripe). À chaque événement
  `invoice.paid` :
  1. le client Abby est créé ou réutilisé sous forme d’organisation avec son numéro de TVA ou de contact individuel sans TVA (coordonnées du profil,
     [SPEC-75](75-dashboard-client.md)) ;
  2. une facture Abby **brouillon** est créée, avec ses lignes (libellé du plan,
     période, montant, code TVA selon le régime applicable) ;
  3. la facture est **finalisée**, puis **envoyée par email** au client ;
  4. seuls les encaissements positifs sont rapprochés de la facture Abby ;
  5. le dashboard sert exclusivement le PDF Abby via la route authentifiée du compte. Les anciennes URL de documents sont ignorées et les références aux factures Stripe restent internes.

Le PDF détaille le sous-total TTC, la remise intégrale ou partielle et le total TTC. La somme des réductions Stripe doit expliquer la différence entre le sous-total et le paiement. Un crédit de compte ne constitue pas un code promotionnel. Le serveur contrôle le total Abby avant finalisation.

Le portail client utilise une configuration dédiée à la carte et à la résiliation, sans historique de factures. La clé Stripe doit pouvoir lire et créer les configurations de portail. Désactiver également les envois automatiques de factures et liens de factures Stripe dans les paramètres de chaque environnement. Les emails Stripe sont indépendants du dashboard.
- **Idempotence** : la correspondance `stripe_invoice_id` → `abby_invoice_id` est
  stockée en base (table `invoices`, voir
  [ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)) ; un webhook rejoué pour une
  facture déjà traitée ne crée ni seconde facture Abby ni second envoi.
- **Remboursement** : un remboursement Stripe (depuis l'administration
  [SPEC-76](76-administration-super-admin.md) ou Stripe) déclenche la création d'un
  **avoir Abby** lié à la facture d'origine, lui aussi idempotent et visible dans
  le dashboard client.
- **Échecs de paiement** : l'abonnement passe en état impayé selon les relances
  Stripe ; le dashboard affiche l'état et le lien vers le portail pour régulariser ;
  la retombée Découverte suit [SPEC-73](73-saas-vue-ensemble-plans.md).

### Données et règles métier

- API Abby : `https://api.abby.fr`, authentification par clé Bearer créée dans
  Abby, Paramètres > Intégrations. Il n'existe **pas de clé de test séparée** :
  les essais se font avec une **entreprise Abby en mode test**. L'accès API dépend
  de l'offre Abby souscrite ; sans l'offre adéquate, l'API répond **402** — ce cas
  doit être détecté et remonté en administration, pas masqué.
- La clé Abby et les clés Stripe arrivent par variables d'environnement (noms en
  [SPEC-78](78-deploiement-alwaysdata.md)) ; aucune valeur dans le dépôt ou la doc.
- Stripe démarre en **mode test** : produits/prix de test correspondant aux plans
  des maquettes, cartes de test uniquement ; le passage en mode réel est une
  décision explicite ultérieure de Nicolas, avec re-création des produits/prix et
  du webhook en mode réel.
- Le code TVA de chaque ligne Abby dépend du régime de Nicolas (franchise, TVA
  collectée, autoliquidation B2B UE…) : à confirmer avant le lot facturation ; la
  spec ne fige aucun taux.
- Montants : la source de vérité du montant encaissé est la facture Stripe payée ;
  la facture Abby reprend ce montant et sa ventilation, jamais un montant recalculé
  côté client.

### Erreurs et cas limites

- Webhook reçu deux fois, ou dans le désordre : l'idempotence par
  `stripe_invoice_id` et la relecture de l'état Stripe côté serveur évitent les
  doublons et les retours en arrière d'état.
- Abby indisponible ou 402 au moment de `invoice.paid` : l'encaissement Stripe
  reste valide, la facture Abby est mise en file de reprise (état en base), une
  alerte est visible en administration, et le client voit « facture en cours
  d'émission » plutôt qu'une erreur de paiement.
- Contact Abby déjà existant avec des coordonnées différentes : réutilisation par
  identifiant stocké en base, mise à jour des coordonnées depuis le profil avant
  émission si elles ont changé.
- Remboursement partiel : avoir Abby du montant remboursé, pas nécessairement de
  la facture entière.

### Checkout au prix Stripe sélectionné (2026-12-18, ADR-0033)

Le Checkout Stripe facture le Price ID sélectionné par le propriétaire
en administration (`line_items: [{ price: <ID> }]`, prix actifs listés
depuis l'API Stripe en dropdowns) et `trial_period_days` issu des
réglages propriétaire. Le prix dynamique `price_data` d'ADR-0031 est
remplacé. Priorité base > Price IDs d'environnement (secours initial et
mapping webhook des anciens abonnements ; le mapping lit d'abord les IDs
en base). Sans ID sélectionné ni secours : Checkout refusé avec message
clair. Montants affichés (home, `/abonnements`, dashboard) = montants
des prix sélectionnés, persistés en base (derniers prix connus si
Stripe injoignable). Un abonnement existant conserve son prix jusqu'à un
changement d'offre ou une nouvelle souscription.

### Changement de plan sans double abonnement (2026-12-18, ADR-0036)

Décision Nicolas : effet immédiat dans les deux sens avec prorata.
Abonnement payant en cours (actif, essai, impayé) : mise à jour de
l'abonnement Stripe existant au prix sélectionné en administration
(`proration_behavior=always_invoice` hors essai, `none` pendant
l'essai, `trial_end` jamais touché), mensuel ↔ annuel par le même
mécanisme, annulation programmée levée. Webhook
`customer.subscription.updated` resynchronise plan/période/statut ;
factures de prorata positives ou nulles via le flux Abby idempotent, crédits négatifs imputés sur les prochaines échéances. Aperçu serveur
`POST /api/me/billing/plan-change/preview` pour l'estimation avant
confirmation. Aucune migration.

### Essai unique au Checkout (2026-12-18, ADR-0035)

`trial_period_days` n'est envoyé que si le compte n'a jamais consommé
d'essai de plan payant (`shared/saas/trial.ts`, colonnes
`users.trial_consumed_at`/`trial_plan_code`, migration 0004 avec
backfill). Le webhook marque la consommation dès qu'un abonnement
Stripe porte un essai (`trialing`/`trial_start`/`trial_end`), de
façon idempotente ; changement de plan, annulation anticipée et
retour après annulation ne redonnent pas d'essai. Un abonnement
payant sans essai ne consomme pas l'essai. Second Checkout du plan
déjà en cours refusé (409).

## Contraintes et limites

- Stripe encaisse, Abby facture : ne jamais présenter une facture Stripe comme le
  document légal, ni émettre une facture Abby sans paiement Stripe correspondant
  (hors avoirs).
- Aucun secret (clé Stripe, secret de webhook, clé Abby) dans le code, la doc ou
  les captures.
- Lot 3 : implémenté et testé en doubles dev ; flux réel Stripe/Abby à valider
  dès les clés test posées (procédure dans la doc des variables).

## Validation

Lot abonnements (ultérieur), en mode test Stripe et entreprise Abby de test :
tests Vitest de la vérification de signature webhook, de l'idempotence
`stripe_invoice_id` → `abby_invoice_id`, du 402 Abby et de la file de reprise ;
Playwright du parcours upgrade → Checkout de test → facture PDF dans le dashboard,
annulation via portail, remboursement → avoir. Aucun de ces tests n'existe au lot 1.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-75 — Dashboard client](75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](76-administration-super-admin.md) ·
[SPEC-78 — Déploiement Alwaysdata (noms de secrets)](78-deploiement-alwaysdata.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0027 — Stripe Billing + facturation Abby (flux webhook)](../adr/0027-stripe-billing-facturation-abby.md)

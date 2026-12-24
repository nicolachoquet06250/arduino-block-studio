---
id: "ADR-0027"
titre: "ADR-0027 — Stripe Billing encaisse, Abby émet les factures légales"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-16"
---

# ADR-0027 — Stripe Billing encaisse, Abby émet les factures légales

## Contexte

Les plans payants ([SPEC-73](../specifications/73-saas-vue-ensemble-plans.md))
doivent être encaissés par abonnement et facturés légalement en France. Nicolas a
décidé le 2026-12-16 : **Stripe Billing dès le départ, en mode test**, pour
l'encaissement ; **API REST Abby** pour les factures légales. Le comportement
détaillé est en [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) ;
rien n'est branché au lot 1.

## Objectifs

Ne jamais manipuler de carte, déléguer abonnements/relances/portail à Stripe, et
produire des factures légales françaises via l'outil de facturation de Nicolas
(Abby), sans double émission.

## Description

L’enregistrement du profil écrit les coordonnées et une révision en attente dans la même opération locale. Le serveur envoie ensuite à Stripe le nom facturé (à défaut, le nom affiché), l’adresse e-mail du compte et les champs d’adresse renseignés dans `address` (line1, line2, postal_code, city, state, country). La migration 0012 conserve la saisie existante en première ligne. Le serveur impose FR comme pays et fr comme langue du client Stripe, de Checkout et du portail. Les clients liés sont remis en attente par la migration pour traitement à la connexion suivante.

À l’enregistrement, si la ville ou le code postal manque, le serveur interroge la Géoplateforme de l’IGN ou l’API Découpage administratif pour une commune seule. Une ambiguïté ou une panne laisse la saisie intacte. Le modèle Flash-Lite configuré côté serveur classe les positions des mots masqués, sans recevoir le nom du client, le numéro de rue, les noms propres ni le code postal. Le serveur reconstitue les fragments localement. Le quota gratuit dépend du projet Google.

Le serveur compare les valeurs de la réponse avant de confirmer l’enregistrement et ne demande l’effacement que des champs gérés par l’application. La TVA intracommunautaire utilise les Tax IDs de type `eu_vat`. Seuls les identifiants créés par l’application sont retirés lors d’un remplacement ou d’un effacement.

En cas d’échec, le tableau de bord signale la sauvegarde locale et la synchronisation en attente. Un nouvel enregistrement ou la connexion suivante relance le traitement. La migration 0011 marque les coordonnées existantes pour reprise. Les journaux d’erreur ne contiennent ni adresse ni numéro de TVA. Stripe conserve la version courante. Une restauration à une date antérieure nécessite des sauvegardes séparées de la base.

Quand Stripe est configuré, la création du profil local après vérification de l’identité déclenche la création d’un client Stripe, y compris pour le plan Découverte. Le serveur enregistre son identifiant dans `users.stripe_customer_id`. Cette opération ne crée aucun abonnement payant. Une connexion avec un identifiant déjà lié le réutilise.

Un échec de synchronisation laisse le compte accessible. À la prochaine connexion, le serveur réessaie si le lien manque. La création utilise la même clé d’idempotence par compte pour la connexion, le paiement, le portail et les promotions. Une écriture concurrente conserve le premier identifiant réel enregistré.

Le serveur conserve les paramètres initiaux dans `stripe_customer_draft` avant la première demande. En cas de perte de réponse, il réutilise ces paramètres avec la même clé, même si les coordonnées ont changé. L’enregistrement de l’identifiant Stripe efface ces données temporaires dans la même écriture. La synchronisation du profil applique ensuite les coordonnées à jour.

### Décision constatée

- **Stripe Billing, mode test d'abord** : Checkout hébergé pour souscrire/upgrader,
  portail client hébergé pour moyen de paiement, changement de plan et annulation,
  **webhooks signés** vérifiés côté serveur pour synchroniser abonnements et
  paiements en MySQL. **Aucune carte chez nous.**
- **Stripe encaisse, Abby facture** : les factures Stripe sont **désactivées comme
  documents légaux** ; la facture légale est la facture Abby.
- **API REST Abby** : `https://api.abby.fr`, clé Bearer créée dans Abby,
  Paramètres > Intégrations. **Pas de clé de test séparée** : les essais utilisent
  une **entreprise Abby en mode test**. L'accès API dépend de l'offre Abby ;
  sinon l'API répond **402**, cas à détecter et remonter en administration.
- **Idempotence** : correspondance `stripe_invoice_id` → `abby_invoice_id` en base
  (table `invoices`, [ADR-0026](0026-mysql-alwaysdata-drizzle.md)) ; un webhook
  rejoué reprend une émission interrompue, y compris au statut `en_attente`.
  Un verrou MySQL par facture sur une connexion dédiée protège la relecture et
  l’émission entre processus. Sa fermeture libère le verrou. En cas de conflit,
  le serveur répond 503 à Stripe pour permettre un nouvel essai. Une facture
  déjà émise reste inchangée.
- **Remboursement Stripe → avoir Abby** lié à la facture d'origine.

### Clients professionnels (migration 0014)

Un numéro de TVA renseigné impose une [organisation Abby](https://docs.abby.fr/reference-de-lapi/organisations.md). L’identifiant Abby reste dans `abby_contact_id`. La colonne `abby_vat_hash` conserve l’empreinte du numéro normalisé pour vérifier que l’organisation correspond encore au profil. Une valeur nulle désigne un particulier. Lors d’un changement de numéro, la prochaine facture utilise une nouvelle organisation.

### Factures soldées à zéro (migration 0013)

La facture conserve le prix TTC de référence, la nature de la remise et le libellé de l’abonnement indépendamment des changements de plan ultérieurs. Lors d’un essai gratuit initial, le tarif souscrit vient des métadonnées Stripe. Une remise promotionnelle intégrale se fonde sur le sous-total et les réductions effectivement appliquées. Un solde nul ne suffit pas à prouver une promotion.

La [facturation Abby](https://docs.abby.fr/guides/facturer-un-client) utilise le contact ou l’organisation et les routes de facturation v2. Le brouillon est conservé pour la reprise. La [remise globale](https://docs.abby.fr/reference-de-lapi/documents-de-facturation) de 100 % est exprimée en centièmes de pourcentage (10000). L’entreprise Abby doit prendre en charge les prix TTC et le code TVA doit être configuré. Le total est contrôlé avant finalisation. Sans encaissement, aucun rapprochement ni date de paiement. Le PDF vient d’Abby.

### Flux Stripe → Abby

```mermaid
sequenceDiagram
    participant Client
    participant Nuxt as Serveur Nuxt
    participant Stripe
    participant Abby
    participant DB as MySQL (Drizzle)

    Client->>Nuxt: Upgrade depuis le dashboard
    Nuxt->>Stripe: Créer une session Checkout hébergée
    Stripe-->>Client: Page de paiement hébergée (aucune carte chez nous)
    Client->>Stripe: Paie (carte de test en mode test)
    Stripe-->>Nuxt: Webhook signé invoice.paid
    Nuxt->>Nuxt: Vérifier la signature du webhook
    Nuxt->>DB: Chercher stripe_invoice_id (idempotence)
    alt Facture déjà traitée
        DB-->>Nuxt: abby_invoice_id existant
        Nuxt-->>Stripe: 200, rien à réémettre
    else Première réception
        Nuxt->>Abby: Créer ou réutiliser le contact ou l’organisation
        Abby-->>Nuxt: abby_contact_id
        Nuxt->>Abby: Créer la facture brouillon et ses lignes (code TVA selon régime)
        Nuxt->>Abby: Finaliser la facture
        Abby-->>Nuxt: abby_invoice_id et PDF
        Nuxt->>Abby: Envoyer la facture par email au client
        Nuxt->>Abby: Rapprocher le paiement Stripe de la facture
        Nuxt->>DB: Enregistrer stripe_invoice_id vers abby_invoice_id, statut, PDF
        Nuxt-->>Stripe: 200
    end
    Client->>Nuxt: Ouvre Factures dans le dashboard
    Nuxt-->>Client: PDF de la facture Abby
    Note over Stripe,Abby: Remboursement Stripe → avoir Abby lié à la facture, même idempotence
```

### Conséquences

- Deux systèmes à synchroniser, mais chacun dans son rôle : Stripe pour
  l'encaissement et le cycle d'abonnement, Abby pour le document légal, la
  numérotation et la comptabilité de Nicolas.
- Le passage Stripe test → réel et Abby test → réel sont des bascules explicites
  ultérieures (produits/prix, webhook et clé à re-créer côté réel), jamais un
  simple changement de variable fait en silence.
- Si Abby est indisponible ou répond 402 après un `invoice.paid`, l'encaissement
  reste valide et l'émission est reprise en file (état en base, alerte admin,
  « facture en cours d'émission » côté client) ; voir
  [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md).
- Les clés Stripe, le secret de webhook et la clé Abby vivent en secrets GitHub
  Actions, générées par le pipeline dans `.env` chargé au démarrage
  (runtime, jamais un `.env` manuel déposé sur le serveur) (noms en
  [SPEC-78](../specifications/78-deploiement-alwaysdata.md)), jamais dans le dépôt.

### Autres options

- Factures Stripe comme documents légaux : écarté par Nicolas — la facturation
  légale passe par Abby, son outil comptable ; Stripe reste l'encaisseur.
- Facturation maison (PDF générés par Nuxt) : écarté — numérotation, mentions
  légales, avoirs et archivage à porter seuls, alors qu'Abby les fournit par API.
- Encaissement par un autre prestataire : écarté — Stripe Billing couvre Checkout,
  portail, relances et webhooks signés dès le mode test.

## Contraintes et limites

Décision adoptée le 2026-12-16, implémentation en lot ultérieur : aucun produit
Stripe, aucun webhook, aucun appel Abby n'existent au lot 1. Le code TVA des lignes
Abby dépend du régime de Nicolas, à confirmer avant le lot facturation ; aucun taux
n'est figé ici.

## Validation

Lot abonnements, en mode test Stripe et entreprise Abby de test : signature de
webhook, idempotence sur rejeu, 402 Abby, file de reprise, remboursement → avoir,
PDF visible dans le dashboard — tests Vitest et Playwright. Aucune validation de ce
type au lot 1.

## Références

[SPEC-77 — Abonnements Stripe et facturation Abby](../specifications/77-abonnements-stripe-facturation-abby.md) ·
[SPEC-73 — Vue d'ensemble SaaS et plans](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-75 — Dashboard client](../specifications/75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](../specifications/76-administration-super-admin.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0028 — Déploiement Alwaysdata](0028-deploiement-alwaysdata-output-racine.md)

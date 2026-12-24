---
id: "SPEC-80"
titre: "Pages légales brouillon et parcours de vente vérifié de bout en bout"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-17"
---

# Pages légales brouillon et parcours de vente vérifié de bout en bout

## Contexte

Phase « rendre le SaaS vendable de bout en bout » (2026-12-17). Le paiement
Stripe test et la facturation Abby existent (SPEC-77) mais aucune page légale
n'était publiée et le parcours complet n'avait jamais été vérifié d'un bout à
l'autre. Les textes livrés sont des **brouillons à relire** : aucune donnée
d'identité n'est inventée.

## Objectifs

- Mentions légales, CGV/CGU et politique de confidentialité accessibles depuis
  le footer, placeholders explicites pour SIRET, adresse, TVA, contact,
  médiateur.
- Rétractation contenu numérique traitée explicitement (art. L221-28 du Code
  de la consommation) avec case d'acceptation obligatoire avant Checkout.
- Parcours inscription → choix du plan → Checkout → retour → plan synchronisé
  → facture vérifié en dev avec doubles, procédure test réel documentée.

## Description

### Comportement

- Pages `/mentions-legales`, `/cgv`, `/confidentialite` (composant
  `LegalPage`, bandeau « Brouillon à relire »), liens dans le footer unique
  `AppFooter` (home, abonnements, éditeur) et navigation croisée entre pages.
- Dashboard « Mon abonnement » : case obligatoire « J'accepte les CGV… et je
  renonce expressément à mon droit de rétractation… » ; les boutons
  « Passer à … » restent désactivés tant qu'elle n'est pas cochée (garde aussi
  dans `subscribe()`).
- Parcours vérifié en doubles dev (E2E-SAAS-20) : page Abonnements → essai
  Maker → inscription plan présélectionné → confirmation email → connexion
  atterrissant sur Mon abonnement → case CGV → Checkout simulé → page
  « Paiement confirmé » → plan Maker synchronisé → facture d’essai à 0,00 € (9,00 € remisés à 100 %) avec PDF →
  éditeur cloud connecté. E2E-SAAS-09 couvre la variante depuis le dashboard.

### Procédure de test réel (carte 4242) pour Nicolas

À faire une fois, sur le site déployé, avec les clés Stripe **test** déjà en
variables d'environnement et un compte client de test (pas le compte
propriétaire, qui ne paie jamais) :

1. Créer un compte avec une adresse email de test, confirmer le code Cognito.
2. Dashboard → Mon abonnement → cocher la case CGV/rétractation → « Passer à Maker ».
3. Sur Stripe Checkout (mode test), payer avec la carte `4242 4242 4242 4242`,
   une date future, un CVC quelconque à 3 chiffres, un nom quelconque.
4. Vérifier le retour sur « Paiement confirmé », puis le dashboard : plan Maker.
5. Onglet Factures : facture du montant Maker avec PDF Abby téléchargeable
   (nécessite la clé Abby et le code TVA — **non tranchés** ; sans eux la
   facture reste « en cours d'émission » et la file de reprise la retentera).
6. Éditeur : indicateur cloud « Enregistré », créer un projet, vérifier sa
   présence cloud après rechargement et depuis un autre navigateur.
7. Portail Stripe (« Gérer mon abonnement ») : annuler, vérifier le retour au
   plan gratuit à l'échéance et l'avoir en cas de remboursement test.
8. Ne passer les clés Stripe en mode live qu'après relecture des pages
   légales, complétion des placeholders et validation des prix définitifs.

### Erreurs et cas limites

- Webhook non signé rejeté (E2E-SAAS-10) ; double dev strictement local,
  jamais de faux paiement silencieux en production (SPEC-77).
- Propriétaire : aucun bouton paiement, aucune case CGV (plan interne).

## Contraintes et limites

Textes non relus juridiquement ; placeholders à compléter (SIRET, adresse,
TVA, contact, médiateur, durées de conservation, sous-traitants exacts) ;
prix définitifs, limite Découverte 5 vs 3, essai avec/sans carte, modèle
Classe et clé Abby/TVA **non tranchés** — aucune vente réelle avant ces
décisions et la relecture.

## Validation

E2E-SAAS-19 (pages légales, placeholders, liens footer, L221-28),
E2E-SAAS-20 (parcours complet en doubles), E2E-SAAS-09 (case CGV bloquante).

## Références

[SPEC-77](77-abonnements-stripe-facturation-abby.md) ·
[SPEC-79](79-editeur-cloud-synchronisation.md) ·
`app/components/saas/LegalPage.vue` · `app/pages/cgv.vue` ·
`app/pages/mentions-legales.vue` · `app/pages/confidentialite.vue`

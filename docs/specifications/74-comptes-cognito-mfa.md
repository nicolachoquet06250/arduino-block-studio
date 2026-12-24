---
id: "SPEC-74"
titre: "Comptes utilisateurs — Cognito eu-west-3, interface maison et MFA TOTP"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
---

# Comptes utilisateurs — Cognito eu-west-3, interface maison et MFA TOTP

## Contexte

Le SaaS proposé en [SPEC-73](73-saas-vue-ensemble-plans.md) exige des comptes pour
les services payants (cloud, historique, partage, classes), alors que l'application
actuelle n'a ni backend ni compte. Nicolas a décidé le 2026-12-16 d'utiliser Amazon
Cognito en région eu-west-3 (Paris), avec une interface maison dans le thème du
produit. Cette spec décrit le comportement cible ; **implémenté au lot 2** : écrans maison, routes serveur, TOTP et groupes, pilotés par variables d'environnement (pool créé par Nicolas, base MySQL à créer). La décision est justifiée dans
[ADR-0025](../adr/0025-cognito-eu-west-3-mfa-groupes.md).

## Objectifs

- Inscription et connexion email + mot de passe, confirmation de l'adresse email.
- Les pages `/connexion` et `/inscription` partagent le logo public lié à l’accueil, le choix du thème et le formulaire. Dès 960 px, une illustration de la carte Uno accompagne le formulaire. Le champ de nom est facultatif. Les consignes du mot de passe sont associées au champ.
- Redirection post-connexion (2026-12-17) : une page protégée ouverte déconnecté redirige vers `/connexion?redirect=<destination encodée>` ; le paramètre `redirect`, chemin interne validé anti open-redirect, est propagé à travers inscription, confirmation, mot de passe oublié et TOTP, puis utilisé après connexion. Destination invalide ou absente : repli dashboard ou présélection de plan.
- Connexion ou inscription visitée alors que déjà connecté
  (2026-12-19, [SPEC-89](89-navigation-dashboard-pages-onglets-connexion-connecte.md)) :
  destination `?redirect=` interne d'abord, présélection de plan
  ensuite, retour à la page interne précédente si l'utilisateur
  naviguait dans le site, sinon home si le site vient d'être ouvert
  sur la page de connexion.
- MFA TOTP optionnel pour les clients, obligatoire pour les super admins.
- Rôles portés par les groupes Cognito, droits toujours vérifiés côté serveur Nuxt.
- Cognito ne stocke que l'identité ; les données applicatives restent en MySQL
  ([ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)).

## Description

Une tentative de connexion refusée ou en attente de MFA invalide les cookies du compte précédent. Un renouvellement ne peut conserver la session que pour la même identité vérifiée.

### Comportement

- **Inscription** : email + mot de passe via un écran maison (thème du produit,
  visuels exacts, sélecteur de thème cohérent avec la home). Cognito envoie un code
  de confirmation ; le compte n'est utilisable qu'après confirmation de l'email.
- **Connexion** : email + mot de passe sur l'écran maison ; si le MFA TOTP est
  activé sur le compte, un second écran demande le code à 6 chiffres de
  l'application d'authentification.
- **Pas de page hébergée AWS** : ni inscription, ni connexion, ni réinitialisation ne
  passent par l'interface hébergée de Cognito ; tout est rendu par Nuxt et appelle
  Cognito depuis le serveur (ou via le SDK avec les paramètres du user pool).
- **Mot de passe oublié** : demande de code par email, puis définition d'un nouveau
  mot de passe, toujours dans l'interface maison.
- **MFA TOTP** :
  - clients : activation volontaire depuis la sécurité du dashboard client
    ([SPEC-75](75-dashboard-client.md)), avec QR code d'enrôlement et confirmation
    par un premier code ;
  - super admins : activation **obligatoire** ; un compte désigné super admin qui
    n'a pas encore enrôlé son TOTP ne peut pas accéder à l'administration
    ([SPEC-76](76-administration-super-admin.md)) tant que l'enrôlement n'est pas
    terminé.
- **Groupes et rôles** : les groupes Cognito portent les rôles (client par défaut,
  et côté administration Super admin / Support / Finance, voir
  [ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md)). Le serveur
  Nuxt vérifie le jeton et les groupes à chaque requête protégée ; le navigateur ne
  décide jamais des droits.
- **Sessions** : le dashboard client liste les sessions actives et permet de les
  révoquer ; la suppression du compte (dashboard client) supprime l'identité
  Cognito et les données applicatives associées selon les règles de rétention à
  préciser dans le lot comptes.

### Données et règles métier

- Cognito stocke uniquement l'identité : email, mot de passe (haché côté AWS),
  état de confirmation, secret TOTP, groupes. Aucun projet, abonnement ou facture
  n'y est stocké.
- Le lien entre l'identité et les données applicatives est le `cognito_sub`
  (identifiant stable du user pool), clé de la table `users` en MySQL ; le modèle
  complet est dans [ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md).
- Le profil applicatif (nom affiché, préférences, plan) vit en MySQL et est créé
  **à la volée à la première connexion authentifiée et vérifiée côté serveur**
  (2026-12-18, `provisionVerifiedSession` dans `server/utils/session.ts` :
  jetons frais revérifiés par `verifyIdentity` — signature JWKS, issuer,
  audience, `token_use=id`, email vérifié — avant toute création et avant la
  pose des cookies ; l'inscription seule ne crée jamais de profil). Email et
  nom viennent de l'identité vérifiée (claims JWT, repli attributs `GetUser`),
  plan **Découverte** par défaut, propriétaire reconnu par email
  (`NUXT_SAAS_OWNER_EMAIL` normalisé) avec ligne `super_admins` proprietaire et
  plan interne Classe & Pro. Création **idempotente, connexions simultanées
  comprises** (`ensureUserWithStatus` dans `server/utils/store.ts` : section
  critique synchrone en magasin mémoire dev ; transaction MySQL + verrou de
  ligne + retry sur doublon/verrou, contraintes uniques `cognito_sub`/`email`
  en filet) : un `cognito_sub` correspond à au plus un profil et un seul
  abonnement initial. Chaque création est journalisée en log serveur structuré
  (`saas.user.provisioned`, identifiant applicatif et plan uniquement, jamais
  email/sub/jeton). Un email déjà lié à une autre identité Cognito est un
  conflit journalisé (`saas.user.provision_conflict`), jamais un doublon ni un
  rattachement silencieux. Le nom affiché éditable au dashboard n'est jamais
  écrasé à la connexion (complété seulement s'il est vide).
- Politique de mot de passe : celle du user pool Cognito (longueur minimale et
  classes de caractères à fixer à la création du pool, lot ultérieur) ; l'écran
  maison affiche les règles avant soumission et les erreurs renvoyées par Cognito
  sont traduites en français, sans révéler si un email est déjà inscrit au-delà de
  ce que Cognito impose.

### Erreurs et cas limites

- Email non confirmé : la connexion est refusée avec un renvoi possible du code de
  confirmation.
- Code TOTP faux ou expiré : nouvel essai borné par les limites Cognito, message
  explicite, aucune session ouverte.
- Perte de l'application d'authentification : procédure de récupération à définir
  dans le lot comptes (pour un super admin, réinitialisation par le propriétaire
  uniquement, journalisée dans l'audit ; voir [SPEC-76](76-administration-super-admin.md)).
- Cognito indisponible : les écrans de compte affichent une indisponibilité
  temporaire ; home et éditeur gratuit restent accessibles
  ([SPEC-73](73-saas-vue-ensemble-plans.md)).
- **Erreurs Cognito journalisées** (2026-12-18, constat staging : inscription
  rejetée `InvalidParameterException` sans aucun log, message AWS jeté) :
  toute erreur d'appel Cognito (`cognitoCall` dans `server/utils/cognito.ts`)
  produit un log serveur structuré JSON une ligne `cognito.error` avec
  opération, statut HTTP, code AWS et message AWS **sanitisé et tronqué**
  (300 caractères : emails, mots de passe, secrets, `SecretHash`, jetons et
  codes redactés ; aucun corps de requête journalisé). Les pannes réseau et
  les échecs de vérification JWT sont journalisés de même. Le message
  utilisateur est affiné en français uniquement sur motifs AWS connus et sûrs
  (email invalide, politique de mot de passe détaillée, code incorrect…) ;
  le texte AWS brut n'est jamais renvoyé au client. Le mapping distingue
  l'opération et le message AWS sanitisé : les erreurs de configuration du
  pool/client (flux d'authentification non activé — incident staging
  2026-12-18 : `USER_PASSWORD_AUTH flow not enabled for this client` sur
  `InitiateAuth`, affiché à tort comme un mot de passe invalide parce que le
  message contient « password » —, client inconnu, secret hash refusé,
  inscription interdite, MFA non activé) sont testées avant tout motif mot de
  passe et produisent un message honnête de configuration mal réglée pour
  l'environnement, sans détail sensible ; la politique mot de passe n'est
  renvoyée que pour `InvalidPasswordException` ou un message AWS parlant
  réellement de la politique sur une opération qui définit le mot de passe
  (inscription, réinitialisation, changement), jamais à la connexion.

## Contraintes et limites

- Région eu-west-3 (Paris) uniquement pour le user pool.
- Aucun secret Cognito dans le dépôt : les identifiants du pool et du client
  applicatif arriveront par variables d'environnement (noms listés en
  [SPEC-78](78-deploiement-alwaysdata.md)), jamais en dur dans le code ou la doc.
- Les connexions sociales (Google, etc.) ne sont pas dans le périmètre décidé ;
  email + mot de passe seulement, sauf décision ultérieure de Nicolas.
- Lot 1 : cette spec est proposée, aucun user pool n'existe encore.

## Validation

Parcours inscription → confirmation → connexion, MFA et rôles couverts par les
suites SaaS existantes. Lot auth 2026-12-18 : UNIT-SAAS-AUTH-01..09
(`tests/unit/saasAuthProvisioning.test.ts` : création à la volée Découverte,
concurrence sans doublon, propriétaire par email, aucune création sans
identité vérifiée, logs Cognito sanitisés sans fuite, panne réseau, affinage
des messages, flux non activé/configuration contre politique mot de passe,
connexion flux désactivé et inscription mot de passe faible via fetch
factice), COMP-SAAS-AUTH-01 (`tests/components/saasConnexion.test.ts`)
et E2E-SAAS-32 (`tests/e2e/saasSmoke.spec.ts` : cinq connexions simultanées,
une seule création, reconnexion même profil, propriétaire MFA reconnu).
Limite honnête : la concurrence MySQL réelle (transaction/verrou/retry) n'est
pas exercée par un MySQL de test dans la CI ; elle repose sur les contraintes
uniques du schéma et le retry, la concurrence du magasin mémoire dev est
testée en unitaire et en e2e.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-75 — Dashboard client](75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](76-administration-super-admin.md) ·
[SPEC-78 — Déploiement Alwaysdata (noms de secrets)](78-deploiement-alwaysdata.md) ·
[ADR-0025 — Cognito eu-west-3 + MFA + groupes](../adr/0025-cognito-eu-west-3-mfa-groupes.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin](../adr/0029-separation-dashboard-client-super-admin.md)

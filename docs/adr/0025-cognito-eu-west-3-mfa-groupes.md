---
id: "ADR-0025"
titre: "ADR-0025 — Comptes Amazon Cognito eu-west-3, MFA TOTP et groupes"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-16"
---

# ADR-0025 — Comptes Amazon Cognito eu-west-3, MFA TOTP et groupes

## Contexte

Le SaaS ([SPEC-73](../specifications/73-saas-vue-ensemble-plans.md)) a besoin de
comptes avec confirmation email, MFA et rôles, sans que nous stockions de mots de
passe. Nicolas a décidé le 2026-12-16 : Amazon Cognito en région **eu-west-3
(Paris)**, interface maison dans le thème du produit. Le comportement cible est
décrit en [SPEC-74](../specifications/74-comptes-cognito-mfa.md) ; aucun user pool
n'existe encore au lot 1.

## Objectifs

Confier l'identité (mots de passe, confirmation, TOTP, groupes) à un service
spécialisé hébergé en France, tout en gardant une expérience entièrement dans le
thème du produit et des droits vérifiés côté serveur.

## Description

### Décision constatée

- **Amazon Cognito, user pool en eu-west-3 (Paris)** : inscription et connexion
  email + mot de passe, confirmation de l'adresse email par code, réinitialisation
  du mot de passe par code email.
- **Interface maison** dans le thème du produit pour tous les écrans de compte ;
  **pas la page hébergée AWS**.
- **MFA TOTP** : optionnel pour les clients (activation volontaire depuis le
  dashboard), **obligatoire pour les super admins** (pas d'accès à
  l'administration sans TOTP enrôlé).
- **Groupes Cognito pour les rôles** : client par défaut ; côté administration
  Super admin / Support / Finance (matrice dans
  [ADR-0029](0029-separation-dashboard-client-super-admin.md)). Le serveur Nuxt
  vérifie jeton et groupes à chaque requête protégée.
- **Cognito ne stocke que l'identité.** Profil, projets, abonnements et factures
  vivent en MySQL ([ADR-0026](0026-mysql-alwaysdata-drizzle.md)), liés par le
  `cognito_sub`.

### Conséquences

- Aucun mot de passe ni secret TOTP à stocker ou à sécuriser chez nous ; la
  politique de mot de passe et les limites anti-abus sont celles du user pool.
- Dépendance à AWS pour la connexion : si Cognito est indisponible, les écrans de
  compte sont dégradés, mais home et éditeur gratuit restent utilisables.
- Les identifiants du pool et du client applicatif arrivent par variables
  d'environnement (noms en [SPEC-78](../specifications/78-deploiement-alwaysdata.md)) ;
  aucun secret dans le dépôt.
- La suppression d'un compte doit supprimer à la fois l'identité Cognito et les
  données MySQL associées, selon les règles de rétention du lot comptes.

### Autres options

- Authentification maison en MySQL (mots de passe hachés par nous) : écarté —
  surface de sécurité (hachage, réinitialisation, MFA, anti-abus) à porter seuls.
- Page hébergée Cognito : écarté par Nicolas — rupture visuelle avec le produit,
  alors que les maquettes montrent des écrans dans le thème.
- Fournisseur d'identité hors UE : écarté — eu-west-3 (Paris) garde les données
  d'identité en France.

## Contraintes et limites

Décision adoptée le 2026-12-16, implémentation en lot ultérieur : ni user pool, ni
écrans, ni routes serveur n'existent au lot 1. Connexions sociales hors périmètre
décidé. La procédure de récupération en cas de perte du TOTP reste à définir dans
le lot comptes (super admin : réinitialisation par le propriétaire, journalisée).

## Validation

Lot comptes : tests Vitest des routes protégées (jeton, groupes, MFA requis) et
Playwright inscription → confirmation → connexion, enrôlement TOTP, blocage super
admin sans TOTP. Aucune validation de ce type au lot 1, qui est documentaire et
squelette Nuxt 4.

## Références

[SPEC-74 — Comptes Cognito et MFA](../specifications/74-comptes-cognito-mfa.md) ·
[SPEC-75 — Dashboard client](../specifications/75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](../specifications/76-administration-super-admin.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle](0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0029 — Séparation dashboard client / super admin](0029-separation-dashboard-client-super-admin.md)

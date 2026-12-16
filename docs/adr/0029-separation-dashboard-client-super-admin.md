---
id: "ADR-0029"
titre: "ADR-0029 — Séparation stricte dashboard client et administration super admin"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-16"
---

# ADR-0029 — Séparation stricte dashboard client et administration super admin

## Contexte

Les maquettes SaaS validées par Nicolas le 2026-12-16 montrent deux espaces
connectés très différents : le dashboard de chaque client et l'administration de la
plateforme. Nicolas a insisté pour qu'ils soient **clairement séparés** : un client
ne doit jamais voir un écran d'administration, et l'administration n'est pas un
dashboard client enrichi. Comportements décrits en
[SPEC-75](../specifications/75-dashboard-client.md) et
[SPEC-76](../specifications/76-administration-super-admin.md) ; rien n'est implémenté
au lot 1.

## Objectifs

Fixer la frontière entre les deux espaces, les rôles d'administration et la matrice
de permissions qui servira de référence aux tests des lots ultérieurs.

## Description

### Décision constatée

- **Dashboard client** : chaque inscrit, **ses propres données uniquement** — vue
  d'ensemble, projets, profil, abonnement/upgrade, factures, sécurité (2FA,
  sessions, export, suppression), préférences, et Ma classe pour le plan
  Classe & Pro ([SPEC-75](../specifications/75-dashboard-client.md)).
- **Administration super admin** : Nicolas, **propriétaire non révocable**, plus les
  personnes qu'il désigne. Rôles : **Super admin**, **Support**, **Finance**. Seul
  le propriétaire désigne et révoque les administrateurs. Écrans : KPI plateforme,
  utilisateurs, abonnements/paiements, plans & prix, codes promo, feature flags,
  support/modération, journal d'audit
  ([SPEC-76](../specifications/76-administration-super-admin.md)).
- **La home ne lie jamais vers le super admin**, pas plus que le dashboard client.
- Droits vérifiés **côté serveur Nuxt** à chaque requête (groupes Cognito,
  [ADR-0025](0025-cognito-eu-west-3-mfa-groupes.md)) ; MFA TOTP obligatoire pour
  tout compte d'administration, optionnel pour les clients.
- **Toute action d'administration est journalisée** dans `audit_log`
  ([ADR-0026](0026-mysql-alwaysdata-drizzle.md)).

### Matrice de permissions par rôle (cible, lots ultérieurs)

« Oui » = autorisé côté serveur ; « Non » = refusé côté serveur, pas seulement
masqué. Le client désigne tout inscrit sans rôle d'administration, dans son
dashboard uniquement.

| Capacité | Client | Support | Finance | Super admin | Propriétaire |
|---|---|---|---|---|---|
| Ses projets, profil, préférences | Oui | Oui (les siens) | Oui (les siens) | Oui (les siens) | Oui (les siens) |
| Son abonnement, ses factures PDF | Oui | Oui (les siens) | Oui (les siens) | Oui (les siens) | Oui (les siens) |
| Sa sécurité (2FA, sessions, export, suppression) | Oui | Oui (la sienne) | Oui (la sienne) | Oui (la sienne) | Oui (la sienne) |
| Ma classe (plan Classe & Pro) | Oui si plan | Oui si plan | Oui si plan | Oui si plan | Oui si plan |
| KPI plateforme | Non | Non | Oui (lecture) | Oui | Oui |
| Liste et fiches utilisateurs | Non | Oui | Non | Oui | Oui |
| Support / modération | Non | Oui | Non | Oui | Oui |
| Suspension / réactivation d'un compte | Non | Oui | Non | Oui | Oui |
| Abonnements et paiements (tous clients) | Non | Non | Oui | Oui | Oui |
| Remboursement (→ avoir Abby) | Non | Non | Oui | Oui | Oui |
| Plans & prix | Non | Non | Oui | Oui | Oui |
| Codes promo | Non | Non | Oui | Oui | Oui |
| Feature flags | Non | Non | Non | Oui | Oui |
| Journal d'audit (lecture) | Non | Non | Oui | Oui | Oui |
| Désigner / révoquer un administrateur | Non | Non | Non | Non | Oui |
| Révoquer ou rétrograder le propriétaire | Non | Non | Non | Non | Non |
| Réinitialiser le MFA d'un administrateur | Non | Non | Non | Non | Oui |

### Conséquences

- Routes, écrans et contrôles serveur séparés pour les deux espaces ; un défaut
  d'affichage ne peut pas à lui seul exposer l'administration, le serveur refuse.
- La matrice ci-dessus est le contrat des tests de permissions des lots ultérieurs ;
  tout nouvel écran d'administration y ajoute sa ligne dans le même lot.
- Un administrateur reste un client pour ses propres données : il utilise le
  dashboard client comme tout inscrit, et l'administration pour la plateforme.
- Le propriétaire étant non révocable, la perte de son compte est le risque majeur :
  MFA obligatoire et procédure de récupération à définir au lot comptes
  ([SPEC-74](../specifications/74-comptes-cognito-mfa.md)).

### Autres options

- Un seul espace avec menus conditionnels selon le rôle : écarté par Nicolas —
  confusion entre « mes données » et « la plateforme », et risque d'exposition par
  simple défaut d'affichage.
- Administration dans un outil tiers séparé : écarté — KPI, plans, codes promo,
  feature flags et audit doivent vivre avec les données MySQL du SaaS.
- Rôles d'administration sans distinction Support/Finance : écarté — les personnes
  désignées n'ont pas toutes à voir les finances ni la modération.

## Contraintes et limites

Décision adoptée le 2026-12-16, implémentation en lots ultérieurs : ni dashboard,
ni administration, ni groupes Cognito n'existent au lot 1. La matrice peut être
affinée par Nicolas avant le lot administration ; toute modification met à jour
cette ADR et SPEC-76 ensemble.

## Validation

Lots ultérieurs : tests Vitest de chaque case de la matrice (autorisé/refusé côté
serveur), propriétaire non révocable, journalisation de toute action
d'administration, absence de lien vers l'administration depuis home et dashboard
(Playwright). Aucune de ces validations au lot 1.

## Références

[SPEC-75 — Dashboard client](../specifications/75-dashboard-client.md) ·
[SPEC-76 — Administration super admin](../specifications/76-administration-super-admin.md) ·
[SPEC-73 — Vue d'ensemble SaaS et plans](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-74 — Comptes Cognito et MFA](../specifications/74-comptes-cognito-mfa.md) ·
[ADR-0025 — Cognito eu-west-3 + MFA + groupes](0025-cognito-eu-west-3-mfa-groupes.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle (modèle de données)](0026-mysql-alwaysdata-drizzle.md)

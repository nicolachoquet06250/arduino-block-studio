---
id: "SPEC-88"
titre: "Loader plein écran pendant les actions d'administration"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Loader plein écran pendant les actions d'administration

## Contexte

Demande Nicolas du 2026-12-19 : « Lorsque j'effectue une action comme
ajouter un role a un utilisateur, affiche un loader sur toute la
page ». Avant cette évolution, les actions d'administration
(`app/pages/admin.vue`, fonction centrale `act()`) n'affichaient aucun
retour pendant l'appel serveur — la désignation/révocation de rôle
synchronise en plus le groupe Cognito du même nom (SPEC-86), ce qui
peut prendre plusieurs secondes — et rien n'empêchait un double clic
ni un changement d'onglet pendant l'opération.

## Objectifs

- Overlay sur toute la page pendant chaque action d'administration
  qui prend du temps, à commencer par ajouter/retirer un rôle.
- Spinner dans le thème produit, libellé de l'action en cours.
- Interactions bloquées pendant l'opération, disparition en succès
  comme en erreur, accessibilité `aria-busy`.

## Description

### Composant

`app/components/saas/AdminActionLoader.vue` : overlay `position: fixed;
inset: 0` (fond nuit bleuté translucide + flou léger, thème du shell
SaaS), spinner anneau teal/menthe (`#00979d` / `#5eead4`, ralenti en
`prefers-reduced-motion`), libellé de l'action et mention « Merci de
patienter, ne fermez pas cette page. ». Annoncé en `role="status"`
(`aria-live="polite"`), repérable par `data-admin-loader`. Aucune
carte, a fortiori aucune carte imbriquée.

### Branchement

Pour la désignation ou révocation d’un rôle, l’annulation définitive d’un code promotionnel et la suppression d’un flag, [AdminConfirmation.vue](../../app/components/saas/AdminConfirmation.vue) précède le chargement. Seule la validation déclenche l’écriture et le blocage. Échap ou Annuler laisse le formulaire disponible.

- `app/pages/admin.vue` : `act(fn, message, libellé)` pose
  `pendingLabel` avant l'appel et le retire en `finally` (succès,
  erreur et rechargement `load()` inclus). Garde anti-double-action :
  un second appel pendant le loader est ignoré. La zone
  d'administration porte `aria-busy` et `inert` pendant l'action.
- `app/components/saas/LegalPageEditorPanel.vue` : même overlay pour
  brouillon, publication, restauration, téléversement et suppression
  d'image (`aria-busy` + `inert` sur la section d'éditeur).

### Actions couvertes et libellés

| Action | Libellé affiché |
|---|---|
| Désigner un administrateur | Ajout du rôle en cours… |
| Révoquer un administrateur | Retrait du rôle en cours… |
| Relancer l'émission Abby | Relance de l'émission Abby en cours… |
| Enregistrer un plan / prix Stripe | Enregistrement du plan … en cours… |
| Code promo créer / basculer / annuler | Création / Mise à jour / Annulation du code promo en cours… |
| Feature flag enregistrer / basculer / supprimer | Enregistrement / Mise à jour / Suppression du feature flag en cours… |
| Suspendre / réactiver un compte | Suspension / Réactivation du compte en cours… |
| Enregistrer les jours d'essai | Enregistrement des jours d'essai en cours… |
| Page légale brouillon / publier / restaurer | Enregistrement du brouillon / Publication / Restauration … en cours… |
| Image légale téléverser / supprimer | Téléversement / Suppression de l'image en cours… |

Les confirmations (`window.confirm`) restent avant le loader :
annuler une confirmation n'affiche rien.

## Contraintes et limites

- Le loader couvre les actions d'écriture de l'administration ; le
  chargement initial de la page et les lectures (recherche, filtres,
  consultation d'une version légale) n'en affichent pas.
- `inert` suppose un navigateur moderne (Chrome/Edge/Firefox/Safari
  récents) ; l'overlay bloque de toute façon le pointeur et la garde
  `act()` bloque toute seconde action.
- Aucun délai minimal d'affichage : une action quasi instantanée peut
  ne montrer le loader qu'un instant (pas de clignotement artificiel
  ajouté).

## Validation

- Composants : `tests/components/saasAdminLoader.test.ts`
  (COMP-SAAS-LOADER-01 à 03, action lente par promesse différée :
  overlay + libellé + `aria-busy`, disparition succès/erreur, double
  soumission bloquée).
- E2E : E2E-SAAS-48 (`tests/e2e/saasSmoke.spec.ts`, désignation
  retardée de 6 s par interception réseau : overlay plein viewport,
  capture jointe au rapport Playwright, clic d'onglet sans effet,
  disparition et note de synchronisation).

## Références

[`SPEC-86`](86-synchronisation-roles-groupes-cognito.md) ·
[`app/pages/admin.vue`](../../app/pages/admin.vue) ·
[`app/components/saas/AdminActionLoader.vue`](../../app/components/saas/AdminActionLoader.vue) ·
[Index des exigences](../exigences-tests/README.md)

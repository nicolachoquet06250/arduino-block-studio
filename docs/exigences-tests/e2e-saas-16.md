---
id: "E2E-SAAS-16"
titre: "Exigence de test — vignette display name et déconnexion en icône"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — vignette display name et déconnexion en icône

## Contexte

Demande de Nicolas le 2026-12-17 : dans toutes les pages en mode connecté où l'adresse email et le bouton déconnecté sont visibles, les compacter en une vignette affichant le display name, avec le bouton déconnexion en SVG seul collé à droite ; le clic sur la vignette redirige vers Mon profil. L'en-tête concerné est celui du shell partagé `SaasShell` (dashboard client et administration super admin) ; l'éditeur et la home connectée n'affichent ni email ni bouton déconnexion.

## Objectifs

Valider automatiquement en navigateur réel : la vignette affiche le display name sans l'email, le bouton déconnexion est une icône SVG seule avec `aria-label`, le clic sur la vignette ouvre Mon profil, et le clic sur l'icône déconnecte sans naviguer vers le profil.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-16: vignette display name vers le profil, déconnexion en icône`
- Résultat attendu : display name visible, email absent de l'en-tête, icône seule, profil au clic vignette, déconnexion au clic icône.

## Contraintes et limites

Le display name vient de la session (`/api/auth/session`), avec repli « Mon profil » s'il est absent ou vide. L'icône garde une zone cliquable suffisante et un focus visible.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-75`](../specifications/75-dashboard-client.md) · [`SPEC-76`](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)

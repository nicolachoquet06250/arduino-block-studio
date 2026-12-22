---
id: "E2E-SAAS-16"
titre: "Exigence de test — vignette display name et déconnexion en icône"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — vignette display name et déconnexion en icône

## Contexte

L’en-tête du tableau de bord utilise une vignette de profil. Sur ordinateur, les initiales accompagnent le nom complet et le courriel. Sur téléphone, les initiales restent visibles et les technologies d’assistance annoncent le nom complet.

## Objectifs

Vérifier que le lien de profil et la déconnexion sont accessibles séparément sur les deux formats.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-16: vignette display name vers le profil, déconnexion en icône`
- Le lien de profil affiche les initiales et son nom accessible correspond au nom complet. Il mène à `/dashboard/profil`. Le courriel figure dans l’en-tête et le bouton de déconnexion utilise une icône SVG seule avec un nom accessible.

## Contraintes et limites

Le display name vient de la session (`/api/auth/session`), avec repli « Mon profil » s'il est absent ou vide. L'icône garde une zone cliquable suffisante et un focus visible.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-75`](../specifications/75-dashboard-client.md) · [`SPEC-76`](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)

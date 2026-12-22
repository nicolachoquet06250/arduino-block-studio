---
id: "E2E-SAAS-14"
titre: "Exigence de test — dashboard et admin sans carte racine"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — dashboard et admin sans carte racine

## Contexte

Correction demandée par Nicolas le 2026-12-17 : « me fait pas une carte a la racine dans laquelle tu met le contenu ... met le contenu direct a la racine de la page ». Le shell des espaces connectés enfermait header et contenu dans une carte englobante (largeur réduite, bordure, radius, marges) ; le contenu doit vivre directement à la racine de la page. Le même shell sert le dashboard client et l'administration super admin, les deux sont donc corrigés ; les pages publiques d'authentification conservent leur carte centrée.

## Objectifs

Valider automatiquement en navigateur réel, sur le dashboard et sur l'admin : header et main pleine largeur collés aux bords de la page, aucun radius, aucune marge externe, aucune bordure du main (seul le filet bas du header subsiste).

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-14: dashboard et admin sans carte racine, contenu à la racine de la page`
- Résultat attendu : géométrie header/main égale à la largeur du viewport, styles calculés sans carte racine sur les deux routes.

Avec un système sombre, vérifier les couleurs des deux espaces en mode clair et en mode système. À 390 px de largeur, le lien Documentation reste visible et cliquable en bas du pied de page.

## Contraintes et limites

Les cartes internes de la maquette (sidebar, cartes de KPI, listes) conservent fond, bordure et radius ; seule la carte englobante racine est retirée.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-75`](../specifications/75-dashboard-client.md) · [`SPEC-76`](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)

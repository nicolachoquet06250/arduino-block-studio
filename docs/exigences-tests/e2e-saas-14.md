---
id: "E2E-SAAS-14"
titre: "Exigence de test — dashboard et admin sans carte racine"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — dashboard et admin sans carte racine

## Contexte

Correction demandée par Nicolas le 2026-12-17 : « me fait pas une carte a la racine dans laquelle tu met le contenu ... met le contenu direct a la racine de la page ». Le shell des espaces connectés enfermait header et contenu dans une carte englobante (largeur réduite, bordure, radius, marges) ; le contenu doit vivre directement à la racine de la page. Le même shell sert le dashboard client et l'administration super admin, les deux sont donc corrigés ; les pages publiques d'authentification conservent leur carte centrée.

## Objectifs

Vérifier dans le navigateur que l’en-tête occupe toute la largeur et que le contenu remplit l’espace disponible après la navigation, sans marge externe, bordure ni arrondi englobant.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-14: dashboard et admin sans carte racine, contenu à la racine de la page`
- Dans le dashboard, la navigation occupe 264 px à 1 440 px et 215 px sur tablette. Le contenu utilise la largeur restante. Jusqu’à 800 px, la barre de navigation passe en bas et le contenu occupe toute la largeur.
- L’administration conserve son contenu pleine largeur. Seuls son en-tête et celui du dashboard mobile portent un filet inférieur de 1 px.

## Contraintes et limites

Les mesures portent sur les fenêtres de test jusqu’à 1 440 px et excluent les panneaux internes.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-75`](../specifications/75-dashboard-client.md) · [`SPEC-76`](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)

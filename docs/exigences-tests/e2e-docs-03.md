---
id: "E2E-DOCS-03"
titre: "Exigence de test — readers can search the whole tree and return home via the brand"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — readers can search the whole tree and return home via the brand

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : readers can search the whole tree and return home via the brand.

## Description

Après un clic sur la marque de la documentation, vérifier la navigation vers la racine avant de contrôler la visibilité du titre de l’accueil.

Le contrôle vérifie les dimensions du sommaire sur téléphone, les résultats locaux lors d’une requête de plusieurs mots et la conservation des deux onglets.

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-03: readers can search the whole tree and return home via the brand`
- Résultat attendu : sur chaque profil responsive, le bandeau de documentation montre « Arduino Block Doc » avec le pictogramme officiel et rend le mot « Doc » réellement visible, y compris sur mobile ; la recherche fonctionne, le header déconnecté montre Se connecter sans vignette ni boutons Documentation / Éditeur, et le titre / logo ramène à la home (SPEC-90). 

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

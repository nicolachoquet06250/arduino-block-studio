---
id: "E2E-DOCS-01"
titre: "Exigence de test — direct /docs/* URLs render Markdown, tables and internal navigation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — direct /docs/* URLs render Markdown, tables and internal navigation

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Vérifier la navigation de l’accueil vers les pages Markdown et le respect du thème public sur chaque écran.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-01: direct /docs/* URLs render Markdown, tables and internal navigation`
- Résultat attendu : Le sommaire et l’accueil se placent côte à côte sur ordinateur et se superposent verticalement sur mobile, avec un espacement de 24 px. Le lien Documentation ouvre l’index Markdown complet. La navigation interne et les métadonnées sociales fonctionnent.

### Thème de la documentation

1. Ouvrir `/docs/` avec un système clair, puis passer le système en sombre sans recharger. Vérifier les couleurs calculées du fond, du sommaire, du contenu, du titre, de l’introduction, du champ de recherche, de l’onglet sélectionné et du pied de page public selon [SPEC-54](../specifications/54-portail-documentation-web.md).
2. Enregistrer `light` dans `localStorage` sous la clé `arduino-block-studio.landing-theme` puis recharger. Malgré le système sombre, le fond redevient `#f6f8fb`, la surface de lecture blanche et le titre `#0f172a`.
3. Passer le système en clair, enregistrer `dark` et recharger. Retrouver la palette sombre, puis vérifier qu’elle s’applique aussi au titre et à la surface de la page Markdown ouverte depuis l’index.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e -- tests/e2e/docs.spec.ts --grep E2E-DOCS-01` sur les profils ordinateur, tablette et mobile.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)

---
id: "ADR-0011"
titre: "ADR-0011 — Publier les builds Vite validés sur gh-pages"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-10-14"
---

# ADR-0011 — Publier les builds Vite validés sur gh-pages

## Contexte

L'application est une SPA statique Vue 3/Vite et son code source reste sur `main`. GitHub Pages peut consommer des fichiers déjà compilés depuis une branche dédiée. Un échec des tests ou du build ne doit jamais actualiser les fichiers destinés au site.

## Objectifs

Conserver une branche de sortie indépendante, publier uniquement le build vérifié et préparer une activation ultérieure de GitHub Pages sans mêler `dist/` au code source.

## Description

### Décision constatée

Le workflow [coverage.yml](../../.github/workflows/coverage.yml) garde le job de vérification `coverage`, qui exécute contrôles des agents, TypeScript, Vitest avec V8 et build. Sur un push vers `main`, il archive `dist/` dans `site-dist` **après la réussite du build**. Le job `publish-build` dépend de `coverage` et se limite aux pushes sur `main`.

Le job de publication récupère `site-dist`, vérifie `index.html`, ajoute `.nojekyll`, puis pousse exclusivement les fichiers compilés à la racine de `gh-pages` avec `peaceiris/actions-gh-pages@v4` (`force_orphan: true`). Seul le job de publication détient `permissions: contents: write`. Le `base` Vite est fixé à `/arduino-block-studio/` pour les URL des ressources.

### Conséquences

- La branche `main` reste la source unique ; `gh-pages` contient le résultat compilé.
- Une PR, un échec de test ou un échec de build ne déclenche aucun push du site.
- La branche `gh-pages` peut être créée automatiquement par le premier workflow concluant.
- La publication de fichiers **ne suffit pas** à activer GitHub Pages : sélectionner ensuite `gh-pages` / `/(root)` dans les paramètres Pages. La sélection de la branche ne garantit cependant pas les déploiements automatiques ultérieurs : GitHub indique que les commits créés avec `GITHUB_TOKEN` ne déclenchent pas les builds Pages. Un workflow de déploiement explicite utilisant `actions/deploy-pages` devra être ajouté à cette étape future, ou un autre jeton habilité à déclencher la publication.

### Autres options

Publication directe de `dist/` dans `main` : écartée pour ne pas versionner les artefacts avec le code. Déploiement immédiat par `actions/deploy-pages` : non retenu car le besoin consiste ici à préparer une branche utilisable plus tard comme source Pages.

## Contraintes et limites

Cette décision suppose que les réglages du dépôt autorisent `GITHUB_TOKEN` à écrire sur `gh-pages` et qu'aucune protection de branche n'interdit le push. Le chemin de base doit être mis à jour en cas de renommage du dépôt ou de passage à un domaine personnalisé. Le build est une application statique (pas de serveur SSR). Les résultats CI doivent être vérifiés sur le commit effectif.

## Validation

Sur un push `main` validé, vérifier dans GitHub Actions : `coverage` réussi, `publish-build` réussi, branche `gh-pages` créée et présence de `index.html` et `assets/` à sa racine. Sur pull request, vérifier que la publication n'est pas exécutée. Confirmer le bon préfixe des URLs d'assets dans `index.html`.

## Références

[Workflow](../../.github/workflows/coverage.yml) · [Configuration Vite](../../vite.config.ts) · [Exploitation](../technique/exploitation.md) · [README](../../README.md)

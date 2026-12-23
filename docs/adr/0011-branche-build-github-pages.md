---
id: "ADR-0011"
titre: "ADR-0011 — Publier les builds Vite validés sur gh-pages"
type: "adr"
statut: "remplacé"
mise_a_jour: "2026-12-23"
---

# ADR-0011 — Publier les builds Vite validés sur gh-pages

## Contexte

**Décision historique remplacée pour le SaaS.** L’application Vue/Vite était distribuée sous forme de fichiers statiques. La migration vers [Nuxt 4](0024-nuxt4-full-stack-saas.md) a introduit un serveur Node. Le SaaS suit désormais [ADR-0028](0028-deploiement-alwaysdata-output-racine.md) et [ADR-0034](0034-deploiement-staging-tag-production-sans-tag.md).

## Objectifs

Conserver une branche de sortie indépendante, publier uniquement le build vérifié et préparer une activation ultérieure de GitHub Pages sans mêler `dist/` au code source.

## Description

### Fonctionnement de la distribution statique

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

GitHub Pages ne peut exécuter ni le rendu serveur Nuxt ni les routes Nitro. La présence d’un workflow statique ne prouve pas qu’une version SaaS est déployée.

## Validation

Pour le SaaS, vérifier le build `.output/` et le résultat du workflow de l’environnement visé, puis contrôler la réponse de `/api/health`.

## Références

[Ancien workflow statique](../../.github/workflows/coverage.yml) · [Configuration Nuxt](../../nuxt.config.ts) · [Staging](../../.github/workflows/deploy-staging.yml) · [Production](../../.github/workflows/deploy-production.yml)

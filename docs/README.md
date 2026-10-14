# Documentation — ArduinoBlock Studio

Ce répertoire rassemble les références visuelles du projet et les conventions de développement.

## Architecture

- `src/components/` : composants Vue 3 (Composition API).
- `src/composables/` : comportements réutilisables de l'interface.
- `src/stores/` : état applicatif Pinia (setup stores).
- `src/services/` : génération du code Arduino C++ et logique métier.
- `src/styles/` : styles globaux et CSS Modules partagés.
- Tests : Vitest, jsdom et @vue/test-utils.

## Références visuelles

La dernière archive livrée dans la conversation contient trois captures dans `docs/` :

- `reference-visuelle-html-original.png` — rendu du HTML source ;
- `rendu-vue-couleurs-corrigees.png` — rendu des composants Vue avec les couleurs d'origine ;
- `rendu-cssmodules.png` — rendu après migration vers CSS Modules.

**À noter :** ces trois fichiers PNG doivent encore être transférés ici. Ils ont été exclus par erreur du commit initial. Le présent fichier rétablit le répertoire `docs/` mais ne remplace pas les captures elles-mêmes.

## Vérifications locales

```bash
npm install
npm run typecheck
npm test
npm run build
```

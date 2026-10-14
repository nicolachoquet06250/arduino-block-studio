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

Les trois captures PNG originales de l'archive sont conservées dans ce répertoire :

- [Référence visuelle du HTML original](./reference-visuelle-html-original.png)
- [Rendu Vue avec les couleurs corrigées](./rendu-vue-couleurs-corrigees.png)
- [Rendu après migration vers CSS Modules](./rendu-cssmodules.png)

## Vérifications locales

```bash
npm install
npm run typecheck
npm test
npm run build
```

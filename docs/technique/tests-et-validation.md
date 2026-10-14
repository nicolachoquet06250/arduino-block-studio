---
id: TECH-TESTS_ET_VALIDATION
titre: "Tests et stratégie de validation"
type: technique
statut: implémenté
mise_a_jour: 2026-10-14
---

# Tests et stratégie de validation

## Contexte

Le dépôt inclut une configuration Vitest avec environnement jsdom.

## Objectifs

Lister la couverture déclarée sans confondre tests écrits et tests réellement exécutés.

## Description

### Configuration

`vite.config.ts` utilise `@vitejs/plugin-vue`, l’alias `@`, `environment: 'jsdom'`, `globals: true`, `setupFiles: ['./tests/setup.ts']`, `clearMocks: true` et `coverage: { provider: 'v8', include: ['src/{stores,services,composables}/**/*.ts'] }`.

### Suites disponibles

| Suite | Objet |
|---|---|
| `workspace.test.ts` | Ajout, modification, imbrication, déplacement, suppression |
| `arduinoCode.test.ts` | Sketch minimal, Blink, Servo, Matrice, `{A0}`, échappement |
| `simulator.test.ts` | LED, matrice, console, reset |
| `components.test.ts` | Mount Vue, palette, catégories, matrice, dialogue, couleurs |
| `cssModules.test.ts` | Encapsulation et présence des règles de style, gaps, absence de Tailwind |

### Commandes

```bash
npm install
npm run typecheck
npm test
npm run test:coverage
npm run build
```

`npm run build` exécute `vue-tsc --noEmit && vite build`. `test:coverage` utilise `@vitest/coverage-v8`.

## Contraintes et limites

Aucun rapport CI présent dans le dépôt ne démontre ici un build ou un test réussi. `coverage.include` exclut notamment les SFC du rapport V8. Les tests CSS statiques ne remplacent pas une comparaison de captures en navigateur.

## Validation

Sur une machine équipée des dépendances, conserver les journaux de ces commandes et vérifier les résultats avant de déclarer le logiciel validé.

## Références

[Vite/Vitest](../../vite.config.ts) · [Package](../../package.json) · [Tests](../../tests/)

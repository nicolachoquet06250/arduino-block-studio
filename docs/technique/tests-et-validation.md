---
id: TECH-TESTS_ET_VALIDATION
titre: "Tests et stratégie de validation"
type: technique
statut: implémenté
mise_a_jour: 2026-12-21
---

# Tests et stratégie de validation

## Contexte

Le dépôt inclut une configuration Vitest avec environnement jsdom.

## Objectifs

Lister la couverture déclarée sans confondre tests écrits et tests réellement exécutés.

## Description

### Configuration

`vite.config.ts` utilise `@vitejs/plugin-vue`, l’alias `@`, `environment: 'jsdom'`, `globals: true`, `setupFiles: ['./tests/components/setup.ts']`, `clearMocks: true` et `coverage` activée à la demande (`--coverage`), avec `provider: 'v8'`, `all: true`, `include: ['app/**/*.{ts,vue}']`, exclusions ciblées et rapports au format terminal, HTML, LCOV et JSON résumé.

### Programmation USB et tests matériels

Les échanges série du bootloader Uno (STK500v1 / Optiboot) sont validés en mémoire par `tests/unit/unoSerial.test.ts` : contrôle préalable de l'image HEX, signature ATmega328P, écriture de pages, lecture comparative, synchronisation et déconnexion. `tests/unit/usbUploader.test.ts` et `tests/components/usbUploader.test.ts` vérifient les autorisations et le comportement de l'interface. `tests/e2e/usbUpload.spec.ts` compile un vrai Blink dans Chromium et simule le port Web Serial sans jamais reprogrammer de matériel en CI.

Ces tests **ne prouvent pas** une connexion USB physique : une validation manuelle sur Arduino Uno R3 et les clones ciblés est requise avant toute promesse de compatibilité matérielle totale.

### Trois niveaux de vérification

- **Unitaires** : `tests/unit/`, avec `npm run test:unit` (stores Pinia et génération Arduino).
- **Composants** : `tests/components/`, avec `npm run test:components` (Vue Test Utils et assertions CSS Modules).
- **E2E** : `tests/e2e/`, avec `npm run test:e2e` (Playwright desktop, tablette et mobile).

Vitest ne collecte que les deux premiers répertoires. Les suites unitaires et de composants peuvent être exécutées et couvertes séparément, mais `npm test` et `npm run test:coverage` restent les commandes Vitest agrégées. Playwright utilise `testDir: './tests/e2e'`. Le contrôle `npm run test:requirements:check` vérifie les liens des 280 exigences vers leurs cas et fichiers respectifs.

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
npm run test:unit
npm run test:components
npm test
npm run test:coverage
npm run test:coverage:watch # optionnel, durant le développement
npm run build
npm run test:e2e
npm run test:requirements:check
```

`npm run build` exécute `vue-tsc --noEmit && vite build`. `test:coverage` invoque `vitest run --coverage` et le fournisseur `@vitest/coverage-v8`. `test:coverage:watch` relance les tests et la mesure de couverture en continu. Les rapports sont générés sous `coverage/` : `index.html` (HTML), `lcov.info` (LCOV), `coverage-summary.json` (JSON) ; `text` s'affiche dans le terminal. Le dossier est ignoré par Git.

### Compilation Arduino WebAssembly

`app/services/firmwareCompiler.ts` et `app/stores/compiler.ts` sont couverts par des tests Vitest isolant le backend. `tests/e2e/compiler.spec.ts` réalise en complément une véritable compilation d'un sketch Blink dans Chromium, vérifie le téléchargement HEX, simule l'absence des assets et contrôle le bouton responsive. `npm run build` prépare automatiquement les ressources du moteur externe via `npm run prepare:compiler` et la CI refuse le build si les modules WASM et le manifeste ne sont pas copiés. Cette validation ne certifie pas le fonctionnement de bibliothèques non incluses par le backend.

### Contrôle CI avant publication

Le job `coverage` exécute le typecheck, les tests unitaires et de composants, puis les tests avec V8 et le build Vite. Après le build, il archive `dist/` dans l'artefact `site-dist`, aussi sur les pull requests afin de permettre l'exécution Playwright. Le job Playwright exécute `npm run test:e2e -- --reporter=html` avec `PLAYWRIGHT_HTML_OPEN=never`. L'artefact **`playwright-html-report`** publie `playwright-report/` même en cas d'échec (`if: always()`, conservation 14 jours), et **`playwright-test-results`** conserve séparément les traces et fichiers de test sous `test-results/` lorsqu'ils existent. Le rapport s'ouvre en téléchargeant l'artefact depuis la page GitHub Actions et en ouvrant son `index.html`.

Le job `publish-build`, qui dépend explicitement du précédent (`needs: coverage`), ne peut publier sur `gh-pages` qu'après ce succès. Les pull requests n'ont pas de permission de publication.

## Contraintes et limites
### E2E Playwright et exigences

`playwright.config.ts` configure trois profils Chromium : desktop (1440 × 900), tablette iPad simulée et smartphone Pixel simulé. Les scénarios de `tests/e2e/` exercent l’interface et les gestes tactiles natifs, y compris les tiroirs. Commandes : `npm run test:e2e` et `npm run test:requirements:check`. Le [registre des exigences](../exigences-tests/README.md) décrit chaque test individuellement avec son fichier source associé.

Le job CI `e2e` télécharge le build du job `coverage` et lance Playwright sur Chromium. Le job `publish-build` dépend de **coverage et e2e** ; tout échec bloque le push sur `gh-pages`. Les échecs Playwright conservent captures et traces dans un artefact.



Les validations CI doivent être consultées par commit : les exécutions précédentes ne garantissent pas la réussite d'une nouvelle version. Les rapports V8 et Playwright sont publiés sous forme d'artefacts GitHub Actions. Les fichiers TypeScript et Vue SFC de `app/` entrent dans le périmètre, y compris ceux non exercés (`all: true`). Les fichiers de démarrage, déclarations de types et définitions de types sont exclus. La première mesure CI validée avant fixation des seuils indiquait 98,17 % des instructions, 84,18 % des branches, 82,05 % des fonctions et 98,17 % des lignes. Les quatre seuils globaux Vitest V8 sont maintenant fixés à **80 %** pour empêcher une régression sous le niveau vert. Les métriques seront recalculées à chaque CI. Les tests CSS statiques ne remplacent pas une comparaison de captures en navigateur.

### Incident CI Playwright du 2026-12-21 (staging)

- Run « Déployer staging » #26 (commit `f08ed54`) : le job « Playwright smoke » a échoué avant tout test, à l’étape `npx playwright install --with-deps chromium`. `apt-get update` a reçu `403 Forbidden` sur `packages.microsoft.com/ubuntu/26.04/prod` (`resolute/InRelease`), dépôt tiers préinstallé sur le runner `ubuntu-26.04` ; exit 100, build et tests sautés, migrations et déploiement sautés.
- Même commit, même image runner, quelques minutes plus tôt : le job « Playwright smoke SaaS » du run SaaS Nuxt 4 #97 était vert. Le dépôt Microsoft répondait de nouveau HTTP 200 à 17 h 40 (Europe/Paris). Cause : incident externe transitoire du dépôt apt Microsoft, pas un défaut du code ni des tests ; aucun correctif applicatif requis.
- Validations locales rejouées dans le codespace avant ce commit : `npm run typecheck` vert, `npm run build` vert, smoke Playwright CI (4 specs, `desktop-chromium`) : 68 tests verts.
- Durcissement possible, à appliquer dans `.github/workflows/*` par qui a la permission workflows (hors périmètre de ce commit) : réessayer l’étape d’installation Playwright en cas d’échec apt transitoire, ou épingler l’image runner.

## Validation

Sur une machine capable d’accéder à npm, lancer `npm install` puis `npm run test:coverage` ; vérifier que `coverage/index.html`, `coverage/lcov.info` et `coverage/coverage-summary.json` existent. Inspecter les pourcentages de lignes, instructions, fonctions et branches, puis définir des seuils adaptés à une baseline mesurée. Ne pas annoncer de pourcentage sans résultat réel.

## Références

[Vite/Vitest](../../vite.config.ts) · [Package](../../package.json) · [Tests](../../tests/)

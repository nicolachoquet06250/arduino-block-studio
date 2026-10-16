---
id: "ADR-0019"
titre: "ADR-0019 — Distribution du compilateur AVR WebAssembly"
type: adr
statut: adopté
mise_a_jour: 2026-10-16
---

# ADR-0019 — Distribution du compilateur AVR WebAssembly

## Contexte

Le `dist` fourni n'inclut pas de compilateur AVR natif ou WASM : il dépend du package npm `@horang-corp/avr-gcc-wasm` et d'assets lourds qui ne sont pas visibles par l'outil de bundling.

## Objectifs

Conserver le compilateur local à l'application, éviter une compilation serveur et assurer un fonctionnement sur GitHub Pages avec un sous-chemin `/arduino-block-studio/`.

## Description

### Décision constatée

Installer la façade comme package local `cpp-compiler` à l'aide de `file:vendor/cpp-compiler`. Copier au début du développement et des builds les ressources externes depuis le package installé vers `public/arduino-toolchain`. Résoudre l'URL des ressources à l'exécution avec `import.meta.env.BASE_URL`, et conserver l'import du compilateur différé au clic.

### Conséquences

Les ressources sont incluses dans le build Vite et publiées dans `gh-pages`. Le moteur reste chargé dans un Worker déclenché par la dépendance. Le CI vérifie la présence des artefacts WASM et du manifeste. Les fichiers externes sont exclus du suivi Git pour éviter de grossir le dépôt.

### Autres options

Ne pas simuler de compilation ou renvoyer un fichier `.hex` fictif. Un serveur `arduino-cli` aurait permis d'autres cartes mais contredirait ici l'objectif de compilation côté navigateur.

## Contraintes et limites

Le package amont comporte des composants GPL dont les obligations de distribution doivent être vérifiées. Un build réussi de l'application ne prouve pas la prise en charge de toutes les bibliothèques Arduino ; le smoke test E2E de Blink fournit une vérification réelle de bout en bout.

## Validation

Inspecter `dist/arduino-toolchain/tools/cc1plus.wasm` et `dist/arduino-toolchain/assets/manifest.json`, lancer les tests E2E réels, puis vérifier la CI et la publication GitHub Pages.

## Références

[SPEC-48](../specifications/48-compilation-arduino-wasm.md) · [Compilateur local](../../vendor/cpp-compiler/package.json) · [Script de copie](../../scripts/copy-compiler-assets.mjs)

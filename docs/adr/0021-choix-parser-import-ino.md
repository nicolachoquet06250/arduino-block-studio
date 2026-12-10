---
id: ADR-0021
titre: "ADR-0021 — Parser récursif-descent dédié pour l'import `.ino`"
type: adr
statut: adopté
mise_a_jour: 2026-12-10
---

# ADR-0021 — Parser récursif-descent dédié pour l'import `.ino`

## Contexte

L'import `.ino` ([SPEC-66](../specifications/66-import-ino.md)) doit analyser du C++ Arduino pour reconstruire des blocs. Deux approches étaient envisageables : réutiliser un parseur C++ généraliste exposé en WebAssembly (`web-tree-sitter` + grammaire C++), ou écrire un parser récursif-descent dédié au sous-ensemble Arduino supporté. Le dépôt ne contient aucune dépendance `tree-sitter` : `package.json` ne liste ni `web-tree-sitter` ni grammaire, et aucune recherche dans `src/`, `scripts/` et `vendor/` n'en trouve trace.

## Objectifs

Choisir le parser de l'import `.ino` en pesant le poids embarqué, la maintenance, la couverture du sous-ensemble et la cohérence avec la toolchain WASM existante ([ADR-0019](0019-compilateur-avr-wasm-local.md)).

## Description

### Décision constatée

Écrire un parser récursif-descent en TypeScript, dédié au sous-ensemble Arduino défini par [SPEC-66](../specifications/66-import-ino.md) (tokeniseur + parser d'expressions de type Pratt + parser d'instructions), dans le service d'import `src/services/inoImport.ts`. Aucune nouvelle dépendance n'est ajoutée.

### Conséquences

- **Aucun poids ajouté** : pas de runtime WASM supplémentaire, pas de grammaire à copier dans `public/` ni à charger par HTTP, pas d'initialisation asynchrone avant de parser. Le parser est synchrone et testable directement sous Vitest/jsdom, comme le générateur pur ([ADR-0006](0006-generation-code-pure.md)).
- **Rejet précis hors sous-ensemble** : le parser ne reconnaît que le sous-ensemble ; une construction hors périmètre est rejetée au moment de l'analyse, avec son numéro de ligne exact, ce qui alimente directement le rapport d'import sans perte silencieuse.
- **Couverture maîtrisée** : le sous-ensemble est fermé et petit (structures, appels Arduino courants, variables, fonctions, expressions). Le parser n'a pas à traiter le C++ général (classes, templates, pointeurs) : ces formes sont rejetées par construction.
- **Maintenance localisée** : étendre le sous-ensemble, c'est étendre le parser et la table de correspondance ensemble, dans le même module. Le coût est assumé : chaque nouvelle construction supportée demande du code de parser explicite et ses tests.
- **Risque de divergence lexicale** : un parser écrit à la main doit traiter correctement les cas limites du lexeur C++ (chaînes et caractères échappés, commentaires imbriqués dans les expressions, nombres hexadécimaux et suffixes `U`/`L`/`f`). Ce risque est couvert par la validation aller-retour de [SPEC-66](../specifications/66-import-ino.md) : tout sketch généré par le Studio doit se réimporter sans perte.
- **Réexamen prévu** : si le sous-ensemble devait s'étendre au-delà des idiomes Arduino (par exemple classes ou templates), la décision serait à rouvrir en faveur d'un parseur généraliste.

### Autres options

- **`web-tree-sitter` + grammaire C++ en WASM** (écartée) : le runtime `web-tree-sitter` pèse de l'ordre de 850 Ko de bundle, plus une grammaire C++ WASM de l'ordre de quelques centaines de Ko à plus d'1 Mo, à copier dans les assets servis comme le sont déjà les ~55 Mo de la toolchain AVR ([SPEC-48](../specifications/48-compilation-arduino-wasm.md)). Le précédent WASM accepté par [ADR-0019](0019-compilateur-avr-wasm-local.md) concernait une fonction sans alternative (compiler) ; ici l'alternative existe et est plus légère. De plus, la grammaire C++ généraliste parse beaucoup plus que le sous-ensemble : une seconde passe de correspondance avec rejet serait quand même nécessaire, et les erreurs seraient moins précises (nœud d'erreur générique plutôt que position exacte dans le sous-ensemble). Enfin, la compatibilité entre versions du runtime et des grammaires est fragile (incompatibilité d'ABI constatée entre `web-tree-sitter` 0.25 et 0.26 pour des grammaires pré-construites), et le chargement WASM asynchrone compliquerait les tests unitaires sous jsdom.
- **Parser à base d'expressions régulières** (écartée) : insuffisant pour des structures imbriquées (conditions, boucles, fonctions) et fragile face aux chaînes contenant des délimiteurs ; il produirait des erreurs silencieuses, incompatibles avec l'exigence de rapport d'import.
- **Analyse côté serveur ou service externe** (écartée) : contredit l'architecture 100 % front-end et le déploiement statique GitHub Pages.

## Contraintes et limites

Cette ADR consigne une décision prise avant implémentation : le parser n'existe pas encore au moment de la rédaction, et aucun test ne vient l'étayer. La décision vaut pour le sous-ensemble de [SPEC-66](../specifications/66-import-ino.md) ; toute extension majeure du sous-ensemble impose de la rouvrir.

## Validation

Tests unitaires du parser dans `tests/unit/inoImport.test.ts` (voir `docs/exigences-tests/spec66-u01.md` à `spec66-u08.md`), contrôle TypeScript `npm run typecheck`, et vérification qu'aucune dépendance `tree-sitter` n'apparaît dans `package.json` après implémentation. Les tests n'existent pas encore : aucun succès n'est affirmé ici.

## Références

[SPEC-66](../specifications/66-import-ino.md) · [ADR-0006](0006-generation-code-pure.md) · [ADR-0019](0019-compilateur-avr-wasm-local.md) · [SPEC-48](../specifications/48-compilation-arduino-wasm.md) · [package.json](../../package.json)

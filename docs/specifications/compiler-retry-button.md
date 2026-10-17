---
id: "SPEC-COMPILER-RETRY"
titre: "Nouvelle tentative après erreur réseau de compilation"
type: specification
statut: en cours
mise_a_jour: 2026-10-17
---

# Nouvelle tentative après erreur réseau de compilation

## Contexte

La compilation AVR dans le navigateur peut échouer lors du téléchargement de fichiers de l'outillage malgré les tentatives automatiques (HTTP 429/5xx, erreur fetch). Une nouvelle compilation manuelle fonctionne parfois aussitôt.

## Objectifs

Dans la modale de compilation, afficher un bouton « Réessayer » avec une icône à gauche uniquement après une erreur réseau réessayable, puis relancer la compilation sur demande, sans quitter la modale.

## Description

La détection repose sur la cause réelle de l'erreur dans le Worker : échecs fetch, HTTP 429/5xx, erreurs réseau. Les erreurs de code C++, les fichiers durablement absents (HTTP 404) et les échecs de validation de firmware n'autorisent pas la nouvelle tentative. Le bouton disparaît pendant la compilation et après son succès ; le garde existant interdit des compilations simultanées. La nouvelle tentative utilise le code courant et réinitialise les logs de compilation.

## Contraintes et limites

Il s'agit d'une nouvelle tentative manuelle, non d'un système de réparations automatiques. Une panne réseau persistante peut faire échouer la tentative suivante et la modale continue de montrer l'erreur réelle.

## Validation

Tester la classification des erreurs, le cycle état erreur → relance → succès, l'absence de bouton pour 404/erreurs C++, et l'interface accessible du bouton avec son icône.

## Références

`src/services/compilerDiagnostics.ts` · `src/stores/compiler.ts` · `src/components/CompilationModal.vue` · `docs/specifications/48-compilation-arduino-wasm.md`

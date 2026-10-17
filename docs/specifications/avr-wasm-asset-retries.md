---
id: "SPEC-AVR-503"
titre: "Résilience des téléchargements du sysroot AVR WebAssembly"
type: specification
statut: en cours
mise_a_jour: 2026-10-17
---

# Résilience des téléchargements du sysroot AVR WebAssembly

## Contexte

Lors de la compilation d'un sketch LCD, GitHub Pages peut renvoyer HTTP 503 au chargement du sysroot `/fs/sysroot/avr/include/avr/io.h`. Le constructeur AVR importe plusieurs centaines d'en-têtes simultanément (Promise.all) et des requêtes individuelles peuvent échouer malgré la présence des fichiers déployés.

## Objectifs

Éviter les erreurs intermittentes HTTP 429 et 5xx et les rafales de connexions au serveur lors des compilations navigateur, sans masquer les erreurs permanentes (404, erreur C++) ni introduire de faux firmware.

## Description

Limiter les téléchargements simultanés des ressources AVR et réessayer les requêtes transitoires dans le Worker de compilation, avant l'import dynamique de la toolchain. Conserver les diagnostics d'erreur en cas d'échec final. Préserver le téléchargement du véritable firmware Arduino Uno.

## Contraintes et limites

Le navigateur reste soumis à la disponibilité du serveur et aux limites de mémoire. Une absence permanente d'actif ou un échec du compilateur doit continuer de déclencher une erreur visible.

## Validation

Tests unitaires des réponses HTTP transitoires et permanentes, de la limite de concurrence et du cache des réponses, plus compilation réelle de l'exemple LCD avec injection d'une erreur réseau HTTP 503 ponctuelle.

## Références

`vendor/cpp-compiler/dist/worker.js` · `src/services/firmwareCompiler.ts` · `tests/e2e/compiler.spec.ts` · `scripts/copy-compiler-assets.mjs`

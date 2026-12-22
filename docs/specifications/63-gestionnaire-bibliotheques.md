---
id: "SPEC-63"
titre: "SPEC-63 — Gestionnaire des bibliothèques Arduino"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Gestionnaire des bibliothèques Arduino

## Contexte

Le compilateur AVR WebAssembly contient une sélection figée d'en-têtes et de bibliothèques utilisables. Le gestionnaire permet de déclarer les dépendances d’un projet.

## Objectifs

Afficher les dépendances automatiques des blocs et permettre de sélectionner des bibliothèques prises en charge par la toolchain embarquée, dans chaque projet.

## Description

Pendant une recherche de blocs, le catalogue apparaît aussi sous le programme. Ses résultats défilent indépendamment et son filtre est distinct du filtre de blocs. Les boutons conservent les mêmes règles pour les en-têtes automatiques et la persistance du projet. Les actions de compilation et de téléversement respectent les droits du compte.

Le menu Outils ouvre un dialogue de recherche. Le filtre accepte le nom, l’en-tête, la catégorie ou un terme de la description. Il ignore la casse, les accents et la différence entre « I²C » et « I2C ». La touche Échap ferme le dialogue.

Un catalogue fermé de bibliothèques connues (Wire, Servo, LedControl, math.h) et le noyau Arduino obligatoire présente description et compatibilité. Les sélections manuelles sont enregistrées par projet et exportées/importées avec le JSON du projet. Le générateur ajoute leurs `#include` dédupliqués au C++ sans changer les blocs non concernés. Le code, la compilation et l'état du firmware partagent les mêmes sélections. Les dépendances utilisées implicitement par les blocs s'affichent comme automatiques et ne peuvent pas être supprimées.

## Contraintes et limites

Ce catalogue **ne télécharge, n'installe, ni ne compile** de bibliothèques tierces arbitraires depuis internet. Une sélection signifie que les en-têtes sont déjà intégrés dans la chaîne embarquée. Les anciens projets restent compatibles. Les bibliothèques installées par Arduino IDE sur la machine ne sont pas accessibles par le navigateur.

## Validation

Tests unitaires du catalogue, du C++ généré, de la sérialisation/import/export par projet (UNIT-LIBS-01 à 04), et test Vue de l'interface et du header (COMP-LIBS-01). Typecheck, Vitest, couverture, build et E2E GitHub Actions requis pour la fusion.

## Références

[LibrariesModal.vue](../../app/components/LibrariesModal.vue) · [Compilateur AVR](48-compilation-arduino-wasm.md) · [Projets](56-gestion-projets.md)

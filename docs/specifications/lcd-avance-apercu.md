---
id: "SPEC-LCD-ADVANCED"
titre: "LCD avancé — dix blocs et aperçu en simulation"
type: "specification"
statut: "en cours"
mise_a_jour: "2026-10-17"
---

# LCD avancé — dix blocs et aperçu en simulation

## Contexte
Le LCD I²C HD44780 existant prend en charge l'initialisation, l'écriture et le rétroéclairage. Cette évolution garde le générateur Uno AVR autonome, sans dépendances Arduino LCD non disponibles dans le compilateur WebAssembly.

## Objectifs
Ajouter dix blocs LCD : valeurs dynamiques, formatage, glyphes personnalisés, barre de progression, menus, pages, défilement, curseur avancé, zones et indicateurs d'état. Afficher un écran LCD virtuel réactif en bas de la carte centrale de la sidebar droite (onglet simulateur).

## Description
La palette fournit dix nouveaux blocs, leurs modes explicites et paramètres typés. Chaque action est générée en C++ et reproduite de manière pédagogique lors de la simulation. L'affichage virtuel suit les dimensions et le rétroéclairage configurés.

## Contraintes et limites
Respecter la matrice CGRAM (huit glyphes simultanés de 5 × 8), la taille d'écran (16 × 2 par défaut), le code Arduino Uno AVR et les invariants d'imbrication.

## Validation
Tests de typage, de génération C++, de simulation et de rendu Vue, captures de palette et de chaque mode; compilation d'un sketch de bout en bout.

## Références
`docs/blocks/affichage-et-interfaces/lcd-ecriture-et-texte/ecran-lcd-i-c.md` · `src/services/arduinoCode.ts` · `src/stores/simulator.ts` · `src/components/RightSidebar.vue`

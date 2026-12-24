---
id: "SPEC-50"
titre: "SPEC-50 — Dix blocs de lecture, logique et contrôle Arduino"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# SPEC-50 — Dix blocs de lecture, logique et contrôle Arduino

## Contexte

L'éditeur existant gère les expressions arithmétiques, variables, paramètres, fonctions et sorties Arduino Uno. Cette évolution fournit les lectures, conditions composables, boucles et entrées/sorties manquantes.

## Objectifs

Ajouter dix blocs interopérables avec le drag-and-drop, la génération C++ AVR, le simulateur pédagogique, les champs typés et les écrans tactiles.

## Description

### Blocs de valeur

- **Lire analogique** : sélection A0–A5, retour int, `analogRead(Ax)` ; A0 est simulé par le potentiomètre existant.
- **Lire numérique** : sélection D2–D13, mode normal/inversé, booléen, `digitalRead(pin) == HIGH/LOW`. Les entrées D2 et D3 sont pilotables dans le simulateur ; `pinMode` accepte aussi `INPUT_PULLUP`.
- **Comparaison** : 6 opérateurs usuels, deux opérandes compatibles, retour bool.
- **Logique** : AND/OR binaire et NOT unaire sur des booléens, court-circuit.
- **Map** : plages entrée/sortie, modes long, float, double ; `map` standard ou helper typé inséré une fois. La division par zéro est interdite dans le helper ; la plage n'est pas bornée implicitement.
- **Millis** : temps courant ou temps écoulé depuis une valeur `unsigned long`, retour `unsigned long`.
- **Lire série** : `Serial.available() > 0` renvoie bool ; `Serial.read()` renvoie int (ou -1 en absence d'octet).

Chacun de ces sept blocs peut être déposé dans un champ expression compatible. Son sous-arbre d'arguments est éditable et les références, opérations et fonctions déjà existantes restent composables. Les valeurs issues du dépôt sont des copies : aucun déplacement de la source.

### Blocs d'instructions

- **For** : conteneur avec début, limite exclusive, pas et mode croissant/décroissant/personnalisé ; compteur local `long` utilisable comme référence dans ses descendants. Pas nul interdit. Simulation limitée à 1000 itérations par entrée.
- **While / Do while** : conteneur dont la condition est un booléen calculé ; vérification avant ou après le corps. Simulation limitée à 1000 itérations.
- **Buzzer** : mode temporisé, continu ou arrêt, traductions `tone(pin, fréquence, durée)`, `tone(pin, fréquence)` et `noTone(pin)`. Le simulateur affiche la fréquence demandée ; il ne prétend pas reproduire le matériel acoustique.

### Simulateur

Entrées numériques virtuelles D2 et D3, tampon série entrant pouvant être alimenté par l'utilisateur, fréquence du buzzer affichée et horodatage relatif. La simulation reste pédagogique. Les boucles vides et itérations excessives ne doivent pas bloquer indéfiniment l'interface.

#### Présentation des trois contrôles d'E/S virtuels

Le bloc « Composants Externes Connectés » place en premier trois cartes indépendantes, séparées par un espacement vertical, chacune possédant son propre fond, sa bordure et ses coins arrondis : **entrées numériques D2/D3**, **réception série** et **état du buzzer**. Les entêtes utilisent des pictogrammes Font Awesome directement **dans la ligne de titre, sans pastille, cadre ni fond individuel**, à l’identique des pictos des composants suivants : `fa-toggle-on` (entrées numériques, style `i4`), `fa-terminal` (port série, style `i1`) et `fa-volume-high` (buzzer, style `i3`). Les trois cartes elles-mêmes restent distinctes avec leurs bordures. Ces icônes décoratives sont masquées aux technologies d’assistance, les titres textuels restent présents. Les commandes D2/D3 sont des boutons à état explicite LOW/HIGH exposant `aria-pressed`. La saisie série accepte une soumission via Entrée ou via un bouton identifié « Envoyer ». Le buzzer présente sa fréquence et sa broche quand il est actif, ou un état silencieux par défaut, sans simuler de sortie audio réelle.

L'interface doit rester lisible à largeur mobile sans imposer de hauteur fixe au panneau central. Cette modification visuelle ne concerne ni la LED externe, ni le potentiomètre, ni le servomoteur, ni la matrice LED.

## Contraintes et limites

- Cible : Arduino Uno R3, sous-ensemble de broches sélectionnable.
- Les blocs de valeurs doivent correspondre exactement au type déclaré, sans conversion implicite silencieuse.
- Les `while` sans sortie et `for` excessifs peuvent bloquer un firmware Arduino réel ; leur simulation est plafonnée.
- Les entrées numériques simulées n'échantillonnent pas un Arduino physique ; les autres entrées non représentées sont par défaut LOW.
- `map` retourne long en mode entier, float/double en mode décimal ; sur Uno R3, `double` a la même précision que `float`.

## Validation

Tests Vitest `tests/unit/extraBlocks.test.ts`, tests des composants Vue, traçabilité sous `docs/exigences-tests/`, Playwright, build Vite et compilation WASM contrôlés par GitHub Actions.

## Références

[Blocs](../../shared/data/blocks.ts) · [Types](../../shared/types/blocks.ts) · [Valeurs](../../app/services/builtins.ts) · [C++](../../app/services/arduinoCode.ts) · [Simulateur](../../app/stores/simulator.ts) · [Tests](../../tests/unit/extraBlocks.test.ts)

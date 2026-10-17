---
id: "BLOCK-LCD-REGION"
titre: "Bloc — Gestion des zones LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Gestion des zones LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Écriture & texte  
**Identifiant du bloc :** `lcd_region`

## Description

Écrit, efface ou remplace une ligne ou une zone en évitant les effacements complets de l'écran. Mise à jour conditionnelle réduit les clignotements.

## Apparence dans la palette de gauche

![Gestion des zones LCD — palette gauche](images/lcd_region-palette.png)

## Modes d'utilisation

### write_line (`write_line`)

Sélectionner le mode `write_line` dans le champ Mode.

![Bloc Gestion des zones LCD en mode write_line](images/lcd_region-write_line.png)

**Entrées :** mode (select), text (text), row (number), column (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### clear_line (`clear_line`)

Sélectionner le mode `clear_line` dans le champ Mode.

![Bloc Gestion des zones LCD en mode clear_line](images/lcd_region-clear_line.png)

**Entrées :** mode (select), text (text), row (number), column (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### replace (`replace`)

Sélectionner le mode `replace` dans le champ Mode.

![Bloc Gestion des zones LCD en mode replace](images/lcd_region-replace.png)

**Entrées :** mode (select), text (text), row (number), column (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### update_if_changed (`update_if_changed`)

Sélectionner le mode `update_if_changed` dans le champ Mode.

![Bloc Gestion des zones LCD en mode update_if_changed](images/lcd_region-update_if_changed.png)

**Entrées :** mode (select), text (text), row (number), column (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

Les lignes sont numérotées de 0 à 3 et les colonnes de 0 à 19 ; respecter les dimensions du LCD branché. L'optimisation update_if_changed garde en mémoire la dernière zone écrite. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](ecran-lcd-i2c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)

---
id: "BLOCK-LCD-SCROLL"
titre: "Bloc — Défilement de texte LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Défilement de texte LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Écriture & texte  
**Identifiant du bloc :** `lcd_scroll`

## Description

Décale le contenu à gauche ou droite, ou active un défilement non bloquant piloté par millis() dans loop().

## Apparence dans la palette de gauche

![Défilement de texte LCD — palette gauche](images/lcd_scroll-palette.png)

## Modes d'utilisation

### left (`left`)

Sélectionner le mode `left` dans le champ Mode.

![Bloc Défilement de texte LCD en mode left](images/lcd_scroll-left.png)

**Entrées :** mode (select), text (text), interval (number, millisecondes).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### right (`right`)

Sélectionner le mode `right` dans le champ Mode.

![Bloc Défilement de texte LCD en mode right](images/lcd_scroll-right.png)

**Entrées :** mode (select), text (text), interval (number, millisecondes).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### auto (`auto`)

Sélectionner le mode `auto` dans le champ Mode.

![Bloc Défilement de texte LCD en mode auto](images/lcd_scroll-auto.png)

**Entrées :** mode (select), text (text), interval (number, millisecondes).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### pause (`pause`)

Sélectionner le mode `pause` dans le champ Mode.

![Bloc Défilement de texte LCD en mode pause](images/lcd_scroll-pause.png)

**Entrées :** mode (select), text (text), interval (number, millisecondes).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### stop (`stop`)

Sélectionner le mode `stop` dans le champ Mode.

![Bloc Défilement de texte LCD en mode stop](images/lcd_scroll-stop.png)

**Entrées :** mode (select), text (text), interval (number, millisecondes).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

L'animation non bloquante nécessite l'exécution régulière de loop(), sur un contrôleur LCD unique. Le mode pause suspend jusqu'au prochain mode auto. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](ecran-lcd-i-c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)

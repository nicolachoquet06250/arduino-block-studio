---
id: "GUIDE-BLOCKS"
titre: "Référence des blocs ArduinoBlock Studio"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Référence des blocs

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

Ce répertoire contient **une fiche détaillée pour chacun des 75 types de blocs** d'ArduinoBlock Studio, avec leur apparence dans la palette et sur l'espace de travail, les modes d'utilisation, les entrées (libellés et unités) et les sorties.

Les **279 captures PNG (palette et modes)** présentées sont réalisées dans l'application Vue réelle à l'aide du script [capture-block-docs.mjs](../../scripts/capture-block-docs.mjs). Le bloc **Définition de fonction** est créé avec « + Nouvelle fonction » plutôt que depuis la palette gauche : sa fiche montre ce mécanisme particulier.

## Description

Cette documentation regroupe désormais les blocs par **famille**, puis par **catégorie**, en cohérence avec la palette de l’application. Chaque fiche et ses captures sont rangées dans la catégorie correspondante.

## Navigation

### Structure

- [Tableau](./array_data.md)
- [Initialisation (Setup)](./setup.md)
- [Boucle Infinie (Loop)](./loop.md)
- [Si (if)](./if.md)
- [Sinon Si (else if)](./else_if.md)
- [Sinon (else)](./else.md)
- [Variable](./variable.md)
- [Constante](./constant.md)
- [Définition de fonction](./function_def.md)
- [Fonction](./function_call.md)
- [Return](./function_return.md)
- [Param](./param.md)
- [Boucle Pour (for)](./for_loop.md)
- [Boucle Tant que](./while_loop.md)

### Broches E/S

- [Communication I²C](./i2c_bus.md)
- [Mémoire EEPROM](./eeprom_memory.md)
- [Bouton avec anti-rebond](./button_debounce.md)
- [Mesurer une impulsion](./pulse_measure.md)
- [Lire entrée analogique](./analog_read.md)
- [Lire entrée numérique](./digital_read.md)
- [Buzzer (tone)](./buzzer.md)
- [Configurer Broche](./pin_mode.md)
- [Ecrire Broche Numérique](./digital_write.md)
- [Ecrire PWM / Gradation](./analog_write.md)
- [Pivoter Servomoteur](./servo_write.md)

### Matrice LED

- [Matrice LED 8x8](./matrix_draw.md)
- [Matrice LED 8x8 Custom](./matrix_custom.md)

### Contrôle

- [Chronomètre (micros)](./time_micros.md)
- [Chronomètre (millis)](./time_millis.md)
- [Attendre (Pause)](./delay.md)

### Opérations

- [Limiter une valeur](./constrain_value.md)
- [Fonctions mathématiques](./math_function.md)
- [Nombre aléatoire](./random_number.md)
- [Addition (+)](./op_add.md)
- [Soustraction (−)](./op_subtract.md)
- [Multiplication (×)](./op_multiply.md)
- [Division (÷)](./op_divide.md)
- [Modulo (%)](./op_modulo.md)
- [Comparaison](./op_compare.md)
- [Logique ET/OU/NON](./op_logic.md)
- [Convertir plage (Map)](./op_map.md)

### Moniteur série

- [Données série disponibles](./serial_available.md)
- [Lire port série](./serial_read.md)
- [Initialiser Moniteur Série](./serial_begin.md)
- [Afficher sur Moniteur Série](./serial_print.md)

### Nouveaux blocs avancés

- [Sélection multiple (switch)](./switch_control.md)
- [Cas (case / default)](./switch_branch.md)
- [Contrôle de boucle](./loop_control.md)
- [Temporisateur non bloquant](./nonblocking_timer.md)
- [Interruption externe](./external_interrupt.md)
- [Distance ultrason HC-SR04](./ultrasonic_distance.md)
- [Manipulation de bits](./bit_manipulation.md)
- [Bus SPI](./spi_bus.md)
- [Écran LCD I²C](./lcd_i2c.md)
- [Valeur dynamique LCD](./lcd_value.md)
- [Formatage du texte LCD](./lcd_format.md)
- [Caractère personnalisé LCD](./lcd_glyph.md)
- [Barre de progression LCD](./lcd_progress.md)
- [Menu interactif LCD](./lcd_menu.md)
- [Gestion des pages LCD](./lcd_page.md)
- [Défilement de texte LCD](./lcd_scroll.md)
- [Curseur avancé LCD](./lcd_cursor.md)
- [Gestion des zones LCD](./lcd_region.md)
- [Indicateurs d'état LCD](./lcd_indicator.md)
- [Moteur DC (pont en H)](./dc_motor.md)
- [Registre 74HC595](./shift_register.md)
- [Logique bit à bit (| et &)](./bitwise_logic.md)

### Nouveaux blocs spécialisés

- [Convertisseur de types](./type_converter.md)
- [Joystick analogique](./analog_joystick.md)
- [Encodeur rotatif](./rotary_encoder.md)
- [Moteur pas à pas (STEP/DIR)](./stepper_motor.md)
- [LED RGB adressable WS2812](./neopixel_strip.md)
- [Machine à états](./state_machine.md)
- [État de machine](./state_branch.md)
- [Transition d'état](./state_transition.md)

## Utilisation

Choisis le bloc souhaité dans le sommaire. Chaque fiche montre le bloc dans la palette, puis une section distincte par mode lorsqu'il existe plusieurs usages. Les unités sont indiquées uniquement pour les entrées concernées ; « Aucune sortie » signifie qu'il s'agit d'une instruction, d'un conteneur ou d'une déclaration.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Sommaire général de la documentation](../README.md)
- [Définitions de blocs (source de vérité)](../../src/data/blocks.ts)

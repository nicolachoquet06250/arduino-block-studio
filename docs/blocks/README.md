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

Ce répertoire contient **une fiche détaillée pour chacun des 45 types de blocs** d'ArduinoBlock Studio, avec leur apparence dans la palette et sur l'espace de travail, les modes d'utilisation, les entrées (libellés et unités) et les sorties.

Les **125 captures PNG** présentées sont réalisées dans l'application Vue réelle à l'aide du script [capture-block-docs.mjs](../../scripts/capture-block-docs.mjs). Le bloc **Définition de fonction** est créé avec « + Nouvelle fonction » plutôt que depuis la palette gauche : sa fiche montre ce mécanisme particulier.

## Description

Cette documentation regroupe les blocs par catégorie et explique leur utilisation.

## Navigation

### Structure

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
- [Tableau](./array.md)
- [Boucle Tant que](./while_loop.md)

### Broches E/S

- [Lire entrée analogique](./analog_read.md)
- [Lire entrée numérique](./digital_read.md)
- [Buzzer (tone)](./buzzer.md)
- [Mesurer une impulsion](./pulse_in.md)
- [Bouton anti-rebond](./button_debounce.md)
- [Communication I²C](./i2c.md)
- [Configurer Broche](./pin_mode.md)
- [Ecrire Broche Numérique](./digital_write.md)
- [Ecrire PWM / Gradation](./analog_write.md)
- [Pivoter Servomoteur](./servo_write.md)

### Matrice LED

- [Matrice LED 8x8](./matrix_draw.md)
- [Matrice LED 8x8 Custom](./matrix_custom.md)

### Contrôle

- [Chronomètre (millis)](./time_millis.md)
- [Chronomètre (micros)](./time_micros.md)
- [Mémoire EEPROM](./eeprom.md)
- [Attendre (Pause)](./delay.md)

### Opérations

- [Addition (+)](./op_add.md)
- [Soustraction (−)](./op_subtract.md)
- [Multiplication (×)](./op_multiply.md)
- [Division (÷)](./op_divide.md)
- [Modulo (%)](./op_modulo.md)
- [Comparaison](./op_compare.md)
- [Logique ET/OU/NON](./op_logic.md)
- [Convertir plage (Map)](./op_map.md)
- [Nombre aléatoire](./random_number.md)
- [Fonctions mathématiques](./math_function.md)
- [Limiter une valeur](./constrain_value.md)

### Moniteur série

- [Lire port série](./serial_read.md)
- [Octets série disponibles](./serial_available.md)
- [Initialiser Moniteur Série](./serial_begin.md)
- [Afficher sur Moniteur Série](./serial_print.md)

## Utilisation

Choisis le bloc souhaité dans le sommaire. Chaque fiche montre le bloc dans la palette, puis une section distincte par mode lorsqu'il existe plusieurs usages. Les unités sont indiquées uniquement pour les entrées concernées ; « Aucune sortie » signifie qu'il s'agit d'une instruction, d'un conteneur ou d'une déclaration.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Sommaire général de la documentation](../README.md)
- [Définitions de blocs (source de vérité)](../../src/data/blocks.ts)

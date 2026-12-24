---
id: "GUIDE-BLOCKS"
titre: "Référence des blocs ArduinoBlock Studio"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Référence des blocs ArduinoBlock Studio

## Contexte

Documentation de la palette organisée en **5 familles**, **20 catégories**, **75 fiches** et **279 captures PNG**.

## Objectifs

Décrire tous les modes de chaque bloc Arduino et fournir des captures réelles de la palette et de l'espace de travail.

## Description

Les dossiers des familles et des catégories portent leur nom en français normalisé. Les fichiers Markdown portent le nom du bloc ; chaque catégorie possède son dossier `images/` avec les captures de ses blocs. Les identifiants `BlockKey` et les noms des PNG restent stables. Le [manifeste des chemins](../../scripts/block-doc-paths.json) centralise ces correspondances pour le script de captures et les tests.

### Navigation

- **[Programmation & logique](programmation-et-logique/README.md)**
  - **[Programme](programmation-et-logique/programme/README.md)**
    - [Initialisation (Setup)](programmation-et-logique/programme/initialisation-setup.md)
    - [Boucle Infinie (Loop)](programmation-et-logique/programme/boucle-infinie-loop.md)
  - **[Conditions](programmation-et-logique/conditions/README.md)**
    - [Si (if)](programmation-et-logique/conditions/si-if.md)
    - [Sinon Si (else if)](programmation-et-logique/conditions/sinon-si-else-if.md)
    - [Sinon (else)](programmation-et-logique/conditions/sinon-else.md)
    - [Sélection multiple (switch)](programmation-et-logique/conditions/selection-multiple-switch.md)
    - [Cas (case / default)](programmation-et-logique/conditions/cas-case-default.md)
  - **[Boucles](programmation-et-logique/boucles/README.md)**
    - [Boucle Pour (for)](programmation-et-logique/boucles/boucle-pour-for.md)
    - [Boucle Tant que](programmation-et-logique/boucles/boucle-tant-que.md)
    - [Contrôle de boucle](programmation-et-logique/boucles/controle-de-boucle.md)
  - **[Fonctions](programmation-et-logique/fonctions/README.md)**
    - [Définition de fonction](programmation-et-logique/fonctions/definition-de-fonction.md)
    - [Fonction](programmation-et-logique/fonctions/fonction.md)
    - [Return](programmation-et-logique/fonctions/return.md)
    - [Param](programmation-et-logique/fonctions/param.md)
  - **[Machines à états](programmation-et-logique/machines-a-etats/README.md)**
    - [Machine à états](programmation-et-logique/machines-a-etats/machine-a-etats.md)
    - [État de machine](programmation-et-logique/machines-a-etats/etat-de-machine.md)
    - [Transition d'état](programmation-et-logique/machines-a-etats/transition-d-etat.md)

- **[Données & opérations](donnees-et-operations/README.md)**
  - **[Variables & mémoire](donnees-et-operations/variables-et-memoire/README.md)**
    - [Variable](donnees-et-operations/variables-et-memoire/variable.md)
    - [Constante](donnees-et-operations/variables-et-memoire/constante.md)
    - [Tableau](donnees-et-operations/variables-et-memoire/tableau.md)
    - [Mémoire EEPROM](donnees-et-operations/variables-et-memoire/memoire-eeprom.md)
  - **[Mathématiques](donnees-et-operations/mathematiques/README.md)**
    - [Addition (+)](donnees-et-operations/mathematiques/addition-plus.md)
    - [Soustraction (−)](donnees-et-operations/mathematiques/soustraction.md)
    - [Multiplication (×)](donnees-et-operations/mathematiques/multiplication-multiplication.md)
    - [Division (÷)](donnees-et-operations/mathematiques/division-division.md)
    - [Modulo (%)](donnees-et-operations/mathematiques/modulo-pourcent.md)
    - [Convertir plage (Map)](donnees-et-operations/mathematiques/convertir-plage-map.md)
    - [Nombre aléatoire](donnees-et-operations/mathematiques/nombre-aleatoire.md)
    - [Fonctions mathématiques](donnees-et-operations/mathematiques/fonctions-mathematiques.md)
    - [Limiter une valeur](donnees-et-operations/mathematiques/limiter-une-valeur.md)
  - **[Logique & comparaisons](donnees-et-operations/logique-et-comparaisons/README.md)**
    - [Comparaison](donnees-et-operations/logique-et-comparaisons/comparaison.md)
    - [Logique ET/OU/NON](donnees-et-operations/logique-et-comparaisons/logique-et-ou-non.md)
  - **[Bits & conversions](donnees-et-operations/bits-et-conversions/README.md)**
    - [Manipulation de bits](donnees-et-operations/bits-et-conversions/manipulation-de-bits.md)
    - [Logique bit à bit (| et &)](donnees-et-operations/bits-et-conversions/logique-bit-a-bit-ou-et-et.md)
    - [Convertisseur de types](donnees-et-operations/bits-et-conversions/convertisseur-de-types.md)

- **[Matériel & contrôle](materiel-et-controle/README.md)**
  - **[Temps & temporisation](materiel-et-controle/temps-et-temporisation/README.md)**
    - [Chronomètre (millis)](materiel-et-controle/temps-et-temporisation/chronometre-millis.md)
    - [Attendre (Pause)](materiel-et-controle/temps-et-temporisation/attendre-pause.md)
    - [Chronomètre (micros)](materiel-et-controle/temps-et-temporisation/chronometre-micros.md)
    - [Temporisateur non bloquant](materiel-et-controle/temps-et-temporisation/temporisateur-non-bloquant.md)
  - **[Broches & E/S](materiel-et-controle/broches-et-e-s/README.md)**
    - [Lire entrée analogique](materiel-et-controle/broches-et-e-s/lire-entree-analogique.md)
    - [Lire entrée numérique](materiel-et-controle/broches-et-e-s/lire-entree-numerique.md)
    - [Configurer Broche](materiel-et-controle/broches-et-e-s/configurer-broche.md)
    - [Ecrire Broche Numérique](materiel-et-controle/broches-et-e-s/ecrire-broche-numerique.md)
    - [Ecrire PWM / Gradation](materiel-et-controle/broches-et-e-s/ecrire-pwm-gradation.md)
    - [Registre 74HC595](materiel-et-controle/broches-et-e-s/registre-74hc595.md)
  - **[Commandes & événements](materiel-et-controle/commandes-et-evenements/README.md)**
    - [Bouton avec anti-rebond](materiel-et-controle/commandes-et-evenements/bouton-avec-anti-rebond.md)
    - [Interruption externe](materiel-et-controle/commandes-et-evenements/interruption-externe.md)
    - [Joystick analogique](materiel-et-controle/commandes-et-evenements/joystick-analogique.md)
    - [Encodeur rotatif](materiel-et-controle/commandes-et-evenements/encodeur-rotatif.md)
  - **[Capteurs & mesures](materiel-et-controle/capteurs-et-mesures/README.md)**
    - [Mesurer une impulsion](materiel-et-controle/capteurs-et-mesures/mesurer-une-impulsion.md)
    - [Distance ultrason HC-SR04](materiel-et-controle/capteurs-et-mesures/distance-ultrason-hc-sr04.md)
  - **[Actionneurs & moteurs](materiel-et-controle/actionneurs-et-moteurs/README.md)**
    - [Buzzer (tone)](materiel-et-controle/actionneurs-et-moteurs/buzzer-tone.md)
    - [Pivoter Servomoteur](materiel-et-controle/actionneurs-et-moteurs/pivoter-servomoteur.md)
    - [Moteur DC (pont en H)](materiel-et-controle/actionneurs-et-moteurs/moteur-dc-pont-en-h.md)
    - [Moteur pas à pas](materiel-et-controle/actionneurs-et-moteurs/moteur-pas-a-pas.md)

- **[Affichage & interfaces](affichage-et-interfaces/README.md)**
  - **[LED & matrices](affichage-et-interfaces/led-et-matrices/README.md)**
    - [Matrice LED 8x8](affichage-et-interfaces/led-et-matrices/matrice-led-8x8.md)
    - [Matrice LED 8x8 Custom](affichage-et-interfaces/led-et-matrices/matrice-led-8x8-custom.md)
    - [LED RGB WS2812](affichage-et-interfaces/led-et-matrices/led-rgb-ws2812.md)
  - **[LCD — Écriture & texte](affichage-et-interfaces/lcd-ecriture-et-texte/README.md)**
    - [Écran LCD I²C](affichage-et-interfaces/lcd-ecriture-et-texte/ecran-lcd-i2c.md)
    - [Valeur dynamique LCD](affichage-et-interfaces/lcd-ecriture-et-texte/valeur-dynamique-lcd.md)
    - [Formatage du texte LCD](affichage-et-interfaces/lcd-ecriture-et-texte/formatage-du-texte-lcd.md)
    - [Défilement de texte LCD](affichage-et-interfaces/lcd-ecriture-et-texte/defilement-de-texte-lcd.md)
    - [Gestion des zones LCD](affichage-et-interfaces/lcd-ecriture-et-texte/gestion-des-zones-lcd.md)
  - **[LCD — Widgets & navigation](affichage-et-interfaces/lcd-widgets-et-navigation/README.md)**
    - [Barre de progression LCD](affichage-et-interfaces/lcd-widgets-et-navigation/barre-de-progression-lcd.md)
    - [Menu interactif LCD](affichage-et-interfaces/lcd-widgets-et-navigation/menu-interactif-lcd.md)
    - [Gestion des pages LCD](affichage-et-interfaces/lcd-widgets-et-navigation/gestion-des-pages-lcd.md)
    - [Indicateurs d'état LCD](affichage-et-interfaces/lcd-widgets-et-navigation/indicateurs-d-etat-lcd.md)
  - **[LCD — Personnalisation](affichage-et-interfaces/lcd-personnalisation/README.md)**
    - [Caractère personnalisé LCD](affichage-et-interfaces/lcd-personnalisation/caractere-personnalise-lcd.md)
    - [Curseur avancé LCD](affichage-et-interfaces/lcd-personnalisation/curseur-avance-lcd.md)

- **[Communications](communications/README.md)**
  - **[Communication série](communications/communication-serie/README.md)**
    - [Lire port série](communications/communication-serie/lire-port-serie.md)
    - [Initialiser Moniteur Série](communications/communication-serie/initialiser-moniteur-serie.md)
    - [Afficher sur Moniteur Série](communications/communication-serie/afficher-sur-moniteur-serie.md)
    - [Données série disponibles](communications/communication-serie/donnees-serie-disponibles.md)
  - **[Bus de communication](communications/bus-de-communication/README.md)**
    - [Communication I²C](communications/bus-de-communication/communication-i2c.md)
    - [Bus SPI](communications/bus-de-communication/bus-spi.md)

## Contraintes et limites

Le bloc « Définition de fonction » se crée par « Nouvelle fonction » plutôt que depuis la palette ; les autres captures proviennent de l'interface Vue. Le contenu technique des 75 fiches et les fichiers PNG existants sont préservés.

## Validation

Le test `UNIT-BLOCKDOC-01` vérifie le catalogue, les chemins, les images, les signatures PNG et les liens internes. Le script [capture-block-docs.mjs](../../scripts/capture-block-docs.mjs) régénère les images dans leurs catégories.

## Références

- [Sommaire général de la documentation](../README.md)
- [Définitions des blocs](../../shared/data/blocks.ts)
- [Script de captures](../../scripts/capture-block-docs.mjs)

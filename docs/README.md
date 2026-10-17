---
id: GUIDE-DOCS
titre: "Documentation ArduinoBlock Studio"
type: guide
statut: implémenté
mise_a_jour: 2026-10-14
---

# Documentation ArduinoBlock Studio

## Contexte

Index central des documents dérivés du code source actuellement suivi sur `main`.

## Objectifs

Rendre accessibles les guides, décisions et spécifications par liens relatifs.

## Description

### Conventions

Tous les documents Markdown, y compris les README, utilisent le [template unique](TEMPLATE.md) : frontmatter `id`, `titre`, `type`, `statut`, `mise_a_jour` et sections `Contexte`, `Objectifs`, `Description`, `Contraintes et limites`, `Validation`, `Références`. Les ADR ajoutent leurs sous-sections à `Description`.

### Documentation technique

- [Architecture](technique/architecture.md)
- [Carte du code et responsabilités](technique/organisation-code.md)
- [Modèle de données et invariants](technique/modele-donnees.md)
- [Génération du sketch](technique/generation-code.md)
- [Cycle de simulation](technique/simulation.md)
- [UI et CSS Modules](technique/interface-et-styles.md)
- [Tests et qualité](technique/tests-et-validation.md)
- [Exécution, publication du build et GitHub Pages](technique/exploitation.md)

### Travail avec des agents IA

- [Guide d’agentification et compatibilité](agents/README.md)
- [Routage des agents, profils et skills](agents/ROUTING.md)
- [Consignes canoniques (racine)](../AGENTS.md)
- [ADR-0010 — Instructions portables et agents spécialisés](adr/0010-consignes-portables-agents.md)

- [ADR-0018 — Appels de fonctions comme expressions](adr/0018-fonctions-en-valeurs.md)

### Architecture Decision Records

- [ADR-0001 — Vue/Vite/TypeScript](adr/0001-application-vue-vite-typescript.md)
- [ADR-0002 — Stores Pinia](adr/0002-pinia-setup-stores.md)
- [ADR-0003 — Composables](adr/0003-composables-logique-ui.md)
- [ADR-0004 — Arbre de blocs](adr/0004-modele-arborescent.md)
- [ADR-0005 — CSS Modules](adr/0005-css-modules.md)
- [ADR-0006 — Génération pure C++](adr/0006-generation-code-pure.md)
- [ADR-0007 — Simulation pédagogique](adr/0007-simulation-pedagogique.md)
- [ADR-0008 — Tests jsdom](adr/0008-tests-vitest-jsdom.md)
- [ADR-0009 — État non persistant](adr/0009-etat-en-memoire.md)
- [ADR-0010 — Instructions portables](adr/0010-consignes-portables-agents.md)
- [ADR-0011 — Branche de build GitHub Pages](adr/0011-branche-build-github-pages.md)

- [ADR-0017 — Fonctions et paramètres typés](adr/0017-fonctions-et-parametres.md)

- [SPEC-45 — Fonctions utilisables comme valeurs](specifications/45-fonctions-en-valeurs.md)

### Documentation des blocs (75 fiches)

**Blocs spécialisés**

- [Convertisseur de types](blocks/type_converter.md)
- [Joystick analogique](blocks/analog_joystick.md)
- [Encodeur rotatif](blocks/rotary_encoder.md)
- [Moteur pas à pas (STEP/DIR)](blocks/stepper_motor.md)
- [LED RGB adressable WS2812](blocks/neopixel_strip.md)
- [Machine à états](blocks/state_machine.md)
- [État de machine](blocks/state_branch.md)
- [Transition d'état](blocks/state_transition.md)


**Nouveautés Arduino avancées**

- [Sélection multiple (switch)](blocks/switch_control.md)
- [Cas (case / default)](blocks/switch_branch.md)
- [Contrôle de boucle](blocks/loop_control.md)
- [Temporisateur non bloquant](blocks/nonblocking_timer.md)
- [Interruption externe](blocks/external_interrupt.md)
- [Distance ultrason HC-SR04](blocks/ultrasonic_distance.md)
- [Manipulation de bits](blocks/bit_manipulation.md)
- [Bus SPI](blocks/spi_bus.md)
- [Écran LCD I²C](blocks/lcd_i2c.md)
- [Valeur dynamique LCD](blocks/lcd_value.md)
- [Formatage du texte LCD](blocks/lcd_format.md)
- [Caractère personnalisé LCD](blocks/lcd_glyph.md)
- [Barre de progression LCD](blocks/lcd_progress.md)
- [Menu interactif LCD](blocks/lcd_menu.md)
- [Gestion des pages LCD](blocks/lcd_page.md)
- [Défilement de texte LCD](blocks/lcd_scroll.md)
- [Curseur avancé LCD](blocks/lcd_cursor.md)
- [Gestion des zones LCD](blocks/lcd_region.md)
- [Indicateurs d'état LCD](blocks/lcd_indicator.md)
- [Moteur DC (pont en H)](blocks/dc_motor.md)
- [Registre 74HC595](blocks/shift_register.md)
- [Logique bit à bit (| et &)](blocks/bitwise_logic.md)


Chaque fiche contient les captures réelles de la palette et du bloc utilisé dans ses différents modes, les entrées avec unités et les sorties. [Voir le sommaire complet](blocks/README.md).

**Structure**

- [Tableau](blocks/array_data.md)
- [Initialisation (Setup)](blocks/setup.md)
- [Boucle Infinie (Loop)](blocks/loop.md)
- [Si (if)](blocks/if.md)
- [Sinon Si (else if)](blocks/else_if.md)
- [Sinon (else)](blocks/else.md)
- [Variable](blocks/variable.md)
- [Constante](blocks/constant.md)
- [Définition de fonction](blocks/function_def.md)
- [Fonction](blocks/function_call.md)
- [Return](blocks/function_return.md)
- [Param](blocks/param.md)
- [Boucle Pour (for)](blocks/for_loop.md)
- [Boucle Tant que](blocks/while_loop.md)

**Broches E/S**

- [Communication I²C](blocks/i2c_bus.md)
- [Mémoire EEPROM](blocks/eeprom_memory.md)
- [Bouton avec anti-rebond](blocks/button_debounce.md)
- [Mesurer une impulsion](blocks/pulse_measure.md)
- [Lire entrée analogique](blocks/analog_read.md)
- [Lire entrée numérique](blocks/digital_read.md)
- [Buzzer (tone)](blocks/buzzer.md)
- [Configurer Broche](blocks/pin_mode.md)
- [Ecrire Broche Numérique](blocks/digital_write.md)
- [Ecrire PWM / Gradation](blocks/analog_write.md)
- [Pivoter Servomoteur](blocks/servo_write.md)

**Matrice LED**

- [Matrice LED 8x8](blocks/matrix_draw.md)
- [Matrice LED 8x8 Custom](blocks/matrix_custom.md)

**Contrôle**

- [Chronomètre (micros)](blocks/time_micros.md)
- [Chronomètre (millis)](blocks/time_millis.md)
- [Attendre (Pause)](blocks/delay.md)

**Opérations**

- [Limiter une valeur](blocks/constrain_value.md)
- [Fonctions mathématiques](blocks/math_function.md)
- [Nombre aléatoire](blocks/random_number.md)
- [Addition (+)](blocks/op_add.md)
- [Soustraction (−)](blocks/op_subtract.md)
- [Multiplication (×)](blocks/op_multiply.md)
- [Division (÷)](blocks/op_divide.md)
- [Modulo (%)](blocks/op_modulo.md)
- [Comparaison](blocks/op_compare.md)
- [Logique ET/OU/NON](blocks/op_logic.md)
- [Convertir plage (Map)](blocks/op_map.md)

**Moniteur série**

- [Données série disponibles](blocks/serial_available.md)
- [Lire port série](blocks/serial_read.md)
- [Initialiser Moniteur Série](blocks/serial_begin.md)
- [Afficher sur Moniteur Série](blocks/serial_print.md)

### Spécifications fonctionnelles (un fichier par fonctionnalité)

- [SPEC-01 — Démarrage et interface](specifications/01-demarrage-application.md)
- [SPEC-02 — Palette et filtrage](specifications/02-palette-categories.md)
- [SPEC-03 — Ajout et suppression](specifications/03-creation-suppression.md)
- [SPEC-04 — Déplacement et imbrication](specifications/04-deplacement-imbrication.md)
- [SPEC-05 — Édition des champs](specifications/05-edition-champs.md)
- [SPEC-06 — Setup et Loop](specifications/06-blocs-structure.md)
- [SPEC-07 — Entrées/sorties numériques](specifications/07-entrees-sorties-numeriques.md)
- [SPEC-08 — PWM](specifications/08-sorties-pwm.md)
- [SPEC-09 — Temporisations](specifications/09-temporisations.md)
- [SPEC-10 — Série](specifications/10-moniteur-serie.md)
- [SPEC-11 — Servomoteur](specifications/11-servomoteur.md)
- [SPEC-12 — Matrice à motifs](specifications/12-matrice-predefinie.md)
- [SPEC-13 — Matrice personnalisée](specifications/13-matrice-personnalisee.md)
- [SPEC-14 — Exemples](specifications/14-exemples.md)
- [SPEC-15 — Contrôle de simulation](specifications/15-simulation-controle.md)
- [SPEC-16 — Périphériques simulés](specifications/16-simulation-peripheriques.md)
- [SPEC-17 — Génération Arduino C++](specifications/17-generation-arduino.md)
- [SPEC-18 — Copie et export .ino](specifications/18-export-ino.md)
- [SPEC-19 — Dialogue d’ajout interne](specifications/19-modale-ajout.md)
- [SPEC-20 — Notifications](specifications/20-notifications.md)
- [SPEC-21 — Onglets du panneau droit](specifications/21-onglets-sidebar.md)

### Exigences et parcours E2E

- [Registre : une exigence par cas de test](exigences-tests/README.md)
- [SPEC-22 — Panneau Blocs mobile et tablette](specifications/22-sidebar-gauche-responsive.md)
- [SPEC-23 — Panneau Simulateur / Code mobile et tablette](specifications/23-sidebar-droite-responsive.md)
- [SPEC-24 — Drag-and-drop tactile](specifications/24-drag-drop-tactile.md)
- [SPEC-25 — Espace de travail adaptatif](specifications/25-espace-montage-adaptatif.md)
- [SPEC-26 — E2E Playwright](specifications/26-validation-e2e-playwright.md)
- [ADR-0012 — Tiroirs et Pointer Events](adr/0012-drawers-et-pointer-events.md)
- [ADR-0013 — Playwright et traçabilité](adr/0013-playwright-et-traçabilite.md)
- [ADR-0014 — Appui long tactile et corbeille partagée](adr/0014-maintien-tactile-corbeille.md)
- [SPEC-27 — Corbeille contextuelle par glisser-déposer](specifications/27-corbeille-glisser-deposer.md)


### Programmation conditionnelle, variables et constantes

- [SPEC-28 — Bloc Si (if)](specifications/28-conditions-if.md)
- [SPEC-29 — Bloc Sinon Si (elseif)](specifications/29-conditions-elseif.md)
- [SPEC-30 — Bloc Sinon (else)](specifications/30-conditions-else.md)
- [SPEC-31 — Bloc Variable à trois modes](specifications/31-variables.md)
- [SPEC-32 — Bloc Constante à deux modes](specifications/32-constantes.md)
- [SPEC-33 — Références typées dans les champs](specifications/33-references-champs.md)
- [ADR-0015 — Chaînes conditionnelles et références](adr/0015-conditions-et-references.md)

### Opérations arithmétiques

- [SPEC-34 — Addition (+)](specifications/34-addition.md)
- [SPEC-35 — Soustraction (-)](specifications/35-soustraction.md)
- [SPEC-36 — Multiplication (*)](specifications/36-multiplication.md)
- [SPEC-37 — Division (/)](specifications/37-division.md)
- [SPEC-38 — Modulo (%)](specifications/38-modulo.md)
- [ADR-0016 — Expressions arithmétiques composables](adr/0016-expressions-arithmetiques.md)

### Fonctions utilisateur

- [SPEC-39 — Onglets et création de fonctions](specifications/39-onglets-fonctions.md)
- [SPEC-40 — Renommage d'une fonction](specifications/40-renommage-fonctions.md)
- [SPEC-41 — Bloc Fonction : appel et arguments](specifications/41-appel-fonction.md)
- [SPEC-42 — Bloc Return](specifications/42-return.md)
- [SPEC-43 — Bloc Param : déclaration des paramètres](specifications/43-param.md)
- [SPEC-44 — Bloc Param utilisé en valeur](specifications/44-param-en-valeur.md)
- [ADR-0017 — Fonctions par onglets et références stables](adr/0017-fonctions-et-parametres.md)

### Références visuelles

- [HTML original (capture historique)](reference-visuelle-html-original.png)
- [Rendu Vue avec couleurs de blocs](rendu-vue-couleurs-corrigees.png)
- [Rendu Vue après CSS Modules](rendu-cssmodules.png)

## Contraintes et limites

Les captures servent de référence visuelle. Elles ne démontrent pas à elles seules le succès du build Vite. Les documents « ADR » retracent des choix observables, sans inventer d’historique de discussions.

## Validation

Parcourir les liens relatifs depuis GitHub ; vérifier l’absence de liens cassés avec le script local de validation documentaire, si exécuté.

## Références

[Sources](../src/) · [Tests](../tests/) · [README racine](../README.md)

- [SPEC-46 — Validation stricte des types de valeurs](specifications/46-validation-stricte-types-valeurs.md)

- [SPEC-47 — Éditeurs de valeurs adaptés aux types Arduino](specifications/47-editeurs-valeurs-types.md)

- [SPEC-48 — Compilation Arduino Uno WebAssembly](specifications/48-compilation-arduino-wasm.md)
- [ADR-0019 — Distribution locale du compilateur AVR WASM](adr/0019-compilateur-avr-wasm-local.md)

- [SPEC-49 — Téléversement Arduino Uno par USB](specifications/49-televersement-usb-arduino-uno.md)
- [ADR-0020 — Programmation Web Serial et Optiboot](adr/0020-webserial-optiboot-uno.md)

- [SPEC-50 — Blocs de lecture et contrôle Arduino](specifications/50-blocs-avances-arduino.md)
- [SPEC-51 — Dix blocs Arduino supplémentaires](specifications/51-dix-nouveaux-blocs-arduino.md)

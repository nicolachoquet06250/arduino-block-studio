---
id: GUIDE-DOCS
titre: "Documentation ArduinoBlock Studio"
type: guide
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Documentation ArduinoBlock Studio

## Contexte

Index des spécifications, décisions et guides du dépôt ArduinoBlock Studio.

## Objectifs

Rendre accessibles les guides, décisions et spécifications par liens relatifs.

## Description

### Documentation dans le navigateur

[Ouvrir le portail](https://arduino-block-studio.nicolas-choquet.fr/docs/) ou [consulter son index complet](https://arduino-block-studio.nicolas-choquet.fr/docs/?index=1) dans l’application. Le parcours des fiches est décrit dans [SPEC-54](specifications/54-portail-documentation-web.md).

### Allumer une LED

1. [Configurer une broche (entrée / sortie)](guides/allumer-une-led/configurer.md)
2. [Écrire sur une broche digitale](guides/allumer-une-led/ecrire.md)

### Partage des liens

Nuxt fournit les métadonnées de l’accueil côté serveur. Les fiches de documentation précisent leur titre dans le navigateur. Voir la [spécification des aperçus de partage](specifications/opengraph-social-sharing.md).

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
- [ADR-0009 — État non persistant (historique)](adr/0009-etat-en-memoire.md)
- [ADR-0010 — Instructions portables](adr/0010-consignes-portables-agents.md)
- [ADR-0011 — Branche de build GitHub Pages (historique)](adr/0011-branche-build-github-pages.md)

- [ADR-0017 — Fonctions et paramètres typés](adr/0017-fonctions-et-parametres.md)

- [SPEC-45 — Fonctions utilisables comme valeurs](specifications/45-fonctions-en-valeurs.md)

### Documentation des blocs (75 fiches)

Les **75 fiches** et leurs **279 captures** sont réparties par familles et catégories, comme dans la palette. Chaque sous-catégorie possède un index et un dossier de screenshots `images/`. [Voir l'index complet](blocks/README.md).

- **[Programmation & logique](blocks/programmation-et-logique/README.md)**
  - [Programme](blocks/programmation-et-logique/programme/README.md)
    - [Initialisation (Setup)](blocks/programmation-et-logique/programme/initialisation-setup.md)
    - [Boucle Infinie (Loop)](blocks/programmation-et-logique/programme/boucle-infinie-loop.md)
  - [Conditions](blocks/programmation-et-logique/conditions/README.md)
    - [Si (if)](blocks/programmation-et-logique/conditions/si-if.md)
    - [Sinon Si (else if)](blocks/programmation-et-logique/conditions/sinon-si-else-if.md)
    - [Sinon (else)](blocks/programmation-et-logique/conditions/sinon-else.md)
    - [Sélection multiple (switch)](blocks/programmation-et-logique/conditions/selection-multiple-switch.md)
    - [Cas (case / default)](blocks/programmation-et-logique/conditions/cas-case-default.md)
  - [Boucles](blocks/programmation-et-logique/boucles/README.md)
    - [Boucle Pour (for)](blocks/programmation-et-logique/boucles/boucle-pour-for.md)
    - [Boucle Tant que](blocks/programmation-et-logique/boucles/boucle-tant-que.md)
    - [Contrôle de boucle](blocks/programmation-et-logique/boucles/controle-de-boucle.md)
  - [Fonctions](blocks/programmation-et-logique/fonctions/README.md)
    - [Définition de fonction](blocks/programmation-et-logique/fonctions/definition-de-fonction.md)
    - [Fonction](blocks/programmation-et-logique/fonctions/fonction.md)
    - [Return](blocks/programmation-et-logique/fonctions/return.md)
    - [Param](blocks/programmation-et-logique/fonctions/param.md)
  - [Machines à états](blocks/programmation-et-logique/machines-a-etats/README.md)
    - [Machine à états](blocks/programmation-et-logique/machines-a-etats/machine-a-etats.md)
    - [État de machine](blocks/programmation-et-logique/machines-a-etats/etat-de-machine.md)
    - [Transition d'état](blocks/programmation-et-logique/machines-a-etats/transition-d-etat.md)

- **[Données & opérations](blocks/donnees-et-operations/README.md)**
  - [Variables & mémoire](blocks/donnees-et-operations/variables-et-memoire/README.md)
    - [Variable](blocks/donnees-et-operations/variables-et-memoire/variable.md)
    - [Constante](blocks/donnees-et-operations/variables-et-memoire/constante.md)
    - [Tableau](blocks/donnees-et-operations/variables-et-memoire/tableau.md)
    - [Mémoire EEPROM](blocks/donnees-et-operations/variables-et-memoire/memoire-eeprom.md)
  - [Mathématiques](blocks/donnees-et-operations/mathematiques/README.md)
    - [Addition (+)](blocks/donnees-et-operations/mathematiques/addition-plus.md)
    - [Soustraction (−)](blocks/donnees-et-operations/mathematiques/soustraction.md)
    - [Multiplication (×)](blocks/donnees-et-operations/mathematiques/multiplication-multiplication.md)
    - [Division (÷)](blocks/donnees-et-operations/mathematiques/division-division.md)
    - [Modulo (%)](blocks/donnees-et-operations/mathematiques/modulo-pourcent.md)
    - [Convertir plage (Map)](blocks/donnees-et-operations/mathematiques/convertir-plage-map.md)
    - [Nombre aléatoire](blocks/donnees-et-operations/mathematiques/nombre-aleatoire.md)
    - [Fonctions mathématiques](blocks/donnees-et-operations/mathematiques/fonctions-mathematiques.md)
    - [Limiter une valeur](blocks/donnees-et-operations/mathematiques/limiter-une-valeur.md)
  - [Logique & comparaisons](blocks/donnees-et-operations/logique-et-comparaisons/README.md)
    - [Comparaison](blocks/donnees-et-operations/logique-et-comparaisons/comparaison.md)
    - [Logique ET/OU/NON](blocks/donnees-et-operations/logique-et-comparaisons/logique-et-ou-non.md)
  - [Bits & conversions](blocks/donnees-et-operations/bits-et-conversions/README.md)
    - [Manipulation de bits](blocks/donnees-et-operations/bits-et-conversions/manipulation-de-bits.md)
    - [Logique bit à bit (| et &)](blocks/donnees-et-operations/bits-et-conversions/logique-bit-a-bit-ou-et-et.md)
    - [Convertisseur de types](blocks/donnees-et-operations/bits-et-conversions/convertisseur-de-types.md)

- **[Matériel & contrôle](blocks/materiel-et-controle/README.md)**
  - [Temps & temporisation](blocks/materiel-et-controle/temps-et-temporisation/README.md)
    - [Chronomètre (millis)](blocks/materiel-et-controle/temps-et-temporisation/chronometre-millis.md)
    - [Attendre (Pause)](blocks/materiel-et-controle/temps-et-temporisation/attendre-pause.md)
    - [Chronomètre (micros)](blocks/materiel-et-controle/temps-et-temporisation/chronometre-micros.md)
    - [Temporisateur non bloquant](blocks/materiel-et-controle/temps-et-temporisation/temporisateur-non-bloquant.md)
  - [Broches & E/S](blocks/materiel-et-controle/broches-et-e-s/README.md)
    - [Lire entrée analogique](blocks/materiel-et-controle/broches-et-e-s/lire-entree-analogique.md)
    - [Lire entrée numérique](blocks/materiel-et-controle/broches-et-e-s/lire-entree-numerique.md)
    - [Configurer Broche](blocks/materiel-et-controle/broches-et-e-s/configurer-broche.md)
    - [Ecrire Broche Numérique](blocks/materiel-et-controle/broches-et-e-s/ecrire-broche-numerique.md)
    - [Ecrire PWM / Gradation](blocks/materiel-et-controle/broches-et-e-s/ecrire-pwm-gradation.md)
    - [Registre 74HC595](blocks/materiel-et-controle/broches-et-e-s/registre-74hc595.md)
  - [Commandes & événements](blocks/materiel-et-controle/commandes-et-evenements/README.md)
    - [Bouton avec anti-rebond](blocks/materiel-et-controle/commandes-et-evenements/bouton-avec-anti-rebond.md)
    - [Interruption externe](blocks/materiel-et-controle/commandes-et-evenements/interruption-externe.md)
    - [Joystick analogique](blocks/materiel-et-controle/commandes-et-evenements/joystick-analogique.md)
    - [Encodeur rotatif](blocks/materiel-et-controle/commandes-et-evenements/encodeur-rotatif.md)
  - [Capteurs & mesures](blocks/materiel-et-controle/capteurs-et-mesures/README.md)
    - [Mesurer une impulsion](blocks/materiel-et-controle/capteurs-et-mesures/mesurer-une-impulsion.md)
    - [Distance ultrason HC-SR04](blocks/materiel-et-controle/capteurs-et-mesures/distance-ultrason-hc-sr04.md)
  - [Actionneurs & moteurs](blocks/materiel-et-controle/actionneurs-et-moteurs/README.md)
    - [Buzzer (tone)](blocks/materiel-et-controle/actionneurs-et-moteurs/buzzer-tone.md)
    - [Pivoter Servomoteur](blocks/materiel-et-controle/actionneurs-et-moteurs/pivoter-servomoteur.md)
    - [Moteur DC (pont en H)](blocks/materiel-et-controle/actionneurs-et-moteurs/moteur-dc-pont-en-h.md)
    - [Moteur pas à pas](blocks/materiel-et-controle/actionneurs-et-moteurs/moteur-pas-a-pas.md)

- **[Affichage & interfaces](blocks/affichage-et-interfaces/README.md)**
  - [LED & matrices](blocks/affichage-et-interfaces/led-et-matrices/README.md)
    - [Matrice LED 8x8](blocks/affichage-et-interfaces/led-et-matrices/matrice-led-8x8.md)
    - [Matrice LED 8x8 Custom](blocks/affichage-et-interfaces/led-et-matrices/matrice-led-8x8-custom.md)
    - [LED RGB WS2812](blocks/affichage-et-interfaces/led-et-matrices/led-rgb-ws2812.md)
  - [LCD — Écriture & texte](blocks/affichage-et-interfaces/lcd-ecriture-et-texte/README.md)
    - [Écran LCD I²C](blocks/affichage-et-interfaces/lcd-ecriture-et-texte/ecran-lcd-i2c.md)
    - [Valeur dynamique LCD](blocks/affichage-et-interfaces/lcd-ecriture-et-texte/valeur-dynamique-lcd.md)
    - [Formatage du texte LCD](blocks/affichage-et-interfaces/lcd-ecriture-et-texte/formatage-du-texte-lcd.md)
    - [Défilement de texte LCD](blocks/affichage-et-interfaces/lcd-ecriture-et-texte/defilement-de-texte-lcd.md)
    - [Gestion des zones LCD](blocks/affichage-et-interfaces/lcd-ecriture-et-texte/gestion-des-zones-lcd.md)
  - [LCD — Widgets & navigation](blocks/affichage-et-interfaces/lcd-widgets-et-navigation/README.md)
    - [Barre de progression LCD](blocks/affichage-et-interfaces/lcd-widgets-et-navigation/barre-de-progression-lcd.md)
    - [Menu interactif LCD](blocks/affichage-et-interfaces/lcd-widgets-et-navigation/menu-interactif-lcd.md)
    - [Gestion des pages LCD](blocks/affichage-et-interfaces/lcd-widgets-et-navigation/gestion-des-pages-lcd.md)
    - [Indicateurs d'état LCD](blocks/affichage-et-interfaces/lcd-widgets-et-navigation/indicateurs-d-etat-lcd.md)
  - [LCD — Personnalisation](blocks/affichage-et-interfaces/lcd-personnalisation/README.md)
    - [Caractère personnalisé LCD](blocks/affichage-et-interfaces/lcd-personnalisation/caractere-personnalise-lcd.md)
    - [Curseur avancé LCD](blocks/affichage-et-interfaces/lcd-personnalisation/curseur-avance-lcd.md)

- **[Communications](blocks/communications/README.md)**
  - [Communication série](blocks/communications/communication-serie/README.md)
    - [Lire port série](blocks/communications/communication-serie/lire-port-serie.md)
    - [Initialiser Moniteur Série](blocks/communications/communication-serie/initialiser-moniteur-serie.md)
    - [Afficher sur Moniteur Série](blocks/communications/communication-serie/afficher-sur-moniteur-serie.md)
    - [Données série disponibles](blocks/communications/communication-serie/donnees-serie-disponibles.md)
  - [Bus de communication](blocks/communications/bus-de-communication/README.md)
    - [Communication I²C](blocks/communications/bus-de-communication/communication-i2c.md)
    - [Bus SPI](blocks/communications/bus-de-communication/bus-spi.md)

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

### Éditeur, compilation et import

- [SPEC-46 — Validation stricte des types de valeurs](specifications/46-validation-stricte-types-valeurs.md)

- [SPEC-47 — Éditeurs de valeurs adaptés aux types Arduino](specifications/47-editeurs-valeurs-types.md)

- [SPEC-48 — Compilation Arduino Uno WebAssembly](specifications/48-compilation-arduino-wasm.md)
- [ADR-0019 — Distribution locale du compilateur AVR WASM](adr/0019-compilateur-avr-wasm-local.md)

- [SPEC-49 — Téléversement Arduino Uno par USB](specifications/49-televersement-usb-arduino-uno.md)
- [ADR-0020 — Programmation Web Serial et Optiboot](adr/0020-webserial-optiboot-uno.md)

- [SPEC-50 — Blocs de lecture et contrôle Arduino](specifications/50-blocs-avances-arduino.md)
- [SPEC-51 — Dix blocs Arduino supplémentaires](specifications/51-dix-nouveaux-blocs-arduino.md)

- [SPEC-51-MOBILE-COMPACT — Blocs compacts dans l'éditeur sur smartphone](specifications/51-blocs-compacts-mobile.md)
- [SPEC-52 — Onze fonctionnalités de blocs avancés Arduino](specifications/52-onze-blocs-avances.md)
- [SPEC-53 — Switch protégé et six fonctionnalités Arduino](specifications/53-switch-guard-six-blocks.md)
- [SPEC-54 — Consultation de la documentation sur le site](specifications/54-portail-documentation-web.md)
- [SPEC-55 — Diagrammes Mermaid interactifs et coloration syntaxique](specifications/55-diagrammes-mermaid-code-highlighting.md)
- [SPEC-56 — Gestion locale des projets](specifications/56-gestion-projets.md)
- [SPEC-57 — Historique des modifications et Undo / Redo](specifications/57-historique-undo-redo.md)
- [SPEC-58 — Moniteur série USB réel](specifications/58-moniteur-serie-usb.md)
- [SPEC-59 — Graphiques série en temps réel](specifications/59-graphiques-serie.md)
- [SPEC-60 — Validation du câblage et des broches Arduino Uno](specifications/60-validation-broches.md)
- [SPEC-61 — Débogage pas à pas](specifications/61-debogage-pas-a-pas.md)
- [SPEC-62 — Association blocs et lignes C++](specifications/62-correspondance-blocs-cpp.md)
- [SPEC-63 — Gestionnaire des bibliothèques Arduino](specifications/63-gestionnaire-bibliotheques.md)
- [SPEC-64 — Éditeur de câblage Arduino Uno](specifications/64-editeur-cablage.md)
- [SPEC-65 — Navigation du header responsive](specifications/65-navigation-header-responsive.md)

- [SPEC-66 — Import d'un sketch `.ino` vers les blocs](specifications/66-import-ino.md)
- [SPEC-67 — Import d'un firmware `.hex` vers les blocs](specifications/67-import-hex.md)
- [ADR-0021 — Parser récursif-descent dédié pour l'import `.ino`](adr/0021-choix-parser-import-ino.md)
- [ADR-0022 — Import `.ino` et `.hex` uniquement à la création de projet](adr/0022-import-creation-projet-uniquement.md)

### Page d'accueil commerciale

- [SPEC-68 — Landing page commerciale, page d'accueil du site](specifications/68-landing-page.md)
- [ADR-0023 — Landing page en racine, éditeur sur /editor, ancien routage par pathname](adr/0023-landing-page-accueil-editor.md)

### Atelier immersif

- [SPEC-72 — Atelier immersif ArduinoBlock Studio avec Meta IWSDK](specifications/72-atelier-vr-iwsdk.md)

La numérotation passe de 68 à 72. Aucun document du dépôt ne porte les identifiants 69 à 71. Les liens conservent les numéros publiés.

### Spécifications à identifiant thématique

- [SPEC-AVR-503 — Résilience des téléchargements du sysroot AVR WebAssembly](specifications/avr-wasm-asset-retries.md)
- [SPEC-BRANDING-01 — Identité visuelle, favicon et icônes installables](specifications/branding-app-icons.md)
- [SPEC-COMPILER-RETRY — Nouvelle tentative après erreur réseau de compilation](specifications/compiler-retry-button.md)
- [SPEC-LCD-ADVANCED — LCD avancé — dix blocs et aperçu en simulation](specifications/lcd-avance-apercu.md)
- [SPEC-LCD-HELLO-WORLD-EXAMPLE — Exemple Hello World sur écran LCD I²C](specifications/lcd-hello-world-example.md)
- [SPEC-SOCIAL-OPEN-GRAPH-01 — Métadonnées Open Graph et cartes de partage](specifications/opengraph-social-sharing.md)
- [SPEC-STARTUP-LOADING — Écran de chargement initial — Arduino Block Studio](specifications/startup-loading-overlay.md)
- [SPEC-VR-RETICLE-01 — Réticule de sélection animé au centre de l’atelier sur navigateur](specifications/vr-browser-reticle.md)

### SaaS et déploiement

Les fiches suivantes couvrent les comptes, les offres, les espaces client et administrateur, la synchronisation et le déploiement Nuxt sur Alwaysdata.

- [SPEC-73 — SaaS, vue d'ensemble, plans et cœur gratuit](specifications/73-saas-vue-ensemble-plans.md)
- [SPEC-74 — Comptes Cognito eu-west-3, interface maison et MFA TOTP](specifications/74-comptes-cognito-mfa.md)
- [SPEC-75 — Dashboard client, espace personnel de chaque inscrit](specifications/75-dashboard-client.md)
- [SPEC-76 — Administration super admin, pilotage de la plateforme](specifications/76-administration-super-admin.md)
- [SPEC-77 — Abonnements Stripe Billing et facturation légale Abby](specifications/77-abonnements-stripe-facturation-abby.md)
- [SPEC-78 — Déploiement Alwaysdata du SaaS Nuxt 4](specifications/78-deploiement-alwaysdata.md)
- [SPEC-79 — Éditeur branché au cloud : projets synchronisés, limites de plan, import local](specifications/79-editeur-cloud-synchronisation.md)
- [SPEC-80 — Pages légales brouillon et parcours de vente vérifié de bout en bout](specifications/80-pages-legales-parcours-vente.md)
- [SPEC-81 — Sessions de classe à plusieurs : code enseignant, projets de classe, préférences et aide](specifications/81-sessions-classe-plusieurs.md)
- [SPEC-82 — Canal vocal de classe optionnel : fenêtre séparée, vignettes avec initiales et rôles, parole entourée en blanc](specifications/82-canal-vocal-classe.md)
- [SPEC-83 — Recherche par IA locale Chrome LanguageModel : téléchargement du modèle et toggle en Préférences, RAG Aide/Support, recherche paramètres et documentation](specifications/83-recherche-ia-locale-languagemodel.md)
- [SPEC-84 — Pages légales éditables en markdown WYSIWYG, propriétaire uniquement, aperçu interprété côte à côte](specifications/84-pages-legales-editables-markdown.md)
- [SPEC-85 — IA Gemini côté serveur : API Interactions, modèle gemini-3.5-flash-lite, streaming, RAG aide, paramètres, documentation et blocs](specifications/85-ia-gemini-serveur-interactions-streaming.md)
- [SPEC-86 — Synchronisation rôle d'administration et groupe Cognito du même nom](specifications/86-synchronisation-roles-groupes-cognito.md)
- [SPEC-87 — IA Aide / Support : exemples de câblage SVG, diagrammes Mermaid et réponses blocs/documentation, uniquement dans l'aide](specifications/87-ia-aide-svg-mermaid-blocs.md)
- [SPEC-88 — Loader plein écran pendant les actions d'administration](specifications/88-loader-plein-ecran-actions-administration.md)
- [SPEC-89 — Navigation : chaque onglet du dashboard est une page distincte, connexion déjà connecté redirige selon l’arrivée](specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)
- [SPEC-90 — Header documentation vignette profil, brand vers la home, liens directs documentation dans l’aide IA](specifications/90-header-documentation-liens-aide.md)
- [SPEC-91 — Marque et suffixe du titre Classe & Pro, dashboard chargé en SSR](specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md)
- [SPEC-92 — Agent conversationnel de création de blocs](specifications/92-agent-blocs.md)
- [ADR-0024 — Nuxt 4 full-stack pour le SaaS, sur branche parallèle](adr/0024-nuxt4-full-stack-saas.md)
- [ADR-0025 — Comptes Amazon Cognito eu-west-3, MFA TOTP et groupes](adr/0025-cognito-eu-west-3-mfa-groupes.md)
- [ADR-0026 — Données applicatives MySQL Alwaysdata via Drizzle (modèle de données)](adr/0026-mysql-alwaysdata-drizzle.md)
- [ADR-0027 — Stripe Billing encaisse, Abby émet les factures légales](adr/0027-stripe-billing-facturation-abby.md)
- [ADR-0028 — Déploiement Alwaysdata, dossier .output à la racine](adr/0028-deploiement-alwaysdata-output-racine.md)
- [ADR-0029 — Séparation stricte dashboard client et administration super admin](adr/0029-separation-dashboard-client-super-admin.md)
- [ADR-0030 — Synchronisation cloud local-first des projets éditeur, enveloppe versionnée sans migration](adr/0030-synchronisation-cloud-local-first.md)
- [ADR-0031 — Prix TTC et essai paramétrés par le propriétaire en base](adr/0031-prix-ttc-essai-proprietaire-base.md)
- [ADR-0032 — Éditeur déconnecté en mode démo, droits selon le plan](adr/0032-editeur-demo-deconnecte-droits-plan.md)
- [ADR-0033 — Prix Stripe sélectionnés en dropdowns admin](adr/0033-prix-stripe-selection-dropdown-admin.md)
- [ADR-0034 — Déploiement staging/production](adr/0034-deploiement-staging-tag-production-sans-tag.md)
- [ADR-0035 — Essai gratuit unique par compte et comparatif fusionné dans les cartes prix](adr/0035-essai-unique-comparatif-fusionne.md)
- [ADR-0036 — Changement de plan payant immédiat avec prorata, sans double abonnement](adr/0036-changement-plan-prorata-immediat.md)
- [ADR-0037 — Sessions de classe : code temporaire haché, projets hors quota personnel, jamais de cartes imbriquées](adr/0037-sessions-classe-code-temporaire.md)
- [ADR-0038 — Codes promo globaux/assignés synchronisés Stripe, feature flags supprimables](adr/0038-codes-promo-assignes-flags.md)
- [ADR-0039 — Canal vocal de classe : WebRTC maillage, signalisation SSE/POST par le serveur, TURN configurable, strictement optionnel](adr/0039-canal-vocal-webrtc-signalisation-serveur-turn.md)
- [ADR-0040 — IA locale Chrome LanguageModel : modèle dans le navigateur, préférence locale, RAG sur catalogues réels, repli mots-clés, aucun serveur](adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md)
- [ADR-0041 — Éditeur markdown des pages légales : marked + DOMPurify déjà dans le stack, WYSIWYG maison, images en base](adr/0041-editeur-markdown-pages-legales-marked-dompurify.md)
- [ADR-0042 — IA Gemini côté serveur via API Interactions et streaming SSE, clé en secret GitHub retranscrite dans .env, repli uniquement si IA locale indisponible et toggle activé](adr/0042-ia-gemini-serveur-interactions-streaming.md)
- [ADR-0043 — Synchronisation rôle/groupe Cognito par API admin SigV4 sans SDK, Cognito d'abord](adr/0043-synchronisation-roles-groupes-cognito-sigv4.md)
- [ADR-0044 — Génération SVG/Mermaid et réponses blocs uniquement dans la recherche Aide / Support, autres recherches IA bridées, rendu sanitisé strict](adr/0044-ia-aide-svg-mermaid-perimetre-bride.md)
- [ADR-0045 — Marque unique BrandMark, suffixe du titre en base réservé Classe & Pro, dashboard SSR via useRequestFetch](adr/0045-marque-unique-suffixe-titre-dashboard-ssr.md)
- [ADR-0046 — Modèle relationnel MySQL d’ArduinoBlock Studio](adr/0046-structure-donnees-projet.md)
- [ADR-0047 — Conversion et validation des propositions de l’agent de blocs](adr/0047-agent-blocs.md)

## Contraintes et limites

Les captures servent de référence visuelle. Elles ne démontrent pas à elles seules le succès du build Nuxt. Les documents « ADR » retracent des choix observables, sans inventer d’historique de discussions.

## Validation

Parcourir les liens relatifs depuis GitHub ; vérifier l’absence de liens cassés avec le script local de validation documentaire, si exécuté.

## Références

[Sources](../app/) · [Tests](../tests/) · [README racine](../README.md)

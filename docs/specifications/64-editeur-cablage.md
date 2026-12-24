---
id: "SPEC-64"
titre: "SPEC-64 — Éditeur de câblage Arduino Uno"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Éditeur de câblage Arduino Uno

## Contexte

Le studio programme l'Arduino Uno avec des blocs et sait analyser certaines ressources physiques, mais ne propose pas de représentation modifiable des connexions.

## Objectifs

Dessiner un câblage à partir de composants prédéfinis, modifier les broches et positions, synchroniser avec les blocs du programme, repérer les conflits et conserver le schéma avec chaque projet.

## Description

Un éditeur graphique responsive intégré à la zone de travail représente une Arduino Uno R3, ses ports numériques/analogiques, 5V et GND. Une palette de composants LED + résistance, bouton, servo, buzzer, potentiomètre, capteur ultrasonique et afficheur I²C permet d'ajouter des périphériques. Les liaisons s'affichent en SVG, leur point de départ suit la broche choisie et les périphériques sont déplaçables. Les prises des périphériques se modifient dans l'inspecteur ; une synchronisation crée des composants à partir des blocs équipés de broches statiques. Les modifications des signaux liés mettent à jour les blocs d'origine, sous réserve de validation. Les diagnostics signalent les conflits.

« Récupérer depuis les blocs » conserve le programme et le câblage existant. Les appels qui utilisent le même type de composant et les mêmes broches de signal partagent un périphérique, même s’il a été ajouté manuellement. Répéter la récupération laisse le schéma identique. Si une broche est occupée par un autre périphérique, l’éditeur signale le conflit et poursuit les autres ajouts. Seul l’ajout manuel peut choisir automatiquement une autre broche libre.

Jusqu’à 1 024 px, le canvas remplit la hauteur entre l’en-tête et le pied de page. La palette des composants s’ouvre à gauche, à la place des blocs. L’inspecteur s’ouvre à droite et les alertes en bas. Une seconde pression, un clic sur le fond ou Échap referme le panneau. Le simulateur reste accessible. Le cadrage, le zoom et le déplacement de la vue ne modifient ni les coordonnées des composants ni le cadrage de l’export SVG.

En démo, les modifications restent en mémoire et l’export SVG est désactivé. Avec un compte, les éléments du schéma sont stockés par projet, validés à l'import, puis inclus dans les fichiers projet exportés. Une action permet de télécharger le schéma au format SVG.

Le mode d'édition initial peut être demandé par l'URL : arriver sur l'éditeur avec le paramètre `?mode=wiring` (lien « Essayer l'éditeur de câblage » de la landing page, voir SPEC-68) sélectionne d'emblée le mode câblage, commutateur Blocs / Câblage en position Câblage et vue câblage affichée. Sans paramètre ou avec une valeur inconnue, l'éditeur s'ouvre en mode Blocs. Le basculement manuel du commutateur ne modifie pas l'URL.

## Contraintes et limites

Le schéma indique des connexions *logiques*. Il ne certifie pas la sécurité électrique, ne remplace pas la résistance de limitation des LED et n'exécute aucun simulateur SPICE. Seule l'Arduino Uno R3 est représentée. Les broches dynamiques, câbles matériels réels et modules hors catalogue ne peuvent pas être déduits des blocs. Le dessin ne modifie pas le firmware hors des champs reliés aux blocs.

## Validation

Tests unitaires de validation du schéma, conflits, extraction des blocs, import/export par projet et synchronisation des signaux (UNIT-WIRING-01 à 05). Tests Vue de la création, de l'inspecteur et du glisser-déposer des périphériques (COMP-WIRING-01 à 02). Scénario Playwright responsive E2E-WIRING-01 sur desktop, tablette et mobile. GitHub Actions complète exigée avant fusion.

## Références

[Validation des broches](60-validation-broches.md) · [Projets](56-gestion-projets.md)

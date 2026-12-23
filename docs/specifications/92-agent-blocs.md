---
id: "SPEC-92"
titre: "Agent conversationnel de création de blocs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Agent conversationnel de création de blocs

## Contexte

Dans les éditeurs de blocs et de câblage, le bouton flottant Agent IA permet de décrire un montage puis de préciser le comportement souhaité.

## Objectifs

Produire de vrais blocs modifiables, préserver le travail en cours et permettre une annulation en une seule opération.

## Description

Le robot apparaît en bas à droite. On le déplace dans les limites de l’écran au doigt, à la souris ou avec les flèches. Sur ordinateur, un clic ouvre ou réduit la fenêtre. Jusqu’à 1 024 px de largeur, le chat occupe tout l’écran avec une croix en haut à droite. Réduire la fenêtre conserve le brouillon et les échanges.

1. Décrire le programme ou partir d’un exemple. Entrée envoie la demande, Maj + Entrée ajoute une ligne.
2. Le modèle local est prioritaire s’il est prêt. En mode connecté, autoriser Gemini pour prendre le relais en cas d’indisponibilité ou d’échec. En mode démo, le robot et la fenêtre de conversation sont absents, même si le modèle local est prêt.
3. Chaque tour utilise les six messages précédents et la dernière proposition. « Inclure mon programme » fournit à la place le programme actif généré depuis les blocs. Si Gemini intervient, Google reçoit ce contexte.
4. L’agent répond à une question ou propose un aperçu. Une nouvelle demande permet d’ajuster la proposition. Ajouter fusionne les instructions dans Setup et Loop lorsque la structure et les broches le permettent. Remplacer change tout le programme. Ignorer écarte la proposition.
5. Les changements passent par l’historique de l’éditeur. Un changement de projet ou une nouvelle discussion efface la conversation en mémoire.

### Dictée facultative

Sur navigateur compatible, le micro lance une dictée en français après confirmation. Le navigateur peut traiter la voix à distance, indépendamment du choix de Gemini. L’application ne stocke aucun audio. À la fin de la dictée, le texte est ajouté au brouillon modifiable sans envoi automatique. Réduire le chat ou quitter l’onglet du navigateur annule l’écoute. La saisie au clavier reste disponible.

## Contraintes et limites

L’utilisateur doit arrêter la simulation avant application. Après une modification du programme, une nouvelle proposition est nécessaire. Le modèle ne compile pas et ne téléverse rien. Les limites de conversion de l’importateur Arduino s’appliquent. Le câblage reste inchangé.

## Validation

Les tests UNIT-AGENT-01 à 04 et E2E-AGENT-01 à 04 couvrent la validation, la reprise, les deux moteurs, le dialogue et l’annulation.

## Références

[Décision de conception](../adr/0047-agent-blocs.md) · [Panneau](../../app/components/BlockAgent.vue)

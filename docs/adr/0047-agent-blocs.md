---
id: "ADR-0047"
titre: "Conversion et validation des propositions de l’agent de blocs"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-23"
---

# Conversion et validation des propositions de l’agent de blocs

## Contexte

Le modèle local peut rester en téléchargement et les réponses générées peuvent contenir des instructions incompatibles avec les blocs disponibles.

## Objectifs

Partager les mêmes règles entre les moteurs et limiter la transmission du programme à une demande explicite.

## Description

Le navigateur vérifie la disponibilité du modèle français à chaque demande. Il attend au maximum 2,5 secondes pour cette vérification et 45 secondes pour la génération locale. Le relais optionnel utilise la session authentifiée et la clé Gemini du serveur. L’autorisation concerne la discussion en cours et reste indépendante de la recherche IA.

Les deux moteurs renvoient une explication et un sketch dans un objet JSON. L’importateur existant crée les identifiants et les relations parent-enfant. L’agent vérifie l’arbre et les conflits de broches et demande une correction au plus par moteur. L’aperçu utilise le composant de rendu des projets. Seule une action de l’utilisateur remplace l’arbre Pinia, en une opération.

Les deux moteurs utilisent les mêmes catalogues de blocs et de câblage. Les types et les connexions proviennent du projet actif. Le programme partagé est régénéré à chaque tour et reste distinct du brouillon. Une proposition identique après réimportation est refusée. Le contrôle de câblage signale les périphériques manquants et refuse une broche contradictoire pour un composant présent sauf si la demande indique explicitement la nouvelle broche. Une disparition de types de blocs entraîne une demande de correction puis, si elle persiste, un avertissement avant remplacement. Cette comparaison ne garantit pas l’équivalence du comportement.

Les références matérielles sont construites dans le module partagé à partir des définitions de câblage, du catalogue de blocs, des motifs de matrice et des conventions du simulateur. Le serveur reconstruit ces fiches avant tout appel à Gemini. Les broches par défaut, celles du projet et celles de la visualisation sont distinguées. Une nouvelle session locale reçoit toutes les fiches. Une correction au sein de la même session réutilise son contexte pour éviter de les dupliquer.

## Contraintes et limites

La requête accepte sept messages de 1 000 caractères maximum chacun et jusqu’à 40 composants. Le programme actif est limité à 24 000 caractères et le brouillon à 6 000 caractères. Une proposition contient au maximum 120 blocs. Les instructions non traduites sont refusées. Les broches numériques Uno valides hors des raccourcis de la palette restent visibles. Le serveur limite chaque compte à 20 requêtes par tranche de 10 minutes et demande à Gemini de ne pas stocker les interactions.

## Validation

Vérifier le refus hors session, le repli sans téléchargement, le traitement des réponses tardives, la validation et la restauration de l’état précédent.

## Références

[SPEC-92](../specifications/92-agent-blocs.md) · [Service](../../app/services/blockAgent.ts) · [API](../../server/api/ai/blocks.post.ts)

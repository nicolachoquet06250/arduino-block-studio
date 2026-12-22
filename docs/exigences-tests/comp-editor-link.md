---
id: "COMP-EDITOR-LINK"
titre: "Exigence de test — Liens de projet vers l’éditeur"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — Liens de projet vers l’éditeur

## Contexte

Le tableau de bord ouvre l’éditeur avec l’identifiant serveur d’un projet personnel. Un enseignant peut aussi consulter une copie locale du travail d’un élève.

## Objectifs

Attendre la session avant toute requête de projet et préserver l’isolation des copies de consultation.

## Description

- Fichier de test : [`tests/components/editorProjectLink.test.ts`](../../tests/components/editorProjectLink.test.ts)
- Nom / identification : `COMP-EDITOR-LINK: resolves cloud project links after sign-in and keeps teacher copies isolated`

Avec une session active, `?projet=42` déclenche une seule ouverture personnelle. Si `projetClasse` est également présent, seule la consultation enseignant est demandée. Aucun appel de projet n’est effectué en mode démo ni pour un identifiant nul, décimal ou supérieur à la plage entière sûre.

## Contraintes et limites

Le test remplace les appels au serveur par des espions. Les contrôles d’accès de l’API gardent la responsabilité des permissions.

## Validation

Exécuter `npx vitest run tests/components/editorProjectLink.test.ts`.

## Références

[Synchronisation des projets](../specifications/79-editeur-cloud-synchronisation.md) · [Index des exigences](README.md)

---
id: "ADR-0030"
titre: "Synchronisation cloud local-first des projets éditeur, enveloppe versionnée sans migration"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-23"
---

# Synchronisation cloud local-first des projets éditeur, enveloppe versionnée sans migration

## Contexte

La sauvegarde locale de l’éditeur connecté doit survivre à une panne réseau et à un refus d’import. Depuis [ADR-0032](0032-editeur-demo-deconnecte-droits-plan.md), seule une session vérifiée permet d’accéder aux projets persistants.

## Objectifs

Brancher l'éditeur au cloud du compte avec zéro perte, zéro migration de
base, et des limites de plan imposées par le serveur.

## Description

### Décision constatée

```mermaid
flowchart LR
S{Session vérifiée ?} -->|Non| D[Démo en mémoire]
  S -->|Oui| E[Éditeur connecté]
  E -->|écriture immédiate| L[(localStorage)]
  E -->|projet associé après 1,2 s| API["API /api/me/projects"]
  API -->|plafond du compte| DB[(MySQL projects.blocks)]
  API -->|ouverture validée| E
```

- En l’absence de session vérifiable au démarrage, la démo ne lit ni ne remplace la collection locale. Quitter la démo abandonne le travail temporaire.
- Une fois connecté, le premier projet local reste sur l’appareil tant qu’il n’est pas associé. L’utilisateur peut différer l’import des projets existants. Le choix « Plus tard » est mémorisé par compte.
- Une fois la synchronisation initialisée, la création d’un nouveau projet déclenche une tentative immédiate de copie cloud. Pour un projet associé, chaque modification est sauvegardée localement et relance le délai de 1,2 seconde avant envoi.

- Contenu cloud = enveloppe versionnée `arduino-block-studio-cloud` v1 dans
  la colonne JSON `projects.blocks` existante (blocs, fonction active,
  bibliothèques, câblage, `localId`) : aucune migration, anciens projets
  dashboard (`[]`) lisibles.
- Correspondance local ↔ cloud par compte dans le navigateur, reconstruisible
  via le `localId` embarqué ; import initial proposé, jamais imposé, borné
  par la limite du plan côté serveur, surplus conservé localement.
- Conflits multi-appareils : dernier enregistrement gagnant.

### Conséquences

Après connexion, une panne réseau ou un quota atteint laisse la copie sur l’appareil. Le retour en ligne relance une synchronisation signalée hors ligne. En cas de modifications concurrentes, la dernière écriture l’emporte.

### Autres options

- **Cloud-first** (éditeur sans copie locale) : rejeté, empêche le travail local hors ligne et risque la perte sur erreur réseau.
- **Nouvelle table de contenu / migration** : rejeté, la colonne JSON suffit
  et la production MySQL n'a pas à être migrée pour cette phase.
- **Fusion CRDT des blocs** : rejeté à ce stade, complexité disproportionnée
  pour un éditeur mono-utilisateur par projet.

## Contraintes et limites

Dernier-enregistrement-gagnant assumé ; historique `project_versions` non
branché ; taille bornée serveur (2 000 blocs, 2 Mo).

## Validation

Unitaires `saasCloudProject`, e2e E2E-SAAS-17/18, captures éditeur connecté.

## Références

[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) ·
[Format cloud](../../shared/saas/cloudProject.ts) · [Store projets](../../app/stores/projects.ts)

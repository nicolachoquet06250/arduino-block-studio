---
id: "ADR-0030"
titre: "Synchronisation cloud local-first des projets éditeur, enveloppe versionnée sans migration"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-17"
---

# Synchronisation cloud local-first des projets éditeur, enveloppe versionnée sans migration

## Contexte

L'éditeur historique est local-first : projets en localStorage, sauvegarde
immédiate à chaque modification, fonctionnement invité et hors-ligne. Le SaaS
vend des projets cloud synchronisés (SPEC-73/79) sans pouvoir casser ce
comportement ni perdre un projet existant à la première connexion.

## Objectifs

Brancher l'éditeur au cloud du compte avec zéro perte, zéro migration de
base, et des limites de plan imposées par le serveur.

## Description

### Décision constatée

```mermaid
flowchart LR
  E[Éditeur] -->|écriture immédiate| L[(localStorage)]
  E -->|débounce 1,2 s, projet mappé| API[API /api/me/projects]
  API -->|limite de plan, propriétaire illimité| DB[(MySQL projects.blocks JSON)]
  API -->|ouverture validée| E
  E -.->|hors-ligne : copie locale, reprise auto| API
```

- La copie navigateur reste la sauvegarde immédiate ; le cloud est la copie
  synchronisée du compte, alimentée en différé pour le projet actif mappé.
- Contenu cloud = enveloppe versionnée `arduino-block-studio-cloud` v1 dans
  la colonne JSON `projects.blocks` existante (blocs, fonction active,
  bibliothèques, câblage, `localId`) : aucune migration, anciens projets
  dashboard (`[]`) lisibles.
- Correspondance local ↔ cloud par compte dans le navigateur, reconstruisible
  via le `localId` embarqué ; import initial proposé, jamais imposé, borné
  par la limite du plan côté serveur, surplus conservé localement.
- Conflits multi-appareils : dernier enregistrement gagnant.

### Conséquences

Invité et hors-ligne inchangés ; aucun projet perdu en cas de limite,
d'erreur réseau ou de refus d'import. En contrepartie : pas de fusion de
conflits ni d'historique de versions dans cette phase ; deux appareils
modifiant le même projet simultanément se recouvrent (le dernier gagne).

### Autres options

- **Cloud-first** (éditeur sans copie locale) : rejeté, casse l'invité,
  l'hors-ligne et risque la perte sur erreur réseau.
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
`shared/saas/cloudProject.ts`

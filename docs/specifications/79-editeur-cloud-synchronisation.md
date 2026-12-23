---
id: "SPEC-79"
titre: "Éditeur branché au cloud : projets synchronisés, limites de plan, import local"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-17"
---

# Éditeur branché au cloud : projets synchronisés, limites de plan, import local

## Contexte

Phase « rendre le SaaS vendable de bout en bout » (demande Nicolas 2026-12-17 :
« ok enchaine sur la phase suivante »). Jusqu'ici l'éditeur ne connaissait que
les projets du navigateur (localStorage) et le dashboard listait des projets
cloud vides : le bénéfice vendu (projets retrouvés partout) n'existait pas.
Décision d'architecture : [ADR-0030](../adr/0030-synchronisation-cloud-local-first.md).

## Objectifs

- Connecté, retrouver ses projets cloud dans l'éditeur, les ouvrir et les
  enregistrer (contenu des blocs, fonction active, bibliothèques, câblage).
- Indicateur de synchronisation visible : enregistré, en cours, erreur,
  hors-ligne, invité.
- Limites de plan appliquées côté serveur, propriétaire illimité.
- Déconnecté en démo temporaire sans sauvegarde ; à la première connexion, proposition d'import des projets
  locaux sans aucune perte.

## Description

### Comportement

- **Compte connecté, local-first** : chaque modification est d'abord écrite dans le navigateur
  (comportement historique), puis synchronisée en différé (débounce 1,2 s)
  vers `PATCH /api/me/projects/:id` si le projet actif est mappé au cloud.
- **Indicateur** dans la barre de mode de l'éditeur (`data-cloud-state`) et
  section Cloud de la modale « Mes projets » : état, compte, plan, compteur
  `n/max`, bouton Réessayer en erreur/hors-ligne, lien plans si limite.
- **Ouverture cloud** : `GET /api/me/projects/:id` renvoie le contenu décodé ;
  il est validé par le format projet existant avant de toucher à l'éditeur,
  copié en local (mappé) puis restauré. Les anciens projets dashboard
  (`blocks: []`) s'ouvrent comme projets vides.
- **Création connectée** : tout nouveau projet local créé connecté (création,
  import `.ino`/`.hex`/JSON) reçoit immédiatement sa copie cloud ; renommage
  et suppression sont répercutés. Envoi manuel possible par projet local.
- **Navigateur vierge** — « Mon projet » reste sur cet appareil jusqu’à confirmation de l’import dans la modale. Reporter cet import ne consomme aucune place dans le cloud. L’indicateur affiche « Enregistré dans le cloud » uniquement si le projet actif est associé à une copie distante. Les projets créés ensuite se synchronisent même si la proposition reste ouverte.
- **Première connexion** : si des projets locaux non mappés existent, la modale
  propose « Importer dans le cloud » (`POST /api/me/projects/import`, en masse,
  anti-doublon par `localId` embarqué) ou « Plus tard » (refus mémorisé par
  compte). Rien n'est supprimé localement, même en cas de limite atteinte :
  le surplus est signalé et reste dans le navigateur.
- **Hors-ligne** : échec réseau ou `navigator.onLine` faux → état hors-ligne,
  copie locale conservée, reprise automatique à l'événement `online` ou via
  Réessayer.

### Données et règles métier

- Contenu stocké dans la colonne JSON `projects.blocks` existante (aucune
  migration) : enveloppe versionnée `arduino-block-studio-cloud` v1
  (`shared/saas/cloudProject.ts`) contenant nom, blocs, fonction active,
  bibliothèques, câblage, `localId` d'origine et date.
- Correspondance local ↔ cloud persistée par compte dans le navigateur et
  reconstruisible depuis le `localId` embarqué (autre navigateur).
- Limite serveur sur `POST /api/me/projects` et l'import : `maxCloudProjects`
  du plan (Découverte 3 en base — divergence maquette 5 **non tranchée**),
  `null` = illimité (Maker, Classe & Pro, propriétaire toujours illimité).
  Erreur 403 `CLOUD_LIMIT` explicite, projets locaux conservés.
- Validation serveur du contenu : structure, 2 000 blocs max, 2 Mo max.
- Isolation : toutes les routes filtrent par l'utilisateur du jeton ;
  un identifiant d'autrui renvoie 404.

### Erreurs et cas limites

- Session absente (401) : mode démo systématique (état `demo`), projets en mémoire uniquement, sans restauration locale, copie du code, export, compilation, téléversement, cloud ni import de sketch avec bandeau explicite ([ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md)). Connecté, `/api/auth/session` renvoie les droits d'éditeur du plan réel.
- Limite atteinte à la création : projet local conservé, erreur visible avec
  lien vers les plans, aucun blocage de l'édition locale.
- Conflit multi-appareils : dernier enregistrement gagnant (pas de fusion) —
  limite assumée, documentée dans ADR-0030.

## Contraintes et limites

Pas d'historique de versions cloud dans cette phase (table
`project_versions` existante non branchée), pas de partage temps réel, pas de
fusion de conflits. Le prix et la limite Découverte définitifs restent à
trancher par Nicolas.

## Validation

`tests/unit/saasCloudProject.test.ts` (enveloppe, limites, plan d'import),
e2e E2E-SAAS-17 (éditeur connecté, ouverture cloud) et E2E-SAAS-18
(première connexion, import sans perte) en mode dev documenté.

Session de classe active : tout nouveau projet créé dans l'éditeur est enregistré dans la classe rejointe, hors quota personnel ([SPEC-81](81-sessions-classe-plusieurs.md)) ; bandeau d'état dans l'éditeur.

## Références

[SPEC-73](73-saas-vue-ensemble-plans.md) · [SPEC-75](75-dashboard-client.md) ·
[ADR-0030](../adr/0030-synchronisation-cloud-local-first.md) ·
`shared/saas/cloudProject.ts` · `app/stores/projects.ts` ·
`app/services/cloudProjects.ts` · `server/api/me/[...path].ts`

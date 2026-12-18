---
id: "SPEC-81"
titre: "Sessions de classe à plusieurs : code enseignant, projets de classe, préférences et aide"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-18"
---

# Sessions de classe à plusieurs : code enseignant, projets de classe, préférences et aide

## Contexte

Demandes Nicolas du 2026-12-18 : en Découverte, un bouton
« Rejoindre une session à plusieurs » dans le dashboard pour saisir le
code fourni par l'enseignant ; tant que la session est activée, tout
projet créé est enregistré dans le cloud dans la classe associée au
code. En Classe & Pro, un onglet « Projets par classe ». Même lot :
préférences de thème en cartes Clair / Système / Sombre (maquette
fournie), onglet Aide / Support redesigné et aéré, et règle générale
indispensable : **jamais de cartes imbriquées**. Décisions :
[ADR-0037](../adr/0037-sessions-classe-code-temporaire.md).

## Objectifs

- Enseignant Classe & Pro (et propriétaire) : créer/gérer ses classes,
  générer un code de session, l'activer/désactiver, voir les
  participants, consulter les projets de ses classes regroupés par
  classe avec l'auteur élève.
- Élève Découverte (et Maker) : rejoindre par code, état visible,
  quitter ; ses nouveaux projets vont dans la classe pendant la
  session, au-delà de son quota personnel.
- Sécurité serveur de bout en bout, sans collecter de données
  supplémentaires sur les élèves.

## Description

### Parcours enseignant

- Onglet « Ma classe » (Classe & Pro / propriétaire, 403 serveur
  sinon) : création, renommage, suppression de classes ; par classe,
  génération d'un code de session (durée 2, 8 ou 24 h, 8 h par
  défaut), régénération (rotation : l'ancien code cesse de
  fonctionner), activation/désactivation, participants de la session
  (nom affiché, état, nombre de projets — jamais l'email).
- Le code (12 caractères, `XXXX-XXXX-XXXX`) n'est affiché qu'une
  seule fois, à la génération : seule son empreinte SHA-256 est en
  base. Perdu = régénération. Le suffixe (4 derniers caractères)
  identifie le code en cours.
- Onglet « Projets par classe » : projets cloud regroupés par classe,
  auteur élève, nombre de blocs, dates ; « Consulter » (lecture
  seule) et « Ouvrir dans l'éditeur » (copie locale de consultation,
  jamais renvoyée à l'élève).

### Parcours élève

- Vue d'ensemble du dashboard : carte « Session à plusieurs » avec le
  bouton « Rejoindre une session à plusieurs » ouvrant la saisie du
  code (casse, espaces et tirets tolérés).
- Code valide + session active : session rejointe, bandeau d'état
  visible (dashboard, Mes projets, éditeur), bouton « Quitter la
  session ». Rejoindre une autre session remplace la précédente.
- **Tant que la session est activée, tout projet créé** (dashboard,
  éditeur, import local) est enregistré dans le cloud dans la classe
  (`projects.class_id` + `class_session_id`), visible par
  l'enseignant, et **ne consomme pas le quota personnel Découverte**
  (3 projets) — choix documenté : sans cela, un élève au quota plein
  ne pourrait pas travailler en classe. Plafond anti-abus dédié :
  30 projets par élève et par session.
- Session désactivée, expirée ou code invalide : erreurs explicites
  distinctes, projets existants toujours conservés sur le compte de
  l'élève ; les créations suivantes redeviennent personnelles et le
  quota du plan s'applique de nouveau. L'élève peut toujours ouvrir,
  modifier et supprimer ses projets de classe.

### Préférences, aide, cartes

- Préférences : cartes Clair / Système / Sombre avec aperçu miniature
  de l'interface en CSS pur, sélection entourée en teal avec coche,
  radios natifs accessibles au clavier, texte « Système suit
  automatiquement le thème de votre appareil. », bouton Enregistrer
  en bas à droite. Le thème est appliqué dès l'enregistrement,
  persisté en base (`users.theme_preference`) et partagé avec la
  home. Écart assumé par rapport à la maquette : pas de grande carte
  « Apparence » autour des cartes thèmes (règle ci-dessous).
- Aide / Support : en-tête aéré, cartes de démarrage rapide
  (documentation, éditeur, abonnement, sécurité), FAQ en accordéons
  lisibles, encadré de contact — contenu réel uniquement, aucun
  délai/canal/service promis qui n'existe pas (pas d'adresse support
  inventée).
- **Jamais de cartes imbriquées** (règle Nicolas indispensable) :
  conteneurs d'onglet plats (dashboard, administration), shell public
  et pages légales aplatis, listes en lignes séparées, cartes simples
  uniquement (thèmes, aide, classes, projets par classe).

### Données et règles métier

```mermaid
erDiagram
  users ||--o{ classes : "enseigne"
  classes ||--o{ class_sessions : "sessions"
  class_sessions ||--o{ class_session_participants : "participants"
  users ||--o{ class_session_participants : "rejoint"
  classes ||--o{ class_members : "membres"
  users ||--o{ projects : "auteur"
  classes ||--o{ projects : "projets de classe"
  class_sessions ||--o{ projects : "créés pendant"
```

- Nouvelles tables `class_sessions` (code haché, suffixe, statut,
  expiration) et `class_session_participants` (jonction/départ) ;
  `projects.class_session_id` ajouté ; migration Drizzle générée
  `0005_sessions-classe`. `classes` et `class_members` existants
  réutilisés ; le `join_code` historique permanent ne sert plus à
  rejoindre.
- Droits vérifiés serveur à chaque route : enseignant = plan
  `classesEnabled` (Classe & Pro / propriétaire), ne voit que ses
  classes ; élève ne voit que ses projets et sa session ; un
  identifiant d'autrui renvoie 404/403, jamais la donnée.
- Audit : création/renommage/suppression de classe, génération,
  activation, désactivation, jonction, départ, consultation de projet
  (`audit_log`).

```mermaid
sequenceDiagram
  actor E as Enseignant (Classe & Pro)
  actor S as Élève (Découverte)
  E->>API: POST /api/me/classes/:id/session (durée)
  API-->>E: code affiché une fois (empreinte en base)
  S->>API: POST /api/me/class-session/join (code)
  API-->>S: session active rejointe
  S->>API: POST /api/me/projects (création)
  API-->>S: projet dans la classe, hors quota personnel
  E->>API: GET /api/me/class-projects
  API-->>E: projets regroupés par classe, auteur élève
  E->>API: POST .../session/:id/deactivate
  API-->>S: session désactivée, projets conservés
```

## Contraintes et limites

- **Élèves mineurs** : aucune donnée supplémentaire collectée (compte
  existant, dates de jonction/départ, projets créés). Point légal à
  valider par Nicolas avant ouverture réelle aux classes : âge de
  consentement numérique, information des représentants légaux,
  rôle de l'établissement, durées de conservation et mentions dans
  les pages légales (actuellement en brouillon).
- Le code perdu ne peut pas être réaffiché (empreinte seule) :
  régénération. La limitation des tentatives de jonction est en
  mémoire du processus (le code de 60 bits reste la protection
  principale) ; un limiteur partagé sera nécessaire en multi-instance.
- Pas de co-édition temps réel : « à plusieurs » = même classe, même
  session, projets individuels visibles par l'enseignant.
- Décisions à valider : plafond 30 projets/session, durées proposées,
  suppression de classe (projets conservés chez les élèves), accès
  Maker à la jonction (ouvert, Découverte visé en premier).

## Validation

Unitaires `UNIT-SAAS-CLASSE-01..06`, composants
`COMP-SAAS-CLASSE-01..07`, e2e `E2E-SAAS-27` (parcours complet
enseignant → élève au quota plein → projet de classe → consultation
→ désactivation) et `E2E-SAAS-28` (thèmes appliqués/persistés, aide
aérée). Captures dashboard Découverte, saisie du code, Ma classe,
Projets par classe, Préférences et Aide avant/après vérifiées
visuellement. Suites complètes et CI de la PR #112.

## Références

[SPEC-73](73-saas-vue-ensemble-plans.md) ·
[SPEC-75](75-dashboard-client.md) ·
[SPEC-79](79-editeur-cloud-synchronisation.md) ·
[ADR-0037](../adr/0037-sessions-classe-code-temporaire.md) ·
`shared/saas/classSession.ts` · `server/utils/classSessions.ts` ·
`server/api/me/[...path].ts` · `app/pages/dashboard.vue`

---
id: "ADR-0037"
titre: "Sessions de classe : code temporaire haché, projets hors quota personnel, jamais de cartes imbriquées"
type: adr
statut: adopté
mise_a_jour: 2026-12-18
---

# Sessions de classe : code temporaire haché, projets hors quota personnel, jamais de cartes imbriquées

## Contexte

Le modèle existant avait `classes` (avec un `join_code` permanent
faible, `Math.random`, 6 caractères), `class_members` inutilisé et
`projects.class_id` jamais renseigné ; l'onglet « Ma classe » listait
des classes sans aucun parcours élève. Nicolas demande le 2026-12-18
le parcours complet par code de session, l'onglet « Projets par
classe », les préférences en cartes de thème, l'aide redesignée et,
règle générale indispensable, aucune carte imbriquée.

## Objectifs

Un code de session sûr et révocable, des projets de classe qui
fonctionnent même quota Découverte plein, un cloisonnement serveur
strict, et une hiérarchie visuelle plate dans toute l'app SaaS.

## Description

### Décision constatée

- **Session, pas code permanent** : nouvelles tables
  `class_sessions` et `class_session_participants`, réutilisation de
  `classes` / `class_members` / `projects.class_id`, ajout de
  `projects.class_session_id` (migration Drizzle générée 0005). Une
  session active par classe ; générer un code désactive la
  précédente (rotation) ; activation/désactivation et expiration
  (2/8/24 h) prennent effet immédiatement côté serveur.
- **Code secret** : 12 caractères sur alphabet sans ambiguïté
  (32 symboles, 60 bits), génération cryptographique, **empreinte
  SHA-256 seule en base**, affichage unique à la génération, suffixe
  d'identification, tentatives de jonction limitées par compte.
- **Quota** : les projets créés pendant une session active
  appartiennent à la classe et ne consomment pas le quota personnel
  (Découverte 3, illimité Maker / Classe & Pro / propriétaire) ;
  plafond anti-abus de 30 par participant et par session, conservé
  pour tous les plans car il borne le cloud de la classe, pas le
  compte. Hors session, le quota personnel s'applique de nouveau ;
  les projets de classe restent au participant.
- **Jonction tous plans** (précision Nicolas 2026-12-18 : « je dois
  pouvoir rejoindre une session via un code peu importe le plan que
  j'ai ») : tout compte connecté peut rejoindre la session d'un
  autre enseignant, quel que soit son plan ; le bouton du dashboard
  est visible sans condition de plan et le serveur n'exige aucun
  plan (`classSessionJoinDecision`). Créer ses classes reste
  réservé à `classesEnabled` ; refus propre classe, session
  désactivée/expirée, code invalide et tentatives limitées
  inchangés. Alternative écartée : réserver la jonction à
  Découverte/Maker (état initial, bouton masqué en Classe & Pro).
- **Consultation enseignant** en lecture seule ; ouverture éditeur
  sur copie locale non synchronisée vers l'élève.
- **Jamais de cartes imbriquées** : conteneurs plats, séparateurs,
  cartes feuilles uniquement — y compris Préférences (écart assumé
  par rapport à la maquette qui montrait une grande carte Apparence)
  et Aide / Support.

### Conséquences

- Code perdu = régénération (impossible à réafficher, par design).
- Limiteur de tentatives en mémoire du processus : à externaliser
  si multi-instance.
- Le thème du compte s'applique au dashboard dès l'enregistrement et
  au chargement ; Système suit l'appareil.
- Point légal mineurs ouvert avant ouverture réelle (SPEC-81).

### Autres options

- Réutiliser le `join_code` permanent : rejeté (non révocable, faible,
  pas d'expiration ni d'activation).
- Stocker le code en clair pour le réafficher : rejeté (fuite base =
  toutes les sessions ouvertes).
- Compter les projets de classe dans le quota Découverte : rejeté
  (bloque l'élève au quota plein, contraire à la demande).

## Contraintes et limites

Aucune co-édition temps réel. Aucune donnée élève supplémentaire.
Validation MySQL réelle à la migration de déploiement (manuel,
hors ce lot) ; parcours vérifié en mode dev documenté.

## Validation

`UNIT-SAAS-CLASSE-01..07`, `COMP-SAAS-CLASSE-01..08`,
`E2E-SAAS-27`, `E2E-SAAS-28`, `E2E-SAAS-31` (jonction tous plans),
captures vérifiées, suites complètes et CI de la PR #112.

## Références

[SPEC-81](../specifications/81-sessions-classe-plusieurs.md) ·
[SPEC-75](../specifications/75-dashboard-client.md) ·
[ADR-0026](0026-mysql-alwaysdata-drizzle.md) ·
`shared/saas/classSession.ts` · `server/db/schema.ts`

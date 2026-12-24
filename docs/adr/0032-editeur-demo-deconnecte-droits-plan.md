---
id: "ADR-0032"
titre: "Éditeur déconnecté systématiquement en mode démo, droits connectés selon le plan"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-17"
---

# Éditeur déconnecté en mode démo, droits selon le plan

## Contexte

Demande Nicolas 2026-12-17 : retirer la mention « sans compte » de la
home ; le bouton « Essayer gratuitement » d'en-tête déconnecté pointe
vers la connexion et devient, connecté, la vignette
profil/déconnexion des autres pages ; le bouton dans la page et les
liens câblage (« Voir le câblage », « Ouvrir l'éditeur de câblage »)
ouvrent une démo de l'éditeur sans compte, compilation et
téléversement désactivés. Précision du même jour : « L'éditeur en mode
déconnecté est systématiquement le mode demo ! En mode connecté, ça
dépendra du plan de l'utilisateur ».

## Objectifs

Un seul modèle de droits d'éditeur, décidé côté serveur depuis le plan
réel, appliqué côté client (boutons désactivés, message clair) et
revérifié côté serveur (session, limites cloud, partage, classes).
Aucun nouveau modèle tarifaire : lecture cohérente des plans existants
(SPEC-73, grille tarifaire home).

## Description

### Décision

```mermaid
flowchart LR
  V[Visiteur déconnecté] -->|home page / câblage / accès direct| DEMO[Éditeur démo<br/>blocs + câblage + simulation + débogage]
  V -->|CTA en-tête| LOGIN[/connexion/]
  DEMO -.->|compilation, téléversement,<br/>sauvegarde, export et import .ino/.hex désactivés| LOGIN
  U[Utilisateur connecté] --> SESS[/api/auth/session<br/>plan + droits éditeur/]
  SESS --> ED[Éditeur selon plan]
  ED --> API[API revérifie<br/>cloud, partage, classes]
```

| Capacité éditeur | Démo (déconnecté) | Découverte | Maker | Classe & Pro | Propriétaire |
|---|---|---|---|---|---|
| Blocs, câblage, simulateur, code C++ | Oui | Oui | Oui | Oui | Oui |
| Débogage pas à pas | Oui | Oui | Oui | Oui | Oui |
| Sauvegarde locale et export JSON ou SVG | Non | Oui | Oui | Oui | Oui |
| Copie du code et téléchargement .ino | Non | Oui | Oui | Oui | Oui |
| Série USB et graphique associé | Non | Oui | Oui | Oui | Oui |
| Compilation WASM | Non | Oui | Oui | Oui | Oui |
| Téléversement USB | Non | Oui | Oui | Oui | Oui |
| Projets cloud | Non | Limité (3 en base) | Illimité | Illimité | Illimité |
| Import .ino/.hex | Non | Non | Oui | Oui | Oui |
| Partage de projets | Non | Non | Oui | Oui | Oui |
| Classes | Non | Non | Non | Oui | Oui |
| Historique de versions | Non | 5 (donnée plan) | Illimité | Illimité | Illimité |

- Source de vérité partagée : `shared/saas/editorRights.ts`
  (`editorRightsFor(planCode, isOwner)`), exposée par
  `/api/auth/session` et `/api/me/projects`. Le navigateur affiche et
  désactive, il ne décide jamais des droits.
- État client fermé par défaut (`app/stores/editorAccess.ts`) : démo
  non résolue au chargement, compilation/téléversement désactivés tant
  que la session serveur n'a pas prouvé connexion et plan. Session
  absente (401) ou injoignable, la démo reste en mémoire uniquement.
- Gardes au niveau des stores compilation/USB en plus des boutons
  désactivés : aucun contournement par l'UI.
- `?demo=1` (et `&mode=wiring`) est le point d'entrée home ; connecté,
  les droits du plan s'appliquent quel que soit le lien d'arrivée —
  la démo ne dégrade jamais un compte connecté.
- Serveur : limites cloud existantes (SPEC-79), classes Classe & Pro
  existantes, partage désormais refusé (403 `PLAN_SHARING`) aux plans
  sans `sharingEnabled`. L'import .ino/.hex est local au navigateur :
  garde client uniquement, aucun endpoint serveur à revérifier.

### À valider par Nicolas

- Import .ino/.hex et partage réservés Maker+ : lecture de la grille
  tarifaire home et de l'aide dashboard, appliquée telle quelle.
- Historique de versions, moniteur série avancé, LED Matrix/LCD
  avancés : annoncés dans la grille mais sans fonctionnalité éditeur
  distincte à verrouiller aujourd'hui — non appliqués, à trancher
  quand ces fonctions existeront.
- Plafond Découverte : 3 projets cloud en base contre 5 dans la
  maquette home — divergence déjà connue, non tranchée ici.

## Contraintes et limites

La compilation et le téléversement sont locaux au navigateur (WASM,
Web Serial) : le serveur ne peut pas les revérifier, la garde est
client (boutons + stores) et la session décide des droits affichés.
Les essais ne lisent et ne modifient aucune collection de projets du navigateur.
Quitter ou recharger l’éditeur efface les essais. Les anciens projets restent
disponibles après authentification. La sélection, le glisser-déposer du texte,
le menu contextuel et la copie sont bloqués dans l’aperçu C++ de la démo.
Le code affiché côté client reste accessible aux outils de développement.

## Validation

Tests unitaires de la matrice de droits, composants démo/plans et
vignette home, e2e home déconnectée/connectée et éditeur
démo/Découverte, suites compilation/import/USB connectées en Maker ou
Découverte. Commandes : typecheck, unit, composants, e2e, build,
agents, exigences.

## Références

[SPEC-68](../specifications/68-landing-page.md) ·
[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) ·
[SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) ·
`shared/saas/editorRights.ts` · `app/stores/editorAccess.ts`

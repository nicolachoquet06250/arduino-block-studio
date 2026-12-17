---
id: "ADR-0028"
titre: "ADR-0028 — Déploiement Alwaysdata, dossier .output à la racine"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-16"
---

# ADR-0028 — Déploiement Alwaysdata, dossier .output à la racine

## Contexte

Nuxt 4 full-stack ([ADR-0024](0024-nuxt4-full-stack-saas.md)) exige un serveur Node
et MySQL ([ADR-0026](0026-mysql-alwaysdata-drizzle.md)) ; GitHub Pages, qui sert le
produit actuel, ne convient pas au SaaS. Nicolas a décidé le 2026-12-16 un **site
Alwaysdata Node dédié**, déployé par GitHub Actions. Le pipeline cible est décrit
en [SPEC-78](../specifications/78-deploiement-alwaysdata.md) ; le workflow est un
lot ultérieur et rien n'est déployé au lot 1.

## Objectifs

Un déploiement reproductible depuis la branche SaaS, une configuration régénérée
depuis des secrets individuels, et un démarrage serveur sans ambiguïté sur
l'arborescence déployée.

## Description

### Décision constatée

- **Site Alwaysdata Node dédié** au SaaS (domaine **à choisir** ; tout domaine cité
  en exemple n'est qu'un exemple).
- Le dossier **`.output/` lui-même est à la racine du déploiement** : on transfère
  le dossier, on ne l'aplatit pas en copiant son contenu à la place. Le site
  démarre avec **`.output/server/index.mjs`**.
- Pipeline GitHub Actions (lot ultérieur) : tests, build Nuxt 4, **migrations
  Drizzle bloquantes** (échec = déploiement bloqué), variables runtime
  **générées par le pipeline depuis les secrets GitHub Actions** (décision
  Nicolas 2026-12-17) : le job deploy produit `.env`, le transfère
  à côté de `.output/` et le plugin Nitro `server/plugins/runtime-env.ts`
  le charge au démarrage, le serveur construit ne lisant pas `.env` tout
  seul ; secrets en **secrets GitHub Actions individuels**
  (noms listés en
  [SPEC-78](../specifications/78-deploiement-alwaysdata.md)), transfert par
  **scp-action**, **redémarrage via l'API REST Alwaysdata**, vérification que le
  site répond.
- Rien n'est publié sur `gh-pages` depuis la branche SaaS ; `main` reste gelée
  pendant le chantier.

### Conséquences

- L'arborescence serveur est exactement celle du build Nuxt : pas de chemins
  réécrits, pas de divergence entre build local et production sur la structure.
- La configuration ne vit que dans les secrets GitHub Actions : le pipeline
  génère `.env` (un secret par variable, jamais de `.env` entier
  stocké en secret unique), le transfère avec `.output/` en permissions
  restreintes, et le plugin Nitro le charge au démarrage. Rien dans le champ
  « Environnement » Alwaysdata ni en `.env` manuel ; `.env` reste réservé au
  développement local. Rotation = changer le secret puis relancer le
  pipeline.
- Le redémarrage par API rend le déploiement entièrement automatisable depuis le
  pipeline, sans connexion manuelle au panneau Alwaysdata.
- L'accès GitHub de Muse n'a pas la permission `workflows` : le fichier de
  workflow du lot déploiement devra être créé par Nicolas ou un accès disposant de
  cette permission.

### Autres options

- Aplatir `.output/` à la racine (copier son contenu) : écarté explicitement par
  Nicolas pour ce SaaS — le dossier `.output/` reste à la racine du déploiement,
  démarrage `.output/server/index.mjs`.
- Héberger le SaaS ailleurs qu'Alwaysdata : écarté — MySQL et site Node au même
  endroit, hébergeur déjà retenu par Nicolas pour ce projet.
- Déploiement manuel par FTP/SSH depuis un poste : écarté — non reproductible,
  secrets et migrations hors pipeline.

## Contraintes et limites

Décision adoptée le 2026-12-16, implémentation en lot ultérieur : ni site
Alwaysdata, ni workflow, ni secret n'existent au lot 1 pour ce SaaS. La procédure
de retour arrière (redéploiement du `.output/` précédent) sera documentée au lot
déploiement.

## Validation

Lot déploiement : pipeline vert de bout en bout, `.output/` vérifié tel quel à la
racine, démarrage `.output/server/index.mjs`, migration en échec bloquant le
déploiement, redémarrage API effectif, site répondant après déploiement. Aucune de
ces validations au lot 1.

## Références

[SPEC-78 — Déploiement Alwaysdata (pipeline et noms de secrets)](../specifications/78-deploiement-alwaysdata.md) ·
[SPEC-73 — Vue d'ensemble SaaS et plans](../specifications/73-saas-vue-ensemble-plans.md) ·
[ADR-0024 — Nuxt 4 full-stack](0024-nuxt4-full-stack-saas.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle](0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0011 — Branche de build GitHub Pages (produit actuel)](0011-branche-build-github-pages.md)

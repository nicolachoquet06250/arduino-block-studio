---
id: "SPEC68-LANDING-U02"
titre: "Exigence de test — landing page: every call to action opens the editor on /editor"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: every call to action opens the editor on /editor

## Contexte

Les boutons « Essayer gratuitement » et « Lancer l'éditeur » sont les appels à l'action
de la landing page. L'éditeur vit désormais sur `/editor` ; ces liens doivent y mener,
et ne doivent pas pointer vers la racine (qui sert la landing).

## Objectifs

Valider le comportement : every call to action opens the editor on /editor.

## Description

### Exigence et résultat attendu

Le comportement « every call to action opens the editor on /editor » est vérifié
automatiquement : chaque lien « Essayer gratuitement » et « Lancer l'éditeur » a pour
`href` l'URL de l'éditeur (`base + 'editor/'`), différente de la racine.

### Réalisation automatisée

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-02: every call to action opens the editor on /editor`
- Identifiant : `SPEC68-LANDING-U02`
- Niveau : Vitest composants
- Préconditions : composant monté seul, sans store
- Résultat attendu : assertions du test associées validées

### Traçabilité

[Spécification SPEC-68](../specifications/68-landing-page.md).

## Contraintes et limites

Les liens sont de vrais liens `<a href>`, pas des boutons sans action.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et la CI.

## Références

[Spécification](../specifications/68-landing-page.md) · [Test](../../tests/components/landingPage.test.ts) · [Registre](README.md)

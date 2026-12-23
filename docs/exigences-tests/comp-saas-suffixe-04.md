---
id: "COMP-SAAS-SUFFIXE-04"
titre: "Exigence de test — marque publique et marque de l’éditeur, suffixe et titre de documentation"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — marque publique et marque de l’éditeur, suffixe et titre de documentation

## Contexte

Marque unique, suffixe du titre Classe & Pro et dashboard SSR
(demandes Nicolas 2026-12-20) : [SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md).

## Objectifs

Valider automatiquement : marque publique et marque de l’éditeur, suffixe et titre de documentation.

## Description

### Scénario associé

- Fichier de test : [`tests/components/brandMark.test.ts`](../../tests/components/brandMark.test.ts)
- Nom / identification : `COMP-SAAS-SUFFIXE-04: marque publique et marque de l’éditeur, suffixe et titre de documentation`
- La marque publique affiche le pictogramme Figma et ArduinoBlock avec le suffixe du compte. L’éditeur conserve ses dimensions. Dans la documentation, le lien de la marque utilise `BrandMark` et reprend le suffixe du compte via `brandHeaderLine(docsTitleSuffix)`. Les données du dashboard sont disponibles dès le rendu serveur.

## Contraintes et limites

Comptes démo du mode dev, aucune donnée réelle. Jamais de cartes
imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) · [Index des exigences](README.md)

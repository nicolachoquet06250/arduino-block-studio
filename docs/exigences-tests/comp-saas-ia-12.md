---
id: "COMP-SAAS-IA-12"
titre: "Exigence de test — incompatible, barres vertes si critère OK, rouges sinon, grise si non mesurable"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — incompatible, barres vertes si critère OK, rouges sinon, grise si non mesurable

## Contexte

Recherche par IA locale Chrome LanguageModel (demandes Nicolas
2026-12-19, indicateurs par critère : « les barres seront rouge ou
verte selon si le critère est OK ou non ») :
[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md),
[ADR-0040](../adr/0040-ia-locale-chrome-languagemodel-sans-serveur.md).
API `LanguageModel` et signaux d'appareil simulés : aucun vrai modèle
Gemini Nano dans l'environnement de test.

## Objectifs

Valider automatiquement : incompatible, barres vertes si critère OK, rouges sinon, grise si non mesurable.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasLocalAiSearch.test.ts`](../../tests/components/saasLocalAiSearch.test.ts)
- Nom / identification : `COMP-SAAS-IA-12: incompatible, barres vertes si critère OK, rouges sinon, grise si non mesurable`
- Résultat attendu : comportement décrit par le titre, vérifié par le test associé (barre verte si le critère est OK, rouge sinon, grise sans verdict si le critère est non mesurable ou non concluant ; mesuré, estimé et non mesurable distingués, aucun chiffre inventé).

## Contraintes et limites

API Chrome et signaux navigateur simulés, aucune donnée réelle, aucun
téléchargement réel. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-83](../specifications/83-recherche-ia-locale-languagemodel.md) · [Index des exigences](README.md)

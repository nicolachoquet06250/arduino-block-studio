---
id: "E2E-SAAS-41"
titre: "Exigence de test — historique immuable des versions légales, restauration en brouillon, acceptation CGV enregistrée"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — historique immuable des versions légales, restauration en brouillon, acceptation CGV enregistrée

## Contexte

Historique immuable, restauration en brouillon, acceptation CGV
versionnée, pied de page public daté :
[SPEC-84](../specifications/84-pages-legales-editables-markdown.md).

## Objectifs

Valider automatiquement : historique immuable des versions légales, restauration en brouillon, acceptation CGV enregistrée.

## Description

Les trois comptes utilisent le même serveur de test afin de vérifier la version des CGV publiée dans cette session.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-41: historique immuable des versions légales, restauration en brouillon, acceptation CGV enregistrée`
- Résultat attendu : anciennes versions conservées et restaurables en brouillon sans republication silencieuse, acceptation refusée sans case ou mauvaise version, enregistrée avec utilisateur/version/horodatage/session Checkout, readonly en consultation seule.

## Contraintes et limites

Comptes dev uniquement, aucune donnée réelle. Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la CI de la PR #112.

## Références

[SPEC-84](../specifications/84-pages-legales-editables-markdown.md) · [Index des exigences](README.md)

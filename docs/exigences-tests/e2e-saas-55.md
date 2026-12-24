---
id: "E2E-SAAS-55"
titre: "Exigence de test — douze vues admin, navigation, thèmes et annulation avant écriture"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — douze vues admin, navigation, thèmes et annulation avant écriture

## Contexte

Les onze rubriques de l’administration et la confirmation des actions sensibles partagent la navigation et la préférence de thème du compte.

## Objectifs

Vérifier la navigation en clair et sombre, le filtrage des comptes et des projets, l’export CSV et l’absence de requête d’écriture après annulation.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-55: douze vues admin, navigation, thèmes et annulation avant écriture`

1. Se connecter avec le compte propriétaire et son code TOTP. Vérifier la mention des données d’exemple du serveur local.
2. En clair puis en sombre, ouvrir les onze rubriques. Vérifier le fond, le titre, la section courante et la largeur du document. Sur mobile, vérifier aussi le repli du menu au clavier.
3. Demander l’attribution du rôle Support. Vérifier la cible, le rôle et la largeur du dialogue. Annuler par le bouton puis par Échap. La sélection est conservée et aucune écriture ne part vers l’API admin.
4. Filtrer puis réinitialiser les projets depuis la recherche de l’en-tête sur grand écran. Rechercher un compte, exporter les résultats et vérifier les adresses incluses et exclues. Ouvrir la modération depuis la fiche et vérifier le compte présélectionné.

## Contraintes et limites

Le scénario utilise les comptes de démonstration et le stockage en mémoire. Les écritures confirmées sont couvertes par [E2E-SAAS-29](e2e-saas-29.md) et [E2E-SAAS-48](e2e-saas-48.md).

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-55"` sur ordinateur, tablette et mobile.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)

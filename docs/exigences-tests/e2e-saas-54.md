---
id: "E2E-SAAS-54"
titre: "Exigence de test — isolation des préférences, export et changement de mot de passe"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — isolation des préférences, export et changement de mot de passe

## Contexte

Les écrans Préférences et Factures partagent une API de profil. La sécurité du compte passe par l’API d’authentification.

## Objectifs

Éviter l’enregistrement d’un choix de thème en attente, télécharger les données du compte et vérifier le changement de mot de passe depuis Sécurité.

## Description

Mon profil et Mes factures partagent les mêmes champs pour la rue, le complément, le code postal, la ville, la région et le pays. Le code postal est du texte et le pays reste fixé à la France.
Le test vérifie avant enregistrement la complétion, le retrait des valeurs automatiques lors du changement de rue et la sélection explicite entre deux communes.
Une suggestion approximative sélectionnée corrige la rue incomplète dans le formulaire, la requête de sauvegarde et le profil rechargé. La complétion automatique conserve la rue saisie.
Pendant la recherche et la sauvegarde, les trois champs signalent leur chargement. Une erreur de recherche libère les champs.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-54: isolation des préférences, export et changement de mot de passe`

Le scénario crée un compte de test dédié.

1. Sélectionner le thème sombre sans l’enregistrer. Modifier le nom facturé dans Factures. Seuls les trois champs de facturation sont envoyés et Préférences conserve le choix Système.
2. Télécharger le fichier `mes-donnees.json` depuis Sécurité. Le formulaire de changement de mot de passe reste accessible.
3. Vérifier qu’une confirmation différente affiche une erreur sans envoyer de requête. Corriger la confirmation et vérifier que le serveur reçoit une seule demande et que les champs sont vidés après succès.
4. Se déconnecter et se reconnecter avec le nouveau mot de passe.

## Contraintes et limites

Le test utilise le fournisseur d’authentification de développement. La politique de mot de passe et la révocation des sessions d’autres appareils sur Cognito restent hors de ce scénario.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-54"`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)

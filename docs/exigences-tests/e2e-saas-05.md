---
id: "E2E-SAAS-05"
titre: "Exigence de test — projets et factures du compte Maker"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — projets et factures du compte Maker

## Contexte

Le compte de démonstration de Marie dispose du plan Maker, de projets cloud et de factures. Le dashboard lui donne accès à l’éditeur et à l’import de fichiers Arduino.

## Objectifs

Vérifier les raccourcis, les droits du compte, le filtre des projets et l’ouverture du projet choisi dans l’éditeur.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-05: dashboard client de Marie (Maker, projets, factures)`

1. Se connecter avec le compte de Marie. La vue d’ensemble affiche le plan Maker et l’historique illimité sans barre de progression. Le lien « Ma classe » est absent.
2. Vérifier l’absence des liens génériques vers les deux éditeurs. Après import et duplication, contrôler le champ de 500 ms du bloc imbriqué dans la boucle en lecture seule, y compris sur mobile. Vérifier que la liste accessible expose aussi la durée dans la boucle.
3. Vérifier que la documentation figure dans le pied de page avec les crédits et les liens légaux. Les mentions légales se placent sous les réseaux sociaux sur mobile et sur tablette de 834 px, à leur droite sur ordinateur de 1 440 px.
4. Ouvrir la modale « Importer .ino / .hex ». Le focus arrive sur le bouton de fermeture et revient au bouton d’import après Échap. Rouvrir la modale. L’unique champ accepte les deux extensions. Un fichier `.hex` impossible à décompiler affiche une erreur et indique qu’aucun projet n’a été créé. Un `.ino` valide ferme la modale et fait apparaître le projet importé.
5. Dupliquer le projet importé. Sur ordinateur et tablette, les deux aperçus montrent la pause de 500 ms du sketch. Confirmer le partage puis la suppression de la copie. Le projet original reste privé et disponible. Saisir « TRICOLORE » dans le filtre de « Mes projets ». Seul « Feu tricolore » doit rester dans la liste.
6. Suivre le lien « Ouvrir » vers `/editor/?projet=<id>`, où `<id>` est l’identifiant numérique du projet. Après le chargement de l’éditeur, ouvrir les projets enregistrés depuis l’indicateur de synchronisation. « Feu tricolore » doit porter la mention « Actif ».
7. Revenir aux projets du dashboard puis ouvrir « Factures ». Attendre l’URL `/dashboard/factures` et le titre « Mes factures ». Vérifier le montant de 9,00 € sur la ligne de la facture du compte de Marie.

## Contraintes et limites

Le scénario utilise les comptes et les données de développement. Il ne déclenche aucun paiement.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-05"`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [SPEC-79](../specifications/79-editeur-cloud-synchronisation.md) · [Index des exigences](README.md)

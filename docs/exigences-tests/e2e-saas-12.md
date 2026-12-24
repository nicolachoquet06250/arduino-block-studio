---
id: "E2E-SAAS-12"
titre: "Exigence de test — home tarifs et page abonnements"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — home tarifs et page abonnements

## Contexte

La navigation de l’accueil mène à la section tarifaire. La page `/abonnements` donne également accès aux offres.

## Objectifs

Vérifier le passage du tarif mensuel au tarif annuel, le repli indépendant des réponses sur l’accueil et la présélection à l’inscription.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-12: home tarifs et page abonnements, plan présélectionné`
- Résultat attendu : « Tarifs » cible `#tarifs`. Maker affiche 9 € par mois ou 7,20 € par mois avec un règlement annuel de 86,40 €. Le prix mensuel équivalent apparaît une seule fois dans la zone des tarifs. La période du lien d’inscription suit le choix. Sur `/abonnements`, l’essai de Maker présélectionne ce plan au tarif mensuel.

## Contraintes et limites

Mode dev uniquement pour les parcours navigateur : doubles Stripe/Abby, base mémoire. Le flux réel exige les clés Stripe test et Abby posées en variables d'environnement.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)

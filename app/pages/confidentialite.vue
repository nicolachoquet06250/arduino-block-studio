<script setup lang="ts">
useSeoMeta({ title: 'Confidentialité — ArduinoBlock Studio', description: 'Politique de confidentialité d’ArduinoBlock Studio (brouillon à relire).' })
</script>
<template>
  <LegalPage title="Politique de confidentialité" subtitle="Quelles données sont traitées, pourquoi, et vos droits.">
    <h2>Responsable du traitement</h2>
    <p>
      Nicolas Choquet, éditeur d'ArduinoBlock Studio — [À COMPLÉTER : adresse et email de contact,
      voir <a href="/mentions-legales">mentions légales</a>].
    </p>
    <h2>Données traitées et finalités</h2>
    <ul>
      <li><strong>Compte</strong> : email, nom affiché, mot de passe (géré par Amazon Cognito, jamais en clair chez nous), double authentification TOTP optionnelle — création et sécurisation du compte.</li>
      <li><strong>Projets cloud</strong> : nom et contenu de vos blocs, câblage et bibliothèques — synchronisation entre vos appareils. Les projets d'un invité restent uniquement dans son navigateur.</li>
      <li><strong>Abonnement et facturation</strong> : plan, échéances, identifiants Stripe, nom et adresse de facturation, numéro de TVA si fourni — exécution du contrat et obligations comptables. Les données de carte sont traitées par Stripe uniquement.</li>
      <li><strong>Factures</strong> : émises et archivées via Abby.</li>
      <li><strong>Journal d'administration</strong> : actions des super administrateurs, pour la sécurité et la traçabilité.</li>
    </ul>
    <h2>Sous-traitants et hébergement</h2>
    <p>
      Alwaysdata (hébergement applicatif et base de données, France), Amazon Cognito eu-west-3
      (comptes, région Paris), Stripe (paiements), Abby (facturation). [À VÉRIFIER : liste exhaustive,
      localisation et garanties de chaque sous-traitant avant vente.]
    </p>
    <h2>Cookies</h2>
    <p>
      Seuls des cookies techniques strictement nécessaires sont utilisés : session de connexion
      (httpOnly) et préférence de thème. Aucun cookie publicitaire ni traceur tiers.
      [À VÉRIFIER : absence effective de tout traceur avant vente.]
    </p>
    <h2>Durées de conservation</h2>
    <p>
      Compte et projets : pendant la durée du compte, supprimés sur demande ou à la fermeture.
      Factures et pièces comptables : durée légale de conservation (10 ans).
      [À COMPLÉTER : durées précises par catégorie.]
    </p>
    <h2>Vos droits</h2>
    <p>
      Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et
      de portabilité. L'export de vos données est disponible dans votre espace client ; pour toute autre
      demande, contactez [À COMPLÉTER : email]. Vous pouvez saisir la CNIL (cnil.fr) si vous estimez
      vos droits non respectés.
    </p>
  </LegalPage>
</template>

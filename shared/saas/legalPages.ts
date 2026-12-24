// Pages légales éditables (SPEC-84) : trois pages, contenu initial =
// brouillons actuels (SPEC-80, placeholders explicites, rien d'inventé).
// Le propriétaire édite un brouillon markdown puis publie ; le client ne
// voit que la version publiée.
export type LegalSlug = 'mentions-legales' | 'cgv' | 'confidentialite'

export interface LegalPageDefault {
  slug: LegalSlug
  label: string
  title: string
  subtitle: string
  markdown: string
}

export const LEGAL_MAX_MARKDOWN_CHARS = 200_000
export const LEGAL_IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const LEGAL_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const

export const LEGAL_PAGES: LegalPageDefault[] = [
  {
    slug: 'mentions-legales',
    label: 'Mentions légales',
    title: 'Mentions légales',
    subtitle: 'Éditeur, hébergement et contact du service ArduinoBlock Studio.',
    markdown: `## Éditeur du service

ArduinoBlock Studio est édité par Nicolas Choquet, entrepreneur individuel. Adresse : [À COMPLÉTER : adresse professionnelle]. SIRET : [À COMPLÉTER : numéro SIRET]. Numéro de TVA intracommunautaire : [À COMPLÉTER : numéro de TVA ou mention « TVA non applicable, art. 293 B du CGI » si franchise en base]. Contact : [À COMPLÉTER : adresse email de contact]. Directeur de la publication : Nicolas Choquet.

## Hébergement

Le site et l'application sont hébergés par Alwaysdata, 91 rue du Faubourg Saint-Honoré, 75008 Paris, France. [À VÉRIFIER : raison sociale et coordonnées exactes de l'hébergeur à reprendre de son site officiel.] Les comptes utilisateurs sont gérés via Amazon Cognito (région eu-west-3, Paris) ; les paiements sont traités par Stripe ; les factures légales sont émises via Abby.

## Propriété intellectuelle

Le code source d'ArduinoBlock Studio est publié sur GitHub sous la licence indiquée dans le dépôt. Les projets que vous créez dans l'éditeur restent votre propriété ; le service n'acquiert aucun droit sur vos blocs, votre code généré ni vos fichiers exportés.

## Données personnelles

Le traitement de vos données est décrit dans la [politique de confidentialité](/confidentialite). Les conditions de vente et d'utilisation figurent dans les [conditions générales](/cgv).
`,
  },
  {
    slug: 'cgv',
    label: 'CGV / CGU',
    title: "Conditions générales de vente et d'utilisation",
    subtitle: "Abonnements, paiement, rétractation et règles d'utilisation du service.",
    markdown: `## 1. Objet et acceptation

Les présentes conditions régissent l'utilisation d'ArduinoBlock Studio (éditeur de blocs Arduino, compilation, téléversement, projets cloud) et la souscription des abonnements payants. Toute souscription suppose l'acceptation expresse des présentes conditions, matérialisée par la case à cocher avant le paiement. [À COMPLÉTER : identité complète du vendeur, voir mentions légales.]

## 2. Offres et prix

L'offre Découverte est gratuite, avec un nombre limité de projets cloud. Les offres Maker et Classe & Pro sont proposées en abonnement mensuel ou annuel, aux prix affichés sur la page [Abonnements](/abonnements) au moment de la commande. [À VALIDER avant vente : prix définitifs, limite de projets Découverte, durée et conditions de l'essai gratuit, modèle Classe.] Les prix sont indiqués en euros **TTC** (toutes taxes comprises), tels qu'affichés sur la page Abonnements et dans l'espace client au moment de la commande ; la facture détaillée est émise via Abby. Un changement de prix ne s'applique qu'aux nouvelles souscriptions et aux changements d'offre : un abonnement en cours conserve son prix jusqu'à son renouvellement avec changement d'offre ou une nouvelle souscription. [À VALIDER : régime de TVA exact et taux applicable.]

## 3. Commande, paiement et facturation

Le paiement s'effectue par carte bancaire via Stripe Checkout ; aucune donnée de carte n'est traitée ni stockée par ArduinoBlock Studio. L'abonnement est renouvelé automatiquement à chaque échéance jusqu'à résiliation. Une facture légale est émise via Abby pour chaque paiement et mise à disposition dans l'espace client, onglet Factures.

## 4. Droit de rétractation — contenu et services numériques

Conformément à l'article L221-28 du Code de la consommation, le droit de rétractation de 14 jours ne s'applique pas à la fourniture d'un contenu numérique non fourni sur support matériel lorsque l'exécution a commencé après accord exprès du consommateur et renoncement exprès à son droit de rétractation. En cochant la case prévue avant le paiement, vous demandez l'exécution immédiate de l'abonnement et renoncez expressément à votre droit de rétractation pour la période commencée. Sans cette case cochée, le paiement ne peut pas être finalisé. [À RELIRE juridiquement avant vente.]

## 5. Résiliation

Vous pouvez résilier à tout moment depuis le portail de gestion d'abonnement Stripe, accessible dans votre espace client. La résiliation prend effet à la fin de la période déjà payée ; vos projets cloud au-delà de la limite du plan gratuit restent consultables et exportables, mais la création de nouveaux projets cloud peut être bloquée jusqu'au retour sous la limite. [À VALIDER : comportement exact en cas de dépassement après rétrogradation.]

## 6. Utilisation du service

- Un compte est personnel ; l'offre Classe & Pro permet d'organiser des classes selon les modalités affichées.
- Vous êtes responsable du contenu de vos projets et de l'usage du code généré sur votre matériel.
- Le simulateur est pédagogique : il ne remplace pas la validation sur carte réelle.
- Tout usage abusif (contournement des limites, atteinte à la sécurité) peut entraîner la suspension du compte.

## 7. Disponibilité et responsabilité

Le service est fourni « en l'état », avec un objectif de disponibilité raisonnable sans garantie d'absence d'interruption. La copie locale de vos projets dans le navigateur reste votre sauvegarde immédiate ; pensez à exporter vos projets importants. [À COMPLÉTER : limites de responsabilité relues.]

## 8. Droit applicable et litiges

Les présentes conditions sont soumises au droit français. En cas de litige, une solution amiable sera recherchée avant toute action ; le consommateur peut recourir gratuitement à un médiateur de la consommation : [À COMPLÉTER : médiateur désigné et ses coordonnées].
`,
  },
  {
    slug: 'confidentialite',
    label: 'Confidentialité',
    title: 'Politique de confidentialité',
    subtitle: 'Quelles données sont traitées, pourquoi, et vos droits.',
    markdown: `## Responsable du traitement

Nicolas Choquet, éditeur d'ArduinoBlock Studio — [À COMPLÉTER : adresse et email de contact, voir [mentions légales](/mentions-legales)].

## Données traitées et finalités

- **Compte** : email, nom affiché, mot de passe (géré par Amazon Cognito, jamais en clair chez nous), double authentification TOTP optionnelle — création et sécurisation du compte.
- **Projets cloud** : nom et contenu de vos blocs, câblage et bibliothèques — synchronisation entre vos appareils. Les projets d'un invité restent uniquement dans son navigateur.
- **Abonnement et facturation** : plan, échéances, identifiants Stripe, nom et adresse de facturation, numéro de TVA si fourni — exécution du contrat et obligations comptables. Les données de carte sont traitées par Stripe uniquement.
- **Factures** : émises et archivées via Abby.
- **Journal d'administration** : actions des super administrateurs, pour la sécurité et la traçabilité.

## Sous-traitants et hébergement

Alwaysdata (hébergement applicatif et base de données, France), Amazon Cognito eu-west-3 (comptes, région Paris), Stripe (paiements), Abby (facturation). [À VÉRIFIER : liste exhaustive, localisation et garanties de chaque sous-traitant avant vente.]

## Cookies

Seuls des cookies techniques strictement nécessaires sont utilisés : session de connexion (httpOnly) et préférence de thème. Aucun cookie publicitaire ni traceur tiers. [À VÉRIFIER : absence effective de tout traceur avant vente.]

## Durées de conservation

Compte et projets : pendant la durée du compte, supprimés sur demande ou à la fermeture. Factures et pièces comptables : durée légale de conservation (10 ans). [À COMPLÉTER : durées précises par catégorie.]

## Vos droits

Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité. L'export de vos données est disponible dans votre espace client ; pour toute autre demande, contactez [À COMPLÉTER : email]. Vous pouvez saisir la CNIL (cnil.fr) si vous estimez vos droits non respectés.
`,
  },
]

export const legalPageDefault = (slug: string): LegalPageDefault | null =>
  LEGAL_PAGES.find(p => p.slug === slug) ?? null
export const isLegalSlug = (slug: unknown): slug is LegalSlug =>
  typeof slug === 'string' && LEGAL_PAGES.some(p => p.slug === slug)

// Validation d'un brouillon avant persistance (serveur fait foi).
export function validateLegalDraft(input: any): string | null {
  if (!input || typeof input !== 'object') return 'Brouillon invalide.'
  const title = String(input.title ?? '').trim()
  const subtitle = String(input.subtitle ?? '').trim()
  const markdown = String(input.markdown ?? '')
  if (!title || title.length > 160) return 'Le titre est requis (160 caractères maximum).'
  if (subtitle.length > 300) return 'Le sous-titre est limité à 300 caractères.'
  if (!markdown.trim()) return 'Le contenu markdown ne peut pas être vide.'
  if (markdown.length > LEGAL_MAX_MARKDOWN_CHARS)
    return `Contenu trop long : ${LEGAL_MAX_MARKDOWN_CHARS} caractères maximum.`
  return null
}

// Identifiants des images locales référencées par un markdown publié :
// sert au contrôle d'accès public des images (SPEC-84).
export function legalImageIdsInMarkdown(markdown: string): number[] {
  const ids = new Set<number>()
  for (const match of String(markdown ?? '').matchAll(/\/api\/legal-images\/(\d+)\b/g))
    ids.add(Number(match[1]))
  return [...ids]
}

// Bandeau « brouillon à relire » côté client tant que des placeholders
// explicites subsistent dans le texte publié (honnêteté SPEC-80).
export const legalHasPlaceholders = (markdown: string): boolean =>
  /\[(À COMPLÉTER|À VALIDER|À VÉRIFIER|À RELIRE)/.test(String(markdown ?? ''))

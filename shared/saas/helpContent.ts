// Contenu réel Aide / Support (SPEC-83) : source unique du panneau
// d'aide et de la recherche RAG (Gemini serveur, SPEC-85, et IA locale). Aucun contenu inventé :
// seuls ces textes existent dans l'app, les réponses IA doivent s'y
// limiter et citer la section d'origine.
export interface HelpEntry {
  id: string
  title: string
  section: string
  content: string
  /** Onglet dashboard lié, quand la section y mène. */
  tab?: string
  href?: string
}

export const HELP_ENTRIES: HelpEntry[] = [
  {
    id: 'demarrage-documentation', section: 'Démarrage rapide', title: 'Documentation',
    content: 'Guides de démarrage et référence complète des blocs. Ouvrir les guides.',
    href: '/docs/',
  },
  {
    id: 'demarrage-editeur', section: 'Démarrage rapide', title: 'Mes projets',
    content: 'Choisissez un projet puis cliquez sur « Ouvrir » pour accéder à l’éditeur de blocs.',
    tab: 'projects',
  },
  {
    id: 'demarrage-abonnement', section: 'Démarrage rapide', title: 'Abonnement & factures',
    content: 'Votre plan, vos paiements et vos factures Abby. Voir mon abonnement.',
    tab: 'subscription',
  },
  {
    id: 'demarrage-securite', section: 'Démarrage rapide', title: 'Sécurité & données',
    content: 'Double authentification et export de vos données. Gérer la sécurité.',
    tab: 'security',
  },
  {
    id: 'faq-import', section: 'Questions fréquentes',
    title: 'Comment importer un sketch Arduino IDE ?',
    content: 'Depuis l’éditeur, créez un nouveau projet et choisissez l’import .ino / .hex (plans Maker et Classe & Pro). Le fichier .ino est converti en blocs ; un .hex externe peut être téléversé sur la carte, mais pas reconverti en blocs.',
  },
  {
    id: 'faq-eleves-payer', section: 'Questions fréquentes',
    title: 'Mes élèves doivent-ils payer ?',
    content: 'Non. En Classe & Pro, générez un code de session dans « Ma classe » ; vos élèves cliquent « Rejoindre une session à plusieurs » dans leur dashboard et saisissent le code, quel que soit leur plan : Découverte (gratuit, sans carte bancaire), Maker ou Classe & Pro. Tant que la session est activée, leurs nouveaux projets sont enregistrés dans votre classe et visibles dans « Projets par classe ».',
    tab: 'classes',
  },
  {
    id: 'faq-projets-session', section: 'Questions fréquentes',
    title: 'Je suis élève : où vont mes projets pendant une session ?',
    content: 'Tant que la session rejointe est activée, tout nouveau projet créé est enregistré dans le cloud dans la classe de votre enseignant, qui peut le consulter. Vos projets personnels existants ne bougent pas, et vos projets de classe restent sur votre compte après la fin de la session.',
  },
  {
    id: 'faq-annulation', section: 'Questions fréquentes',
    title: 'Que deviennent mes projets si j’annule mon abonnement ?',
    content: 'Vous gardez l’accès payant jusqu’à la fin de la période réglée, puis vous repassez en Découverte (3 projets cloud personnels). L’export .ino reste toujours possible.',
    tab: 'subscription',
  },
  {
    id: 'faq-donnees', section: 'Questions fréquentes',
    title: 'Comment récupérer mes données ou supprimer mon compte ?',
    content: 'L’export de vos données en JSON est disponible dans l’onglet Sécurité. Pendant la bêta, la suppression du compte se fait sur demande au support.',
    tab: 'security',
  },
  {
    id: 'contact', section: 'Contacter le support',
    title: 'Vous ne trouvez pas votre réponse ?',
    content: 'Commencez par la documentation : la plupart des questions sur les blocs, le câblage et la compilation y sont traitées pas à pas. Pour votre compte, vos factures ou la suppression de vos données pendant la bêta, les réglages ci-dessus mènent directement au bon endroit.',
    href: '/docs/',
  },
]

export const HELP_FAQS = HELP_ENTRIES
  .filter(entry => entry.section === 'Questions fréquentes')
  .map(entry => ({ q: entry.title, a: entry.content }))

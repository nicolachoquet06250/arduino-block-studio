// Catalogue des réglages du dashboard (SPEC-83) : source de la
// recherche dans les paramètres (mots-clés en repli, IA locale en
// langage naturel quand elle est activée). Chaque entrée mène à un
// onglet réel du dashboard ; les descriptions reprennent ce que
// l'onglet contient réellement.
export interface SettingsEntry {
  tab: string
  group: string
  title: string
  content: string
}

export const SETTINGS_CATALOG: SettingsEntry[] = [
  { tab: 'overview', group: 'Mon espace', title: 'Vue d’ensemble', content: 'Résumé du compte, plan actuel, usage des projets cloud, rejoindre une session de classe par code, importer un sketch .ino ou .hex.' },
  { tab: 'projects', group: 'Mon espace', title: 'Mes projets', content: 'Créer, ouvrir et supprimer vos projets Arduino cloud personnels.' },
  { tab: 'classes', group: 'Mon espace', title: 'Ma classe', content: 'Créer une classe, générer un code de session temporaire pour les élèves, activer ou désactiver la session, ouvrir le canal vocal de classe. Plan Classe & Pro.' },
  { tab: 'classProjects', group: 'Mon espace', title: 'Projets par classe', content: 'Consulter en lecture seule les projets créés par les élèves pendant les sessions de classe.' },
  { tab: 'profile', group: 'Mon compte', title: 'Mon profil', content: 'Nom affiché, nom facturé, adresse de facturation, numéro de TVA intracommunautaire.' },
  { tab: 'subscription', group: 'Mon compte', title: 'Mon abonnement', content: 'Plan actuel Découverte Maker Classe & Pro, changer de plan, essai gratuit, code promo, période mensuelle ou annuelle, annulation.' },
  { tab: 'invoices', group: 'Mon compte', title: 'Factures', content: 'Factures Abby émises pour vos paiements, téléchargement des factures.' },
  { tab: 'security', group: 'Mon compte', title: 'Sécurité', content: 'Double authentification TOTP, activer ou désactiver le code à 6 chiffres, export de vos données en JSON, suppression du compte sur demande pendant la bêta.' },
  { tab: 'preferences', group: 'Mon compte', title: 'Préférences', content: 'Thème de l’interface clair système sombre, suffixe personnalisé du titre Arduino Block (plan Classe & Pro, exemple ICARE, affiché dans le header et le footer), recherche par IA, IA locale prioritaire, Gemini en repli si IA locale indisponible, téléchargement du modèle Gemini Nano dans Chrome, activer ou désactiver la recherche par IA, toggle toujours activable.' },
  { tab: 'help', group: 'Aide', title: 'Aide / Support', content: 'Guides de démarrage, questions fréquentes, import de sketch, élèves et sessions, annulation, données et suppression de compte.' },
]

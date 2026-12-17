// Charge .env (généré par le pipeline depuis les secrets GitHub
// Actions, transféré à côté de .output/) avant toute requête. Sans fichier,
// le serveur démarre comme avant : dégradation propre des routes SaaS.
import { loadRuntimeEnv } from '../utils/runtimeEnv'

export default defineNitroPlugin(() => {
  try {
    const loaded = loadRuntimeEnv()
    if (loaded.length) {
      // Noms seulement, jamais les valeurs.
      console.info(`[runtime-env] ${loaded.length} variable(s) chargée(s) depuis .env : ${loaded.join(', ')}`)
    }
  } catch (error) {
    console.error('[runtime-env] échec de lecture de .env, démarrage sans variables générées :', error)
  }
})

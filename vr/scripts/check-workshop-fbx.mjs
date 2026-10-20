import { existsSync, openSync, readSync, closeSync, statSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const WORKSHOP_MODEL = resolve(import.meta.dirname, '../public/models/Atelier_Electronique.fbx')

/** The room and moving chair must originate from the exact authored FBX. A
 * missing file is a blocking error, not a silent substitution by proxy meshes.
 */
export function verifyWorkshopFbx(file = WORKSHOP_MODEL) {
  if (!existsSync(file)) throw new Error(
    'Atelier FBX manquant : placer Atelier_Electronique.fbx dans vr/public/models/ avant le build.',
  )
  const size = statSync(file).size
  if (size < 1000000) throw new Error('Le fichier FBX paraît tronqué : ' + size + ' octets.')
  const fd = openSync(file, 'r')
  const header = Buffer.alloc(27)
  try { readSync(fd, header, 0, 27, 0) } finally { closeSync(fd) }
  if (!header.subarray(0, 18).toString('ascii').startsWith('Kaydara FBX Binary')) {
    throw new Error('Atelier_Electronique.fbx doit être un fichier FBX binaire valide.')
  }
  const version = header.readUInt32LE(23)
  if (version < 7400) throw new Error('Version FBX insuffisante : ' + version)
  const data = readFileSync(file)
  for (const name of ['Chaise ergonomique', 'Bureau | chene massif', 'Ecran | dalle noire', 'Parquet | lames chene']) {
    if (!data.includes(Buffer.from(name, 'utf8'))) throw new Error('Objet absent du FBX : ' + name)
  }
  return { version, bytes: size }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  try {
    const model = verifyWorkshopFbx()
    console.log(`Atelier FBX validé : version ${model.version}, ${model.bytes} octets.`)
  } catch (cause) {
    console.error(cause instanceof Error ? cause.message : String(cause))
    process.exitCode = 1
  }
}

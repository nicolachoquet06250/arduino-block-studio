// Validation des images locales des pages légales (SPEC-84) : signature
// binaire vérifiée (jamais le seul type déclaré), SVG refusé (script
// embarqué possible), taille bornée. Propriétaire uniquement à l'upload
// (capacité legal_pages, route admin).
import { LEGAL_IMAGE_MAX_BYTES } from '#shared/saas/legalPages'

export function sniffLegalImageMime(data: Buffer): string | null {
  if (data.length >= 8 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47)
    return 'image/png'
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff)
    return 'image/jpeg'
  if (data.length >= 6 && data.toString('ascii', 0, 6).match(/^GIF8[79]a$/))
    return 'image/gif'
  if (data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP')
    return 'image/webp'
  return null
}

export function validateLegalImageUpload(filename: string, data: Buffer): { mimeType: string } | { error: string } {
  if (!data?.length) return { error: 'Fichier image vide.' }
  if (data.length > LEGAL_IMAGE_MAX_BYTES)
    return { error: `Image trop lourde : ${Math.round(LEGAL_IMAGE_MAX_BYTES / 1024 / 1024)} Mio maximum.` }
  const mimeType = sniffLegalImageMime(data)
  if (!mimeType)
    return { error: `Format refusé pour « ${filename} » : PNG, JPEG, GIF ou WebP uniquement (SVG refusé pour des raisons de sécurité).` }
  return { mimeType }
}

export const cleanLegalImageFilename = (name: string): string =>
  String(name ?? 'image').split(/[\\/]/).pop()!.replace(/[^\w.\- ]+/g, '_').slice(0, 190) || 'image'

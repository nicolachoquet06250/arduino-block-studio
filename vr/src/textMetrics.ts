/**
 * Canvas-text metrics expressed in physical metres, not a fixed 1024x128
 * texture. Fixed-size canvases stretched to wide/shallow planes and caused
 * the extreme horizontal text distortion visible in the VR emulator.
 */
export const TEXT_PIXELS_PER_METER = 1400
export const MAX_TEXTURE_SIDE = 4096

export function textTextureMetrics(width: number, height: number, requestedSize = 30) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('A text surface needs positive finite world dimensions.')
  }
  const density = Math.min(TEXT_PIXELS_PER_METER, MAX_TEXTURE_SIDE / width, MAX_TEXTURE_SIDE / height)
  const pixelWidth = Math.max(1, Math.round(width * density))
  const pixelHeight = Math.max(1, Math.round(height * density))
  const fontMetres = Math.min(height * 0.69, Math.max(15, requestedSize) / 630)
  const fontPixels = Math.max(1, Math.round(fontMetres * density))
  const lineHeight = Math.round(fontPixels * 1.22)
  const padding = Math.round(Math.min(0.018 * density, pixelWidth * 0.045))
  return { pixelWidth, pixelHeight, fontPixels, lineHeight, padding }
}

export function shortenLine(text: string, measure: (text: string) => number, maxWidth: number): string {
  if (measure(text) <= maxWidth) return text
  const suffix = '…'
  if (measure(suffix) > maxWidth) return ''
  let start = 0
  let end = text.length
  while (start < end) {
    const middle = Math.ceil((start + end) / 2)
    if (measure(text.slice(0, middle) + suffix) <= maxWidth) start = middle
    else end = middle - 1
  }
  return text.slice(0, start).trimEnd() + suffix
}

/**
 * User-authored multiline text may wrap on words; tight buttons stay on one
 * line and use ellipsis rather than overflowing their interaction surface.
 */
export function breakTextLines(
  text: string,
  measure: (text: string) => number,
  maxWidth: number,
  maxLines: number,
  wrap: boolean,
): string[] {
  const result: string[] = []
  for (const paragraph of text.split('\n')) {
    if (!wrap || measure(paragraph) <= maxWidth) {
      result.push(paragraph)
      continue
    }
    let line = ''
    for (const word of paragraph.split(/\s+/)) {
      const combined = line ? line + ' ' + word : word
      if (line && measure(combined) > maxWidth) {
        result.push(line)
        line = word
      } else {
        line = combined
      }
    }
    result.push(line)
  }
  if (result.length > maxLines) {
    const last = result.slice(maxLines - 1).join(' ')
    return [...result.slice(0, maxLines - 1), shortenLine(last, measure, maxWidth)]
  }
  return result.slice(0, Math.max(1, maxLines)).map(line => shortenLine(line, measure, maxWidth))
}

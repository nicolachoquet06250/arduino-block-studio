export interface DetailedCompilerError extends Error {
  stage?: string
  diagnostics?: string[]
  workerStack?: string
  filename?: string
  line?: number
}

/** Render diagnostics actually returned by GCC or by the browser Worker. */
export function formatCompilationFailure(error: unknown, source: string): string[] {
  const details = error && typeof error === 'object'
    ? error as Partial<DetailedCompilerError> : {}
  const message = typeof details.message === 'string' && details.message
    ? details.message : String(error ?? 'Erreur inconnue')
  const lines = [`Erreur de compilation : ${message}`]

  if (details.stage) lines.push(`Étape signalée par le Worker : ${details.stage}`)
  if (typeof details.filename === 'string' && details.filename) {
    lines.push(`Script du Worker : ${details.filename}${details.line ? `:${details.line}` : ''}`)
  }
  if (Array.isArray(details.diagnostics)) {
    for (const diagnostic of details.diagnostics) {
      if (typeof diagnostic === 'string' && diagnostic.trim()) lines.push(diagnostic)
    }
  }

  // GCC emits /build/HorangFirmware.cpp:line[:column] into stderr.
  // Show the exact generated source lines (without pretending it is a blueprint location).
  const locations = [...message.matchAll(/(?:HorangFirmware|sketch)\.cpp:(\d+)(?::\d+)?/g)]
  const sourceLines = source.split('\n')
  const seen = new Set<number>()
  for (const match of locations.slice(0, 3)) {
    const at = Number(match[1])
    if (!Number.isInteger(at) || at < 1 || at > sourceLines.length || seen.has(at)) continue
    seen.add(at)
    lines.push(`Contexte du C++ généré, ligne ${at} :`)
    const low = Math.max(1, at - 2), high = Math.min(sourceLines.length, at + 2)
    for (let index = low; index <= high; index++) {
      lines.push(`${index === at ? '>' : ' '} ${index.toString().padStart(4, ' ')} | ${sourceLines[index - 1]}`)
    }
  }

  const stack = details.workerStack
  if (typeof stack === 'string' && stack.trim()) {
    lines.push('Pile d’erreur du Worker :')
    // Cap the display, not the error returned by the compiler.
    lines.push(...stack.split('\n').slice(0, 15))
  }
  return lines
}

/**
 * Only retry failures originating from a network request. In particular,
 * "Failed to fetch ...: 404" is a missing asset, not a transient outage.
 * Never mistake ordinary C++ diagnostics containing numbers for HTTP errors.
 */
export function isRetryableCompilationNetworkError(error: unknown): boolean {
  const details = error && typeof error === 'object' ? error as Partial<DetailedCompilerError> : {}
  const message = typeof error === 'string' ? error :
    typeof details.message === 'string' ? details.message : ''
  if (!message) return false

  const responseStatus = message.match(
    /(?:failed to fetch[^\n]*?:\s*|(?:http|status)\s*[:=]?\s*)(\d{3})\b/i,
  )
  if (responseStatus) {
    const status = Number(responseStatus[1])
    return status === 429 || status >= 500 && status <= 599
  }

  return /failed to fetch|fetch failed|networkerror|network request failed|load failed|net::err_|err_network|err_internet_disconnected/i.test(message)
}

import type { SerialEntry } from '@/stores/serialMonitor'

export interface SerialSample { id: number; at: number; metric: string; value: number }
const MEASUREMENT = /^\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_ .\-]{0,31})\s*[:=]\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*(?:°C|%|V|mA|lux|hPa)?\s*$/

/** A line can contain key:value;key:value, key=value, a bare number or CSV numeric columns. */
export function parseSerialMetrics(line: string): Record<string, number> {
  const text = line.trim().slice(0, 8192)
  if (!text) return {}
  const result: Record<string, number> = {}
  const segments = text.split(/[;,\t]/)
  for (const segment of segments.slice(0, 16)) {
    const match = segment.match(MEASUREMENT)
    if (!match) continue
    const label = match[1]!.trim()
    const n = Number(match[2])
    if (Number.isFinite(n)) result[label] = n
  }
  if (Object.keys(result).length > 0) return result
  const numeric = segments.map(part => part.trim())
  if (numeric.length > 0 && numeric.length <= 8 &&
    numeric.every(part => part !== '' && Number.isFinite(Number(part)))) {
    numeric.forEach((part, index) => { result[numeric.length === 1 ? 'Valeur' : `Canal ${index + 1}`] = Number(part) })
  }
  return result
}

export function samplesFromEntries(entries: readonly SerialEntry[]): SerialSample[] {
  const samples: SerialSample[] = []
  for (const entry of entries) {
    if (entry.direction !== 'in') continue
    for (const [metric, value] of Object.entries(parseSerialMetrics(entry.text))) {
      samples.push({ id: entry.id, at: entry.time, metric, value })
    }
  }
  return samples
}

export interface PlotLine {
  key: string
  points: string
  current: number
  min: number
  max: number
  count: number
}
export interface PlotFrame {
  lines: PlotLine[]
  lower: number
  upper: number
  first: number
  last: number
}
export function plotFrame(samples: readonly SerialSample[], selected: readonly string[], limit = 120): PlotFrame {
  const records = samples.filter(item => selected.includes(item.metric)).slice(-Math.max(2, Math.min(500, Math.round(limit))))
  if (!records.length) return { lines: [], lower: 0, upper: 1, first: 0, last: 0 }
  const values = records.map(s => s.value)
  const low = Math.min(...values), high = Math.max(...values)
  const padding = Math.max((high - low) * .07, high === low ? Math.max(Math.abs(high) * .05, .5) : 0)
  const lower = low - padding, upper = high + padding
  const minTime = records[0]!.at, maxTime = records[records.length - 1]!.at
  const span = Math.max(1, maxTime - minTime)
  const distinctTimes = maxTime !== minTime
  const grouped = new Map<string, SerialSample[]>()
  for (const record of records) grouped.set(record.metric, [...(grouped.get(record.metric) ?? []), record])
  const lines = [...grouped].map(([key, points]) => ({
    key, count: points.length,
    min: Math.min(...points.map(p => p.value)),
    max: Math.max(...points.map(p => p.value)),
    current: points[points.length - 1]!.value,
    points: points.map((p, i) => {
      const x = 32 + (distinctTimes ? (p.at - minTime) / span :
        points.length === 1 ? .5 : i / (points.length - 1)) * 310
      const y = 176 - (p.value - lower) / (upper - lower) * 144
      return `${x.toFixed(1)},${y.toFixed(1)}`
    }).join(' '),
  }))
  return { lines, lower, upper, first: minTime, last: maxTime }
}

export function serialSamplesCsv(samples: readonly SerialSample[]): string {
  const header = 'horodatage;canal;valeur'
  return [header, ...samples.map(item =>
    `${new Date(item.at).toISOString()};"${item.metric.replace(/"/g, '""')}";${item.value}`)].join('\n') + '\n'
}

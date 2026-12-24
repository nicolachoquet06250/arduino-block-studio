export interface HealthPayload {
  status: 'ok'
  service: 'arduino-block-studio'
  timestamp: string
}

export function healthPayload(now: Date = new Date()): HealthPayload {
  return {
    status: 'ok',
    service: 'arduino-block-studio',
    timestamp: now.toISOString(),
  }
}

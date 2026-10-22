/** Native pixel coordinates shared by the Stream Deck texture and raycast hitboxes. */
export const DECK_SCREEN_WIDTH = 1200
export const DECK_SCREEN_HEIGHT = 720

export type DeckView = 'main'
export type DeckAction = 'undo' | 'redo' | 'simulate' | 'step' | 'debug'
export type DeckPoint = { x: number; y: number }
export type DeckButton = { action: DeckAction; x: number; y: number; width: number; height: number; label: string }

/** Screen navigation is deliberately independent from the current single view. */
export const DECK_VIEWS: Readonly<Record<DeckView, readonly DeckButton[]>> = {
  main: [
    { action: 'undo', x: 54, y: 58, width: 346, height: 286, label: '' },
    { action: 'redo', x: 427, y: 58, width: 346, height: 286, label: '' },
    { action: 'simulate', x: 800, y: 58, width: 346, height: 286, label: 'Simuler' },
    { action: 'step', x: 54, y: 373, width: 532, height: 286, label: 'Pas à pas' },
    { action: 'debug', x: 614, y: 373, width: 532, height: 286, label: 'Debug' },
  ],
}

export function deckPointFromUv(uv: { x: number; y: number }): DeckPoint {
  return {
    x: Math.max(0, Math.min(DECK_SCREEN_WIDTH, uv.x * DECK_SCREEN_WIDTH)),
    y: Math.max(0, Math.min(DECK_SCREEN_HEIGHT, (1 - uv.y) * DECK_SCREEN_HEIGHT)),
  }
}

export function deckButtonAt(point: DeckPoint, view: DeckView = 'main'): DeckButton | null {
  return DECK_VIEWS[view].find(button => point.x >= button.x && point.x <= button.x + button.width &&
    point.y >= button.y && point.y <= button.y + button.height) ?? null
}

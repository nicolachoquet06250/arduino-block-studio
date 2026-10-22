import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DECK_SCREEN_HEIGHT, DECK_SCREEN_WIDTH, DECK_VIEWS, deckButtonAt, deckPointFromUv,
} from '../../vr/src/workshop/streamDeckScreenLayout'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

describe('Stream Deck : écran tactile dans l’atelier 3D', () => {
  it('convertit les UV du Stream Deck en pixels sans inversion horizontale', () => {
    expect(deckPointFromUv({ x: 0, y: 1 })).toEqual({ x: 0, y: 0 })
    expect(deckPointFromUv({ x: 1, y: 0 })).toEqual({ x: DECK_SCREEN_WIDTH, y: DECK_SCREEN_HEIGHT })
    expect(deckPointFromUv({ x: 0.5, y: 0.5 })).toEqual({ x: 600, y: 360 })
    expect(deckPointFromUv({ x: -0.5, y: 2 })).toEqual({ x: 0, y: 0 })
    expect(deckPointFromUv({ x: 2, y: -1 })).toEqual({ x: DECK_SCREEN_WIDTH, y: DECK_SCREEN_HEIGHT })
  })

  it('présente la vue principale en deux lignes et des zones cliquables fidèles', () => {
    const buttons = DECK_VIEWS.main
    expect(buttons.map(button => [button.action, button.label])).toEqual([
      ['undo', ''], ['redo', ''], ['simulate', 'Simuler'], ['step', 'Pas à pas'], ['debug', 'Debug'],
    ])
    expect(buttons.slice(0, 3).every(button => button.y === buttons[0]!.y)).toBe(true)
    expect(buttons.slice(3).every(button => button.y > buttons[0]!.y)).toBe(true)
    for (const button of buttons) {
      expect(deckButtonAt({ x: button.x + button.width / 2, y: button.y + button.height / 2 })?.action).toBe(button.action)
    }
    expect(deckButtonAt({ x: 413, y: 180 })).toBeNull()
    expect(deckButtonAt({ x: 601, y: 500 })).toBeNull()
    expect(deckButtonAt({ x: -1, y: 15 })).toBeNull()
  })

  it('réutilise le raycast du curseur central et les commandes réelles sur PC mobile et XR', () => {
    const screen = read('vr/src/workshop/streamDeckScreen.ts')
    const main = read('vr/src/main.ts')
    const loader = read('vr/src/workshop/loadWorkshop.ts')
    expect(screen).toContain('new CanvasTexture(this.canvas)')
    expect(screen).toContain('new MeshBasicMaterial({ map: this.texture')
    expect(screen).toContain('deckPointFromUv(hit.uv)')
    expect(screen).toContain('document.pointerLockElement === element')
    expect(screen).toContain('this.pointer.set(locked ? 0 :')
    expect(screen).toContain("controller.addEventListener('selectstart'")
    expect(screen).toContain("controller.addEventListener('selectend'")
    expect(screen).toContain("window.addEventListener('pointerdown', this.onPointerDown, true)")
    expect(screen).toContain('this.commands[action]()')
    expect(loader).toContain('deck: streamDeck')
    expect(main).toContain('new StreamDeckScreen(world, workshopModel.deck')
    for (const action of ['undo', 'redo', 'simulate', 'step', 'debug']) expect(main).toContain(action + ': () =>')
    expect(main).toContain('streamDeckScreen?.hitBrowserEvent(event)')
    expect(main).toContain('streamDeckScreen?.hoverBrowserAt(x, y)')
    expect(main).toContain('streamDeckScreen?.dispose()')
  })
})

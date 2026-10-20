import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, Group,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  RayInteractable, PokeInteractable, DistanceGrabbable, Grabbed, type World,
} from '@iwsdk/core'

type Entity = ReturnType<World['createTransformEntity']>
type Action = () => void

const palette = {
  dark: 0x0c1b2b,
  panel: 0x142438,
  raised: 0x1e3850,
  teal: 0x007e82,
  azure: 0x1765a8,
  muted: 0x3c5062,
  danger: 0xa73a4a,
  green: 0x16a34a,
}

function textSurface(text: string, width: number, height: number, fontSize = 31, background = ''): Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.max(128, Math.min(1024, Math.round(canvas.width * height / width)))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D non disponible pour les panneaux immersifs.')
  if (background) {
    context.fillStyle = background
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  context.fillStyle = '#eff9ff'
  context.font = `600 ${fontSize}px sans-serif`
  context.textBaseline = 'middle'
  const maxWidth = canvas.width - 52
  const lines = text.split('\n')
  const lineHeight = Math.max(27, fontSize * 1.25)
  const start = lines.length === 1 ? canvas.height / 2 : Math.max(30, lineHeight / 2 + 16)
  for (let index = 0; index < lines.length; index++) {
    let line = lines[index] ?? ''
    while (line.length && context.measureText(line).width > maxWidth) line = line.slice(0, -1)
    if (line !== lines[index]) line = line.slice(0, -1) + '…'
    context.fillText(line, 26, start + index * lineHeight, maxWidth)
  }
  const texture = new CanvasTexture(canvas)
  texture.needsUpdate = true
  const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
  mesh.raycast = () => {}
  return mesh
}

/**
 * This builder creates actual XR ray targets via IWSDK ECS; no HTML overlay is
 * required to select projects, blocks, wiring pins or simulator controls in VR.
 */
export class SpatialCanvas {
  private entities: Entity[] = []
  private decorations: Group = new Group()
  private draggables: { entity: Entity; y: number; wasGrabbed: boolean; released: (direction: -1 | 1) => void }[] = []
  private stopXRTracking: () => void

  constructor(private readonly world: World) {
    this.world.scene.add(this.decorations)
    this.stopXRTracking = this.world.onXRFrame(() => {
      for (const item of this.draggables) {
        const grabbed = item.entity.hasComponent(Grabbed)
        if (grabbed) item.wasGrabbed = true
        else if (item.wasGrabbed) {
          item.wasGrabbed = false
          const delta = (item.entity.object3D?.position.y ?? item.y) - item.y
          if (delta > 0.17) item.released(-1)
          else if (delta < -0.17) item.released(1)
        }
      }
    })
  }

  reset(): void {
    this.draggables = []
    for (const entity of this.entities) entity.dispose()
    this.entities = []
    this.decorations.traverse((object) => {
      if (!(object instanceof Mesh)) return
      object.geometry.dispose()
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) {
        if ('map' in material && material.map && typeof material.map === 'object' && 'dispose' in material.map) {
          material.map.dispose()
        }
        material.dispose()
      }
    })
    this.decorations.clear()
  }

  destroy(): void {
    this.stopXRTracking()
    this.reset()
    this.decorations.removeFromParent()
  }

  surface(x: number, y: number, z: number, w: number, h: number, color: number = palette.panel): void {
    const mesh = new Mesh(new BoxGeometry(w, h, 0.035), new MeshStandardMaterial({ color, roughness: 0.75 }))
    mesh.position.set(x, y, z)
    this.decorations.add(mesh)
  }

  text(text: string, x: number, y: number, z: number, w: number, h = 0.1, size = 33): void {
    const mesh = textSurface(text, w, h, size)
    mesh.position.set(x, y, z)
    this.decorations.add(mesh)
  }

  button(text: string, x: number, y: number, z: number, w: number, h: number, action: Action, tone: keyof typeof palette = 'raised', onGrabRelease?: (direction: -1 | 1) => void): void {
    const background = new Mesh(
      new BoxGeometry(w, h, 0.045),
      new MeshStandardMaterial({ color: palette[tone], emissive: new Color(0x07111a), roughness: 0.55 }),
    )
    background.position.set(x, y, z)
    const label = textSurface(text, w * 0.96, h * 0.78, text.length > 35 ? 23 : 36)
    label.position.set(0, 0, 0.026)
    background.add(label)
    background.userData.vrAction = action
    const entity = this.world.createTransformEntity(background)
    entity.addComponent(RayInteractable)
    entity.addComponent(PokeInteractable)
    if (onGrabRelease) {
      entity.addComponent(DistanceGrabbable)
      this.draggables.push({ entity, y, wasGrabbed: false, released: onGrabRelease })
    }
    background.addEventListener('click', action)
    this.entities.push(entity)
  }

  /** ECS entities expose their onSelect handlers to the interaction system. */
  static actionOf(object: unknown): Action | null {
    if (!(object instanceof Mesh)) return null
    const action: unknown = object.userData.vrAction
    return typeof action === 'function' ? action as Action : null
  }

  board(ledOn: boolean, pwmOn: boolean): void {
    const boardX = -2.38
    const boardY = 0.88
    const boardZ = -2.46
    this.surface(boardX, boardY, boardZ, 1.13, 0.74, 0x007d79)
    this.surface(boardX + 0.04, boardY - 0.03, boardZ + 0.031, 0.32, 0.28, 0x17212d)
    this.surface(boardX - 0.55, boardY + 0.2, boardZ + 0.03, 0.22, 0.18, 0xa3aeb9)
    this.text('Arduino UNO', boardX + 0.21, boardY + 0.21, boardZ + 0.042, 0.58, 0.09, 37)
    for (let pin = 0; pin < 14; pin++) {
      this.surface(boardX - 0.42 + pin * 0.065, boardY + 0.32, boardZ + 0.045, 0.042, 0.055, 0x10171f)
    }
    for (let pin = 0; pin < 6; pin++) {
      this.surface(boardX + 0.12 + pin * 0.067, boardY - 0.29, boardZ + 0.045, 0.043, 0.058, 0x10171f)
    }
    this.indicator(boardX + 0.4, boardY - 0.02, boardZ + 0.047, ledOn ? 0x34ef93 : 0x294237)
    this.indicator(boardX + 0.4, boardY - 0.16, boardZ + 0.047, pwmOn ? 0xfcba38 : 0x4b4030)
    this.text('D13', boardX + 0.28, boardY - 0.02, boardZ + 0.055, 0.21, 0.06, 34)
    this.text('D9', boardX + 0.28, boardY - 0.16, boardZ + 0.055, 0.21, 0.06, 34)
  }

  private indicator(x: number, y: number, z: number, color: number): void {
    const led = new Mesh(new CircleGeometry(0.044, 16), new MeshBasicMaterial({ color }))
    led.position.set(x, y, z)
    this.decorations.add(led)
  }

  get color() { return palette }
}

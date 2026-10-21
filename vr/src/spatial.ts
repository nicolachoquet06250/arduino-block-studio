import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, Group,
  LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
  RayInteractable, PokeInteractable, DistanceGrabbable, Grabbed, type World,
} from '@iwsdk/core'
import { layoutPosition, layoutSize, SPATIAL_LAYOUT, type SpatialScene } from './spatialLayout'
import { breakTextLines, textTextureMetrics } from './textMetrics'

type Entity = ReturnType<World['createTransformEntity']>
type Action = () => void

const palette = {
  dark: 0x0c1b2b,
  panel: 0x14283a,
  raised: 0x274258,
  teal: 0x087e87,
  azure: 0x1765a8,
  muted: 0x3c5062,
  danger: 0xa73a4a,
  green: 0x14855e,
}

/** Match texture and plane aspect ratios exactly; never stretch typography. */
function textSurface(
  text: string,
  width: number,
  height: number,
  fontSize = 31,
  background = '',
  wrap = false,
): Mesh {
  const { pixelWidth, pixelHeight, fontPixels, lineHeight, padding } =
    textTextureMetrics(width, height, fontSize)
  const canvas = document.createElement('canvas')
  canvas.width = pixelWidth
  canvas.height = pixelHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D non disponible pour les panneaux immersifs.')
  if (background) {
    context.fillStyle = background
    context.fillRect(0, 0, pixelWidth, pixelHeight)
  }
  context.fillStyle = '#f3f9ff'
  context.font = `600 ${fontPixels}px "Segoe UI", Inter, system-ui, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  const maxWidth = pixelWidth - padding * 2
  const maxLines = Math.max(1, Math.floor((pixelHeight - padding * 2) / lineHeight))
  const lines = breakTextLines(text, str => context.measureText(str).width, maxWidth, maxLines, wrap)
  const baseline = pixelHeight / 2 - (lines.length - 1) * lineHeight / 2
  for (let index = 0; index < lines.length; index++) {
    context.fillText(lines[index] ?? '', pixelWidth / 2, baseline + index * lineHeight)
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 8
  texture.needsUpdate = true
  const mesh = new Mesh(
    new PlaneGeometry(width, height),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  )
  // Labels must never steal rays from their containing interactive buttons.
  mesh.raycast = () => {}
  return mesh
}

/**
 * One uniform spatial transform handles every panel, caption, hitbox and Arduino
 * component. The two scenes can have distinct comfortable reading distances.
 * All actual VR interactions remain IWSDK ECS entities.
 */
export class SpatialCanvas {
  private entities: Entity[] = []
  private interactive: Mesh[] = []
  private decorations: Group = new Group()
  private draggables: { entity: Entity; y: number; wasGrabbed: boolean; released: (direction: -1 | 1) => void }[] = []
  private stopXRTracking: () => void
  private scene: SpatialScene = 'home'

  constructor(private readonly world: World) {
    this.world.scene.add(this.decorations)
    this.stopXRTracking = this.world.onXRFrame(() => {
      for (const item of this.draggables) {
        const grabbed = item.entity.hasComponent(Grabbed)
        if (grabbed) item.wasGrabbed = true
        else if (item.wasGrabbed) {
          item.wasGrabbed = false
          const delta = (item.entity.object3D?.position.y ?? item.y) - item.y
          const threshold = 0.17 * SPATIAL_LAYOUT[this.scene].scale
          if (delta > threshold) item.released(-1)
          else if (delta < -threshold) item.released(1)
        }
      }
    })
  }

  setScene(scene: SpatialScene): void {
    this.scene = scene
  }

  private disposeGraphics(group: Group | Mesh): void {
    group.traverse((object) => {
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
  }

  reset(): void {
    this.draggables = []
    // Dynamic text is refreshed after each edit, so dispose attached textures
    // on BOTH ECS buttons and decorative labels to avoid runaway GPU memory.
    for (const entity of this.entities) {
      if (entity.object3D instanceof Mesh || entity.object3D instanceof Group) {
        this.disposeGraphics(entity.object3D)
      }
      entity.dispose()
    }
    this.entities = []
    this.interactive = []
    this.disposeGraphics(this.decorations)
    this.decorations.clear()
  }

  destroy(): void {
    this.stopXRTracking()
    this.reset()
    this.decorations.removeFromParent()
  }

  surface(x: number, y: number, z: number, w: number, h: number, color: number = palette.panel): void {
    const position = layoutPosition(this.scene, x, y, z)
    const size = layoutSize(this.scene, w, h)
    const mesh = new Mesh(
      new BoxGeometry(size.width, size.height, 0.035),
      new MeshStandardMaterial({ color, roughness: 0.83, metalness: 0.04 }),
    )
    mesh.position.set(position.x, position.y, position.z)
    this.decorations.add(mesh)
  }

  text(text: string, x: number, y: number, z: number, w: number, h = 0.1, size = 33): void {
    const position = layoutPosition(this.scene, x, y, z)
    const scaled = layoutSize(this.scene, w, h)
    const mesh = textSurface(text, scaled.width, scaled.height, size, '', text.includes('\n'))
    mesh.position.set(position.x, position.y, position.z)
    this.decorations.add(mesh)
  }

  button(text: string, x: number, y: number, z: number, w: number, h: number, action: Action, tone: keyof typeof palette = 'raised', onGrabRelease?: (direction: -1 | 1) => void): void {
    const position = layoutPosition(this.scene, x, y, z)
    const size = layoutSize(this.scene, w, h)
    const background = new Mesh(
      new BoxGeometry(size.width, size.height, 0.033),
      new MeshStandardMaterial({
        color: palette[tone],
        emissive: new Color(0x08121b),
        roughness: 0.68,
        metalness: 0.07,
      }),
    )
    background.position.set(position.x, position.y, position.z)
    // Text pixels and hitbox dimensions now use the very same spatial scale.
    const label = textSurface(text, size.width * 0.94, size.height * 0.82, text.length > 35 ? 27 : 38)
    label.position.set(0, 0, 0.018)
    background.add(label)
    background.userData.vrAction = action
    this.interactive.push(background)
    const entity = this.world.createTransformEntity(background)
    entity.addComponent(RayInteractable)
    entity.addComponent(PokeInteractable)
    if (onGrabRelease) {
      entity.addComponent(DistanceGrabbable)
      this.draggables.push({ entity, y: position.y, wasGrabbed: false, released: onGrabRelease })
    }
    background.addEventListener('click', action)
    this.entities.push(entity)
  }

  /** Rebuilt with each render; share the actual IWSDK click hitboxes with browser gaze. */
  interactiveMeshes(): readonly Mesh[] {
    return this.interactive
  }

  /** ECS entities expose their onSelect handlers to the interaction system. */
  static actionOf(object: unknown): Action | null {
    if (!(object instanceof Mesh)) return null
    const action: unknown = object.userData.vrAction
    return typeof action === 'function' ? action as Action : null
  }

  board(ledOn: boolean, pwmOn: boolean): void {
    // A small physical board to the left of the editor, not an enormous poster.
    const boardX = -2.36
    const boardY = 0.87
    const boardZ = -2.39
    this.surface(boardX, boardY, boardZ, 1.12, 0.74, 0x087d78)
    this.surface(boardX + 0.04, boardY - 0.03, boardZ + 0.031, 0.32, 0.28, 0x17212d)
    this.surface(boardX - 0.52, boardY + 0.18, boardZ + 0.032, 0.21, 0.18, 0xa3aeb9)
    this.text('Arduino UNO', boardX + 0.19, boardY + 0.21, boardZ + 0.048, 0.62, 0.09, 37)
    for (let pin = 0; pin < 14; pin++) {
      this.surface(boardX - 0.42 + pin * 0.065, boardY + 0.32, boardZ + 0.052, 0.042, 0.055, 0x10171f)
    }
    for (let pin = 0; pin < 6; pin++) {
      this.surface(boardX + 0.12 + pin * 0.067, boardY - 0.29, boardZ + 0.052, 0.043, 0.058, 0x10171f)
    }
    this.indicator(boardX + 0.4, boardY - 0.02, boardZ + 0.056, ledOn ? 0x34ef93 : 0x294237)
    this.indicator(boardX + 0.4, boardY - 0.16, boardZ + 0.056, pwmOn ? 0xfcba38 : 0x4b4030)
    this.text('D13', boardX + 0.27, boardY - 0.02, boardZ + 0.06, 0.23, 0.07, 34)
    this.text('D9', boardX + 0.27, boardY - 0.16, boardZ + 0.06, 0.23, 0.07, 34)
  }

  private indicator(x: number, y: number, z: number, color: number): void {
    const position = layoutPosition(this.scene, x, y, z)
    const led = new Mesh(new CircleGeometry(0.027, 16), new MeshBasicMaterial({ color }))
    led.position.set(position.x, position.y, position.z)
    this.decorations.add(led)
  }

  get color() { return palette }
}

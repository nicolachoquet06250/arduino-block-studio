import { AmbientLight, LocomotionSystem, Vector3, World, VisibilityState } from '@iwsdk/core'
import projectOptions from 'virtual:iwsdk-project'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope, watch } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
import { exampleMenu } from '#shared/data/examples'
import { generateArduinoCode } from '~/services/arduinoCode'
import { arduinoLibraries } from '~/services/arduinoLibraries'
import { wiringCatalog, wiringDefinition, connectorPins } from '~/services/wiringEditor'
import { useSimulationClock } from '~/composables/useSimulationClock'
import { useDebuggerStore } from '~/stores/debugger'
import { useHistoryStore } from '~/stores/history'
import { useProjectsStore } from '~/stores/projects'
import { useSimulatorStore } from '~/stores/simulator'
import { useWorkspaceStore } from '~/stores/workspace'
import type { Block, BlockKey } from '#shared/types/blocks'
import { cycleField, editableFields, fieldLabel, flattenBlocks, paginateText, wiringSummary } from './projection'
import { createPersistentFloor } from './floor'
import { SpatialCanvas } from './spatial'
import { VrSceneLoading } from './loading'
import { hideExternalVrEntryButtons } from './externalVrEntry'
import { BrowserNavigation, isHeadsetBrowser } from './browserNavigation'
import { resolveEditorUrl } from './editorUrl'
import { BrowserReticle } from './browserReticle'
import { ChairSession } from './workshop/chairSession'
import { bindBrowserChairToggle } from './workshop/browserChairToggle'
import { loadWorkshop, type LoadedWorkshop } from './workshop/loadWorkshop'
import { CurvedMonitorEditor } from './monitorEditor'
import { StreamDeckScreen } from './workshop/streamDeckScreen'
import './style.css'

type SceneName = 'home' | 'workshop'
type PanelName = 'blocks' | 'code' | 'sim' | 'wiring' | 'debug' | 'examples' | 'palette' | 'settings' | 'libraries' | 'projects'
type KeyboardTarget =
  | { kind: 'field'; id: string; name: string }
  | { kind: 'project'; id: string }
  | { kind: 'serial' }

setActivePinia(createPinia())
const projects = useProjectsStore()
const workspace = useWorkspaceStore()
const simulator = useSimulatorStore()
const debuggerStore = useDebuggerStore()
const history = useHistoryStore()
projects.initialize()
history.reset()

const scope = effectScope()
const clock = scope.run(() => useSimulationClock())!

const info = document.getElementById('vr-status')!
const enterButton = document.getElementById('enter-vr') as HTMLButtonElement
const headsetBrowser = isHeadsetBrowser(navigator.userAgent)
// The headset affordance is device-dependent, not dependent on emulator visibility.
document.documentElement.classList.toggle('vr-native-headset', headsetBrowser)
enterButton.hidden = !headsetBrowser
const editorButton = document.getElementById('open-editor') as HTMLButtonElement
const vrLoader = new VrSceneLoading()
vrLoader.begin('Initialisation de l’environnement VR…')
// The card owns the only visible XR launch button; remove injected duplicates.
const stopExternalVrEntryCleanup = hideExternalVrEntryButtons()
editorButton.addEventListener('click', () => {
  // The editor lives on /editor/ next to the VR base; the site root is the
  // landing page (SPEC-68), so resolving '../' no longer reaches the editor.
  window.location.href = resolveEditorUrl(
    import.meta.env.BASE_URL,
    window.location.href,
    import.meta.env.VITE_EDITOR_URL,
  )
})

const world = await World.create(
  document.getElementById('scene-container') as HTMLDivElement, projectOptions,
).catch(error => {
  vrLoader.fail(error)
  throw error
})
if (headsetBrowser) {
  // Set XR eye-buffer resolution BEFORE launchXR() starts the WebXR session.
  // 80% linear resolution means 36% fewer pixels per eye, reducing GPU work
  // without affecting PC/mobile. IWSDK still owns the XR animation loop.
  world.renderer.xr.setFramebufferScaleFactor(0.8)
}
// Register a walkable collider before the initial render and keep it across loadLevel().
const walkableFloor = createPersistentFloor(world)
world.scene.add(new AmbientLight(0xffffff, 2))
const canvas = new SpatialCanvas(world)
const chairSession = new ChairSession(world, text => notice(text), !headsetBrowser)
const browserChairToggle = document.getElementById('browser-chair-toggle') as HTMLButtonElement
const browserChairControl = bindBrowserChairToggle(browserChairToggle, chairSession, () => refresh())
let monitorEditor: CurvedMonitorEditor | null = null
let streamDeckScreen: StreamDeckScreen | null = null
let workshopModel: LoadedWorkshop | undefined
let workshopLoad: Promise<LoadedWorkshop> | undefined
// Start in the authored room, not behind the legacy full-screen spatial UI.
// The temporary editor remains available on demand until screen mapping phase 2.
let workshopUiVisible = false
let scene: SceneName = 'workshop'
const browserNavigation = new BrowserNavigation(
  world, () => scene, () => chairSession.isSeated, navigator.userAgent,
  (x, z) => {
    if (chairSession.isSeated) {
      chairSession.moveBrowserSeated(x, z)
      return
    }
    const target = new Vector3(x, world.player.position.y, z)
    const locomotion = world.getSystem(LocomotionSystem)
    if (locomotion) locomotion.setPlayerPosition(target)
    else world.player.position.copy(target)
  },
  event => (streamDeckScreen?.hitBrowserEvent(event) ?? false) || (monitorEditor?.hitBrowserEvent(event) ?? false),
)
const browserReticle = new BrowserReticle(
  world.camera,
  world.renderer.domElement,
  document.getElementById('browser-reticle')!,
  () => [...canvas.interactiveMeshes(), ...(workshopModel?.chairHitbox ? [workshopModel.chairHitbox] : [])],
  headsetBrowser,
  (x, y) => streamDeckScreen?.hoverBrowserAt(x, y) ?? monitorEditor?.hoverBrowserAt(x, y) ?? null,
)
if (!headsetBrowser) {
  const help = document.querySelector<HTMLElement>('#vr-help small')
  const touch = window.matchMedia?.('(pointer: coarse)').matches ?? navigator.maxTouchPoints > 0
  if (help) help.textContent = touch
    ? 'Glisser sur la scène pour regarder · joystick à gauche pour avancer, reculer et se déplacer en diagonale.'
    : 'Cliquer dans la scène pour verrouiller la souris · ZQWS / ZQSD / WASD ou flèches pour marcher · Échap pour libérer la souris.'
}
let panel: PanelName = 'blocks'
let selectedBlockId: string | null = null
let selectedWiringId: string | null = null
let selectedSignal: string | null = null
let pendingDeleteProjectId: string | null = null
let keyboardTarget: KeyboardTarget | null = null
let message = ''
let listPage = 0
let palettePage = 0
let codePage = 0
let homePage = 0
let catalogPage = 0
let refreshQueued = false

function downloadFile(name: string, content: string, mime = 'text/plain'): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function importProject(): void {
  const picker = document.createElement('input')
  picker.type = 'file'
  picker.accept = '.json,application/json'
  picker.onchange = () => {
    const file = picker.files?.[0]
    if (!file) return
    void file.text().then(raw => {
      if (!projects.importProject(raw)) return notice(projects.error || 'Import refusé.')
      history.reset()
      void switchScene('workshop')
    }).catch(error => notice(String(error)))
  }
  picker.click()
}

function notice(text: string): void {
  message = text
  info.textContent = text
  refresh()
}

function refresh(): void {
  if (refreshQueued) return
  refreshQueued = true
  queueMicrotask(() => {
    refreshQueued = false
    render()
  })
}

function button(text: string, x: number, y: number, width: number, onClick: () => void, color: 'raised' | 'teal' | 'azure' | 'danger' | 'green' = 'raised', h = 0.13, z = -1.91, onGrabRelease?: (direction: -1 | 1) => void) {
  canvas.button(text, x, y, z, width, h, () => {
    try { onClick() } catch (cause) { notice(cause instanceof Error ? cause.message : String(cause)) }
    refresh()
  }, color, onGrabRelease)
}

function text(label: string, x: number, y: number, width: number, size = 28, h = 0.08, z = -1.88) {
  canvas.text(label, x, y, z, width, h, size)
}

function header(title: string, subtitle: string) {
  // A compact raised header instead of the old 3.7 m panoramic banner.
  canvas.surface(0, 1.96, -2.10, 3.34, 0.38, 0x183a50)
  text(title, 0, 2.04, 3.02, 42, 0.11, -2.02)
  text(subtitle, 0, 1.87, 3.04, 28, 0.085, -2.02)
}

async function switchScene(next: SceneName) {
  let workshopReady = false
  if (next === 'home') {
    chairSession.leaveWorkshop()
    if (simulator.running) clock.stop()
    projects.saveCurrent()
    keyboardTarget = null
    monitorEditor?.setVisible(false)
    streamDeckScreen?.setVisible(false)
    await world.loadLevel(`${import.meta.env.BASE_URL}scenes/home.iwsdk.scene.json`)
  } else {
    if (!projects.activeProject) return
    // Start BEFORE loading the IWSDK level, not after the FBX download.
    // The splash also covers transitions back from the project library.
    vrLoader.begin('Préparation de la scène immersive…')
    workshopUiVisible = false
    panel = 'blocks'
    keyboardTarget = null
    listPage = 0
    selectedBlockId = null
    try {
      await world.loadLevel(`${import.meta.env.BASE_URL}scenes/workshop.iwsdk.scene.json`)
      // Keep the authored room and its independently animated chair across
      // project changes. FBX geometry is loaded once and reused thereafter.
      vrLoader.setStatus('Chargement du modèle 3D de l’atelier…')
      if (!workshopLoad) {
        workshopLoad = loadWorkshop(world, () => chairSession.sit()).catch(error => {
          workshopLoad = undefined
          throw error
        })
      }
      workshopModel = await workshopLoad
      workshopModel.setVisible(true)
      // Initialise the small display first: its capture handlers must win over
      // the curved monitor behind it when the same ray crosses both surfaces.
      if (workshopModel.deck) {
        streamDeckScreen ??= new StreamDeckScreen(world, workshopModel.deck, {
          undo: () => { history.undo(); projects.saveCurrent(); refresh() },
          redo: () => { history.redo(); projects.saveCurrent(); refresh() },
          simulate: () => { simulator.running ? clock.stop() : clock.start(); refresh() },
          step: () => { clock.step(); refresh() },
          debug: () => { debuggerStore.enabled ? clock.stop() : clock.startDebug(); refresh() },
        })
        streamDeckScreen.setVisible(false)
      }
      monitorEditor ??= new CurvedMonitorEditor(world, workshopModel.root, () => {
        projects.saveCurrent()
        refresh()
      })
      monitorEditor.setOccluder(streamDeckScreen?.mesh ?? null)
      monitorEditor.setVisible(false)
      chairSession.bindWorkshop(workshopModel)
      workshopReady = true
      vrLoader.setStatus('Affichage de l’atelier 3D…')
    } catch (error) {
      message = `Atelier 3D indisponible : ${error instanceof Error ? error.message : String(error)}`
      info.textContent = message
      vrLoader.fail(error)
    }
  }
  const grid = walkableFloor.object3D?.children.find(object => object.type === 'GridHelper')
  if (grid) grid.visible = next === 'home'
  scene = next
  if (next === 'home' || workshopReady) message = ''
  refresh()
  // The browser FPS spawn at (0, 0) is almost against the desk collider:
  // move only non-headset players back so forward walking has room immediately.
  // Native headset origin and tracked-chair positioning remain unchanged.
  if (next === 'workshop' && workshopReady && !headsetBrowser && !chairSession.isSeated &&
      Math.hypot(world.player.position.x, world.player.position.z) < 0.2) {
    const target = new Vector3(world.player.position.x, world.player.position.y, 1.2)
    const locomotion = world.getSystem(LocomotionSystem)
    if (locomotion) locomotion.setPlayerPosition(target)
    else world.player.position.copy(target)
  }
  // Wait until the model is attached, visible, and the scene has rendered:
  // importing main.ts and receiving the first HTML response is not enough.
  if (next === 'workshop' && workshopReady) await vrLoader.finish()
}

function projectSelection(id: string) {
  if (!projects.selectProject(id)) return notice(projects.error || 'Projet inaccessible')
  history.reset()
  void switchScene('workshop')
}

function newProject() {
  if (!projects.createProject('Nouveau projet VR')) return notice(projects.error)
  workspace.loadExample('blink')
  projects.syncWiringFromBlocks()
  history.reset()
  void switchScene('workshop')
}

function renderHome() {
  // Project library: deliberate hierarchy, compact cards, generous negative space.
  header('ARDUINOBLOCK STUDIO', 'ATELIER IMMERSIF  ·  META QUEST')
  canvas.surface(0, 0.59, -2.13, 3.32, 1.98, 0x112539)
  text('MES PROJETS', -0.95, 1.48, 1.22, 32, 0.095)
  text('Sélectionnez un atelier', 0.80, 1.48, 1.54, 24, 0.085)

  const items = projects.projects
  const pages = Math.max(1, Math.ceil(items.length / 8))
  homePage = Math.max(0, Math.min(pages - 1, homePage))
  const shown = items.slice(homePage * 8, homePage * 8 + 8)
  shown.forEach((project, index) => {
    const col = index % 2
    const row = Math.floor(index / 2)
    const x = col ? 0.83 : -0.83
    const y = 1.24 - row * 0.27
    const active = project.id === projects.activeProjectId
    button(`${active ? '●  ' : ''}${project.name}`, x, y, 1.52,
      () => projectSelection(project.id), active ? 'teal' : 'raised', 0.205, -1.91)
  })
  if (!shown.length) text('Aucun projet dans cette page', 0, 0.85, 2.4, 29, 0.11)

  button('◀', -0.50, 0.17, 0.30, () => { homePage = Math.max(0, homePage - 1) })
  text(`${homePage + 1} / ${pages}`, 0, 0.17, 0.47, 27, 0.075)
  button('▶', 0.50, 0.17, 0.30, () => { homePage = Math.min(pages - 1, homePage + 1) })

  button('+ Nouveau projet', -0.83, -0.19, 1.49, newProject, 'green', 0.205)
  button('Reprendre mon projet', 0.83, -0.19, 1.49, () => {
    if (projects.activeProjectId) projectSelection(projects.activeProjectId)
  }, 'azure', 0.205)
}

function activeBlock(): Block | undefined {
  return selectedBlockId ? workspace.findBlock(selectedBlockId) : undefined
}
function mutateBlock(action: () => boolean, failure: string) {
  if (!action()) return notice(failure)
  projects.saveCurrent()
}
function moveSelected(direction: -1 | 1) {
  const block = activeBlock()
  if (!block) return
  const siblings = block.parentId ? workspace.findBlock(block.parentId)?.children : workspace.blocks
  if (!siblings) return
  const index = siblings.findIndex(item => item.id === block.id)
  const target = index + direction
  if (target < 0 || target >= siblings.length) return
  mutateBlock(() => workspace.moveBlock(block.id, block.parentId, direction < 0 ? target : target + 1), 'Déplacement interdit.')
}
function removeSelected() {
  if (!selectedBlockId) return
  const id = selectedBlockId
  mutateBlock(() => workspace.removeBlock(id), 'Suppression impossible.')
  selectedBlockId = null
}
function addBlock(key: BlockKey) {
  const current = activeBlock()
  const parentId = current && blockDefinitions[current.key].type === 'container' ? current.id : current?.parentId ?? null
  const siblings = parentId ? workspace.findBlock(parentId)?.children : workspace.blocks
  const index = current && blockDefinitions[current.key].type !== 'container'
    ? (siblings?.findIndex(item => item.id === current.id) ?? -1) + 1 : -1
  const id = workspace.addBlock(key, {}, parentId, index)
  if (!id) return notice('Insertion refusée : choisissez un conteneur compatible.')
  selectedBlockId = id
  panel = 'blocks'
  const position = flattenBlocks(workspace.blocks).findIndex(item => item.id === id)
  listPage = Math.floor(Math.max(0, position) / 8)
}
function renderBar() {
  if (workshopModel) {
    button(chairSession.isSeated ? 'Se lever' : 'S’asseoir', 2.15, 1.39, 0.78,
      () => chairSession.isSeated ? chairSession.stand() : chairSession.sit(),
      chairSession.isSeated ? 'green' : 'teal', 0.15)
    button('Masquer les panneaux', 2.15, 1.13, 1.10, () => {
      workshopUiVisible = false
    }, 'raised', 0.15)
  }
  const tabs: { label: string; value: PanelName }[] = [
    { label: 'Blocs', value: 'blocks' }, { label: '+ Palette', value: 'palette' },
    { label: 'C++', value: 'code' }, { label: 'Simulation', value: 'sim' },
    { label: 'Câblage', value: 'wiring' }, { label: 'Debug', value: 'debug' },
    { label: 'Exemples', value: 'examples' }, { label: 'Options', value: 'settings' },
  ]
  button('⌂', -1.78, 1.60, 0.25, () => { void switchScene('home') }, 'teal', 0.16)
  tabs.forEach((tab, index) => {
    const x = -1.47 + index * 0.42
    button(tab.label, x, 1.60, 0.395, () => {
      panel = tab.value
      if (tab.value === 'settings') { selectedWiringId = null; selectedSignal = null; keyboardTarget = null }
      catalogPage = 0
    }, panel === tab.value ? 'teal' : 'raised', 0.16)
  })
  // Detached status rail, outside the lowest editor controls.
  canvas.surface(0, -0.81, -2.12, 3.54, 0.18, 0x183447)
  text(message || `Projet : ${projects.activeProject?.name ?? '—'} · ${workspace.blockCount} blocs`, 0, -0.81, 3.22, 25, 0.085, -2.00)
}

function renderBlockList() {
  const entries = flattenBlocks(workspace.blocks)
  const pages = Math.max(1, Math.ceil(entries.length / 8))
  listPage = Math.max(0, Math.min(pages - 1, listPage))
  text('Programme en blocs', -0.87, 1.39, 1.7, 36)
  entries.slice(listPage * 8, listPage * 8 + 8).forEach((entry, index) => {
    const x = -0.93 + Math.min(3, entry.depth) * 0.085
    const y = 1.19 - 0.16 * index
    const label = `${'↳'.repeat(Math.min(entry.depth, 2))} ${entry.title}`
    button(label, x, y, Math.max(1.12, 1.77 - entry.depth * 0.12), () => {
      selectedBlockId = entry.id
    }, selectedBlockId === entry.id ? 'teal' : 'raised', 0.12, -1.91, direction => {
      selectedBlockId = entry.id
      moveSelected(direction)
      refresh()
    })
    if (entry.preview) text(entry.preview, -0.88, y - 0.059, 1.27, 21, 0.055)
  })
  button('◀', -1.40, -0.14, 0.28, () => { listPage = Math.max(0, listPage - 1) })
  text(`${listPage + 1}/${pages}`, -0.92, -0.14, 0.4)
  button('▶', -0.48, -0.14, 0.28, () => { listPage = Math.min(pages - 1, listPage + 1) })
}
function renderBlockSettings() {
  const block = activeBlock()
  canvas.surface(1.03, 0.59, -2.06, 1.65, 1.63)
  text(block ? blockDefinitions[block.key].title : 'Sélectionnez un bloc', 1.02, 1.34, 1.48, 31)
  if (!block) {
    text('Touchez un bloc pour le configurer.', 1.00, 1.13, 1.48, 24)
    return
  }
  const fields = editableFields(block.key).slice(0, 5)
  fields.forEach((field, index) => {
    const y = 1.08 - index * 0.22
    const value = block.fields[field.name] ?? field.default
    text(`${field.name}: ${fieldLabel(value)}`, 0.88, y, 1.12, 25)
    button('−', 1.40, y, 0.14, () => {
      const next = cycleField(field, value, -1)
      if (next !== null) mutateBlock(() => workspace.updateField(block.id, field.name, next), 'Valeur refusée.')
    }, 'azure', 0.12)
    button('+', 1.59, y, 0.14, () => {
      const next = cycleField(field, value, 1)
      if (next !== null) mutateBlock(() => workspace.updateField(block.id, field.name, next), 'Valeur refusée.')
    }, 'azure', 0.12)
  })
  const hasText = (blockDefinitions[block.key].fields ?? []).some(field => field.type === 'text')
  if (hasText) button('Modifier texte', 1.05, -0.01, 0.85, () => {
    const field = blockDefinitions[block.key].fields?.find(field => field.type === 'text')
    if (field) { keyboardTarget = { kind: 'field', id: block.id, name: field.name }; panel = 'settings' }
  }, 'azure')
  button('↑', 0.48, -0.15, 0.23, () => moveSelected(-1))
  button('↓', 0.76, -0.15, 0.23, () => moveSelected(1))
  button('Supprimer', 1.39, -0.15, 0.85, removeSelected, 'danger')
}
function renderPalette() {
  text('Ajouter un bloc · sélectionner le conteneur cible au préalable', 0, 1.41, 3.25, 30)
  const keys = Object.keys(blockDefinitions) as BlockKey[]
  const pages = Math.max(1, Math.ceil(keys.length / 16))
  palettePage = Math.max(0, Math.min(pages - 1, palettePage))
  keys.slice(palettePage * 16, palettePage * 16 + 16).forEach((key, index) => {
    const x = index % 2 ? 0.86 : -0.86
    const y = 1.20 - Math.floor(index / 2) * 0.17
    button(blockDefinitions[key].title, x, y, 1.52, () => addBlock(key), 'azure', 0.14)
  })
  button('◀ Précédent', -0.65, -0.18, 1.00, () => { palettePage-- })
  text(`${palettePage + 1}/${pages}`, 0, -0.18, 0.4)
  button('Suivant ▶', 0.65, -0.18, 1.00, () => { palettePage++ })
}
function renderCode() {
  text('Code C++ généré à partir des blocs du projet', 0, 1.39, 3.25, 31)
  let cpp = ''
  try { cpp = generateArduinoCode(workspace.blocks, false, projects.selectedLibraries) }
  catch (error) { cpp = error instanceof Error ? error.message : String(error) }
  const selection = paginateText(cpp, codePage, 11)
  codePage = selection.page
  selection.lines.forEach((line, index) => {
    text(`${selection.page * 11 + index + 1}  ${line.replaceAll('\t', '  ')}`, 0, 1.15 - index * 0.102, 3.3, 20, 0.068)
  })
  button('◀', -0.75, -0.16, 0.36, () => { codePage-- })
  text(`${selection.page + 1} / ${selection.pages}`, 0, -0.16, 0.75)
  button('▶', 0.75, -0.16, 0.36, () => { codePage++ })
  button('Copier le C++', 1.10, -0.16, 0.71, () => {
    void navigator.clipboard?.writeText(cpp).then(() => notice('C++ copié.'), () => notice('Copie refusée.'))
  }, 'teal')
  button('Exporter .ino', 1.72, -0.16, 0.59, () => downloadFile('arduino-block-studio.ino', cpp), 'green')
}
function renderSimulation() {
  text('Simulation pédagogique Arduino', 0, 1.39, 3.1, 34)
  button(simulator.running ? '■ Arrêter' : '▶ Démarrer', -0.92, 1.12, 1.3, () => {
    simulator.running ? clock.stop() : clock.start()
  }, simulator.running ? 'danger' : 'green', 0.19)
  button('Pas à pas', 0.56, 1.12, 1.1, () => clock.step(), 'azure', 0.19)
  text(`LED D13 : ${simulator.led13 ? 'ON' : 'OFF'}    PWM D9 : ${simulator.led9}`, 0, 0.84, 3.15, 32)
  text(`Potentiomètre A0 : ${simulator.potValue}`, 0, 0.68, 3.05, 28)
  button('− A0', -0.8, 0.49, 0.6, () => { simulator.potValue = Math.max(0, simulator.potValue - 64) }, 'azure')
  button('+ A0', 0.8, 0.49, 0.6, () => { simulator.potValue = Math.min(1023, simulator.potValue + 64) }, 'azure')
  button('Écrire série', 0, 0.39, 0.95, () => { keyboardTarget = { kind: 'serial' }; panel = 'settings' }, 'teal')
  const serial = simulator.serialLines.slice(-5)
  serial.forEach((line, index) => text(String(line), 0, 0.25 - index * 0.09, 3.1, 22, 0.065))
}
function renderWiring() {
  const devices = projects.wiringDevices
  text(`Câblage · ${devices.length} composants · ${projects.wiringErrors.length} erreurs`, 0, 1.39, 3.35, 34)
  button('Synchroniser les blocs', -1.06, 1.19, 1.68, () => {
    const added = projects.syncWiringFromBlocks()
    notice(`${added} composant(s) ajouté(s).`)
  }, 'azure')
  button('+ Composant', 0.88, 1.19, 1.34, () => { panel = 'settings'; keyboardTarget = null }, 'green')
  wiringSummary(devices).slice(0, 7).forEach((label, index) => {
    button(label, -0.35, 0.99 - index * 0.165, 2.9, () => {
      selectedWiringId = devices[index]?.id ?? null
      selectedSignal = null
      catalogPage = 0
      panel = 'settings'
    }, selectedWiringId === devices[index]?.id ? 'teal' : 'raised', 0.125)
  })
  const diagnostics = projects.wiringDiagnostics.slice(0, 2)
  diagnostics.forEach((warning, index) => {
    text(`${warning.severity === 'error' ? 'Erreur' : 'Attention'} : ${warning.title}`, 0, -0.05 - index * 0.10, 3.3, 24)
  })
  if (!devices.length) text('Aucun composant. Synchronisez avec les blocs.', 0, 0.85, 3.1, 26)
}
function renderDebug() {
  text('Débogueur et historique', 0, 1.39, 3.1, 34)
  const actions: { label: string; run: () => void }[] = [
    { label: 'Démarrer Debug', run: () => clock.startDebug() },
    { label: 'Pause', run: () => clock.pause() },
    { label: 'Reprendre', run: () => clock.resume() },
    { label: 'Pas suivant', run: () => clock.step() },
    { label: 'Annuler', run: () => { history.undo() } },
    { label: 'Rétablir', run: () => { history.redo() } },
  ]
  actions.forEach((a, index) => button(a.label, index % 2 ? 0.85 : -0.85, 1.1 - Math.floor(index / 2) * 0.23, 1.48, a.run, 'azure', 0.18))
  const current = activeBlock()
  if (current) button('Point d’arrêt bloc', 0, 0.3, 1.50, () => debuggerStore.toggleBreakpoint(current.id), 'teal')
  text(`Pause : ${debuggerStore.paused ? 'oui' : 'non'} · Bloc : ${debuggerStore.currentBlockId ?? '—'}`, 0, 0.08, 3.05, 26)
}
function renderExamples() {
  text('Exemples de programme (remplace les blocs actuels)', 0, 1.39, 3.15, 31)
  exampleMenu.forEach((example, index) => button(example.title, 0, 1.15 - index * 0.215, 2.75, () => {
    clock.stop()
    workspace.loadExample(example.key)
    projects.loadExampleWiring()
    selectedBlockId = null
    history.reset()
    panel = 'blocks'
    notice('Exemple chargé et câblage synchronisé.')
  }, 'azure', 0.18))
}
function renderKeyboard() {
  const target = keyboardTarget
  if (!target) return
  const current = target.kind === 'project'
    ? projects.projects.find(project => project.id === target.id)?.name ?? ''
    : target.kind === 'serial' ? simulator.serialInput
      : String(workspace.findBlock(target.id)?.fields[target.name] ?? '')
  text('Clavier virtuel · Modifier le texte', 0, 1.40, 3.25, 32)
  text(current.slice(-46) || '(vide)', 0, 1.25, 3.0, 27)
  const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 _-.:'.split('')
  const apply = (value: string) => {
    if (target.kind === 'project') {
      if (!projects.renameProject(target.id, value)) return notice('Nom de projet refusé.')
    } else if (target.kind === 'serial') {
      simulator.serialInput = value.slice(0, 256)
    } else if (!workspace.updateField(target.id, target.name, value)) return notice('Valeur non autorisée.')
  }
  keys.forEach((key, i) => {
    const row = Math.floor(i / 10)
    const col = i % 10
    button(key === ' ' ? '␣' : key, -1.38 + col * 0.305, 1.04 - row * 0.19, 0.26, () => apply(current + key), 'azure', 0.14)
  })
  button('← Effacer', -0.64, 0.04, 1.02, () => apply(current.slice(0, -1)), 'danger')
  button(target.kind === 'serial' ? '✓ Envoyer' : '✓ Terminer', 0.65, 0.04, 1.02, () => {
    if (target.kind === 'serial') simulator.sendSerial()
    keyboardTarget = null
    panel = target.kind === 'serial' ? 'sim' : 'blocks'
  }, 'green')
}
function renderSettings() {
  if (keyboardTarget) return renderKeyboard()
  const device = projects.wiringDevices.find(item => item.id === selectedWiringId)
  if (device) {
    text(`Câblage · ${device.label}`, 0, 1.40, 3.2, 34)
    const connectors = wiringDefinition(device.type).connectors
    connectors.forEach((connector, index) => {
      const y = 1.15 - index * 0.24
      text(`${connector.name} → ${device.pins[connector.name] ?? '—'}`, -0.68, y, 1.7)
      button('Changer', 0.83, y, 1.03, () => { selectedSignal = connector.name }, 'azure')
    })
    const selected = connectors.find(connector => connector.name === selectedSignal)
    if (selected) {
      const pins = connectorPins(selected.kind)
      pins.slice(catalogPage * 10, catalogPage * 10 + 10).forEach((pin, index) => {
        button(pin, -1.2 + index % 5 * 0.59, 0.35 - Math.floor(index / 5) * 0.18, 0.5, () => {
          if (!projects.setWiringPin(device.id, selected.name, pin)) notice('Broche incompatible.')
        }, 'teal')
      })
      button('Broches ◀', -0.58, -0.20, 0.95, () => { catalogPage = Math.max(0, catalogPage - 1) })
      button('Broches ▶', 0.58, -0.20, 0.95, () => { catalogPage = Math.min(Math.ceil(pins.length / 10) - 1, catalogPage + 1) })
    }
    button('Supprimer composant', 0, -0.40, 1.38, () => {
      projects.removeWiringDevice(device.id); selectedWiringId = null; panel = 'wiring'
    }, 'danger')
    button('Retour câblage', 0, -0.61, 1.26, () => { selectedWiringId = null; selectedSignal = null; panel = 'wiring' })
    return
  }
  text('Options du projet et composants', 0, 1.39, 3.15, 33)
  button('Renommer le projet', -0.87, 1.14, 1.56, () => {
    if (projects.activeProject) keyboardTarget = { kind: 'project', id: projects.activeProject.id }
  }, 'azure')
  button('Éditeur 2D complet', 0.91, 1.14, 1.56, () => editorButton.click(), 'teal')
  button('Bibliothèques', -0.90, -0.10, 1.45, () => { panel = 'libraries' }, 'azure')
  button('Gestion de projets', 0.90, -0.10, 1.45, () => { panel = 'projects' }, 'azure')
  wiringCatalog.forEach((item, index) => {
    const x = index % 2 ? 0.87 : -0.87
    const y = 0.92 - Math.floor(index / 2) * 0.23
    button(item.title, x, y, 1.54, () => {
      const id = projects.addWiringDevice(item.type)
      if (id) { selectedWiringId = id; panel = 'wiring' }
    }, 'raised', 0.18)
  })
}
function renderLibraries() {
  text('Bibliothèques Arduino du projet', 0, 1.39, 3.05, 35)
  arduinoLibraries.forEach((library, index) => {
    const selected = projects.selectedLibraries.includes(library.id)
    button(`${selected ? '☑' : '☐'} ${library.name} · ${library.header}`, 0, 1.14 - index * 0.27, 2.7, () => {
      if (!projects.toggleLibrary(library.id)) notice('Bibliothèque indisponible pour ce projet.')
    }, selected ? 'teal' : 'raised', 0.20)
  })
  button('Retour aux options', 0, -0.13, 1.36, () => { panel = 'settings' }, 'azure')
}
function renderProjects() {
  text('Gérer et exporter les projets', 0, 1.39, 3.1, 35)
  button('Exporter projet JSON', -0.82, 1.12, 1.48, () => {
    const project = projects.exportCurrent()
    if (project) downloadFile('arduino-block-studio.json', project, 'application/json')
  }, 'teal', 0.18)
  button('Importer projet JSON', 0.83, 1.12, 1.48, importProject, 'azure', 0.18)
  button('Créer un projet', -0.82, 0.84, 1.48, newProject, 'green', 0.18)
  button('Bibliothèque de projets', 0.83, 0.84, 1.48, () => { void switchScene('home') }, 'azure', 0.18)
  const current = projects.activeProject
  if (current) {
    const confirming = pendingDeleteProjectId === current.id
    button(confirming ? '⚠ Confirmer suppression' : 'Supprimer ce projet', 0, 0.47, 1.98, () => {
      if (!confirming) { pendingDeleteProjectId = current.id; return notice('Confirmer la suppression du projet.') }
      if (!projects.deleteProject(current.id)) return notice('Dernier projet : suppression interdite.')
      pendingDeleteProjectId = null
      history.reset()
      void switchScene('home')
    }, 'danger', 0.19)
  }
  button('Retour aux options', 0, 0.16, 1.50, () => { panel = 'settings'; pendingDeleteProjectId = null })
}
function renderWorkshop() {
  if (!workshopModel) {
    // Do not silently replace a failed FBX load with the former floating room.
    text('Le modèle 3D de l’atelier est indisponible.', 0, 1.20, 3.25, 29, 0.12)
    button('Choisir un projet', 0, 0.89, 1.5, () => {
      void switchScene('home')
    }, 'azure', 0.20)
    return
  }
  if (monitorEditor?.visible) {
    // All authoring happens on the real curved display; commands stay outside it.
    button('Masquer les blocs', -1.65, 1.18, 1.25, () => {
      monitorEditor?.shutdown()
      streamDeckScreen?.shutdown()
      workshopUiVisible = false
    }, 'teal', 0.18, -0.44)
    button('Mes projets', -1.65, 0.91, 1.25, () => { void switchScene('home') }, 'raised', 0.18, -0.44)
    button(chairSession.isSeated ? 'Se lever' : 'S’asseoir', -1.65, 0.64, 1.25,
      () => chairSession.isSeated ? chairSession.stand() : chairSession.sit(),
      'azure', 0.18, -0.44)
    // When the FBX is available, these commands live on its interactive
    // glass screen. Retain legacy floating controls only if its asset is absent.
    if (!streamDeckScreen) {
      button('↶', -1.35, 1.76, 0.23, () => { history.undo(); projects.saveCurrent() }, 'azure', 0.16)
      button('↷', -1.06, 1.76, 0.23, () => { history.redo(); projects.saveCurrent() }, 'azure', 0.16)
      button(simulator.running ? '■ Stop' : '▶ Simuler', -0.50, 1.76, 0.78,
        () => simulator.running ? clock.stop() : clock.start(),
        simulator.running ? 'danger' : 'green', 0.16)
      button('Pas à pas', 0.31, 1.76, 0.74, () => clock.step(), 'azure', 0.16)
      button('Debug', 1.08, 1.76, 0.63, () => {
        debuggerStore.enabled ? clock.stop() : clock.startDebug()
      }, 'teal', 0.16)
    }
    return
  }
  if (!workshopUiVisible) {
    // Three small floating controls off the centre line leave the desk,
    // ultrawide monitor and chair unobstructed on initial VR entry.
    button('Voir les blocs', -1.65, 1.18, 1.25, () => {
      workshopUiVisible = true
      monitorEditor?.setVisible(true)
      streamDeckScreen?.setVisible(true)
      // Keep desktop FPS Pointer Lock while interacting with spatial buttons.
      // The monitor accepts centre-of-view raycast clicks even when locked.
    }, 'teal', 0.18, -0.44)
    button('Mes projets', -1.65, 0.91, 1.25, () => {
      void switchScene('home')
    }, 'raised', 0.18, -0.44)
    button(chairSession.isSeated ? 'Se lever' : 'S’asseoir', -1.65, 0.64, 1.25,
      () => chairSession.isSeated ? chairSession.stand() : chairSession.sit(),
      chairSession.isSeated ? 'green' : 'azure', 0.18, -0.44)
    return
  }
  header('ATELIER ARDUINO', projects.activeProject?.name ?? 'Projet')
  // Layered workspace: focused two-column editing, not an infinitely wide wall.
  canvas.surface(0, 0.40, -2.18, 3.65, 2.15, 0x102537)
  if (panel === 'blocks') {
    canvas.surface(-0.91, 0.43, -2.11, 1.79, 1.98, 0x173249)
    canvas.surface(0.91, 0.43, -2.11, 1.76, 1.98, 0x183247)
  } else {
    canvas.surface(0, 0.43, -2.11, 3.49, 1.98, 0x173149)
  }
  // The FBX already contains an independent Arduino and a desk; avoid
  // rendering the old floating duplicate board in the physical room.
  if (!workshopModel) canvas.board(Boolean(simulator.led13), Boolean(simulator.led9))
  renderBar()
  switch (panel) {
    case 'blocks': renderBlockList(); renderBlockSettings(); break
    case 'palette': renderPalette(); break
    case 'code': renderCode(); break
    case 'sim': renderSimulation(); break
    case 'wiring': renderWiring(); break
    case 'debug': renderDebug(); break
    case 'examples': renderExamples(); break
    case 'settings': renderSettings(); break
    case 'libraries': renderLibraries(); break
    case 'projects': renderProjects(); break
  }
}

function render() {
  browserChairControl.sync(!headsetBrowser && scene === 'workshop' && !!workshopModel)
  canvas.reset()
  canvas.setScene(scene)
  if (scene === 'home') renderHome()
  else renderWorkshop()
  if (monitorEditor?.visible) monitorEditor.redraw()
  if (streamDeckScreen?.visible) streamDeckScreen.redraw()
}

scope.run(() => {
  watch(() => workspace.blocks, refresh, { deep: true })
  watch(() => projects.projects, refresh, { deep: true })
  watch(() => [simulator.led13, simulator.led9, simulator.potValue, simulator.running, simulator.serialLines.length, debuggerStore.events.length, debuggerStore.currentBlockId], refresh)
})

world.visibilityState.subscribe(state => {
  const immersed = state !== VisibilityState.NonImmersive
  // Non-headset browsers always own navigation, even if an XR emulator reports
  // a misleading visibility state. Never expose the VR button on PC/mobile.
  browserNavigation.setImmersive(headsetBrowser && immersed)
  browserReticle.setImmersive(headsetBrowser && immersed)
  enterButton.hidden = !headsetBrowser
  enterButton.textContent = immersed ? 'Quitter la VR' : 'Entrer en VR'
  enterButton.onclick = immersed ? () => world.exitXR() : () => world.launchXR()
})
window.addEventListener('beforeunload', () => {
  stopExternalVrEntryCleanup()
  browserNavigation.dispose()
  browserReticle.dispose()
  browserChairControl.dispose()
  clock.stop()
  scope.stop()
  chairSession.dispose()
  monitorEditor?.dispose()
  streamDeckScreen?.dispose()
  workshopModel?.dispose()
  canvas.destroy()
  walkableFloor.dispose()
  world.destroy()
}, { once: true })

// Enter the actual Blender room at startup. A project is automatically
// available after projects.initialize(); the home catalogue is still reached
// via “Mes projets” or the editor's home action.
if (projects.activeProject) {
  await switchScene('workshop')
  if (workshopModel) info.textContent = 'Atelier 3D prêt · S’asseoir ou afficher les blocs.'
} else {
  // No project yet: the project library is a valid ready screen without FBX.
  try {
    await world.loadLevel(`${import.meta.env.BASE_URL}scenes/home.iwsdk.scene.json`)
    scene = 'home'
    render()
    info.textContent = projects.error || 'Bibliothèque de projets prête.'
    await vrLoader.finish()
  } catch (error) {
    vrLoader.fail(error)
  }
}

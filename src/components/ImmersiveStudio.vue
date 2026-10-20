<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useProjectsStore } from '@/stores/projects'
import { useWorkspaceStore } from '@/stores/workspace'
import { blockDefinitions } from '@/data/blocks'
import { generateArduinoCode } from '@/services/arduinoCode'
import type { Block, BlockKey, FieldValue } from '@/types/blocks'

const projects = useProjectsStore()
const workspace = useWorkspaceStore()
const stage = ref<'library' | 'editor'>('library')
const error = ref('')
const sceneElement = ref<HTMLElement | null>(null)
const selectedBlockId = ref<string | null>(null)
const selectedType = ref<BlockKey>('digital_write')
const parentId = ref<string>('')
const filter = ref('')
const editField = ref('')
const editValue = ref('')
const sceneReady = ref(false)
const code = computed(() => generateArduinoCode(workspace.blocks, false, projects.selectedLibraries))
const diagnostics = computed(() => projects.wiringDiagnostics)
const visibleTypes = computed(() => (Object.keys(blockDefinitions) as BlockKey[])
  .filter(key => blockDefinitions[key].title.toLocaleLowerCase().includes(filter.value.toLocaleLowerCase())))
const flatten = (items: Block[], depth = 0): { block: Block; depth: number }[] =>
  items.flatMap(block => [{ block, depth }, ...flatten(block.children, depth + 1)])
const blocks = computed(() => flatten(workspace.blocks))
const selected = computed(() => selectedBlockId.value ? workspace.findBlock(selectedBlockId.value) : undefined)
const fieldDefinitions = computed(() => selected.value ? blockDefinitions[selected.value.key].fields ?? [] : [])
const home = import.meta.env.BASE_URL

// The IWSDK owns the WebXR renderer; Vue/Pinia remain the single source of truth.
let runtime: { dispose: () => void; refresh: () => void } | null = null
let disposed = false
async function mountWorld() {
  if (!sceneElement.value || runtime) return
  try {
    const [{ World, SessionMode, OneHandGrabbable }, THREE] = await Promise.all([
      import('@iwsdk/core'), import('three'),
    ])
    if (disposed || !sceneElement.value) return
    const world = await World.create(sceneElement.value, {
      xr: { sessionMode: SessionMode.ImmersiveVR, offer: 'once' },
      features: { grabbing: true, locomotion: true },
    })
    if (disposed) return
    const meshes: InstanceType<typeof THREE.Mesh>[] = []
    const material = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.65 })
    const add = (width: number, height: number, depth: number, color: number, x: number, y: number, z: number, grab = false) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material(color))
      mesh.position.set(x, y, z)
      const entity = world.createTransformEntity(mesh)
      if (grab) entity.addComponent(OneHandGrabbable, { translate: true, rotate: false })
      meshes.push(mesh)
      return mesh
    }
    // A workbench and a recognizable Arduino board; nothing here is a fake simulation.
    add(2.8, 0.09, 1.45, 0x263347, 0, 0.73, -1.8)
    add(0.76, 0.07, 0.51, 0x087e80, -0.70, 0.82, -1.65, true)
    add(0.20, 0.045, 0.20, 0x1b2737, -0.78, 0.88, -1.65)
    add(0.13, 0.11, 0.15, 0xd0d5dc, -1.08, 0.88, -1.65)
    for (let i = 0; i < 14; i++) add(0.03, 0.06, 0.07, 0x141b27, -1.025 + i * 0.049, 0.88, -1.42)
    const dynamic: InstanceType<typeof THREE.Mesh>[] = []
    function refresh() {
      for (const mesh of dynamic) { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as InstanceType<typeof THREE.MeshStandardMaterial>).dispose() }
      dynamic.length = 0
      blocks.value.slice(0, 60).forEach(({ block, depth }, index) => {
        const colorByCategory: Record<string, number> = {
          program: 0x2685cb, conditions: 0xa55ed5, loops: 0x4d91b0, pins: 0x00b6a0,
          actuators: 0xe1a84d, variables: 0xe67b60, timing: 0x5ba6cf,
        }
        const category = blockDefinitions[block.key].category
        const mesh = add(0.55, 0.10, 0.18, colorByCategory[category] ?? 0x647fc3,
          0.42 + depth * 0.14, 1.42 - index * 0.13, -1.72, true)
        dynamic.push(mesh)
      })
      projects.wiringDevices.slice(0, 12).forEach((_, index) => {
        const mesh = add(0.15, 0.1, 0.15, 0xd4b865,
          -0.65 + (index % 4) * 0.24, 0.83, -2.05 + Math.floor(index / 4) * 0.19, true)
        dynamic.push(mesh)
      })
    }
    runtime = { refresh, dispose: () => {
      for (const mesh of meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as InstanceType<typeof THREE.MeshStandardMaterial>).dispose() }
      // SDK world lifecycle API differs across SDK versions: close the session if active.
      void world.renderer.xr.getSession()?.end()
    } }
    refresh()
    sceneReady.value = true
  } catch (cause) {
    error.value = 'Initialisation VR : ' + (cause instanceof Error ? cause.message : String(cause))
  }
}
async function openProject(id: string) {
  if (!projects.selectProject(id)) { error.value = projects.error || 'Impossible de charger le projet'; return }
  stage.value = 'editor'
  await nextTick()
  await mountWorld()
  runtime?.refresh()
}
function newProject() {
  if (!projects.createProject()) { error.value = projects.error; return }
  void openProject(projects.activeProjectId ?? '')
}
function addBlock() {
  const id = workspace.addBlock(selectedType.value, {}, parentId.value || null)
  if (!id) { error.value = 'Ce bloc ne peut pas être placé ici.'; return }
  selectedBlockId.value = id
  error.value = ''
}
function removeBlock() {
  if (selectedBlockId.value && workspace.removeBlock(selectedBlockId.value)) selectedBlockId.value = null
}
function moveBlock(direction: -1 | 1) {
  const selectedEntry = blocks.value.find(entry => entry.block.id === selectedBlockId.value)
  if (!selectedEntry) return
  const parent = selectedEntry.block.parentId
  const siblings = parent ? workspace.findBlock(parent)?.children : workspace.blocks
  const index = siblings?.findIndex(block => block.id === selectedBlockId.value) ?? -1
  if (index < 0 || !workspace.moveBlock(selectedEntry.block.id, parent, index + (direction < 0 ? -1 : 2))) {
    error.value = 'Déplacement impossible.'
  }
}
function saveField(name: string, raw: string) {
  if (!selected.value) return
  const def = fieldDefinitions.value.find(field => field.name === name)
  const value: FieldValue = def?.type === 'number' ? Number(raw) : raw
  if (!workspace.updateField(selected.value.id, name, value)) error.value = 'Valeur de champ invalide.'
  else error.value = ''
}
function editSelected() {
  if (editField.value) saveField(editField.value, editValue.value)
}
function exportProject() {
  const contents = projects.exportCurrent()
  if (!contents) return
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  const a = document.createElement('a'); a.href = url; a.download = 'arduino-project.json'; a.click()
  URL.revokeObjectURL(url)
}
watch([() => workspace.blocks, () => projects.wiringDevices], () => runtime?.refresh(), { deep: true, flush: 'post' })
watch(selected, block => {
  editField.value = block ? (blockDefinitions[block.key].fields?.[0]?.name ?? '') : ''
  editValue.value = block && editField.value ? String(block.fields[editField.value] ?? '') : ''
})
onMounted(() => { projects.initialize() })
onUnmounted(() => { disposed = true; runtime?.dispose(); runtime = null })
</script>

<template>
  <main class="vr-root">
    <header class="vr-header">
      <strong>ArduinoBlock Studio <span>VR · IWSDK</span></strong>
      <div><button v-if="stage === 'editor'" @click="stage = 'library'">Mes projets</button>
      <a :href="home" target="_blank" rel="noopener">Éditeur 2D complet ↗</a></div>
    </header>
    <section v-if="stage === 'library'" class="vr-library">
      <h1>Choisissez votre projet</h1>
      <p>Vos projets existants sont partagés avec l’éditeur Arduino 2D sur ce navigateur.</p>
      <div class="vr-projects">
        <button v-for="project in projects.projects" :key="project.id" @click="openProject(project.id)">
          <span class="vr-board-icon">▦</span><strong>{{ project.name }}</strong>
          <small>{{ project.blocks.length }} blocs racine · {{ new Date(project.updatedAt).toLocaleDateString('fr-FR') }}</small>
          <span>Ouvrir l'atelier →</span>
        </button>
        <button class="vr-create" @click="newProject"><span class="vr-board-icon">＋</span>Créer un projet</button>
      </div>
    </section>
    <section v-else class="vr-studio">
      <div class="vr-viewport" ref="sceneElement" aria-label="Atelier Arduino tridimensionnel WebXR">
        <div v-if="!sceneReady" class="vr-placeholder">Initialisation de la scène IWSDK…</div>
      </div>
      <aside class="vr-panel vr-tools">
        <h2>Palette de blocs</h2>
        <input v-model="filter" aria-label="Chercher un bloc" placeholder="Rechercher…" />
        <select v-model="selectedType" aria-label="Type de bloc">
          <option v-for="type in visibleTypes" :key="type" :value="type">{{ blockDefinitions[type].title }}</option>
        </select>
        <label>Insérer dans</label>
        <select v-model="parentId"><option value="">Racine</option>
          <option v-for="item in blocks.filter(item => blockDefinitions[item.block.key].type === 'container')" :key="item.block.id" :value="item.block.id">{{ '· '.repeat(item.depth) }}{{ blockDefinitions[item.block.key].title }}</option>
        </select>
        <button @click="addBlock">Ajouter un bloc</button>
        <h2>Blocs du projet</h2>
        <div class="vr-block-list">
          <button v-for="item in blocks" :key="item.block.id" :class="{ active: selectedBlockId === item.block.id }"
            :style="{ paddingLeft: (12 + item.depth * 14) + 'px' }" @click="selectedBlockId = item.block.id">
            {{ blockDefinitions[item.block.key].title }}
          </button>
        </div>
        <div v-if="selected" class="vr-actions">
          <button @click="moveBlock(-1)">↑ Monter</button><button @click="moveBlock(1)">↓ Descendre</button>
          <button @click="removeBlock">Supprimer</button>
          <label>Champ</label><select v-model="editField" @change="editValue = String(selected?.fields[editField] ?? '')">
            <option v-for="field in fieldDefinitions" :key="field.name" :value="field.name">{{ field.name }}</option>
          </select>
          <input v-if="editField" v-model="editValue" aria-label="Valeur du champ" />
          <button v-if="editField" @click="editSelected">Appliquer</button>
        </div>
      </aside>
      <aside class="vr-panel vr-inspector">
        <h2>{{ projects.activeProject?.name }}</h2>
        <p>La scène 3D contient l’Arduino, les blocs et les composants câblés. Les éléments peuvent être saisis en VR.</p>
        <h3>Code C++</h3><pre>{{ code }}</pre>
        <h3>Validation du câblage ({{ diagnostics.length }})</h3>
        <p v-if="!diagnostics.length">Aucun diagnostic.</p>
        <ul><li v-for="(issue, index) in diagnostics" :key="index">{{ issue.message }}</li></ul>
        <button @click="projects.syncWiringFromBlocks()">Synchroniser le câblage</button>
        <button @click="exportProject">Exporter le projet</button>
        <a :href="home">Simulateur, compilation, USB et câblage 2D ↗</a>
      </aside>
    </section>
    <p v-if="error" class="vr-error" role="alert">{{ error }}</p>
  </main>
</template>

<style scoped>
.vr-root{height:100dvh;display:flex;flex-direction:column;background:#070f20;color:#e8f4ff;font:14px system-ui,sans-serif;overflow:hidden}
.vr-header{display:flex;justify-content:space-between;align-items:center;padding:12px 22px;background:#101d33;border-bottom:1px solid #355072;gap:12px}
.vr-header strong{font-size:19px}.vr-header span{color:#65d8f8}.vr-header>div{display:flex;gap:12px;align-items:center}
a{color:#70d5ff}button,select,input{font:inherit}button{background:#1d4267;border:1px solid #4f85ad;border-radius:8px;color:#fff;padding:9px;cursor:pointer}button:hover,button:focus-visible{background:#2b648d}button:focus-visible,a:focus-visible{outline:2px solid #72deef}
input,select{color:#fff;background:#101e35;border:1px solid #45617c;border-radius:6px;padding:8px;min-width:0}
.vr-library{padding:36px;overflow:auto}.vr-library h1{font-size:30px}.vr-library>p{color:#a5bbd2}
.vr-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:18px;margin-top:25px}
.vr-projects button{min-height:175px;display:flex;flex-direction:column;align-items:flex-start;gap:13px;text-align:left;background:#112740}
.vr-projects button small{color:#a1bed3}.vr-board-icon{font-size:30px;color:#7be6d9}
.vr-studio{display:grid;grid-template-columns:minmax(210px,275px) minmax(0,1fr) minmax(240px,360px);min-height:0;flex:1}
.vr-viewport{grid-column:2;grid-row:1;position:relative;background:radial-gradient(circle,#223752,#081120);overflow:hidden}
.vr-placeholder{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);pointer-events:none}
.vr-panel{padding:16px;overflow:auto;background:#101d31;display:flex;flex-direction:column;gap:9px}
.vr-tools{grid-column:1;grid-row:1}.vr-inspector{grid-column:3;grid-row:1}
.vr-panel h2{font-size:17px;margin:5px 0}.vr-panel h3{font-size:15px;margin:16px 0 0}
.vr-block-list{display:flex;flex-direction:column;max-height:28vh;overflow:auto;gap:3px}.vr-block-list button{text-align:left;font-size:12px}
.vr-block-list .active{border-color:#79eff4;background:#215877}.vr-actions{display:flex;flex-wrap:wrap;gap:7px}.vr-actions label{width:100%}
.vr-inspector pre{overflow:auto;max-height:40vh;padding:12px;background:#06111f;white-space:pre;font-size:11px;border-radius:8px}
.vr-inspector li{padding:5px 0}.vr-error{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);padding:12px;background:#762d39;border-radius:8px}
@media(max-width:950px){.vr-studio{grid-template-columns:1fr 1fr;overflow:auto}.vr-viewport{grid-column:1/-1;grid-row:1;min-height:40vh}.vr-tools{grid-column:1;grid-row:2}.vr-inspector{grid-column:2;grid-row:2}}
@media(max-width:580px){.vr-studio{display:block}.vr-viewport{height:42vh}.vr-panel{max-height:55vh}.vr-header{padding:8px}.vr-header strong{font-size:13px}}
</style>
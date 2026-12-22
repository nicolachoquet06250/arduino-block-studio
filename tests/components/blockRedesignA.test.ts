import { createPinia, setActivePinia } from "pinia"
import { mount } from "@vue/test-utils"
import WorkspaceBlock from "~/components/WorkspaceBlock.vue"
import { useWorkspaceStore } from "~/stores/workspace"
import type { BlockKey } from "#shared/types/blocks"
import { describe, expect, it } from "vitest"
import { blockDefinitions } from "#shared/data/blocks"
import { isBindableField } from "~/services/fieldReferences"
import { valueBlockKeys } from "~/services/builtins"

const definitions = Object.entries(blockDefinitions).map(([key, d]) => ({ key: key as BlockKey, ...d }))

describe("blocs puzzle version A", () => {
  it("COMP-BLOCS-A-01 couvre les 75 definitions et les totaux du catalogue", () => {
    expect(definitions).toHaveLength(75)
    const slots = definitions.flatMap((d) => (d.fields ?? []).filter((f) => isBindableField(d.key, f.name)))
    const champs = definitions.flatMap((d) => (d.fields ?? []).filter((f) => !isBindableField(d.key, f.name)))
    expect(slots).toHaveLength(138)
    expect(champs).toHaveLength(66)
    expect(definitions.filter((d) => d.type === "container")).toHaveLength(13)
    const valeurs = definitions.filter((d) => (valueBlockKeys as readonly string[]).includes(d.key))
    expect(valeurs).toHaveLength(29)
  })
  it("COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A", async () => {
    setActivePinia(createPinia())
    const kinds: string[] = []
    for (const { key, color, type } of definitions) {
      const view = mount(WorkspaceBlock, {
        props: { block: { id: key, key, fields: {}, children: [], parentId: null } },
      })
      await view.vm.$nextTick()
      expect(view.attributes("data-color")).toBe(color)
      expect(view.find("[data-drop-inside]").exists()).toBe(type === "container")
      kinds.push(view.attributes("data-block-kind"))
      view.unmount()
    }
    expect(kinds.filter(kind => kind === "container")).toHaveLength(13)
    expect(kinds.filter(kind => kind === "expression")).toHaveLength(34)
    expect(kinds.filter(kind => kind === "instruction")).toHaveLength(28)
  })
  it("COMP-BLOCS-A-03 distingue slots pointilles et champs pleins", async () => {
    setActivePinia(createPinia())
    const workspace = useWorkspaceStore()
    const id = workspace.addBlock("if")!
    const view = mount(WorkspaceBlock, { props: { block: workspace.findBlock(id)! } })
    await view.vm.$nextTick()
    const slots = view.findAll("[data-expression-field]")
    expect(slots.map(slot => slot.attributes("data-expression-field"))).toEqual(["left", "right"])
    expect(slots.every(slot => slot.classes().some(name => name.includes("dropSlot")))).toBe(true)
    expect(view.get("select").element.closest("[data-expression-field]")).toBeNull()
    view.unmount()
  })
  it("COMP-BLOCS-A-04 garde le bloc Si sur ses trois champs reels", () => {
    const si = blockDefinitions.if
    expect(si.fields.map((f) => f.name)).toEqual(["left", "operator", "right"])
    expect(isBindableField("if", "left")).toBe(true)
    expect(isBindableField("if", "right")).toBe(true)
    expect(isBindableField("if", "operator")).toBe(false)
  })
})

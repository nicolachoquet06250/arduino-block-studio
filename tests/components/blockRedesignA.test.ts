import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { blockDefinitions } from "#shared/data/blocks"
import { isBindableField } from "~/services/fieldReferences"
import { valueBlockKeys } from "~/services/builtins"

const read = (path: string) => readFileSync(path, "utf8")
const definitions = Object.entries(blockDefinitions).map(([key, d]) => ({ key, ...d }))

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
  it("COMP-BLOCS-A-02 rend chaque famille en piece puzzle version A", () => {
    const workspace = read("app/components/WorkspaceBlock.vue")
    const colors = read("app/assets/css/blockColors.module.css")
    const familles = [...new Set(definitions.map((d) => d.color))]
    expect(familles.length).toBeGreaterThanOrEqual(11)
    for (const famille of familles) {
      expect(colors).toContain("." + famille)
      expect(workspace).toContain("[data-color=" + famille + "]")
    }
    expect(workspace).toContain("data-block-kind")
    expect(workspace).toContain("13.5px")
    expect(workspace).toContain("clip-path")
  })
  it("COMP-BLOCS-A-03 distingue slots pointilles et champs pleins", () => {
    const fields = read("app/components/BlockFields.vue")
    expect(fields).toContain("referenceInput")
    expect(fields).toContain("dashed")
    expect(fields).toContain("referenceBadge")
    expect(fields).toContain("fieldInput")
  })
  it("COMP-BLOCS-A-04 garde le bloc Si sur ses trois champs reels", () => {
    const si = blockDefinitions.if
    expect(si.fields.map((f) => f.name)).toEqual(["left", "operator", "right"])
    expect(isBindableField("if", "left")).toBe(true)
    expect(isBindableField("if", "right")).toBe(true)
    expect(isBindableField("if", "operator")).toBe(false)
  })
})

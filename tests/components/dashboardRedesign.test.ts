import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(path, "utf8")
const dashboard = read("app/pages/dashboard.vue")

describe("dashboard client lot 3", () => {
  it("COMP-DASH-01 couvre les dix vues du dashboard client", () => {
    expect(read("shared/saas/dashboardTabs.ts").match(/slug: '/g)).toHaveLength(10)
    expect(dashboard).toContain("site-footer")
  })
  it("COMP-DASH-02 affiche barre basse mobile quatre sections et burger", () => {
    expect(dashboard).toContain("bottomBar")
    expect(dashboard).toContain("burgerButton")
    expect(dashboard).toContain("navSheet")
  })
  it("COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente", () => {
    expect(dashboard).toContain("GRATUIT")
    expect(dashboard).toContain("planBadgeCurrent")
    expect(dashboard).toContain("flatSection")
  })
  it("COMP-DASH-04 garde recherche reglage et icone format PDF", () => {
    expect(dashboard).toContain("PDF")
    expect(read("app/components/saas/LocalAiSearchPreference.vue")).toContain("Non mesurable")
  })
})

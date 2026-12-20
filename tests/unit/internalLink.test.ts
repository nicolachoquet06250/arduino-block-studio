import { describe, expect, it, vi } from "vitest"
import { handleInternalContentLinkClick, isInternalHref } from "~/services/internalLink"

describe("isInternalHref", () => {
  it("UNIT-SAAS-NAV-05: accepts internal routes", () => {
    expect(isInternalHref("/dashboard")).toBe(true)
    expect(isInternalHref("/docs/guide#section")).toBe(true)
    expect(isInternalHref("/#tarifs")).toBe(true)
  })
  it("UNIT-SAAS-NAV-06: rejects external, anchor, protocol and api links", () => {
    for (const href of ["https://example.com", "//example.com", "#section", "mailto:a@example.com", "tel:+33000000000", "/api/export", "", null, undefined]) {
      expect(isInternalHref(href)).toBe(false)
    }
  })
})

describe("handleInternalContentLinkClick", () => {
  it("UNIT-SAAS-NAV-07: navigates client-side for internal content links only", () => {
    const navigate = vi.fn()
    const makeEvent = (href: string) => {
      const link = document.createElement("a")
      link.setAttribute("href", href)
      const event = new MouseEvent("click", { bubbles: true, cancelable: true })
      Object.defineProperty(event, "target", { value: link })
      return event
    }
    const internal = makeEvent("/docs/guide")
    handleInternalContentLinkClick(internal, navigate)
    expect(internal.defaultPrevented).toBe(true)
    expect(navigate).toHaveBeenCalledWith("/docs/guide")
    const external = makeEvent("https://example.com")
    handleInternalContentLinkClick(external, navigate)
    expect(external.defaultPrevented).toBe(false)
    expect(navigate).toHaveBeenCalledTimes(1)
  })
})

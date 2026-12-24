export function isInternalHref(href: string | null | undefined): href is string {
  return typeof href === "string" && href.startsWith("/") && !href.startsWith("//") && !href.startsWith("/api/")
}

export function handleInternalContentLinkClick(event: MouseEvent, navigate: (href: string) => unknown): void {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const target = event.target as HTMLElement | null
  const link = target?.closest?.("a")
  if (!link || link.hasAttribute("download") || link.getAttribute("target") === "_blank") return
  const href = link.getAttribute("href")
  if (!isInternalHref(href)) return
  event.preventDefault()
  void navigate(href)
}

import { afterEach } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'

enableAutoUnmount(afterEach)
import { config } from "@vue/test-utils"
import { defineComponent, h } from "vue"

config.global.stubs.NuxtLink = defineComponent({
  name: "NuxtLink",
  props: { to: { type: [String, Object], default: "" } },
  setup(props, { slots, attrs }) {
    return () => h("a", { ...attrs, href: typeof props.to === "string" ? props.to : undefined }, slots.default?.())
  },
})

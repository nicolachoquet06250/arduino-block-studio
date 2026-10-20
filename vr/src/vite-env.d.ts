/// <reference types="vite/client" />

declare module 'virtual:iwsdk-project' {
  import type { World } from '@iwsdk/core'
  const options: Parameters<typeof World.create>[1]
  export default options
}

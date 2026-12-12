/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: 'live' | 'simulation'
  readonly VITE_API_BASE_URL?: string
  readonly VITE_ENV_NAME?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}

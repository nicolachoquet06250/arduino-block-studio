export interface AssetFetchOptions {
  assetsBase: string
  maxConcurrent?: number
  maxRetries?: number
  retryDelay?: (ms: number) => Promise<unknown>
  onRetry?: (url: string, status: number | 'network', attempt: number) => void
}
export function createToolchainAssetFetch(
  nativeFetch: typeof fetch,
  options: AssetFetchOptions,
): typeof fetch

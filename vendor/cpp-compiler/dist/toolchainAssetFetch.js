/**
 * The upstream AVR builder downloads hundreds of headers via one Promise.all().
 * GitHub Pages can return HTTP 503 when those requests hit the CDN simultaneously.
 * Only toolchain /assets/ requests are queued and retried; compiler and WASM
 * failures must still propagate to the calling UI.
 */
export function createToolchainAssetFetch(nativeFetch, {
    assetsBase,
    maxConcurrent = 6,
    maxRetries = 5,
    retryDelay = ms => new Promise(resolve => setTimeout(resolve, ms)),
    onRetry = () => {},
} = {}) {
    const base = new URL(assetsBase);
    const assetPrefix = new URL('assets/', base).href;
    const concurrency = Math.max(1, Math.floor(maxConcurrent));
    let active = 0;
    const waiting = [];

    function limit(operation) {
        return new Promise((resolve, reject) => {
            const run = () => {
                active++;
                Promise.resolve().then(operation).then(resolve, reject).finally(() => {
                    active--;
                    waiting.shift()?.();
                });
            };
            if (active < concurrency) run();
            else waiting.push(run);
        });
    }

    function isAsset(input) {
        try {
            const address = input instanceof URL ? input.href :
                typeof input === 'string' ? input : input?.url;
            if (!address) return false;
            const url = new URL(address, base);
            return url.origin === base.origin && url.href.startsWith(assetPrefix);
        } catch {
            return false;
        }
    }

    return function fetchWithToolchainResilience(input, init) {
        if (!isAsset(input)) return nativeFetch(input, init);
        return limit(async () => {
            for (let attempt = 0; ; attempt++) {
                let response;
                try {
                    response = await nativeFetch(input, init);
                    const transient = response.status === 429 || response.status >= 500 && response.status <= 599;
                    if (!transient || attempt >= maxRetries) {
                        // Consume the body before releasing the concurrency slot:
                        // merely awaiting fetch() would count only the response headers.
                        if (!response.ok) return response;
                        return new Response(await response.arrayBuffer(), {
                            status: response.status,
                            statusText: response.statusText,
                            headers: response.headers,
                        });
                    }
                    await response.body?.cancel();
                    onRetry(input instanceof URL ? input.href : String(input?.url || input), response.status, attempt + 1);
                } catch (error) {
                    // Abort and permanent browser errors are never concealed.
                    if (error?.name === 'AbortError' || init?.signal?.aborted || attempt >= maxRetries) throw error;
                    onRetry(input instanceof URL ? input.href : String(input?.url || input), 'network', attempt + 1);
                }
                await retryDelay(Math.min(3200, 200 * 2 ** attempt));
            }
        });
    };
}

// Diagnostic Worker: unlike the upstream worker's top-level import, a missing
// WASM tool or dependency is caught and sent back to the UI with its real error.
import { createToolchainAssetFetch } from './toolchainAssetFetch.js';

function notify(stage, message) {
    self.postMessage({ type: 'progress', stage, message });
}

function serialize(error, stage, assetsBase) {
    const message = String(error?.message || error || 'Unknown Worker exception');
    const diagnostics = [];
    const resource = message.includes('Failed to fetch manifest')
        ? 'assets/manifest.json'
        : message.match(/Failed to fetch ([^:]+):/)?.[1];
    if (resource && assetsBase) {
        try {
            const url = new URL(resource.startsWith('assets/') ? resource : `assets/${resource.startsWith('/') ? resource.slice(1) : resource}`, assetsBase);
            diagnostics.push(`Ressource demandée : ${url.href}`);
        } catch { /* Keep upstream error unchanged if URL cannot be parsed. */ }
    }
    if (error?.cause) diagnostics.push(`Cause : ${String(error.cause?.message || error.cause)}`);
    return {
        message, name: error?.name || 'Error',
        stack: typeof error?.stack === 'string' ? error.stack : '',
        stage,
        diagnostics,
    };
}

self.addEventListener('message', async event => {
    const { source, sensors, assetsBase } = event.data || {};
    let stage = 'module-import';
    const nativeFetch = self.fetch.bind(self);
    if (assetsBase) {
        self.fetch = createToolchainAssetFetch(nativeFetch, {
            assetsBase,
            maxConcurrent: 6,
            maxRetries: 5,
            onRetry(url, status, attempt) {
                const filename = url.split('/').slice(-2).join('/');
                notify('asset-retry', `Ressource AVR ${filename} : HTTP ${status}, nouvel essai ${attempt}/5…`);
            },
        });
    }
    try {
        notify(stage, 'Chargement des modules AVR (cc1plus, assembleur, édition des liens)…');
        const { buildFirmware } = await import('@horang-corp/avr-gcc-wasm/firmware-builder');
        stage = 'avr-toolchain';
        notify(stage, 'Compilation C++, assemblage et génération Intel HEX en cours…');
        const result = await buildFirmware({ source, sensors, assetsBase });
        const diagnostics = Array.isArray(result.stderr) ? result.stderr : [];
        for (const line of diagnostics) notify('compiler-stderr', line);
        notify('complete', 'Chaîne AVR terminée ; vérification du firmware.');
        self.postMessage({ type: 'success', result });
    } catch (error) {
        self.postMessage({
            type: 'error',
            stage,
            error: serialize(error, stage, assetsBase),
        });
    } finally {
        self.fetch = nativeFetch;
    }
});

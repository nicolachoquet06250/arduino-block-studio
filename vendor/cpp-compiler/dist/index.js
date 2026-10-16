import { parseIntelHex } from './hex.js';
export { IntelHexError, parseIntelHex } from './hex.js';
export const SUPPORTED_BOARDS = ['arduino:avr:uno'];
const UNO_FLASH_LIMIT = 32256;
export function createArduinoCompiler(options = {}) {
    return {
        async compile(request) {
            if (request.board !== 'arduino:avr:uno')
                throw new Error(`Unsupported board: ${request.board}. Only Arduino Uno R3 (ATmega328P) is supported.`);
            if (!request.source?.trim())
                throw new Error('Sketch source is empty');
            if (request.source.length > 2_000_000)
                throw new Error('Sketch source exceeds the 2MB safety limit');
            const sensors = request.sensors ?? [];
            if (sensors.some(s => s !== 'oled' && s !== 'tof'))
                throw new Error('Unsupported sensor group');
            const start = performance.now();
            // Dynamic import keeps the compiler out of the initial JS bundle. It executes in a module Worker.
            const backend = options.backend ?? await import('@horang-corp/avr-gcc-wasm');
            const mapped = sensors.map(s => s === 'oled' ? backend.SENSOR?.OLED : backend.SENSOR?.TOF);
            if (mapped.some(s => s === undefined))
                throw new Error('Backend does not expose requested sensor group');
            const result = await backend.compile({ source: request.source, sensors: mapped, ...(options.assetsBaseUrl ? { assetsBase: options.assetsBaseUrl } : {}) });
            if (typeof result?.hex !== 'string')
                throw new Error('Compiler did not return Intel HEX');
            const parsed = parseIntelHex(result.hex, 1024 * 1024);
            if (parsed.baseAddress !== 0)
                throw new Error(`Unexpected firmware origin 0x${parsed.baseAddress.toString(16)} for Uno flash`);
            const fitsTarget = parsed.bytes.length <= UNO_FLASH_LIMIT && result.fitsTarget !== false;
            return { board: request.board, hex: result.hex, bin: parsed.bytes, baseAddress: parsed.baseAddress, usedBytes: parsed.usedBytes, flashLimitBytes: UNO_FLASH_LIMIT, fitsTarget, durationMs: performance.now() - start };
        },
    };
}

import { parseIntelHex } from './hex.js';
export { IntelHexError, parseIntelHex } from './hex.js';

export const SUPPORTED_BOARDS = ['arduino:avr:uno'];
const UNO_FLASH_LIMIT = 32256;
const DEFAULT_TIMEOUT_MS = 180_000;

export class ArduinoCompilerError extends Error {
    constructor(message, { stage = 'unknown', workerStack = '', filename = '', line = 0, diagnostics = [] } = {}) {
        super(message);
        this.name = 'ArduinoCompilerError';
        this.stage = stage;
        this.workerStack = workerStack;
        this.filename = filename;
        this.line = line;
        this.diagnostics = diagnostics;
    }
}

function describe(value) {
    if (value instanceof Error) return value.message || value.name;
    return value == null ? 'Unknown error' : String(value);
}

/**
 * Bypass the upstream compile() wrapper: it swallows browser Worker error details
 * and emits only "Firmware worker failed". Our own Worker sends structured errors.
 */
export function compileInDiagnosticWorker({ source, sensors, assetsBase, onLog, timeoutMs = DEFAULT_TIMEOUT_MS }) {
    let worker;
    try {
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'arduino-avr-compiler' });
    } catch (error) {
        return Promise.reject(new ArduinoCompilerError(`Impossible de créer le Worker AVR : ${describe(error)}`, {
            stage: 'worker-start', workerStack: error?.stack || '',
        }));
    }

    return new Promise((resolve, reject) => {
        let finished = false;
        let stage = 'worker-start';
        let timeout;
        const finish = (error, result) => {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            worker.terminate();
            if (error) reject(error);
            else resolve(result);
        };

        worker.addEventListener('message', event => {
            const data = event.data;
            if (!data || typeof data !== 'object') return;
            if (data.type === 'progress') {
                stage = data.stage || stage;
                if (typeof data.message === 'string' && data.message) onLog?.(data.message);
                return;
            }
            if (data.type === 'success') {
                finish(null, data.result);
                return;
            }
            if (data.type === 'error') {
                const details = data.error || {};
                const message = describe(details.message || 'Erreur inconnue du compilateur dans le Worker AVR.');
                finish(new ArduinoCompilerError(message, {
                    stage: data.stage || stage,
                    workerStack: details.stack || '',
                    filename: details.filename || '',
                    line: details.line || 0,
                    diagnostics: Array.isArray(details.diagnostics) ? details.diagnostics : [],
                }));
            }
        });

        worker.addEventListener('error', event => {
            const message = event.message && event.message !== 'Script error.'
                ? event.message
                : 'Le navigateur a interrompu le Worker sans fournir de message. Vérifie la console et les requêtes réseau (script Worker, WASM, mémoire et politique CSP).';
            finish(new ArduinoCompilerError(message, {
                stage,
                workerStack: event.error?.stack || '',
                filename: event.filename || '',
                line: event.lineno || 0,
            }));
        });

        worker.addEventListener('messageerror', event => {
            finish(new ArduinoCompilerError('Le navigateur n’a pas pu désérialiser la réponse du Worker (messageerror).', {
                stage,
                filename: event?.filename || '',
            }));
        });

        if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
            timeout = setTimeout(() => finish(new ArduinoCompilerError(`Compilation toujours en cours après ${Math.round(timeoutMs / 1000)} s : délai maximal atteint. La cause n’est pas connue (Worker bloqué ou ressources insuffisantes).`, { stage })), timeoutMs);
        }

        try {
            worker.postMessage({
                source,
                sensors,
                assetsBase: assetsBase == null ? undefined : String(assetsBase),
            });
        } catch (error) {
            finish(new ArduinoCompilerError(`Impossible de transmettre le sketch au Worker AVR : ${describe(error)}`, {
                stage, workerStack: error?.stack || '',
            }));
        }
    });
}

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

            const startedAt = performance.now();
            let result;
            if (options.backend) {
                // Deterministic test/custom backend path, with the same result validation.
                const mapped = sensors.map(s => s === 'oled' ? options.backend.SENSOR?.OLED : options.backend.SENSOR?.TOF);
                if (mapped.some(s => s === undefined)) throw new Error('Backend does not expose requested sensor group');
                result = await options.backend.compile({
                    source: request.source, sensors: mapped,
                    ...(options.assetsBaseUrl ? { assetsBase: options.assetsBaseUrl } : {}),
                });
            } else {
                options.onLog?.('Démarrage du compilateur AVR WebAssembly…');
                result = await compileInDiagnosticWorker({
                    source: request.source,
                    sensors: sensors.map(s => s.toUpperCase()),
                    assetsBase: options.assetsBaseUrl,
                    onLog: options.onLog,
                    timeoutMs: options.timeoutMs,
                });
            }

            if (typeof result?.hex !== 'string')
                throw new Error('Compiler did not return Intel HEX');
            const parsed = parseIntelHex(result.hex, 1024 * 1024);
            if (parsed.baseAddress !== 0)
                throw new Error(`Unexpected firmware origin 0x${parsed.baseAddress.toString(16)} for Uno flash`);
            const fitsTarget = parsed.bytes.length <= UNO_FLASH_LIMIT && result.fitsTarget !== false;
            return {
                board: request.board, hex: result.hex, bin: parsed.bytes,
                baseAddress: parsed.baseAddress, usedBytes: parsed.usedBytes,
                flashLimitBytes: UNO_FLASH_LIMIT, fitsTarget,
                durationMs: performance.now() - startedAt,
                stderr: Array.isArray(result.stderr) ? result.stderr : [],
            };
        },
    };
}

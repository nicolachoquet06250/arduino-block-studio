export { IntelHexError, parseIntelHex } from './hex.js';
export declare class ArduinoCompilerError extends Error {
    readonly stage: string;
    readonly workerStack: string;
    readonly filename: string;
    readonly line: number;
    readonly diagnostics: string[];
    constructor(message: string, details?: {
        stage?: string;
        workerStack?: string;
        filename?: string;
        line?: number;
        diagnostics?: string[];
    });
}
export type { MemoryImage } from './hex.js';
export declare const SUPPORTED_BOARDS: readonly ["arduino:avr:uno"];
export type SupportedBoard = (typeof SUPPORTED_BOARDS)[number];
export interface CompileRequest {
    board: SupportedBoard;
    /** A single Arduino sketch .ino/.cpp source. Multi-file projects are not currently supported. */
    source: string;
    /** Optional preprocessor definitions understood by the third-party WASM backend. */
    sensors?: readonly ('oled' | 'tof')[];
}
export interface CompileOutput {
    board: SupportedBoard;
    hex: string;
    /** Contiguous memory image, 0xFF padded between written addresses. */
    bin: Uint8Array;
    baseAddress: number;
    usedBytes: number;
    flashLimitBytes: number;
    fitsTarget: boolean;
    durationMs: number;
    stderr?: string[];
}
export interface BackendCompileOptions { source: string; sensors?: unknown[]; assetsBase?: string | URL; }
export interface BackendCompileOutput { hex: string; fitsTarget?: boolean; }
export interface CompilerBackend {
    compile(options: BackendCompileOptions): Promise<BackendCompileOutput>;
    SENSOR?: { OLED?: unknown; TOF?: unknown };
}
export interface CompilerOptions {
    /** Static URL containing the backend tools/ and assets/ folders. */
    assetsBaseUrl?: string | URL;
    /** Override for tests or custom WASM engines. */
    backend?: CompilerBackend;
    /** Real compiler progress events and stderr lines from the Worker. */
    onLog?: (message: string) => void;
    /** Optional timeout in milliseconds (default 180000). */
    timeoutMs?: number;
}
export declare function createArduinoCompiler(options?: CompilerOptions): {
    compile(request: CompileRequest): Promise<CompileOutput>;
};

export declare function compileInDiagnosticWorker(options: {
    source: string;
    sensors: string[];
    assetsBase?: string | URL;
    onLog?: (line: string) => void;
    timeoutMs?: number;
}): Promise<BackendCompileOutput & { stderr?: string[] }>;

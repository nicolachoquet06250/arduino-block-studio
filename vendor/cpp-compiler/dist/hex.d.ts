/** Strict Intel HEX parser with checksum, address extension and overlap validation. */
export interface MemoryImage {
    baseAddress: number;
    bytes: Uint8Array;
    usedBytes: number;
}
export declare class IntelHexError extends Error {
    constructor(message: string);
}
export declare function parseIntelHex(hex: string, maxSpan?: number): MemoryImage;

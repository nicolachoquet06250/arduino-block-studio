export class IntelHexError extends Error {
    constructor(message) { super(message); this.name = 'IntelHexError'; }
}
export function parseIntelHex(hex, maxSpan = 16 * 1024 * 1024) {
    const memory = new Map();
    let upper = 0, eof = false, first = true;
    const lines = hex.replace(/^\uFEFF/, '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length)
        throw new IntelHexError('Empty Intel HEX');
    for (const [index, line] of lines.entries()) {
        if (eof)
            throw new IntelHexError(`Data after EOF at line ${index + 1}`);
        if (!/^:[\dA-Fa-f]+$/.test(line) || (line.length - 1) % 2)
            throw new IntelHexError(`Malformed record at line ${index + 1}`);
        const raw = Uint8Array.from(line.slice(1).match(/.{2}/g).map(s => Number.parseInt(s, 16)));
        if (raw.length < 5 || raw.length !== raw[0] + 5)
            throw new IntelHexError(`Invalid length at line ${index + 1}`);
        if (raw.reduce((a, b) => (a + b) & 0xff, 0) !== 0)
            throw new IntelHexError(`Checksum mismatch at line ${index + 1}`);
        const size = raw[0], address = (raw[1] << 8) | raw[2], type = raw[3], body = raw.slice(4, 4 + size);
        if (type === 0) {
            if (upper + address + size > 0x100000000)
                throw new IntelHexError('Address overflow');
            for (let i = 0; i < size; i++) {
                const absolute = upper + address + i;
                if (memory.has(absolute) && memory.get(absolute) !== body[i])
                    throw new IntelHexError(`Conflicting data at address ${absolute}`);
                memory.set(absolute, body[i]);
            }
        }
        else if (type === 1) {
            if (size !== 0 || address !== 0)
                throw new IntelHexError('Invalid EOF record');
            eof = true;
        }
        else if (type === 2 || type === 4) {
            if (size !== 2 || address !== 0)
                throw new IntelHexError('Invalid extended address record');
            upper = ((body[0] << 8) | body[1]) * (type === 2 ? 16 : 65536);
        }
        else if (type === 3 || type === 5) {
            if (size !== 4 || address !== 0)
                throw new IntelHexError('Invalid start address record');
        }
        else
            throw new IntelHexError(`Unsupported record type ${type}`);
        first = false;
    }
    if (first || !eof)
        throw new IntelHexError('Missing EOF record');
    if (!memory.size)
        return { baseAddress: 0, bytes: new Uint8Array(), usedBytes: 0 };
    let min = Number.POSITIVE_INFINITY, max = 0;
    for (const addr of memory.keys()) {
        if (addr < min)
            min = addr;
        if (addr > max)
            max = addr;
    }
    const span = max - min + 1;
    if (span > maxSpan)
        throw new IntelHexError(`Memory span ${span} exceeds limit ${maxSpan}`);
    const bytes = new Uint8Array(span).fill(0xff);
    for (const [addr, value] of memory)
        bytes[addr - min] = value;
    return { baseAddress: min, bytes, usedBytes: memory.size };
}

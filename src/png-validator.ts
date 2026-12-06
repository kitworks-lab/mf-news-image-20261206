const PNG_SIGNATURE = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const MAX_PNG_BYTES = 1_048_576; // 1 MiB
const MAX_PNG_WIDTH = 1024;
const MAX_PNG_HEIGHT = 1024;

interface PngChunkSummary {
  type: string;
  length: number;
  offset: number;
  crc: number;
}

interface PngValidationResult {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  byteLength: number;
  idatCount: number;
  chunks: PngChunkSummary[];
}

interface PngValidationLimits {
  maxBytes?: number;
  maxWidth?: number;
  maxHeight?: number;
}

const CRC32_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readUInt32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readChunkType(bytes: Uint8Array, offset: number): string {
  const c0 = bytes[offset];
  const c1 = bytes[offset + 1];
  const c2 = bytes[offset + 2];
  const c3 = bytes[offset + 3];
  for (const code of [c0, c1, c2, c3]) {
    const isUpper = code >= 0x41 && code <= 0x5a;
    const isLower = code >= 0x61 && code <= 0x7a;
    if (!isUpper && !isLower) {
      throw new Error(`Invalid PNG chunk type byte 0x${code.toString(16)} at offset ${offset}`);
    }
  }
  return String.fromCharCode(c0, c1, c2, c3);
}

function validatePngBuffer(
  data: Uint8Array,
  limits: PngValidationLimits = {},
): PngValidationResult {
  const maxBytes = limits.maxBytes ?? MAX_PNG_BYTES;
  const maxWidth = limits.maxWidth ?? MAX_PNG_WIDTH;
  const maxHeight = limits.maxHeight ?? MAX_PNG_HEIGHT;

  if (data.byteLength === 0) {
    throw new Error('PNG buffer is empty');
  }
  if (data.byteLength > maxBytes) {
    throw new Error(`PNG size ${data.byteLength} exceeds maximum ${maxBytes} bytes`);
  }
  if (data.byteLength < PNG_SIGNATURE.byteLength + 12) {
    throw new Error(`PNG buffer too short (${data.byteLength} bytes)`);
  }

  for (let i = 0; i < PNG_SIGNATURE.byteLength; i += 1) {
    if (data[i] !== PNG_SIGNATURE[i]) {
      throw new Error(`Invalid PNG signature at byte ${i}`);
    }
  }

  const chunks: PngChunkSummary[] = [];
  let offset = PNG_SIGNATURE.byteLength;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let idatCount = 0;
  let seenIend = false;

  while (offset < data.byteLength) {
    if (seenIend) {
      throw new Error(`Unexpected trailing data after IEND chunk at offset ${offset}`);
    }
    if (offset + 12 > data.byteLength) {
      throw new Error(`Truncated PNG chunk header at offset ${offset}`);
    }

    const length = readUInt32BE(data, offset);
    if (length > 0x7fffffff) {
      throw new Error(`Invalid PNG chunk length ${length} at offset ${offset}`);
    }
    const typeOffset = offset + 4;
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcOffset = dataEnd;
    const nextOffset = crcOffset + 4;

    if (nextOffset > data.byteLength) {
      throw new Error(`Truncated PNG chunk payload at offset ${offset}`);
    }

    const type = readChunkType(data, typeOffset);
    const expectedCrc = readUInt32BE(data, crcOffset);
    const actualCrc = computeCrc32(data, typeOffset, dataEnd);
    if (actualCrc !== expectedCrc) {
      throw new Error(
        `CRC-32 mismatch in ${type} chunk at offset ${offset}: expected 0x${expectedCrc
          .toString(16)
          .padStart(8, '0')}, got 0x${actualCrc.toString(16).padStart(8, '0')}`,
      );
    }

    if (chunks.length === 0) {
      if (type !== 'IHDR') {
        throw new Error(`First PNG chunk must be IHDR, got ${type}`);
      }
      if (length !== 13) {
        throw new Error(`IHDR chunk must be 13 bytes, got ${length}`);
      }
      width = readUInt32BE(data, dataStart);
      height = readUInt32BE(data, dataStart + 4);
      bitDepth = data[dataStart + 8];
      colorType = data[dataStart + 9];
      const compressionMethod = data[dataStart + 10];
      const filterMethod = data[dataStart + 11];
      const interlaceMethod = data[dataStart + 12];

      if (width === 0 || height === 0) {
        throw new Error(`Invalid PNG dimensions: ${width}x${height}`);
      }
      if (width > maxWidth || height > maxHeight) {
        throw new Error(
          `PNG dimensions ${width}x${height} exceed limit ${maxWidth}x${maxHeight}`,
        );
      }
      if (
        compressionMethod !== 0 ||
        filterMethod !== 0 ||
        (interlaceMethod !== 0 && interlaceMethod !== 1)
      ) {
        throw new Error(
          `Unsupported IHDR flags: compression=${compressionMethod}, filter=${filterMethod}, interlace=${interlaceMethod}`,
        );
      }
    } else if (type === 'IHDR') {
      throw new Error('Duplicate IHDR chunk');
    }

    if (type === 'IDAT') {
      idatCount += 1;
    } else if (type === 'IEND') {
      if (length !== 0) {
        throw new Error(`IEND chunk must have length 0, got ${length}`);
      }
      seenIend = true;
    }

    chunks.push({ type, length, offset, crc: actualCrc });
    offset = nextOffset;
  }

  if (chunks.length === 0) {
    throw new Error('PNG contains no chunks');
  }
  if (idatCount === 0) {
    throw new Error('PNG contains no IDAT image data chunks');
  }
  if (!seenIend || chunks[chunks.length - 1].type !== 'IEND') {
    throw new Error('PNG does not terminate with an IEND chunk');
  }

  return {
    width,
    height,
    bitDepth,
    colorType,
    byteLength: data.byteLength,
    idatCount,
    chunks,
  };
}

module.exports = {
  PNG_SIGNATURE,
  MAX_PNG_BYTES,
  MAX_PNG_WIDTH,
  MAX_PNG_HEIGHT,
  computeCrc32,
  validatePngBuffer,
};

const { createHash } = require('node:crypto');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');
const {
  MAX_PNG_BYTES,
  MAX_PNG_HEIGHT,
  MAX_PNG_WIDTH,
  validatePngBuffer,
} = require('./src/png-validator.ts');

interface EmitResult {
  outputPath: string;
  byteLength: number;
  width: number;
  height: number;
  sha256: string;
}

async function emitEntry(
  outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output',
): Promise<EmitResult> {
  const sourcePath = path.join(__dirname, 'entry.png');
  const pngBytes: Buffer = await readFile(sourcePath);

  const info = validatePngBuffer(pngBytes, {
    maxBytes: MAX_PNG_BYTES,
    maxWidth: MAX_PNG_WIDTH,
    maxHeight: MAX_PNG_HEIGHT,
  });

  const sha256: string = createHash('sha256').update(pngBytes).digest('hex');

  await mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, 'entry.png');
  await writeFile(outputPath, pngBytes, { mode: 0o644 });

  return {
    outputPath,
    byteLength: info.byteLength,
    width: info.width,
    height: info.height,
    sha256,
  };
}

module.exports = { emitEntry };

if (require.main === module) {
  emitEntry()
    .then((res) => {
      console.log(
        `Wrote ${res.outputPath} (${res.width}x${res.height}, ${res.byteLength} bytes, sha256=${res.sha256})`,
      );
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Error: ${message}`);
      process.exitCode = 1;
    });
}

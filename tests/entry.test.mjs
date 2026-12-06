import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, constants, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const require = createRequire(import.meta.url);
const {
  computeCrc32,
  MAX_PNG_BYTES,
  PNG_SIGNATURE,
  validatePngBuffer,
} = require('../src/png-validator.ts');

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function buildChunk(type, payload) {
  const typeBytes = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(payload.length, 0);
  const crcInput = Buffer.concat([typeBytes, payload]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(computeCrc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBytes, payload, crcBuf]);
}

function buildMinimalValidPng(width = 16, height = 16) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const fakeIdat = Buffer.from([0x78, 0x9c, 0x63, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01]);
  return Buffer.concat([
    Buffer.from(PNG_SIGNATURE),
    buildChunk('IHDR', ihdr),
    buildChunk('IDAT', fakeIdat),
    buildChunk('IEND', Buffer.alloc(0)),
  ]);
}

test('validatePngBuffer accepts valid synthetic PNG', () => {
  const buf = buildMinimalValidPng(64, 32);
  const info = validatePngBuffer(buf);
  assert.equal(info.width, 64);
  assert.equal(info.height, 32);
  assert.equal(info.idatCount, 1);
  assert.deepEqual(
    info.chunks.map((c) => c.type),
    ['IHDR', 'IDAT', 'IEND'],
  );
});

test('validatePngBuffer rejects bad signature, bad CRC, oversize, missing IDAT, and trailing data', () => {
  const valid = buildMinimalValidPng(32, 32);

  // Bad signature
  const badSig = Buffer.from(valid);
  badSig[0] = 0x00;
  assert.throws(() => validatePngBuffer(badSig), /Invalid PNG signature/);

  // Corrupted CRC
  const badCrc = Buffer.from(valid);
  badCrc[badCrc.length - 1] ^= 0xff;
  assert.throws(() => validatePngBuffer(badCrc), /CRC-32 mismatch/);

  // Dimensions > 1024
  const tooWide = buildMinimalValidPng(1025, 1024);
  assert.throws(() => validatePngBuffer(tooWide), /exceed limit 1024x1024/);

  // Size > 1 MiB
  const huge = Buffer.alloc(MAX_PNG_BYTES + 1);
  assert.throws(() => validatePngBuffer(huge), /exceeds maximum/);

  // Missing IDAT
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(16, 0);
  ihdr.writeUInt32BE(16, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const noIdat = Buffer.concat([
    Buffer.from(PNG_SIGNATURE),
    buildChunk('IHDR', ihdr),
    buildChunk('IEND', Buffer.alloc(0)),
  ]);
  assert.throws(() => validatePngBuffer(noIdat), /no IDAT/);

  // Trailing bytes after IEND
  const trailing = Buffer.concat([valid, Buffer.from([0x00])]);
  assert.throws(() => validatePngBuffer(trailing), /trailing data after IEND/);
});

test('entry.png passes strict PNG validation at exact 1024x1024 and <= 1 MiB', async () => {
  const entryPath = path.join(REPO_ROOT, 'entry.png');
  const bytes = await readFile(entryPath);
  const info = validatePngBuffer(bytes);

  assert.equal(info.width, 1024);
  assert.equal(info.height, 1024);
  assert.ok(info.byteLength > 10_000, 'entry.png should contain rich rendered artwork');
  assert.ok(info.byteLength <= MAX_PNG_BYTES, 'entry.png must be <= 1 MiB');
  assert.ok(info.idatCount >= 1);
  assert.equal(info.chunks[0].type, 'IHDR');
  assert.equal(info.chunks[info.chunks.length - 1].type, 'IEND');
});

test('main.ts and src/png-validator.ts use zero external npm dependencies', async () => {
  for (const rel of ['main.ts', 'src/png-validator.ts']) {
    const src = await readFile(path.join(REPO_ROOT, rel), 'utf8');
    const imports = [...src.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    for (const spec of imports) {
      assert.ok(
        spec.startsWith('node:') || spec.startsWith('./') || spec.startsWith('../'),
        `Disallowed external import "${spec}" in ${rel}`,
      );
    }
  }
});

test('main.ts produces byte-identical, readable entry.png across repeated runs', async () => {
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'makefun-news-20261206-'));
  const out1 = path.join(tmpDir, 'run1');
  const out2 = path.join(tmpDir, 'run2');

  try {
    const res1 = await execFileAsync(process.execPath, [path.join(REPO_ROOT, 'main.ts')], {
      cwd: REPO_ROOT,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: out1 },
    });
    assert.match(res1.stdout, /1024x1024/);
    const shaMatch1 = res1.stdout.match(/sha256=([0-9a-f]{64})/);
    assert.ok(shaMatch1, `Expected sha256 hex digest in stdout, got: ${res1.stdout}`);

    const res2 = await execFileAsync(process.execPath, [path.join(REPO_ROOT, 'main.ts')], {
      cwd: REPO_ROOT,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: out2 },
    });
    assert.match(res2.stdout, /1024x1024/);
    const shaMatch2 = res2.stdout.match(/sha256=([0-9a-f]{64})/);
    assert.ok(shaMatch2, `Expected sha256 hex digest in stdout, got: ${res2.stdout}`);

    const p1 = path.join(out1, 'entry.png');
    const p2 = path.join(out2, 'entry.png');
    await access(p1, constants.R_OK);
    await access(p2, constants.R_OK);

    const [srcBytes, b1, b2, s1] = await Promise.all([
      readFile(path.join(REPO_ROOT, 'entry.png')),
      readFile(p1),
      readFile(p2),
      stat(p1),
    ]);

    const hSrc = createHash('sha256').update(srcBytes).digest('hex');
    const h1 = createHash('sha256').update(b1).digest('hex');
    const h2 = createHash('sha256').update(b2).digest('hex');

    assert.equal(h1, hSrc);
    assert.equal(h2, hSrc);
    assert.equal(shaMatch1[1], h1);
    assert.equal(shaMatch2[1], h2);
    assert.equal(s1.size, srcBytes.byteLength);
    if (process.platform !== 'win32') {
      assert.equal(s1.mode & 0o777, 0o644);
    }
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
});

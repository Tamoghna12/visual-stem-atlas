import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const WIDTH = 1200;
const HEIGHT = 630;

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

// Minimal 5x7 pixel font for crisp headline rendering without native image deps
const FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '·': ['00000', '00000', '00000', '00100', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

// Allocate RGB buffer
const raw = Buffer.alloc((WIDTH * 3 + 1) * HEIGHT);

function setPixel(x, y, r, g, b, a = 1) {
  if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return;
  const idx = y * (WIDTH * 3 + 1) + 1 + x * 3;
  if (a >= 1) {
    raw[idx] = r;
    raw[idx + 1] = g;
    raw[idx + 2] = b;
  } else {
    raw[idx] = Math.round(raw[idx] * (1 - a) + r * a);
    raw[idx + 1] = Math.round(raw[idx + 1] * (1 - a) + g * a);
    raw[idx + 2] = Math.round(raw[idx + 2] * (1 - a) + b * a);
  }
}

function fillRect(x0, y0, w, h, rgb, a = 1) {
  for (let y = Math.floor(y0); y < Math.floor(y0 + h); y++) {
    for (let x = Math.floor(x0); x < Math.floor(x0 + w); x++) {
      setPixel(x, y, rgb[0], rgb[1], rgb[2], a);
    }
  }
}

function fillCircle(cx, cy, r, rgb, a = 1) {
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d2 <= r2) {
        const edge = d2 > (r - 1.5) * (r - 1.5) ? (r - Math.sqrt(d2)) / 1.5 : 1;
        setPixel(x, y, rgb[0], rgb[1], rgb[2], a * Math.max(0, Math.min(1, edge)));
      }
    }
  }
}

function drawText(text, xStart, yStart, scale, rgb) {
  let cursor = xStart;
  for (const ch of text.toUpperCase()) {
    const glyph = FONT[ch] || FONT[' '];
    for (let row = 0; row < glyph.length; row++) {
      for (let col = 0; col < glyph[row].length; col++) {
        if (glyph[row][col] === '1') {
          fillRect(cursor + col * scale, yStart + row * scale, scale, scale, rgb);
        }
      }
    }
    cursor += 6 * scale;
  }
}

// 1. Dark editorial background gradient with subtle coordinate grid
for (let y = 0; y < HEIGHT; y++) {
  raw[y * (WIDTH * 3 + 1)] = 0; // PNG filter type 0
  const ty = y / HEIGHT;
  for (let x = 0; x < WIDTH; x++) {
    const tx = x / WIDTH;
    const glow = Math.exp(-((tx - 0.78) ** 2 / 0.14 + (ty - 0.42) ** 2 / 0.28));
    const r = Math.min(255, Math.round(11 + ty * 7 + glow * 16));
    const g = Math.min(255, Math.round(21 + ty * 13 + glow * 38));
    const b = Math.min(255, Math.round(32 + ty * 19 + glow * 58));
    setPixel(x, y, r, g, b);
  }
}

// Subtle grid lines
for (let gx = 60; gx < WIDTH; gx += 60) {
  fillRect(gx, 0, 1, HEIGHT, [148, 163, 184], 0.06);
}
for (let gy = 60; gy < HEIGHT; gy += 60) {
  fillRect(0, gy, WIDTH, 1, [148, 163, 184], 0.06);
}

// 2. Five discipline pillar color bar across top & decorative right constellation matrix
const pillars = ['#ef4444', '#6366f1', '#f59e0b', '#14b8a6', '#0ea5e9'].map(hexToRgb);
pillars.forEach((rgb, i) => {
  fillRect(i * (WIDTH / 5), 0, WIDTH / 5, 10, rgb);
});

// Outer card frame
fillRect(54, 54, WIDTH - 108, 2, [56, 189, 248], 0.24);
fillRect(54, HEIGHT - 56, WIDTH - 108, 2, [56, 189, 248], 0.18);

// Constellation preview on the right (5 pillars x 4 tiers)
const baseColX = 770;
const baseRowY = 455;
for (let c = 0; c < 5; c++) {
  const cx = baseColX + c * 82;
  const rgb = pillars[c];
  fillRect(cx - 2, baseRowY - 3 * 88, 4, 3 * 88, rgb, 0.35);
  for (let t = 0; t < 4; t++) {
    const cy = baseRowY - t * 88;
    fillCircle(cx, cy, 26, rgb, 0.16);
    fillCircle(cx, cy, 13, rgb, 0.95);
    fillCircle(cx - 3, cy - 3, 4, [255, 255, 255], 0.55);
  }
}

// 3. Left branding & crisp pixel-rendered headline
drawText('STEM · 3D', 88, 128, 6, hexToRgb('#38bdf8'));
drawText('VISUAL STEM', 88, 210, 10, [248, 250, 252]);
drawText('ATLAS', 88, 300, 10, [248, 250, 252]);

drawText('27 CHAPTERS · 110 3D LABS', 88, 418, 4, hexToRgb('#f59e0b'));
drawText('MATHS · PHYS · CHEM · BIO · BIOTECH · BIOINFO · BIOSTATS · AI', 88, 474, 2, [148, 163, 184]);
drawText('FREE · ZERO SIGN-UP · AI-ERA READY', 88, 514, 2, hexToRgb('#34d399'));

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(WIDTH, 0);
ihdr.writeUInt32BE(HEIGHT, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  pngChunk('IEND', Buffer.alloc(0)),
]);

const outPath = path.resolve(process.cwd(), 'public', 'og-image.png');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, png);
console.log(`Generated ${outPath} (${png.length} bytes, ${WIDTH}x${HEIGHT})`);

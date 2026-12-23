/**
 * Lightweight zero-dependency animated GIF89a encoder for browser Canvas frames.
 * Uses a clean 256-color 6-6-6 RGB + grayscale palette (fast & deterministic)
 * and standard GIF LZW compression.
 */

const RGB_LEVELS = [0, 51, 102, 153, 204, 255];

function buildStandardPalette(): Uint8Array {
  // 216 web-safe cube + 40 evenly spaced grays = 256 colors
  const pal = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        pal[idx++] = RGB_LEVELS[r];
        pal[idx++] = RGB_LEVELS[g];
        pal[idx++] = RGB_LEVELS[b];
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i / 39) * 255);
    pal[idx++] = v;
    pal[idx++] = v;
    pal[idx++] = v;
  }
  return pal;
}

function quantizeRgba(data: Uint8ClampedArray): Uint8Array {
  const count = data.length >> 2;
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const o = i << 2;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const a = data[o + 3];
    if (a < 128) {
      // Composite transparent onto white
      out[i] = 215; // (5,5,5) white
      continue;
    }
    // Check if near-neutral gray for smoother grayscale gradients
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    if (maxC - minC <= 10) {
      const grayIdx = Math.min(39, Math.max(0, Math.round((r / 255) * 39)));
      out[i] = 216 + grayIdx;
    } else {
      const ri = Math.min(5, Math.max(0, Math.round(r / 51)));
      const gi = Math.min(5, Math.max(0, Math.round(g / 51)));
      const bi = Math.min(5, Math.max(0, Math.round(b / 51)));
      out[i] = ri * 36 + gi * 6 + bi;
    }
  }
  return out;
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eofCode = clearCode + 1;
  const out: number[] = [];

  let bitBuffer = 0;
  let bitCount = 0;
  const writeBits = (code: number, size: number) => {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      out.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eofCode + 1;
  let dict = new Map<number, number>();

  const resetDict = () => {
    dict = new Map<number, number>();
    codeSize = minCodeSize + 1;
    nextCode = eofCode + 1;
  };

  writeBits(clearCode, codeSize);

  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode === (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        writeBits(clearCode, codeSize);
        resetDict();
      }
      prefix = k;
    }
  }

  writeBits(prefix, codeSize);
  writeBits(eofCode, codeSize);
  if (bitCount > 0) {
    out.push(bitBuffer & 0xff);
  }
  return out;
}

function pushU16LE(buf: number[], val: number) {
  buf.push(val & 0xff, (val >> 8) & 0xff);
}

function pushAscii(buf: number[], str: string) {
  for (let i = 0; i < str.length; i++) {
    buf.push(str.charCodeAt(i));
  }
}

export function encodeAnimatedGif(
  frames: ImageData[],
  width: number,
  height: number,
  delayMs: number = 500,
  loopForever: boolean = true
): Blob {
  const palette = buildStandardPalette();
  const bytes: number[] = [];

  // Header
  pushAscii(bytes, 'GIF89a');

  // Logical Screen Descriptor
  pushU16LE(bytes, width);
  pushU16LE(bytes, height);
  // Global Color Table Flag=1, Color Res=7 (8-bit), Sort=0, GCT Size=7 (256 colors)
  bytes.push(0xf7, 0x00, 0x00);

  // Global Color Table (256 * 3 bytes)
  for (let i = 0; i < palette.length; i++) {
    bytes.push(palette[i]);
  }

  // Netscape 2.0 Application Extension for looping
  if (loopForever) {
    bytes.push(0x21, 0xff, 0x0b);
    pushAscii(bytes, 'NETSCAPE2.0');
    bytes.push(0x03, 0x01);
    pushU16LE(bytes, 0); // infinite loop
    bytes.push(0x00);
  }

  const delayCs = Math.max(2, Math.round(delayMs / 10)); // centiseconds

  for (const frame of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    pushU16LE(bytes, delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    pushU16LE(bytes, 0);
    pushU16LE(bytes, 0);
    pushU16LE(bytes, width);
    pushU16LE(bytes, height);
    bytes.push(0x00);

    // LZW Image Data
    const minCodeSize = 8;
    bytes.push(minCodeSize);
    const indexed = quantizeRgba(frame.data);
    const compressed = lzwEncode(indexed, minCodeSize);

    for (let i = 0; i < compressed.length; i += 255) {
      const chunkLen = Math.min(255, compressed.length - i);
      bytes.push(chunkLen);
      for (let j = 0; j < chunkLen; j++) {
        bytes.push(compressed[i + j]);
      }
    }
    bytes.push(0x00);
  }

  // Trailer
  bytes.push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}

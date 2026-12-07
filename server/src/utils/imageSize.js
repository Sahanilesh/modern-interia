/**
 * Reads an image's width and height from its header bytes (JPEG, PNG, WebP),
 * without decoding it and without extra dependencies.
 * Returns { width, height }, or null if the size cannot be read.
 */
const u16be = (b, i) => (b[i] << 8) | b[i + 1];
const u16le = (b, i) => b[i] | (b[i + 1] << 8);
const u24le = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);

function pngSize(b) {
  // Signature (8) + IHDR length (4) + "IHDR" (4) + width (4) + height (4)
  if (b.length < 24 || b.toString('latin1', 12, 16) !== 'IHDR') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

// Start-of-frame markers (baseline, progressive, ...) carry the dimensions.
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function jpegSize(b) {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) {
      i += 1; // fill byte
    } else if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2; // markers without a length
    } else if (SOF.has(marker)) {
      return { height: u16be(b, i + 5), width: u16be(b, i + 7) };
    } else {
      i += 2 + u16be(b, i + 2);
    }
  }
  return null;
}

function webpSize(b) {
  if (b.length < 30) return null;
  const chunk = b.toString('latin1', 12, 16);
  if (chunk === 'VP8 ') return { width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') return { width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
  return null;
}

export function readImageSize(buffer, type) {
  if (!Buffer.isBuffer(buffer)) return null;
  const size =
    type === 'image/png' ? pngSize(buffer) : type === 'image/jpeg' ? jpegSize(buffer) : type === 'image/webp' ? webpSize(buffer) : null;
  return size && size.width > 0 && size.height > 0 ? size : null;
}

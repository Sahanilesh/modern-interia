/**
 * Image type detection from the file's actual bytes ("magic numbers"), so a
 * renamed or mislabelled file (e.g. an HTML page sent as image/png) is refused
 * even if its declared MIME type looks right.
 */
export const ALLOWED_IMAGE_TYPES = Object.freeze({
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
});

const startsWith = (buffer, bytes, offset = 0) =>
  buffer.length >= offset + bytes.length && bytes.every((byte, i) => buffer[offset + i] === byte);

/** Returns 'image/jpeg' | 'image/png' | 'image/webp', or null if not one of those. */
export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  // RIFF....WEBP
  if (startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) && startsWith(buffer, [0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';
  return null;
}

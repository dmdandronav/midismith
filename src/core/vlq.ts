/**
 * MIDI variable-length quantity: 7 bits per byte, high bit set on every byte
 * except the last, most significant groups first. Max 4 bytes (0x0FFFFFFF).
 */
export function vlq(value: number): Uint8Array {
  if (!Number.isInteger(value) || value < 0 || value > 0x0fffffff) {
    throw new Error(`VLQ out of range: ${value}`);
  }
  const bytes = [value & 0x7f];
  let rest = value >>> 7;
  while (rest > 0) {
    bytes.unshift((rest & 0x7f) | 0x80);
    rest >>>= 7;
  }
  return Uint8Array.from(bytes);
}

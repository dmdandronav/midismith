import { describe, expect, test } from 'vitest';
import { vlq } from './vlq';

describe('vlq (known-answer vectors from the SMF spec)', () => {
  const vectors: Array<[number, number[]]> = [
    [0x00000000, [0x00]],
    [0x00000040, [0x40]],
    [0x0000007f, [0x7f]],
    [0x00000080, [0x81, 0x00]],
    [0x00002000, [0xc0, 0x00]],
    [0x00003fff, [0xff, 0x7f]],
    [0x00004000, [0x81, 0x80, 0x00]],
    [0x001fffff, [0xff, 0xff, 0x7f]],
    [0x00200000, [0x81, 0x80, 0x80, 0x00]],
    [0x08000000, [0xc0, 0x80, 0x80, 0x00]],
    [0x0fffffff, [0xff, 0xff, 0xff, 0x7f]],
  ];

  test.each(vectors)('0x%s', (value, expected) => {
    expect(Array.from(vlq(value))).toEqual(expected);
  });

  test('rejects negatives, fractions, and values past four bytes', () => {
    expect(() => vlq(-1)).toThrow(/out of range/);
    expect(() => vlq(1.5)).toThrow(/out of range/);
    expect(() => vlq(0x10000000)).toThrow(/out of range/);
  });
});

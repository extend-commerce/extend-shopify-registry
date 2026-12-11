import { describe, expect, it } from "vitest";

import { encodeQrMatrix, readDataCodewordCount } from "./qr-code-matrix";

// Decoded by Apple's Vision framework to "HELLO", so a phone reads it too.
const HELLO_ROWS = [
  "111111101101001111111",
  "100000100110101000001",
  "101110100111101011101",
  "101110101001001011101",
  "101110101000101011101",
  "100000101011001000001",
  "111111101010101111111",
  "000000001111100000000",
  "100010111111011111001",
  "000111001011100101111",
  "101100101011001110010",
  "111001000100011010000",
  "001011100100111000110",
  "000000001110111001011",
  "111111101100110001010",
  "100000100001100100010",
  "101110101001001110101",
  "101110100001100001011",
  "101110100111001111000",
  "100000100100011000000",
  "111111101000111110101",
];

const DATA_CODEWORDS_AT_LEVEL_M = [16, 28, 44, 64, 86, 108, 124, 154, 182, 216, 254, 290, 334, 365, 415, 453, 507, 563, 627, 669, 714, 782, 860, 914, 1000, 1062, 1128, 1193, 1267, 1373, 1455, 1541, 1631, 1725, 1812, 1914, 1992, 2102, 2216, 2334];

function toRows(matrix: readonly (readonly boolean[])[]): string[] {
  return matrix.map((row) => row.map((isDark) => (isDark ? "1" : "0")).join(""));
}

describe("encodeQrMatrix", () => {
  it("draws the same code for HELLO as the one a phone was seen to read", () => {
    expect(toRows(encodeQrMatrix("HELLO"))).toEqual(HELLO_ROWS);
  });

  it("gives the same code for the same text every time", () => {
    expect(toRows(encodeQrMatrix("https://example.com/a"))).toEqual(toRows(encodeQrMatrix("https://example.com/a")));
  });

  it("picks the smallest version that holds the text", () => {
    expect(encodeQrMatrix("a".repeat(14))).toHaveLength(21);
    expect(encodeQrMatrix("a".repeat(15))).toHaveLength(25);
    expect(encodeQrMatrix("a".repeat(213))).toHaveLength(57);
  });

  it("draws the three finder patterns and the timing pattern", () => {
    const matrix = encodeQrMatrix("https://example.com/a");
    const last = matrix.length - 1;
    for (const [x, y] of [
      [0, 0],
      [last - 6, 0],
      [0, last - 6],
    ]) {
      expect(matrix[y][x] && matrix[y][x + 6] && matrix[y + 6][x] && matrix[y + 6][x + 6]).toBe(true);
      expect(matrix[y + 3][x + 3]).toBe(true);
      expect(matrix[y + 1][x + 1]).toBe(false);
    }
    expect(matrix[6].slice(8, last - 7).map(Number)).toEqual(Array.from({ length: last - 15 }, (_, index) => (index % 2 === 0 ? 1 : 0)));
  });

  it("encodes text as UTF-8 bytes", () => {
    expect(encodeQrMatrix("ü").length).toBe(encodeQrMatrix("ab").length);
    expect(toRows(encodeQrMatrix("ü"))).not.toEqual(toRows(encodeQrMatrix("u")));
  });

  it("holds the data sizes the standard gives for level M in every version", () => {
    expect(Array.from({ length: 40 }, (_, index) => readDataCodewordCount(index + 1))).toEqual(DATA_CODEWORDS_AT_LEVEL_M);
  });

  it("refuses text that no version holds", () => {
    expect(() => encodeQrMatrix("a".repeat(2400))).toThrow(RangeError);
  });
});

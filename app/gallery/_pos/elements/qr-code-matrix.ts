// A QR code encoder for the preview: byte mode, error correction level M, versions 1 to 40.
// It follows ISO/IEC 18004 so that a phone can scan what the preview draws.

export type QrMatrix = readonly (readonly boolean[])[];

const MIN_VERSION = 1;
const MAX_VERSION = 40;
const ERROR_CORRECTION_FORMAT_BITS = 0; // level M
const PAD_BYTES = [0xec, 0x11];
const GF_POLYNOMIAL = 0x11d;
const FORMAT_POLYNOMIAL = 0x537;
const FORMAT_MASK = 0x5412;
const VERSION_POLYNOMIAL = 0x1f25;

// Index is the version. Level M only.
const ERROR_CODEWORDS_PER_BLOCK = [
  -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
];
const BLOCK_COUNTS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

function readSize(version: number): number {
  return version * 4 + 17;
}

function readRawModuleCount(version: number): number {
  let count = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const alignmentCount = Math.floor(version / 7) + 2;
    count -= (25 * alignmentCount - 10) * alignmentCount - 55;
    if (version >= 7) count -= 36;
  }
  return count;
}

/** How many bytes of data a version holds at level M, before the error correction bytes. */
export function readDataCodewordCount(version: number): number {
  return Math.floor(readRawModuleCount(version) / 8) - ERROR_CODEWORDS_PER_BLOCK[version] * BLOCK_COUNTS[version];
}

function readCountBits(version: number): number {
  return version <= 9 ? 8 : 16;
}

function readAlignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const size = readSize(version);
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const positions = [6];
  for (let position = size - 7; positions.length < count; position -= step) positions.splice(1, 0, position);
  return positions;
}

function appendBits(bits: number[], value: number, length: number): void {
  for (let index = length - 1; index >= 0; index -= 1) bits.push((value >>> index) & 1);
}

function buildDataCodewords(bytes: Uint8Array, version: number): number[] {
  const capacityBits = readDataCodewordCount(version) * 8;
  const bits: number[] = [];
  appendBits(bits, 0b0100, 4);
  appendBits(bits, bytes.length, readCountBits(version));
  for (const byte of bytes) appendBits(bits, byte, 8);
  appendBits(bits, 0, Math.min(4, capacityBits - bits.length));
  appendBits(bits, 0, (8 - (bits.length % 8)) % 8);
  const codewords: number[] = [];
  for (let index = 0; index < bits.length; index += 8) codewords.push(parseInt(bits.slice(index, index + 8).join(""), 2));
  for (let pad = 0; codewords.length < capacityBits / 8; pad += 1) codewords.push(PAD_BYTES[pad % 2]);
  return codewords;
}

function multiplyInGaloisField(left: number, right: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    product = (product << 1) ^ ((product >>> 7) * GF_POLYNOMIAL);
    product ^= ((right >>> bit) & 1) * left;
  }
  return product;
}

function buildReedSolomonDivisor(degree: number): number[] {
  const divisor = new Array<number>(degree).fill(0);
  divisor[degree - 1] = 1;
  let root = 1;
  for (let index = 0; index < degree; index += 1) {
    for (let term = 0; term < degree; term += 1) {
      divisor[term] = multiplyInGaloisField(divisor[term], root);
      if (term + 1 < degree) divisor[term] ^= divisor[term + 1];
    }
    root = multiplyInGaloisField(root, 0x02);
  }
  return divisor;
}

function computeReedSolomonRemainder(data: readonly number[], divisor: readonly number[]): number[] {
  const remainder = new Array<number>(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ (remainder.shift() ?? 0);
    remainder.push(0);
    divisor.forEach((coefficient, index) => {
      remainder[index] ^= multiplyInGaloisField(coefficient, factor);
    });
  }
  return remainder;
}

/** Splits the data into blocks, adds each block's error correction bytes and interleaves them. */
function buildCodewords(data: readonly number[], version: number): number[] {
  const blockCount = BLOCK_COUNTS[version];
  const errorLength = ERROR_CODEWORDS_PER_BLOCK[version];
  const rawCodewordCount = Math.floor(readRawModuleCount(version) / 8);
  const shortBlockCount = blockCount - (rawCodewordCount % blockCount);
  const shortBlockLength = Math.floor(rawCodewordCount / blockCount);
  const divisor = buildReedSolomonDivisor(errorLength);
  const blocks: number[][] = [];
  for (let blockIndex = 0, start = 0; blockIndex < blockCount; blockIndex += 1) {
    const dataLength = shortBlockLength - errorLength + (blockIndex < shortBlockCount ? 0 : 1);
    const blockData = data.slice(start, start + dataLength);
    start += dataLength;
    const errorBytes = computeReedSolomonRemainder(blockData, divisor);
    blocks.push(blockIndex < shortBlockCount ? [...blockData, -1, ...errorBytes] : [...blockData, ...errorBytes]);
  }
  const codewords: number[] = [];
  for (let column = 0; column < blocks[0].length; column += 1) {
    blocks.forEach((block, blockIndex) => {
      // Short blocks hold a placeholder where long blocks hold their extra data byte.
      if (column !== shortBlockLength - errorLength || blockIndex >= shortBlockCount) codewords.push(block[column]);
    });
  }
  return codewords;
}

interface Grid {
  readonly size: number;
  readonly modules: boolean[][];
  readonly isFunction: boolean[][];
}

function setFunctionModule(grid: Grid, x: number, y: number, isDark: boolean): void {
  grid.modules[y][x] = isDark;
  grid.isFunction[y][x] = true;
}

function drawFinder(grid: Grid, centerX: number, centerY: number): void {
  for (let deltaY = -4; deltaY <= 4; deltaY += 1) {
    for (let deltaX = -4; deltaX <= 4; deltaX += 1) {
      const distance = Math.max(Math.abs(deltaX), Math.abs(deltaY));
      const x = centerX + deltaX;
      const y = centerY + deltaY;
      if (x >= 0 && x < grid.size && y >= 0 && y < grid.size) setFunctionModule(grid, x, y, distance !== 2 && distance !== 4);
    }
  }
}

function drawAlignment(grid: Grid, centerX: number, centerY: number): void {
  for (let deltaY = -2; deltaY <= 2; deltaY += 1) {
    for (let deltaX = -2; deltaX <= 2; deltaX += 1) {
      setFunctionModule(grid, centerX + deltaX, centerY + deltaY, Math.max(Math.abs(deltaX), Math.abs(deltaY)) !== 1);
    }
  }
}

function drawFormatBits(grid: Grid, mask: number): void {
  const data = (ERROR_CORRECTION_FORMAT_BITS << 3) | mask;
  let remainder = data;
  for (let index = 0; index < 10; index += 1) remainder = (remainder << 1) ^ ((remainder >>> 9) * FORMAT_POLYNOMIAL);
  const bits = ((data << 10) | remainder) ^ FORMAT_MASK;
  const bit = (index: number): boolean => ((bits >>> index) & 1) !== 0;
  const { size } = grid;
  for (let index = 0; index <= 5; index += 1) setFunctionModule(grid, 8, index, bit(index));
  setFunctionModule(grid, 8, 7, bit(6));
  setFunctionModule(grid, 8, 8, bit(7));
  setFunctionModule(grid, 7, 8, bit(8));
  for (let index = 9; index < 15; index += 1) setFunctionModule(grid, 14 - index, 8, bit(index));
  for (let index = 0; index < 8; index += 1) setFunctionModule(grid, size - 1 - index, 8, bit(index));
  for (let index = 8; index < 15; index += 1) setFunctionModule(grid, 8, size - 15 + index, bit(index));
  setFunctionModule(grid, 8, size - 8, true);
}

function drawVersionBits(grid: Grid, version: number): void {
  if (version < 7) return;
  let remainder = version;
  for (let index = 0; index < 12; index += 1) remainder = (remainder << 1) ^ ((remainder >>> 11) * VERSION_POLYNOMIAL);
  const bits = (version << 12) | remainder;
  for (let index = 0; index < 18; index += 1) {
    const isDark = ((bits >>> index) & 1) !== 0;
    const a = grid.size - 11 + (index % 3);
    const b = Math.floor(index / 3);
    setFunctionModule(grid, a, b, isDark);
    setFunctionModule(grid, b, a, isDark);
  }
}

function drawFunctionPatterns(grid: Grid, version: number): void {
  for (let index = 0; index < grid.size; index += 1) {
    setFunctionModule(grid, 6, index, index % 2 === 0);
    setFunctionModule(grid, index, 6, index % 2 === 0);
  }
  drawFinder(grid, 3, 3);
  drawFinder(grid, grid.size - 4, 3);
  drawFinder(grid, 3, grid.size - 4);
  const positions = readAlignmentPositions(version);
  const last = positions.length - 1;
  positions.forEach((x, xIndex) => {
    positions.forEach((y, yIndex) => {
      const isInsideFinder = (xIndex === 0 && yIndex === 0) || (xIndex === 0 && yIndex === last) || (xIndex === last && yIndex === 0);
      if (!isInsideFinder) drawAlignment(grid, x, y);
    });
  });
  drawFormatBits(grid, 0);
  drawVersionBits(grid, version);
}

function placeCodewords(grid: Grid, codewords: readonly number[]): void {
  let bitIndex = 0;
  for (let right = grid.size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vertical = 0; vertical < grid.size; vertical += 1) {
      for (let column = 0; column < 2; column += 1) {
        const x = right - column;
        const isUpward = ((right + 1) & 2) === 0;
        const y = isUpward ? grid.size - 1 - vertical : vertical;
        if (!grid.isFunction[y][x] && bitIndex < codewords.length * 8) {
          grid.modules[y][x] = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
          bitIndex += 1;
        }
      }
    }
  }
}

function isMasked(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

function applyMask(grid: Grid, mask: number): void {
  for (let y = 0; y < grid.size; y += 1) {
    for (let x = 0; x < grid.size; x += 1) {
      if (!grid.isFunction[y][x] && isMasked(mask, x, y)) grid.modules[y][x] = !grid.modules[y][x];
    }
  }
}

function countRunPenalty(line: readonly boolean[]): number {
  let penalty = 0;
  let runLength = 1;
  for (let index = 1; index <= line.length; index += 1) {
    if (index < line.length && line[index] === line[index - 1]) {
      runLength += 1;
      continue;
    }
    if (runLength >= 5) penalty += runLength - 2;
    runLength = 1;
  }
  return penalty;
}

const FINDER_LIKE_PATTERNS: readonly (readonly boolean[])[] = [
  [true, false, true, true, true, false, true, false, false, false, false],
  [false, false, false, false, true, false, true, true, true, false, true],
];

function countFinderLikePenalty(line: readonly boolean[]): number {
  let penalty = 0;
  for (let start = 0; start + FINDER_LIKE_PATTERNS[0].length <= line.length; start += 1) {
    for (const pattern of FINDER_LIKE_PATTERNS) {
      if (pattern.every((isDark, offset) => line[start + offset] === isDark)) penalty += 40;
    }
  }
  return penalty;
}

function readColumn(modules: readonly (readonly boolean[])[], x: number): boolean[] {
  return modules.map((row) => row[x]);
}

/** The four penalty rules of the standard, used to pick the mask that is easiest to scan. */
function scorePenalty(grid: Grid): number {
  const { modules, size } = grid;
  let penalty = 0;
  for (let index = 0; index < size; index += 1) {
    const column = readColumn(modules, index);
    penalty += countRunPenalty(modules[index]) + countRunPenalty(column);
    penalty += countFinderLikePenalty(modules[index]) + countFinderLikePenalty(column);
  }
  for (let y = 0; y < size - 1; y += 1) {
    for (let x = 0; x < size - 1; x += 1) {
      const color = modules[y][x];
      if (color === modules[y][x + 1] && color === modules[y + 1][x] && color === modules[y + 1][x + 1]) penalty += 3;
    }
  }
  const darkCount = modules.reduce((total, row) => total + row.filter(Boolean).length, 0);
  const percentOff = Math.abs((darkCount * 100) / (size * size) - 50);
  return penalty + Math.floor(percentOff / 5) * 10;
}

function createGrid(version: number): Grid {
  const size = readSize(version);
  return {
    size,
    modules: Array.from({ length: size }, () => new Array<boolean>(size).fill(false)),
    isFunction: Array.from({ length: size }, () => new Array<boolean>(size).fill(false)),
  };
}

function chooseVersion(byteCount: number): number {
  for (let version = MIN_VERSION; version <= MAX_VERSION; version += 1) {
    const requiredBits = 4 + readCountBits(version) + byteCount * 8;
    if (requiredBits <= readDataCodewordCount(version) * 8) return version;
  }
  throw new RangeError(`A QR code cannot hold ${byteCount} bytes`);
}

/**
 * The dark and light modules of a QR code for `text`, without the quiet zone around it. The text is
 * encoded as UTF-8 bytes. A text longer than a version 40 code holds throws a `RangeError`.
 */
export function encodeQrMatrix(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text);
  const version = chooseVersion(bytes.length);
  const codewords = buildCodewords(buildDataCodewords(bytes, version), version);
  let best: Grid | undefined;
  let bestPenalty = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask += 1) {
    const grid = createGrid(version);
    drawFunctionPatterns(grid, version);
    placeCodewords(grid, codewords);
    applyMask(grid, mask);
    drawFormatBits(grid, mask);
    const penalty = scorePenalty(grid);
    if (penalty < bestPenalty) {
      best = grid;
      bestPenalty = penalty;
    }
  }
  if (!best) throw new Error("No mask was tried");
  return best.modules;
}

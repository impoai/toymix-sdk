const zigzag = [
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
];
const lumaQuant = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
];
const chromaQuant = [
  17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99,
  ...Array(32).fill(99),
];

const dcLengths = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const dcSymbols = Array.from({ length: 12 }, (_, size) => size);
const acLengths = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125];
const frequent = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07, 0x22, 0x71, 0x14,
  0x32, 0x81, 0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0, 0x24, 0x33, 0x62, 0x72, 0x82,
];
const everyAC = [0x00, 0xf0];
for (let run = 0; run < 16; run++) for (let size = 1; size <= 10; size++) everyAC.push(run * 16 + size);
const acSymbols = [...frequent, ...everyAC.filter((symbol) => !frequent.includes(symbol)).sort((a, b) => a - b)];

function huffman(lengths, symbols) {
  const table = [];
  let code = 0, next = 0;
  for (let length = 1; length <= 16; length++) {
    for (let n = 0; n < lengths[length - 1]; n++) table[symbols[next++]] = [code++, length];
    code *= 2;
  }
  return table;
}
const dcCodes = huffman(dcLengths, dcSymbols), acCodes = huffman(acLengths, acSymbols);

const basis = Float64Array.from({ length: 64 }, (_, i) => {
  const frequency = Math.floor(i / 8), sample = i % 8;
  return (frequency ? 0.5 : Math.SQRT1_2 / 2) * Math.cos((2 * sample + 1) * frequency * Math.PI / 16);
});
const channels = [[0.299, 0.587, 0.114, -128], [-0.168736, -0.331264, 0.5, 0], [0.5, -0.418688, -0.081312, 0]];

export function encodeJPEG(pixels, width, height, quality) {
  const scale = quality < 50 ? 5000 / quality : 200 - quality * 2;
  const quant = [lumaQuant, chromaQuant].map((table) => table.map((value) => Math.min(255, Math.max(1, Math.floor((value * scale + 50) / 100)))));
  let out = Buffer.alloc(512 * 1024), size = 0, held = 0, count = 0;
  const byte = (value) => {
    if (size === out.length) out = Buffer.concat([out, Buffer.alloc(out.length)]);
    out[size++] = value;
  };
  const word = (value) => { byte(value >> 8); byte(value & 255); };
  const put = (value, length) => {
    for (let i = length - 1; i >= 0; i--) {
      held = held * 2 + ((value >> i) & 1);
      if (++count < 8) continue;
      byte(held);
      if (held === 255) byte(0);
      held = 0; count = 0;
    }
  };
  const amplitude = (value, length) => put(value < 0 ? value + (1 << length) - 1 : value, length);
  const bitLength = (value) => 32 - Math.clz32(Math.abs(value));

  word(0xffd8);
  word(0xffe0); word(16);
  for (const value of [74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]) byte(value);
  word(0xffdb); word(132);
  quant.forEach((table, id) => { byte(id); for (const i of zigzag) byte(table[i]); });
  word(0xffc0); word(17); byte(8); word(height); word(width); byte(3);
  for (const [id, table] of [[1, 0], [2, 1], [3, 1]]) { byte(id); byte(0x11); byte(table); }
  word(0xffc4); word(2 + 17 + dcSymbols.length + 17 + acSymbols.length);
  for (const [id, lengths, symbols] of [[0x00, dcLengths, dcSymbols], [0x10, acLengths, acSymbols]]) {
    byte(id);
    for (const value of [...lengths, ...symbols]) byte(value);
  }
  word(0xffda); word(12); byte(3);
  for (const id of [1, 2, 3]) { byte(id); byte(0); }
  byte(0); byte(63); byte(0);

  const block = new Float64Array(64), half = new Float64Array(64), levels = new Int32Array(64), last = [0, 0, 0];
  for (let top = 0; top < height; top += 8) for (let left = 0; left < width; left += 8) for (let channel = 0; channel < 3; channel++) {
    const [red, green, blue, shift] = channels[channel], table = quant[channel ? 1 : 0];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const i = (Math.min(height - 1, top + y) * width + Math.min(width - 1, left + x)) * 3;
      block[y * 8 + x] = red * pixels[i] + green * pixels[i + 1] + blue * pixels[i + 2] + shift;
    }
    for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) {
      let sum = 0;
      for (let x = 0; x < 8; x++) sum += block[y * 8 + x] * basis[u * 8 + x];
      half[y * 8 + u] = sum;
    }
    for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) {
      let sum = 0;
      for (let y = 0; y < 8; y++) sum += half[y * 8 + u] * basis[v * 8 + y];
      levels[v * 8 + u] = Math.max(-1023, Math.min(1023, Math.round(sum / table[v * 8 + u])));
    }
    const change = levels[0] - last[channel], length = bitLength(change);
    last[channel] = levels[0];
    put(...dcCodes[length]);
    amplitude(change, length);
    let run = 0;
    for (let k = 1; k < 64; k++) {
      const level = levels[zigzag[k]];
      if (!level) { run++; continue; }
      for (; run > 15; run -= 16) put(...acCodes[0xf0]);
      const bits = bitLength(level);
      put(...acCodes[run * 16 + bits]);
      amplitude(level, bits);
      run = 0;
    }
    if (run) put(...acCodes[0]);
  }
  if (count) put(127, 8 - count);
  word(0xffd9);
  return Buffer.from(out.subarray(0, size));
}

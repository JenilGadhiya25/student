/*
  Minimal QR Code generator (based on the classic qrcode-generator approach by Kazuhiko Arase).
  Kept local to avoid runtime network calls or adding external dependencies.

  Public API:
    - createQrCode(value, { ecc: 'M' | 'L' | 'Q' | 'H' }) -> { size, isDark(row, col) }
*/

const ECC_MAP = {
  L: 1,
  M: 0,
  Q: 3,
  H: 2,
};

function QrPolynomial(num, shift) {
  let offset = 0;
  while (offset < num.length && num[offset] === 0) offset += 1;
  const n = new Array(num.length - offset + (shift || 0));
  for (let i = 0; i < num.length - offset; i += 1) n[i] = num[i + offset];
  return {
    getAt(i) { return n[i]; },
    getLength() { return n.length; },
    multiply(e) {
      const r = new Array(this.getLength() + e.getLength() - 1).fill(0);
      for (let i = 0; i < this.getLength(); i += 1) {
        for (let j = 0; j < e.getLength(); j += 1) {
          r[i + j] ^= QrMath.gexp(QrMath.glog(this.getAt(i)) + QrMath.glog(e.getAt(j)));
        }
      }
      return QrPolynomial(r, 0);
    },
    mod(e) {
      if (this.getLength() - e.getLength() < 0) return this;
      const ratio = QrMath.glog(this.getAt(0)) - QrMath.glog(e.getAt(0));
      const n2 = new Array(this.getLength());
      for (let i = 0; i < this.getLength(); i += 1) n2[i] = this.getAt(i);
      for (let i = 0; i < e.getLength(); i += 1) {
        n2[i] ^= QrMath.gexp(QrMath.glog(e.getAt(i)) + ratio);
      }
      return QrPolynomial(n2, 0).mod(e);
    },
  };
}

const QrMath = (() => {
  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);
  for (let i = 0; i < 8; i += 1) EXP_TABLE[i] = 1 << i;
  for (let i = 8; i < 256; i += 1) {
    EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
  }
  for (let i = 0; i < 255; i += 1) LOG_TABLE[EXP_TABLE[i]] = i;
  return {
    glog(n) {
      if (n < 1) throw new Error('glog');
      return LOG_TABLE[n];
    },
    gexp(n) {
      let v = n;
      while (v < 0) v += 255;
      while (v >= 256) v -= 255;
      return EXP_TABLE[v];
    },
  };
})();

const QrUtil = {
  PATTERN_POSITION_TABLE: [
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170],
  ],
  G15: (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
  G18: (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
  G15_MASK: (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1),
  getBCHDigit(data) {
    let d = data;
    let digit = 0;
    while (d !== 0) {
      digit += 1;
      d >>>= 1;
    }
    return digit;
  },
  getBCHTypeInfo(data) {
    let d = data << 10;
    while (this.getBCHDigit(d) - this.getBCHDigit(this.G15) >= 0) {
      d ^= (this.G15 << (this.getBCHDigit(d) - this.getBCHDigit(this.G15)));
    }
    return ((data << 10) | d) ^ this.G15_MASK;
  },
  getBCHTypeNumber(data) {
    let d = data << 12;
    while (this.getBCHDigit(d) - this.getBCHDigit(this.G18) >= 0) {
      d ^= (this.G18 << (this.getBCHDigit(d) - this.getBCHDigit(this.G18)));
    }
    return (data << 12) | d;
  },
  getPatternPosition(typeNumber) {
    return this.PATTERN_POSITION_TABLE[typeNumber - 1];
  },
  getMask(maskPattern, i, j) {
    switch (maskPattern) {
      case 0: return (i + j) % 2 === 0;
      case 1: return i % 2 === 0;
      case 2: return j % 3 === 0;
      case 3: return (i + j) % 3 === 0;
      case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
      case 5: return ((i * j) % 2 + (i * j) % 3) === 0;
      case 6: return (((i * j) % 2 + (i * j) % 3) % 2) === 0;
      case 7: return (((i * j) % 3 + (i + j) % 2) % 2) === 0;
      default: throw new Error(`Bad maskPattern: ${maskPattern}`);
    }
  },
  getErrorCorrectPolynomial(errorCorrectLength) {
    let a = QrPolynomial([1], 0);
    for (let i = 0; i < errorCorrectLength; i += 1) {
      a = a.multiply(QrPolynomial([1, QrMath.gexp(i)], 0));
    }
    return a;
  },
  getLengthInBits(mode, typeNumber) {
    if (1 <= typeNumber && typeNumber < 10) {
      switch (mode) {
        case 4: return 8; // byte
        default: throw new Error(`mode: ${mode}`);
      }
    } else if (typeNumber < 27) {
      switch (mode) {
        case 4: return 16;
        default: throw new Error(`mode: ${mode}`);
      }
    } else if (typeNumber < 41) {
      switch (mode) {
        case 4: return 16;
        default: throw new Error(`mode: ${mode}`);
      }
    }
    throw new Error(`typeNumber: ${typeNumber}`);
  },
};

const QrRSBlock = {
  // Only version 1..10 table (enough for our use). Each entry: [L, M, Q, H] -> { totalCount, dataCount } blocks.
  // Source: standard QR RS block tables.
  RS_BLOCK_TABLE: [
    // 1
    [ [26, 19], [26, 16], [26, 13], [26, 9] ],
    // 2
    [ [44, 34], [44, 28], [44, 22], [44, 16] ],
    // 3
    [ [70, 55], [70, 44], [70, 34], [70, 26] ],
    // 4
    [ [100, 80], [100, 64], [100, 48], [100, 36] ],
    // 5
    [ [134, 108], [134, 86], [134, 62], [134, 46] ],
    // 6
    [ [172, 136], [172, 108], [172, 76], [172, 60] ],
    // 7
    [ [196, 156], [196, 124], [196, 88], [196, 66] ],
    // 8
    [ [242, 194], [242, 154], [242, 110], [242, 86] ],
    // 9
    [ [292, 232], [292, 182], [292, 132], [292, 100] ],
    // 10
    [ [346, 274], [346, 216], [346, 154], [346, 122] ],
  ],
  getRSBlocks(typeNumber, errorCorrectionLevel) {
    if (typeNumber < 1 || typeNumber > 10) throw new Error('QR version not supported (1-10 only).');
    const eccIndex = (() => {
      // L=1, M=0, Q=3, H=2 in older libs; we map to table ordering [L,M,Q,H]
      switch (errorCorrectionLevel) {
        case 1: return 0; // L
        case 0: return 1; // M
        case 3: return 2; // Q
        case 2: return 3; // H
        default: return 1;
      }
    })();
    const rs = this.RS_BLOCK_TABLE[typeNumber - 1][eccIndex];
    return [{ totalCount: rs[0], dataCount: rs[1] }];
  },
};

function QrBitBuffer() {
  const buffer = [];
  let length = 0;
  return {
    getBuffer() { return buffer; },
    getLengthInBits() { return length; },
    put(num, len) {
      for (let i = 0; i < len; i += 1) {
        this.putBit(((num >>> (len - i - 1)) & 1) === 1);
      }
    },
    putBit(bit) {
      const bufIndex = Math.floor(length / 8);
      if (buffer.length <= bufIndex) buffer.push(0);
      if (bit) buffer[bufIndex] |= (0x80 >>> (length % 8));
      length += 1;
    },
  };
}

function Qr8BitByte(data) {
  const parsed = new TextEncoder().encode(data);
  return {
    getMode() { return 4; }, // byte
    getLength() { return parsed.length; },
    write(buffer) {
      for (let i = 0; i < parsed.length; i += 1) buffer.put(parsed[i], 8);
    },
  };
}

function createQrModel(typeNumber, errorCorrectionLevel) {
  const modules = null;
  let moduleCount = 0;
  let dataCache = null;
  const dataList = [];

  function setupPositionProbePattern(row, col, mods) {
    for (let r = -1; r <= 7; r += 1) {
      if (row + r <= -1 || moduleCount <= row + r) continue;
      for (let c = -1; c <= 7; c += 1) {
        if (col + c <= -1 || moduleCount <= col + c) continue;
        const isDark = (
          (0 <= r && r <= 6 && (c === 0 || c === 6)) ||
          (0 <= c && c <= 6 && (r === 0 || r === 6)) ||
          (2 <= r && r <= 4 && 2 <= c && c <= 4)
        );
        mods[row + r][col + c] = isDark;
      }
    }
  }

  function setupTimingPattern(mods) {
    for (let i = 8; i < moduleCount - 8; i += 1) {
      if (mods[i][6] !== null) continue;
      mods[i][6] = i % 2 === 0;
    }
    for (let i = 8; i < moduleCount - 8; i += 1) {
      if (mods[6][i] !== null) continue;
      mods[6][i] = i % 2 === 0;
    }
  }

  function setupPositionAdjustPattern(mods) {
    const pos = QrUtil.getPatternPosition(typeNumber);
    for (let i = 0; i < pos.length; i += 1) {
      for (let j = 0; j < pos.length; j += 1) {
        const row = pos[i];
        const col = pos[j];
        if (mods[row][col] !== null) continue;
        for (let r = -2; r <= 2; r += 1) {
          for (let c = -2; c <= 2; c += 1) {
            mods[row + r][col + c] = (Math.max(Math.abs(r), Math.abs(c)) !== 1);
          }
        }
      }
    }
  }

  function setupTypeNumber(mods, test) {
    const bits = QrUtil.getBCHTypeNumber(typeNumber);
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && ((bits >> i) & 1) === 1;
      mods[Math.floor(i / 3)][i % 3 + moduleCount - 8 - 3] = mod;
    }
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && ((bits >> i) & 1) === 1;
      mods[i % 3 + moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
    }
  }

  function setupTypeInfo(mods, test, maskPattern) {
    const data = (errorCorrectionLevel << 3) | maskPattern;
    const bits = QrUtil.getBCHTypeInfo(data);
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && ((bits >> i) & 1) === 1;
      if (i < 6) mods[i][8] = mod;
      else if (i < 8) mods[i + 1][8] = mod;
      else mods[moduleCount - 15 + i][8] = mod;
    }
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && ((bits >> i) & 1) === 1;
      if (i < 8) mods[8][moduleCount - i - 1] = mod;
      else if (i < 9) mods[8][15 - i - 1 + 1] = mod;
      else mods[8][15 - i - 1] = mod;
    }
    mods[moduleCount - 8][8] = !test;
  }

  function mapData(mods, data, maskPattern) {
    let inc = -1;
    let row = moduleCount - 1;
    let bitIndex = 7;
    let byteIndex = 0;
    for (let col = moduleCount - 1; col > 0; col -= 2) {
      if (col === 6) col -= 1;
      while (true) {
        for (let c = 0; c < 2; c += 1) {
          if (mods[row][col - c] === null) {
            let dark = false;
            if (byteIndex < data.length) {
              dark = (((data[byteIndex] >>> bitIndex) & 1) === 1);
            }
            const mask = QrUtil.getMask(maskPattern, row, col - c);
            mods[row][col - c] = mask ? !dark : dark;
            bitIndex -= 1;
            if (bitIndex === -1) {
              byteIndex += 1;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || moduleCount <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  }

  function makeImpl(test, maskPattern) {
    moduleCount = typeNumber * 4 + 17;
    const mods = new Array(moduleCount);
    for (let row = 0; row < moduleCount; row += 1) {
      mods[row] = new Array(moduleCount).fill(null);
    }
    setupPositionProbePattern(0, 0, mods);
    setupPositionProbePattern(moduleCount - 7, 0, mods);
    setupPositionProbePattern(0, moduleCount - 7, mods);
    setupPositionAdjustPattern(mods);
    setupTimingPattern(mods);
    setupTypeInfo(mods, test, maskPattern);
    if (typeNumber >= 7) setupTypeNumber(mods, test);
    if (dataCache === null) dataCache = createData(typeNumber, errorCorrectionLevel, dataList);
    mapData(mods, dataCache, maskPattern);
    return mods;
  }

  function createData(typeNum, ecc, dataL) {
    const rsBlocks = QrRSBlock.getRSBlocks(typeNum, ecc);
    const buffer = QrBitBuffer();
    for (let i = 0; i < dataL.length; i += 1) {
      const data = dataL[i];
      buffer.put(data.getMode(), 4);
      buffer.put(data.getLength(), QrUtil.getLengthInBits(data.getMode(), typeNum));
      data.write(buffer);
    }

    // Calculate max data count
    let totalDataCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) totalDataCount += rsBlocks[i].dataCount;

    // Terminator
    if (buffer.getLengthInBits() > totalDataCount * 8) throw new Error('Data too long');
    if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) buffer.put(0, 4);
    while (buffer.getLengthInBits() % 8 !== 0) buffer.putBit(false);

    // Padding
    const padBytes = [0xec, 0x11];
    let padIndex = 0;
    while (buffer.getBuffer().length < totalDataCount) {
      buffer.put(padBytes[padIndex % 2], 8);
      padIndex += 1;
    }

    return createBytes(buffer, rsBlocks);
  }

  function createBytes(buffer, rsBlocks) {
    let offset = 0;
    let maxDcCount = 0;
    let maxEcCount = 0;
    const dcdata = new Array(rsBlocks.length);
    const ecdata = new Array(rsBlocks.length);

    for (let r = 0; r < rsBlocks.length; r += 1) {
      const dcCount = rsBlocks[r].dataCount;
      const ecCount = rsBlocks[r].totalCount - dcCount;
      maxDcCount = Math.max(maxDcCount, dcCount);
      maxEcCount = Math.max(maxEcCount, ecCount);

      dcdata[r] = new Array(dcCount);
      for (let i = 0; i < dcdata[r].length; i += 1) {
        dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
      }
      offset += dcCount;

      const rsPoly = QrUtil.getErrorCorrectPolynomial(ecCount);
      const rawPoly = QrPolynomial(dcdata[r], rsPoly.getLength() - 1);
      const modPoly = rawPoly.mod(rsPoly);

      ecdata[r] = new Array(rsPoly.getLength() - 1);
      for (let i = 0; i < ecdata[r].length; i += 1) {
        const modIndex = i + modPoly.getLength() - ecdata[r].length;
        ecdata[r][i] = (modIndex >= 0) ? modPoly.getAt(modIndex) : 0;
      }
    }

    let totalCodeCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) totalCodeCount += rsBlocks[i].totalCount;

    const data = new Array(totalCodeCount);
    let index = 0;

    for (let i = 0; i < maxDcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < dcdata[r].length) data[index++] = dcdata[r][i];
      }
    }
    for (let i = 0; i < maxEcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < ecdata[r].length) data[index++] = ecdata[r][i];
      }
    }
    return data;
  }

  function getBestMaskPattern() {
    // Lightweight selection: try all 8 and pick lowest penalty (N1 + N2 + N3 + N4)
    let minLostPoint = Infinity;
    let pattern = 0;
    for (let i = 0; i < 8; i += 1) {
      const mods = makeImpl(true, i);
      const lostPoint = getLostPoint(mods);
      if (lostPoint < minLostPoint) {
        minLostPoint = lostPoint;
        pattern = i;
      }
    }
    return pattern;
  }

  function getLostPoint(mods) {
    const mc = moduleCount;
    let lostPoint = 0;

    // Level 1: Adjacent modules in row/column in same color
    for (let row = 0; row < mc; row += 1) {
      for (let col = 0; col < mc; col += 1) {
        const dark = mods[row][col];
        let sameCount = 0;
        for (let r = -1; r <= 1; r += 1) {
          if (row + r < 0 || mc <= row + r) continue;
          for (let c = -1; c <= 1; c += 1) {
            if (col + c < 0 || mc <= col + c) continue;
            if (r === 0 && c === 0) continue;
            if (dark === mods[row + r][col + c]) sameCount += 1;
          }
        }
        if (sameCount > 5) lostPoint += (3 + sameCount - 5);
      }
    }

    // Level 2: 2x2 blocks
    for (let row = 0; row < mc - 1; row += 1) {
      for (let col = 0; col < mc - 1; col += 1) {
        let count = 0;
        if (mods[row][col]) count += 1;
        if (mods[row + 1][col]) count += 1;
        if (mods[row][col + 1]) count += 1;
        if (mods[row + 1][col + 1]) count += 1;
        if (count === 0 || count === 4) lostPoint += 3;
      }
    }

    // Level 3: finder-like patterns
    for (let row = 0; row < mc; row += 1) {
      for (let col = 0; col < mc - 6; col += 1) {
        if (
          mods[row][col] && !mods[row][col + 1] && mods[row][col + 2] && mods[row][col + 3] && mods[row][col + 4] && !mods[row][col + 5] && mods[row][col + 6]
        ) {
          lostPoint += 40;
        }
      }
    }
    for (let col = 0; col < mc; col += 1) {
      for (let row = 0; row < mc - 6; row += 1) {
        if (
          mods[row][col] && !mods[row + 1][col] && mods[row + 2][col] && mods[row + 3][col] && mods[row + 4][col] && !mods[row + 5][col] && mods[row + 6][col]
        ) {
          lostPoint += 40;
        }
      }
    }

    // Level 4: balance of dark/light
    let darkCount = 0;
    for (let row = 0; row < mc; row += 1) for (let col = 0; col < mc; col += 1) if (mods[row][col]) darkCount += 1;
    const ratio = Math.abs((100 * darkCount / (mc * mc)) - 50) / 5;
    lostPoint += ratio * 10;

    return lostPoint;
  }

  const api = {
    addData(data) {
      dataList.push(Qr8BitByte(String(data)));
      dataCache = null;
    },
    make() {
      const bestMask = getBestMaskPattern();
      const mods = makeImpl(false, bestMask);
      api._modules = mods;
    },
    getModuleCount() {
      return moduleCount;
    },
    isDark(row, col) {
      return !!api._modules?.[row]?.[col];
    },
    _modules: modules,
  };
  return api;
}

function guessTypeNumberForBytes(byteLength, ecc) {
  // Conservative version picker using the RS table we included (1..10).
  for (let v = 1; v <= 10; v += 1) {
    const blocks = QrRSBlock.getRSBlocks(v, ecc);
    const dataBytes = blocks.reduce((sum, b) => sum + b.dataCount, 0);
    // Byte mode adds 2 bytes length info at v>=10, but this is fine as a conservative margin.
    if (byteLength + 4 <= dataBytes) return v;
  }
  return 10;
}

export function createQrCode(value, { ecc = 'M' } = {}) {
  const ecl = ECC_MAP[ecc] ?? ECC_MAP.M;
  const bytes = new TextEncoder().encode(String(value));
  const typeNumber = guessTypeNumberForBytes(bytes.length, ecl);
  const qr = createQrModel(typeNumber, ecl);
  qr.addData(String(value));
  qr.make();
  const size = qr.getModuleCount();
  return {
    size,
    isDark: (row, col) => qr.isDark(row, col),
  };
}


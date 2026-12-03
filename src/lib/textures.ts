// Procedural textures (pure pixel generation; no canvas required, so they
// work on web and native via THREE.DataTexture).

/** 3x5 bitmap font for digits. */
const DIGITS: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '001', '001'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
};

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Builds an equirectangular RGBA texture for a raffle ball: solid color with an
 * ivory badge and the ball number on the front (u=0.25) and back (u=0.75).
 */
export function buildBallTexture(
  num: number,
  ballHex: string,
  badgeHex = '#F5EFE6',
  digitHex = '#2B2521',
  width = 256,
  height = 128,
): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  const [br, bg, bb] = hexToRgb(ballHex);
  const [cr, cg, cb] = hexToRgb(badgeHex);
  const [dr, dg, db] = hexToRgb(digitHex);

  // Base color with a subtle latitude shading band.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      data[i] = br;
      data[i + 1] = bg;
      data[i + 2] = bb;
      data[i + 3] = 255;
    }
  }

  const label = String(num);
  const scale = label.length >= 3 ? 3 : 4;
  const digitW = 3 * scale;
  const gap = scale;
  const textW = label.length * digitW + (label.length - 1) * gap;
  const textH = 5 * scale;
  const badgeR = Math.max(textW, textH) / 2 + scale * 2.2;
  const cy = height / 2;

  for (const u of [0.25, 0.75]) {
    const cx = width * u;
    // Badge disc
    for (let y = Math.floor(cy - badgeR); y <= Math.ceil(cy + badgeR); y++) {
      for (let x = Math.floor(cx - badgeR); x <= Math.ceil(cx + badgeR); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > badgeR * badgeR) continue;
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const i = (y * width + x) * 4;
        data[i] = cr;
        data[i + 1] = cg;
        data[i + 2] = cb;
      }
    }
    // Digits (texture row 0 = bottom of the sphere, so flip vertically)
    const left = Math.round(cx - textW / 2);
    const top = Math.round(cy + textH / 2); // highest row index = top of glyph
    label.split('').forEach((ch, ci) => {
      const glyph = DIGITS[ch];
      if (!glyph) return;
      const gx = left + ci * (digitW + gap);
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 3; col++) {
          if (glyph[row][col] !== '1') continue;
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              const x = gx + col * scale + sx;
              const y = top - row * scale - sy - 1;
              if (x < 0 || y < 0 || x >= width || y >= height) continue;
              const i = (y * width + x) * 4;
              data[i] = dr;
              data[i + 1] = dg;
              data[i + 2] = db;
            }
          }
        }
      }
    });
  }
  return data;
}

/**
 * One tile of a perforated metal sheet (hex hole pattern). Returns an RGBA
 * tile whose alpha (and green channel, used by alphaMap) is 0 inside holes.
 */
export function buildPerforationTile(size = 32, holeRatio = 0.3): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  const r = size * holeRatio * 0.5;
  // Two holes per tile -> staggered (hex-like) grid when repeated.
  const centers = [
    [size * 0.25, size * 0.25],
    [size * 0.75, size * 0.75],
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let solid = 255;
      for (const [cx, cy] of centers) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d < r) solid = 0;
      }
      const i = (y * size + x) * 4;
      data[i] = solid;
      data[i + 1] = solid;
      data[i + 2] = solid;
      data[i + 3] = solid;
    }
  }
  return data;
}

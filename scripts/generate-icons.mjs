// Generates ultra-crisp 4x-supersampled PNG app icons for "Darrigo" (iPhone Home Screen & PWA)
// Pure Node.js + zlib (zero external dependencies)
import fs from 'node:fs';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

// Exact geometric SDF for a sleek seamless typographic "D" (flat vertical spine + true semicircle arc — ZERO seam notch!)
function sdHalfStadium(px, py, x0, hh) {
  // Left side x <= x0: flat vertical bar edge; Right side x > x0: perfect semicircle of radius hh!
  const qx = px - x0;
  if (qx <= 0) {
    return Math.max(-qx - 0.16, Math.abs(py) - hh);
  }
  return Math.hypot(qx, py) - hh;
}

function sdLetterD(nx, ny) {
  // Slightly shifted for optical centering inside the compass ring
  const x = nx + 0.08;
  const y = ny;
  const outer = sdRoundedBox(x, y, -0.02, 0, 0.36, 0.48, 0.0); // unused dummy replaced below
  void outer;

  // Seamless outer D: spine width 0.24 on left, flat top/bottom to x=0.0, true radius=0.48 semicircle on right!
  const spineLeft = -0.34;
  const arcX = -0.02;
  const outerR = 0.48;
  const dOuter = x <= arcX
    ? Math.max(spineLeft - x, Math.abs(y) - outerR)
    : Math.hypot(x - arcX, y) - outerR;

  // Round just the two outer-left corners subtly for warm modern craft
  const smoothOuter = x < spineLeft + 0.05 && Math.abs(y) > outerR - 0.05
    ? Math.hypot(x - (spineLeft + 0.05), Math.abs(y) - (outerR - 0.05)) - 0.05
    : dOuter;

  // Seamless inner counter hole: stroke thickness = 0.165 uniform all around!
  const strokeW = 0.165;
  const innerLeft = spineLeft + strokeW;
  const innerR = outerR - strokeW; // 0.315
  const dInner = x <= arcX
    ? Math.max(innerLeft - x, Math.abs(y) - innerR)
    : Math.hypot(x - arcX, y) - innerR;

  const smoothInner = x < innerLeft + 0.035 && Math.abs(y) > innerR - 0.035
    ? Math.hypot(x - (innerLeft + 0.035), Math.abs(y) - (innerR - 0.035)) - 0.035
    : dInner;

  return Math.max(smoothOuter, -smoothInner);
}
void sdHalfStadium;

// Distance to quadratic bezier curve (travel route arc inside the D)
function distToQuadBezier(px, py, ax, ay, bx, by, cx, cy) {
  let minD = 999;
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const qx = u * u * ax + 2 * u * t * bx + t * t * cx;
    const qy = u * u * ay + 2 * u * t * by + t * t * cy;
    const d = Math.hypot(px - qx, py - qy);
    if (d < minD) minD = d;
  }
  return minD;
}

// Map-pin teardrop centered with tip pointing down to (tx, ty)
function sdPin(px, py, cx, cy, r) {
  const head = Math.hypot(px - cx, py - cy) - r;
  // Cone triangle underneath head
  const dy = py - cy;
  const dx = Math.abs(px - cx);
  if (dy > 0 && dy < r * 1.45) {
    const widthAtY = r * 0.92 * (1 - dy / (r * 1.45));
    const cone = dx - widthAtY;
    return Math.min(head, cone);
  }
  return head;
}

function samplePixel(nx, ny) {
  // 1. Rich warm espresso gradient background with subtle top-left glow
  const t = clamp((nx + 1) * 0.25 + (ny + 1) * 0.25);
  const glow = Math.max(0, 1 - Math.hypot(nx + 0.35, ny + 0.35) * 0.9);
  let r = 98 - t * 44 + glow * 16;
  let g = 60 - t * 30 + glow * 10;
  let b = 37 - t * 20 + glow * 5;

  // 2. Subtle warm parchment compass hairline circle behind monogram
  const ringDist = Math.abs(Math.hypot(nx, ny) - 0.78);
  if (ringDist < 0.012) {
    const a = 0.22;
    r = r * (1 - a) + 250 * a;
    g = g * (1 - a) + 243 * a;
    b = b * (1 - a) + 227 * a;
  }

  // Soft corner compass ticks (N, E, S, W)
  const tickN = Math.abs(nx) < 0.012 && ny > -0.84 && ny < -0.72;
  const tickS = Math.abs(nx) < 0.012 && ny > 0.72 && ny < 0.84;
  const tickE = Math.abs(ny) < 0.012 && nx > 0.72 && nx < 0.84;
  const tickW = Math.abs(ny) < 0.012 && nx > -0.84 && nx < -0.72;
  if (tickN || tickS || tickE || tickW) {
    const a = 0.32;
    r = r * (1 - a) + 235 * a;
    g = g * (1 - a) + 210 * a;
    b = b * (1 - a) + 172 * a;
  }

  // 3. Soft drop shadow behind monogram "D"
  const shD = sdLetterD(nx - 0.025, ny - 0.035);
  if (shD < 0.05) {
    const sa = clamp((0.05 - shD) / 0.07) * 0.28;
    r *= 1 - sa;
    g *= 1 - sa;
    b *= 1 - sa;
  }

  // 4. Bold parchment cream "D" monogram (#faf3e3)
  const dD = sdLetterD(nx, ny);
  if (dD <= 0) {
    // Subtle vertical warm ivory gradient on letter
    const lv = clamp((ny + 0.5) * 0.85);
    r = 252 - lv * 10;
    g = 247 - lv * 13;
    b = 234 - lv * 20;
  }

  // 5. Inside the D counter: miniature travel route (sage start dot -> gold arc -> terracotta map pin)
  const startX = -0.13;
  const startY = 0.14;
  const pinX = 0.02;
  const pinY = -0.085;

  // Route curve
  const cDist = distToQuadBezier(nx, ny, startX, startY, -0.11, -0.09, pinX, pinY + 0.075);
  if (cDist < 0.022) {
    r = 216; g = 171; b = 92; // warm antique gold route line
  }

  // Sage start dot
  if (Math.hypot(nx - startX, ny - startY) < 0.056) {
    r = 88; g = 138; b = 98; // fresh sage green
  }
  if (Math.hypot(nx - startX, ny - startY) < 0.023) {
    r = 250; g = 243; b = 227; // cream center dot
  }

  // Terracotta destination pin
  const pinD = sdPin(nx, ny, pinX, pinY, 0.086);
  if (pinD <= 0) {
    r = 202; g = 112; b = 51; // warm terracotta soga
  }
  if (Math.hypot(nx - pinX, ny - pinY) < 0.034) {
    r = 250; g = 243; b = 227; // cream pin hole
  }

  return [Math.round(clamp(r, 0, 255)), Math.round(clamp(g, 0, 255)), Math.round(clamp(b, 0, 255))];
}

function renderIcon(size) {
  const ss = size <= 200 ? 4 : 3; // 4x supersampling for crisp anti-aliased edges!
  const raw = Buffer.alloc(size * (1 + size * 4));

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      let sr = 0, sg = 0, sb = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = x + (sx + 0.5) / ss;
          const py = y + (sy + 0.5) / ss;
          const nx = (px / size) * 2 - 1;
          const ny = (py / size) * 2 - 1;
          const [pr, pg, pb] = samplePixel(nx, ny);
          sr += pr;
          sg += pg;
          sb += pb;
        }
      }
      const n = ss * ss;
      const idx = rowStart + 1 + x * 4;
      raw[idx] = Math.round(sr / n);
      raw[idx + 1] = Math.round(sg / n);
      raw[idx + 2] = Math.round(sb / n);
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync('public/apple-touch-icon.png', renderIcon(180));
fs.writeFileSync('public/icon-192.png', renderIcon(192));
fs.writeFileSync('public/icon-512.png', renderIcon(512));
console.log('DARRIGO_ICONS_CREATED: apple-touch-icon.png (180), icon-192.png (192), icon-512.png (512)');

// Full HD 1080x1920 2D Architectural Editorial Motion Engine
// Inspired by @chiendatinhtrai dark museum diorama craft + fast 1.3s/cut pacing — 100% pure 2D code!

const W = 1080;
const H = 1920;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t, 0, 1)));
const easeInOutCubic = t => {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeOutBack = t => {
  t = clamp(t, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

// Color Palette (Unified Dark Architectural Museum Editorial)
const PAL = {
  bgDeep: '#100a07',
  bgWarm: '#1d130c',
  walnut: '#27180e',
  red: '#c73124',
  redDark: '#851b12',
  redBright: '#e3493b',
  cream: '#f2e7d7',
  ivory: '#faf4ea',
  stone: '#cbbca7',
  brassLight: '#f6d180',
  brass: '#d8a54a',
  brassDark: '#8b6220',
  obsidian: '#1b1817',
  slate: '#2c323b',
  glow: '#ffd284',
  velvet: '#9e1c1c',
};

// =========================================================================
// BRIGHT MULTI-COLOR THEME (?theme=bright) — each cut gets its own vivid palette
// =========================================================================
const THEME_NAME = new URLSearchParams(location.search).get('theme') || 'dark';
const BRIGHT = THEME_NAME === 'bright';

// Official MIXUE brand palette (logo color codes)
const BRAND = {
  red: '#e60012', white: '#ffffff', yellow: '#f9bf2c',
  orange: '#f29600', blue: '#0b308e', brown: '#231815',
};
// Background presets built only from brand colors + tints.
// a = edge, b = center glow, ink = replaces dark prop tones, pop = confetti/accent, text = overlay text, ray = sunburst
const BG = {
  R: { a: '#c4000f', b: '#ff3a40', ink: BRAND.brown, pop: BRAND.yellow, text: '#ffffff', ray: 'rgba(255,255,255,0.10)' },
  B: { a: '#082572', b: '#2f5fd0', ink: '#06184d', pop: BRAND.yellow, text: '#ffffff', ray: 'rgba(255,255,255,0.09)' },
  Y: { a: '#f2a900', b: '#ffe37e', ink: BRAND.brown, pop: BRAND.red, text: BRAND.brown, ray: 'rgba(255,255,255,0.24)' },
  O: { a: '#e57a00', b: '#ffc04f', ink: BRAND.brown, pop: BRAND.white, text: BRAND.brown, ray: 'rgba(255,255,255,0.16)' },
  W: { a: '#ffe6bd', b: '#ffffff', ink: BRAND.brown, pop: BRAND.red, text: BRAND.brown, ray: 'rgba(249,191,44,0.20)' },
};
// Rotation chosen so red props never sit on red and gold/white props always pop with crisp contrast
const SCENE_BG = {
  cone_macro: 'R', counter_45k: 'B', storefront_wide: 'Y', vs_mcdonalds: 'W',
  mixue_plaque: 'B', price_tags: 'Y', splitflap_wide: 'R', splitflap_macro: 'O',
  chute_top: 'B', chute_split_98: 'W', chute_2pct_cross: 'R', factory_elev: 'O',
  stamp_conveyor: 'B', map_network: 'R', gears_wide: 'B', gears_macro: 'R',
  cost_curve: 'Y', storefront_zoom: 'Y', cloche_drop: 'B', cloche_tag_98: 'R',
  cloche_pull: 'B', gallery_mosaic: 'Y',
};
const SCENE_THEMES = {};
for (const [k, v] of Object.entries(SCENE_BG)) SCENE_THEMES[k] = { ...BG[v], key: v, rainbow: k === 'gallery_mosaic' };
SCENE_THEMES.gallery_mosaic.text = '#ffffff';
let CUR_THEME = SCENE_THEMES.cone_macro;
let REMAP_ON = false;

function hexToRgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixRgb(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function rgbaStr(c, a = 1) { return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`; }

const _colorCache = new Map();
function parseColor(s) {
  s = s.trim();
  if (s[0] === '#') return [...hexToRgb(s), 1];
  const m = s.match(/^rgba?\(([^)]+)\)$/);
  if (!m) return null;
  const p = m[1].split(',').map(v => parseFloat(v));
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
}
// Replace dark/brown "museum" tones with the scene's saturated ink; soften black shadows into tinted shadows
function mapColor(s, isShadow = false) {
  if (!REMAP_ON || typeof s !== 'string') return s;
  const key = CUR_THEME.ink + '|' + isShadow + '|' + s;
  const hit = _colorCache.get(key);
  if (hit !== undefined) return hit;
  let out = s;
  const c = parseColor(s);
  if (c) {
    const [r, g, b, a] = c;
    const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const mx = Math.max(r, g, b);
    const isRed = r > 70 && r > 1.8 * g && r > 1.8 * b;
    if (L < 0.2 && mx < 125 && !isRed) {
      const ink = hexToRgb(CUR_THEME.ink);
      const inkLight = mixRgb(ink, [255, 255, 255], 0.22);
      const col = mixRgb(ink, inkLight, clamp(L / 0.2, 0, 1) * 0.85);
      const alpha = a < 1 || isShadow ? a * (isShadow ? 0.5 : 0.62) : 1;
      out = rgbaStr(col, +alpha.toFixed(3));
    } else if (isRed && !isShadow) {
      // Snap museum terracotta/crimson to MIXUE Vivid Red #E60012, preserving shade
      const f = clamp(r / 215, 0.45, 1.12);
      const col = f <= 1 ? [230 * f, 0, 18 * f] : mixRgb([230, 0, 18], [255, 90, 100], (f - 1) / 0.12 * 0.6);
      out = rgbaStr(col, a);
    }
  }
  _colorCache.set(key, out);
  return out;
}

if (BRIGHT) {
  const P = CanvasRenderingContext2D.prototype;
  for (const prop of ['fillStyle', 'strokeStyle', 'shadowColor']) {
    const d = Object.getOwnPropertyDescriptor(P, prop);
    Object.defineProperty(P, prop, {
      configurable: true,
      get() { return d.get.call(this); },
      set(v) { d.set.call(this, mapColor(v, prop === 'shadowColor')); },
    });
  }
  const origStop = CanvasGradient.prototype.addColorStop;
  CanvasGradient.prototype.addColorStop = function (o, c) { return origStop.call(this, o, mapColor(c)); };
}

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng32(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function drawStar(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

// Vivid color-blocked backdrop: radial gradient + rotating sunburst + halftone + drifting geometric confetti
function drawBrightBackdrop(ctx, sceneName, spotX, spotY, globalT) {
  const th = CUR_THEME;
  const wasOn = REMAP_ON;
  REMAP_ON = false;
  const A = hexToRgb(th.a), B = hexToRgb(th.b), INK = hexToRgb(th.ink), POP = hexToRgb(th.pop);

  const bg = ctx.createRadialGradient(spotX, spotY, 60, spotX, spotY, H * 0.85);
  if (th.rainbow) {
    const lg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    lg.addColorStop(0, BRAND.red); lg.addColorStop(0.36, BRAND.orange);
    lg.addColorStop(0.68, BRAND.yellow); lg.addColorStop(1, '#ffe9a8');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    bg.addColorStop(0, 'rgba(255,255,255,0.65)'); bg.addColorStop(0.5, 'rgba(255,255,255,0.18)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    bg.addColorStop(0, th.b); bg.addColorStop(0.55, rgbaStr(mixRgb(A, B, 0.35))); bg.addColorStop(1, th.a);
  }
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // Rotating sunburst rays
  ctx.save();
  ctx.translate(spotX, spotY);
  ctx.rotate(globalT * 0.08);
  ctx.fillStyle = th.ray;
  const rays = 18;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, H * 1.2, a0, a0 + Math.PI / rays);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Halftone dots fading toward the bottom
  ctx.fillStyle = rgbaStr(INK, 0.07);
  for (let y = H * 0.70; y < H; y += 34) {
    const k = (y - H * 0.70) / (H * 0.30);
    for (let x = ((y / 34) % 2) * 17; x < W; x += 34) {
      ctx.beginPath(); ctx.arc(x, y, 2 + k * 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Drifting geometric confetti (seeded per scene)
  const rnd = rng32(hashStr(sceneName));
  for (let i = 0; i < 16; i++) {
    const bx = rnd() * W, by = rnd() * H * 0.92;
    const s = 14 + rnd() * 34;
    const kind = Math.floor(rnd() * 5);
    const sp = 0.4 + rnd() * 0.8;
    const x = bx + Math.sin(globalT * sp + i) * 22;
    const y = by + Math.cos(globalT * sp * 0.8 + i * 1.7) * 18 - (globalT * 14 * sp) % 40;
    const rot = globalT * sp + i;
    const col = i % 3 === 0 ? rgbaStr(POP, 0.85) : i % 3 === 1 ? 'rgba(255,255,255,0.75)' : rgbaStr(INK, 0.22);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
    if (kind === 0) { ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 1) { ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.stroke(); }
    else if (kind === 2) { rrect(ctx, -s / 2, -s / 2, s, s, s * 0.25); ctx.fill(); }
    else if (kind === 3) { drawStar(ctx, 0, 0, s * 0.6, 0); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(-s * 0.7, 0); ctx.quadraticCurveTo(-s * 0.35, -s * 0.5, 0, 0); ctx.quadraticCurveTo(s * 0.35, s * 0.5, s * 0.7, 0); ctx.stroke(); }
    ctx.restore();
  }

  // Soft colored floor glow under the hero prop
  const fl = ctx.createRadialGradient(spotX, spotY + 420, 20, spotX, spotY + 420, 520);
  fl.addColorStop(0, 'rgba(255,255,255,0.35)');
  fl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fl;
  ctx.fillRect(0, 0, W, H);

  REMAP_ON = wasOn;
}

// Snappy sparkle burst at each cut start ("xịn" polish)
function drawSparkBurst(ctx, localT, sceneName) {
  if (!BRIGHT || localT > 0.5) return;
  const th = CUR_THEME;
  const rnd = rng32(hashStr(sceneName) ^ 0x9e37);
  const u = easeOutCubic(localT / 0.5);
  ctx.save();
  ctx.globalAlpha = 1 - u;
  for (let i = 0; i < 14; i++) {
    const ang = rnd() * Math.PI * 2;
    const dist = 260 + rnd() * 260;
    const x = W * 0.5 + Math.cos(ang) * dist * (0.35 + u * 0.65);
    const y = H * 0.48 + Math.sin(ang) * dist * (0.35 + u * 0.65) * 1.2;
    const r = (10 + rnd() * 16) * (1 - u * 0.5);
    ctx.fillStyle = i % 2 ? '#ffffff' : th.pop;
    drawStar(ctx, x, y, r, ang + u * 2);
    ctx.fill();
  }
  ctx.restore();
}

let CUR_SCENE = 'cone_macro';
let CUR_GT = 0;

function overlayInk(alpha = 1) {
  return BRIGHT ? rgbaStr(hexToRgb(CUR_THEME.text), alpha) : (alpha < 1 ? `rgba(232,190,122,${alpha})` : PAL.ivory);
}

// Pre-bake subtle organic film grain tile for tactile print/cinema look
function makeGrainCanvas() {
  const g = document.createElement('canvas');
  g.width = 256;
  g.height = 256;
  const gx = g.getContext('2d');
  const img = gx.createImageData(256, 256);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = (seed & 255);
    img.data[i] = v;
    img.data[i + 1] = v * 0.96;
    img.data[i + 2] = v * 0.90;
    img.data[i + 3] = BRIGHT ? 7 : 16; // ultra-subtle organic cinema grain
  }
  gx.putImageData(img, 0, 0);
  return g;
}

function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makeBrassGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  if (BRIGHT) {
    // MIXUE Golden Yellow #F9BF2C + Orange #F29600 metallic sheen
    const was = REMAP_ON; REMAP_ON = false;
    g.addColorStop(0.0, '#d97a00');
    g.addColorStop(0.28, BRAND.yellow);
    g.addColorStop(0.50, '#fff0b8');
    g.addColorStop(0.74, BRAND.yellow);
    g.addColorStop(1.0, BRAND.orange);
    REMAP_ON = was;
    return g;
  }
  g.addColorStop(0.0, '#8d621c');
  g.addColorStop(0.28, '#e3b45c');
  g.addColorStop(0.50, '#fae09e');
  g.addColorStop(0.74, '#cf9a3e');
  g.addColorStop(1.0, '#785114');
  return g;
}

if (BRIGHT) {
  PAL.red = BRAND.red; PAL.redBright = '#ff2a3a'; PAL.redDark = '#a3000c';
  PAL.brass = BRAND.yellow; PAL.brassLight = '#ffd75e'; PAL.brassDark = BRAND.orange;
  PAL.cream = '#fff8ec'; PAL.ivory = '#ffffff';
}

// =========================================================================
// REUSABLE HIGH-CRAFT 2D ARCHITECTURAL ILLUSTRATION COMPONENTS
// =========================================================================

function drawStudioBackdrop(ctx, spotX = W * 0.5, spotY = H * 0.42, spotR = 820, intensity = 1.0) {
  if (BRIGHT) { drawBrightBackdrop(ctx, CUR_SCENE, spotX, spotY, CUR_GT); return; }
  // Base warm espresso museum gradient
  const bg = ctx.createRadialGradient(spotX, spotY, 40, spotX, spotY, spotR * 1.4);
  bg.addColorStop(0, '#2a1c11');
  bg.addColorStop(0.45, '#170f0a');
  bg.addColorStop(1, '#0c0806');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical museum wall brass pilasters
  ctx.save();
  ctx.strokeStyle = 'rgba(216,165,74,0.09)';
  ctx.lineWidth = 2;
  for (let x = 90; x < W; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  ctx.restore();

  // Warm overhead museum spotlight cone
  const cone = ctx.createRadialGradient(spotX, spotY - 260, 20, spotX, spotY + 60, spotR);
  cone.addColorStop(0, `rgba(255,212,140,${0.18 * intensity})`);
  cone.addColorStop(0.5, `rgba(255,180,90,${0.06 * intensity})`);
  cone.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cone;
  ctx.fillRect(0, 0, W, H);
}

// Architectural Elevation: 3-Story Terracotta Red Mixue Flagship
function drawStorefront(ctx, cx, cy, scale = 1.0, localT = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Glossy pedestal shadow & brass turntable base
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 325, 370, 58, 0, 0, Math.PI * 2);
  ctx.fill();

  const plinthG = ctx.createLinearGradient(-340, 280, 340, 340);
  plinthG.addColorStop(0, '#18110c');
  plinthG.addColorStop(0.5, '#2b1d13');
  plinthG.addColorStop(1, '#120c08');
  ctx.fillStyle = plinthG;
  ctx.beginPath();
  ctx.ellipse(0, 305, 345, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = makeBrassGrad(ctx, -345, 305, 345, 305);
  ctx.lineWidth = 5;
  ctx.stroke();

  // Side flanking dark buildings for street depth
  ctx.fillStyle = '#252931';
  rrect(ctx, -340, -140, 120, 420, 4);
  ctx.fill();
  ctx.fillStyle = '#382518';
  rrect(ctx, 220, -90, 120, 370, 4);
  ctx.fill();
  // Warm side windows
  for (let r = 0; r < 3; r++) {
    ctx.fillStyle = 'rgba(255,214,142,0.55)';
    ctx.fillRect(-315, -90 + r * 95, 70, 44);
    ctx.fillRect(245, -45 + r * 95, 70, 44);
  }

  // Main Cream 2nd/3rd Floor Body
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 35;
  ctx.fillStyle = PAL.cream;
  rrect(ctx, -230, -330, 460, 610, 6);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Upper 2nd floor recessed dark-steel window bays (with warm lit interiors)
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      const wx = col * 135 - 46;
      const wy = -255 + row * 120;
      ctx.fillStyle = '#1b1919';
      rrect(ctx, wx, wy, 92, 92, 4);
      ctx.fill();
      const wg = ctx.createLinearGradient(wx, wy, wx, wy + 92);
      wg.addColorStop(0, '#ffe8b8');
      wg.addColorStop(1, '#f0b660');
      ctx.fillStyle = wg;
      ctx.fillRect(wx + 7, wy + 7, 78, 78);
      // Dark window muntins
      ctx.fillStyle = '#1e1b1b';
      ctx.fillRect(wx + 44, wy + 6, 4, 80);
      ctx.fillRect(wx + 6, wy + 44, 80, 4);
    }
  }

  // Terracotta Red Ground-Floor Colonnade & Fascia
  const redG = ctx.createLinearGradient(-240, 0, 240, 0);
  redG.addColorStop(0, '#9e2319');
  redG.addColorStop(0.25, '#cc3528');
  redG.addColorStop(0.75, '#bf2e22');
  redG.addColorStop(1, '#8c1d14');
  ctx.fillStyle = redG;
  rrect(ctx, -245, -18, 490, 300, 5);
  ctx.fill();

  // Recessed Warm-Oak Slatted Glowing Lobby Interior!
  const lobG = ctx.createRadialGradient(0, 120, 15, 0, 150, 180);
  lobG.addColorStop(0, '#fff2cc');
  lobG.addColorStop(0.55, '#f2b863');
  lobG.addColorStop(1, '#9c5a24');
  ctx.fillStyle = lobG;
  ctx.fillRect(-155, 58, 310, 210);

  // Interior vertical oak slats
  ctx.fillStyle = 'rgba(72,34,12,0.28)';
  for (let sx = -145; sx <= 145; sx += 18) {
    ctx.fillRect(sx, 58, 6, 210);
  }

  // Glowing frosted pendant globe inside lobby
  ctx.save();
  ctx.strokeStyle = '#201815';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.lineTo(0, 102);
  ctx.stroke();
  ctx.shadowColor = '#ffd27a';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(0, 114, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dark-bronze storefront door mullions
  ctx.fillStyle = '#1b1716';
  for (const mx of [-155, -80, 80, 155]) ctx.fillRect(mx - 4, 58, 8, 210);
  ctx.fillRect(-158, 56, 316, 9);

  // 4 Fluted Terracotta Columns with horizontal mortar grooves
  for (const px of [-212, -168, 168, 212]) {
    ctx.fillStyle = px < 0 ? '#c43124' : '#b22a1f';
    rrect(ctx, px - 22, 18, 44, 260, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,8,4,0.28)';
    for (let gy = 70; gy < 260; gy += 52) ctx.fillRect(px - 22, gy, 44, 3);
  }

  // Striped Red-and-Cream Awning
  const awY = 14, awH = 54, stripes = 11, sw = 472 / stripes;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#cf3326' : '#f7eee2';
    ctx.fillRect(-236 + i * sw, awY, sw + 1, awH);
    // Scallop bottom trim
    ctx.beginPath();
    ctx.arc(-236 + (i + 0.5) * sw, awY + awH, sw / 2, 0, Math.PI);
    ctx.fill();
  }
  ctx.restore();

  // Rooftop Fascia + Beveled Brass-Framed MIXUE Sign + Snowman Silhouette
  ctx.fillStyle = PAL.redDark;
  rrect(ctx, -248, -365, 496, 54, 4);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = PAL.red;
  rrect(ctx, -185, -455, 370, 94, 8);
  ctx.fill();
  ctx.strokeStyle = makeBrassGrad(ctx, -185, -455, 185, -361);
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PAL.ivory;
  ctx.font = '800 62px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MIXUE', 0, -406);
  ctx.restore();

  // Cute Snowman Mascot on rooftop right
  ctx.save();
  ctx.translate(155, -375);
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath(); ctx.arc(0, -18, 22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -48, 16, 0, Math.PI * 2); ctx.fill();
  // Golden crown
  ctx.fillStyle = PAL.brassLight;
  ctx.beginPath();
  ctx.moveTo(-10, -62); ctx.lineTo(-12, -74); ctx.lineTo(-4, -67); ctx.lineTo(0, -76);
  ctx.lineTo(4, -67); ctx.lineTo(12, -74); ctx.lineTo(10, -62);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Travertine entry steps
  for (let s = 0; s < 4; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#dfd4c4' : '#cec0ac';
    rrect(ctx, -145 - s * 10, 260 + s * 12, 290 + s * 20, 12, 2);
    ctx.fill();
  }

  // Animated silhouetted miniature guests walking up steps
  const walk = Math.sin(localT * 8) * 3;
  for (const [gx, gy, col, sc] of [[-52, 268, '#36495e', 0.92], [28, 286, '#eae1d3', 1.0], [108, 282, '#8b4d34', 0.94]]) {
    ctx.save();
    ctx.translate(gx, gy + walk * (gx > 0 ? 1 : -1));
    ctx.scale(sc, sc);
    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(-10, -28, 8, 28);
    ctx.fillRect(2, -28, 8, 28);
    ctx.fillStyle = col;
    rrect(ctx, -16, -66, 32, 42, 8);
    ctx.fill();
    ctx.fillStyle = '#eac29e';
    ctx.beginPath(); ctx.arc(0, -78, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1412';
    ctx.beginPath(); ctx.arc(0, -81, 11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// Sculpted 2D Soft-Serve Ice Cream Cone (Cut 1)
function drawIceCreamHero(ctx, cx, cy, scale, localT) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle brass pedestal halo
  const halo = ctx.createRadialGradient(0, -20, 20, 0, -20, 320);
  halo.addColorStop(0, 'rgba(255,212,135,0.28)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, -20, 320, 0, Math.PI * 2); ctx.fill();

  // Waffle cone with diagonal hatch shading
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 40;
  const coneG = ctx.createLinearGradient(-110, 40, 110, 320);
  coneG.addColorStop(0, '#e5ac62');
  coneG.addColorStop(0.55, '#c48138');
  coneG.addColorStop(1, '#7c4b18');
  ctx.fillStyle = coneG;
  ctx.beginPath();
  ctx.moveTo(-115, 35);
  ctx.lineTo(115, 35);
  ctx.lineTo(10, 345);
  ctx.quadraticCurveTo(0, 360, -10, 345);
  ctx.closePath();
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(92,50,14,0.34)';
  ctx.lineWidth = 3;
  for (let i = -300; i <= 300; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 20); ctx.lineTo(i + 260, 380); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 20); ctx.lineTo(i - 260, 380); ctx.stroke();
  }
  ctx.restore();

  // Red Mixue paper cone wrapper collar
  ctx.fillStyle = PAL.red;
  ctx.beginPath();
  ctx.moveTo(-98, 95); ctx.lineTo(98, 95); ctx.lineTo(54, 232); ctx.lineTo(-54, 232);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.ivory;
  ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MIXUE', 0, 174);

  // Layered creamy soft-serve swirls with warm ambient gradient
  const tiers = [
    { y: 12, rx: 132, ry: 48 },
    { y: -56, rx: 108, ry: 42 },
    { y: -116, rx: 80, ry: 35 },
    { y: -168, rx: 52, ry: 28 },
  ];
  for (const tr of tiers) {
    ctx.save();
    ctx.shadowColor = 'rgba(20,10,4,0.38)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 10;
    const sg = ctx.createLinearGradient(-tr.rx, tr.y - tr.ry, tr.rx, tr.y + tr.ry);
    sg.addColorStop(0, '#fffdf9');
    sg.addColorStop(0.6, '#f4e6d2');
    sg.addColorStop(1, '#d3bc9c');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, tr.y, tr.rx, tr.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Swirl tip curl
  ctx.fillStyle = '#fffcf5';
  ctx.beginPath();
  ctx.moveTo(-30, -182);
  ctx.quadraticCurveTo(-8, -255, 22, -238);
  ctx.quadraticCurveTo(18, -200, 30, -182);
  ctx.closePath();
  ctx.fill();

  // Snappy Brass Price Tag popping in beside the cone: "10.000Đ"
  const pop = easeOutBack(clamp((localT - 0.10) / 0.35, 0, 1));
  if (pop > 0.01) {
    ctx.save();
    ctx.translate(185, -135);
    ctx.scale(pop, pop);
    ctx.rotate(-0.08);
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = makeBrassGrad(ctx, -110, -45, 110, 45);
    rrect(ctx, -118, -46, 236, 92, 12);
    ctx.fill();
    ctx.strokeStyle = '#5e3d0e';
    ctx.lineWidth = 4;
    rrect(ctx, -108, -36, 216, 72, 7);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#221304';
    ctx.font = '800 44px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10.000Đ', 0, 2);
    ctx.restore();
  }

  ctx.restore();
}

// Chrome & Brass Mechanical Tally Counter (Cut 2 — Homage to M Village shot_012!)
function drawTallyCounter(ctx, cx, cy, scale, localT, dur) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const p = easeOutCubic(clamp(localT / (dur * 0.85), 0, 1));
  const val = Math.round(lerp(36200, 45000, p));
  const str = String(val).padStart(5, '0');
  const press = Math.abs(Math.sin(localT * 18)) * (1 - p) * 18;

  // Reflection shadow on glossy dark table
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath(); ctx.ellipse(0, 310, 220, 32, 0, 0, Math.PI * 2); ctx.fill();

  // Top knurled chrome plunger button
  ctx.save();
  ctx.translate(0, press);
  const stemG = ctx.createLinearGradient(-22, 0, 22, 0);
  stemG.addColorStop(0, '#6e7680'); stemG.addColorStop(0.5, '#eef3f8'); stemG.addColorStop(1, '#586069');
  ctx.fillStyle = stemG;
  ctx.fillRect(-20, -355, 40, 95);
  ctx.fillStyle = stemG;
  rrect(ctx, -64, -395, 128, 52, 10);
  ctx.fill();
  // Knurling lines
  ctx.strokeStyle = 'rgba(30,36,44,0.45)';
  ctx.lineWidth = 3;
  for (let kx = -52; kx <= 52; kx += 10) {
    ctx.beginPath(); ctx.moveTo(kx, -390); ctx.lineTo(kx, -348); ctx.stroke();
  }
  ctx.restore();

  // Metallic rounded body silhouette
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 45;
  const bodyG = ctx.createLinearGradient(-230, -260, 230, 260);
  bodyG.addColorStop(0, '#eef3f8');
  bodyG.addColorStop(0.32, '#c8d1db');
  bodyG.addColorStop(0.68, '#8d98a5');
  bodyG.addColorStop(1, '#4f5864');
  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.arc(0, -65, 225, Math.PI * 0.88, Math.PI * 2.12);
  ctx.lineTo(168, 255);
  ctx.quadraticCurveTo(168, 298, 120, 298);
  ctx.lineTo(-120, 298);
  ctx.quadraticCurveTo(-168, 298, -168, 255);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3b424c';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  // Brushed Brass Bezel around Digit Window + 2 Brass Screws
  ctx.fillStyle = makeBrassGrad(ctx, -195, -135, 195, 10);
  rrect(ctx, -195, -135, 390, 148, 24);
  ctx.fill();
  ctx.strokeStyle = '#5c3d0e';
  ctx.lineWidth = 4;
  ctx.stroke();

  for (const sx of [-170, 170]) {
    ctx.fillStyle = '#c8953a';
    ctx.beginPath(); ctx.arc(sx, -61, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2407'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx - 7, -65); ctx.lineTo(sx + 7, -57); ctx.stroke();
  }

  // Dark Recessed Digit Drums
  ctx.fillStyle = '#151920';
  rrect(ctx, -144, -112, 288, 102, 10);
  ctx.fill();

  const dw = 276 / 5;
  for (let i = 0; i < 5; i++) {
    const dx = -138 + i * dw;
    const dg = ctx.createLinearGradient(0, -108, 0, -14);
    dg.addColorStop(0, '#1e2733');
    dg.addColorStop(0.5, '#3b4b60');
    dg.addColorStop(1, '#19212b');
    ctx.fillStyle = dg;
    ctx.fillRect(dx + 3, -108, dw - 6, 94);
    ctx.fillStyle = '#f8f5ef';
    ctx.font = '800 54px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str[i], dx + dw / 2, -59);
  }

  // Subtle engraved label on lower metal plate
  ctx.fillStyle = '#252d38';
  ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CỬA HÀNG', 0, 145);

  ctx.restore();
}

// Mechanical Solari Split-Flap Airport Board (Cuts 7 & 8)
function drawSplitFlapBoard(ctx, cx, cy, scale, localT, settled = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Twin bronze floor stanchions
  ctx.fillStyle = '#1b1613';
  ctx.fillRect(-390, 150, 26, 460);
  ctx.fillRect(364, 150, 26, 460);
  ctx.fillStyle = PAL.brass;
  ctx.fillRect(-396, 595, 38, 14);
  ctx.fillRect(358, 595, 38, 14);

  // Outer obsidian casing + brushed brass top/bottom bars
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 50;
  ctx.fillStyle = '#141110';
  rrect(ctx, -460, -185, 920, 355, 14);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = makeBrassGrad(ctx, -470, -198, 470, -178);
  rrect(ctx, -472, -198, 944, 20, 5);
  ctx.fill();
  rrect(ctx, -472, 162, 944, 20, 5);
  ctx.fill();

  const row1 = 'KEM 10.000 Đ';
  const row2 = 'LÃI 10.000TỶ';
  const alpha = '0123456789KMLÃIĐỶT.';
  const cols = 12;
  const cw = 66, ch = 126, gx = 8;
  const startX = -((cols * cw + (cols - 1) * gx) / 2);

  [row1, row2].forEach((txt, r) => {
    const ry = r === 0 ? -145 : 10;
    const colTxt = r === 0 ? '#faf6ee' : '#f4c259';
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (cw + gx);
      const lockAt = 0.14 + r * 0.22 + c * 0.036;
      let chShow = txt[c];
      let flipPhase = 0;
      if (!settled && localT < lockAt) {
        const idx = Math.floor(localT * 20 + c * 3 + r * 7);
        chShow = alpha[idx % alpha.length];
        flipPhase = (localT * 20 + c * 0.25) % 1;
      }

      // Card pocket
      ctx.fillStyle = '#090808';
      rrect(ctx, x - 2, ry - 2, cw + 4, ch + 4, 5);
      ctx.fill();

      // Upper flap half
      const gTop = ctx.createLinearGradient(0, ry, 0, ry + ch / 2);
      gTop.addColorStop(0, '#2e2926');
      gTop.addColorStop(1, '#1d1917');
      ctx.fillStyle = gTop;
      rrect(ctx, x, ry, cw, ch / 2 - 1, 4);
      ctx.fill();

      // Lower flap half
      ctx.fillStyle = '#171413';
      rrect(ctx, x, ry + ch / 2 + 1, cw, ch / 2 - 1, 4);
      ctx.fill();

      // Character
      ctx.save();
      ctx.fillStyle = colTxt;
      ctx.font = '800 54px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (flipPhase > 0.01) {
        const sy = Math.max(0.22, Math.abs(Math.cos(flipPhase * Math.PI)));
        ctx.translate(x + cw / 2, ry + ch / 2);
        ctx.scale(1, sy);
        ctx.fillText(chShow, 0, 2);
      } else {
        ctx.fillText(chShow, x + cw / 2, ry + ch / 2 + 2);
      }
      ctx.restore();

      // Sleek physical mechanical split gap + brass side hinge pins
      ctx.fillStyle = 'rgba(7,6,6,0.92)';
      ctx.fillRect(x, ry + ch / 2 - 1.2, cw, 2.4);
      ctx.fillStyle = PAL.brass;
      ctx.fillRect(x - 1, ry + ch / 2 - 4, 3.5, 8);
      ctx.fillRect(x + cw - 2.5, ry + ch / 2 - 4, 3.5, 8);
    }
  });

  ctx.restore();
}

// Precision Vector Machined Brass Gear with Curved Vietnamese Rim Lettering (Cuts 15 & 16)
function drawBrassGear(ctx, cx, cy, outerR, teeth, angle, textTop, textBot, centerChar) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const rootR = outerR * 0.88;
  const innerRimR = outerR * 0.62;
  const hubR = outerR * 0.30;

  // Outer toothed gear silhouette
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 38;
  ctx.beginPath();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const pts = [
      [a0, rootR],
      [a0 + step * 0.16, rootR],
      [a0 + step * 0.30, outerR],
      [a0 + step * 0.60, outerR],
      [a0 + step * 0.74, rootR],
    ];
    for (let k = 0; k < pts.length; k++) {
      const px = Math.cos(pts[k][0]) * pts[k][1];
      const py = Math.sin(pts[k][0]) * pts[k][1];
      if (i === 0 && k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();

  const rg = ctx.createRadialGradient(-outerR * 0.25, -outerR * 0.25, outerR * 0.1, 0, 0, outerR);
  rg.addColorStop(0, '#fae09b');
  rg.addColorStop(0.52, '#d4a042');
  rg.addColorStop(0.88, '#9b6d20');
  rg.addColorStop(1, '#5f3f0d');
  ctx.fillStyle = rg;
  ctx.fill();
  ctx.strokeStyle = '#533509';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Dark recessed wheel cutout + 5 machined spokes
  ctx.fillStyle = '#150e09';
  ctx.beginPath();
  ctx.arc(0, 0, innerRimR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4712';
  ctx.lineWidth = 6;
  ctx.stroke();

  for (let s = 0; s < 5; s++) {
    ctx.save();
    ctx.rotate((s / 5) * Math.PI * 2);
    ctx.fillStyle = makeBrassGrad(ctx, 0, -22, 0, 22);
    rrect(ctx, hubR - 10, -18, innerRimR - hubR + 20, 36, 6);
    ctx.fill();
    ctx.restore();
  }

  // Central bolted hub
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.arc(0, 0, hubR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5c3c0c'; ctx.lineWidth = 5; ctx.stroke();

  ctx.fillStyle = '#140f0c';
  ctx.beginPath(); ctx.arc(0, 0, hubR * 0.44, 0, Math.PI * 2); ctx.fill();

  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    ctx.fillStyle = '#241d18';
    ctx.beginPath();
    ctx.arc(Math.cos(ba) * hubR * 0.72, Math.sin(ba) * hubR * 0.72, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5d282';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Crisp Curved Engraved Vietnamese Rim Lettering!
  const drawArcTxt = (str, r, centerAngle, stepA, isBottom = false) => {
    ctx.save();
    ctx.fillStyle = '#2b1804';
    ctx.font = `800 ${Math.round(outerR * 0.14)}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tot = (str.length - 1) * stepA;
    for (let i = 0; i < str.length; i++) {
      const a = isBottom
        ? centerAngle + tot / 2 - i * stepA
        : centerAngle - tot / 2 + i * stepA;
      ctx.save();
      ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
      ctx.rotate(isBottom ? a - Math.PI / 2 : a + Math.PI / 2);
      ctx.fillText(str[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };
  if (textTop) drawArcTxt(textTop, outerR * 0.75, -Math.PI / 2, 0.148, false);
  if (textBot) drawArcTxt(textBot, outerR * 0.75, Math.PI / 2, 0.148, true);
  if (centerChar) {
    ctx.save();
    ctx.rotate(-angle);
    ctx.fillStyle = '#f5d282';
    ctx.font = `800 ${Math.round(hubR * 0.75)}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(centerChar, 0, 3);
    ctx.restore();
  }

  ctx.restore();
}

// Crystal Glass Display Cloche + Plush Crimson Velvet Pillow (Cuts 19, 20, 21)
function drawGlassCloche(ctx, cx, cy, scale, dropP, swingAngle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Glossy walnut table reflection pool beneath base
  const refl = ctx.createRadialGradient(0, 345, 20, 0, 345, 340);
  refl.addColorStop(0, 'rgba(255,205,120,0.28)');
  refl.addColorStop(0.55, 'rgba(180,110,45,0.08)');
  refl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = refl;
  ctx.beginPath(); ctx.ellipse(0, 355, 340, 88, 0, 0, Math.PI * 2); ctx.fill();

  // Stepped ebony & brushed-gold base
  ctx.fillStyle = '#141110';
  ctx.beginPath(); ctx.ellipse(0, 275, 285, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = makeBrassGrad(ctx, -285, 275, 285, 275);
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = '#1f1916';
  ctx.beginPath(); ctx.ellipse(0, 255, 252, 46, 0, 0, Math.PI * 2); ctx.fill();

  // Plush crimson velvet cushion
  const velG = ctx.createRadialGradient(0, 195, 18, 0, 220, 190);
  velG.addColorStop(0, '#e3554d');
  velG.addColorStop(0.55, '#a81e1c');
  velG.addColorStop(1, '#5c0c0b');
  ctx.fillStyle = velG;
  rrect(ctx, -165, 192, 330, 62, 26);
  ctx.fill();
  // Corner tassels
  for (const tx of [-172, 172]) {
    ctx.fillStyle = PAL.brass;
    ctx.beginPath(); ctx.arc(tx, 244, 14, 0, Math.PI * 2); ctx.fill();
  }

  // Brushed-brass museum mounting pins aligned squarely under M legs & MIXUE plaque
  for (const [rx, topY] of [[-78, 22], [30, 22], [109, 26]]) {
    ctx.fillStyle = makeBrassGrad(ctx, rx - 4.5, 0, rx + 4.5, 0);
    ctx.fillRect(rx - 4.5, topY, 9, 202 - topY);
  }

  // Sculpted Ivory 'M' + Crimson Vertical 'MIXUE' Plaque inside cloche
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = PAL.ivory;
  ctx.font = '800 185px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', -24, -42);

  ctx.fillStyle = PAL.red;
  rrect(ctx, 82, -122, 54, 152, 6);
  ctx.fill();
  ctx.save();
  ctx.translate(109, -46);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = PAL.ivory;
  ctx.font = '800 26px "Be Vietnam Pro", sans-serif';
  ctx.fillText('MIXUE', 0, 1);
  ctx.restore();
  ctx.restore();

  // Descending Crystal Glass Bell Dome + Draped Red Silk Cord + Hanging 98% Brass Tag!
  ctx.save();
  ctx.translate(0, lerp(-540, 0, easeOutCubic(dropP)));

  // Glass body fill (subtle luminous rim)
  ctx.beginPath();
  ctx.moveTo(-235, 245);
  ctx.lineTo(-235, -80);
  ctx.arc(0, -80, 235, Math.PI, 0, false);
  ctx.lineTo(235, 245);
  ctx.ellipse(0, 245, 235, 36, 0, 0, Math.PI);
  ctx.closePath();

  const glG = ctx.createLinearGradient(-235, -315, 235, 245);
  glG.addColorStop(0, 'rgba(255,248,236,0.14)');
  glG.addColorStop(0.22, 'rgba(255,255,255,0.03)');
  glG.addColorStop(0.78, 'rgba(255,244,225,0.03)');
  glG.addColorStop(1, 'rgba(255,220,165,0.16)');
  ctx.fillStyle = glG;
  ctx.fill();
  ctx.strokeStyle = BRIGHT ? 'rgba(255,255,255,0.78)' : 'rgba(255,235,200,0.45)';
  ctx.lineWidth = BRIGHT ? 5 : 4;
  ctx.stroke();

  // Signature curved studio softbox specular highlight strips (left & right!)
  ctx.strokeStyle = 'rgba(255,252,245,0.82)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -76, 198, Math.PI * 1.06, Math.PI * 1.24);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.52)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, -76, 198, -Math.PI * 0.20, -Math.PI * 0.04);
  ctx.stroke();

  // Ebony finial top knob + brass collar
  ctx.fillStyle = PAL.brass;
  rrect(ctx, -18, -332, 36, 18, 4);
  ctx.fill();
  const knG = ctx.createRadialGradient(-8, -360, 4, 0, -352, 26);
  knG.addColorStop(0, '#5a5049');
  knG.addColorStop(1, '#120e0c');
  ctx.fillStyle = knG;
  ctx.beginPath(); ctx.arc(0, -352, 24, 0, Math.PI * 2); ctx.fill();

  // Red silk cord curving gracefully over glass dome to hanging brass 98% tag
  ctx.strokeStyle = PAL.redBright;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, -330);
  ctx.bezierCurveTo(185, -310, 265, -155, 256, 30);
  ctx.stroke();

  // Swinging Brushed Brass Price Tag
  ctx.save();
  ctx.translate(256, 30);
  ctx.rotate(swingAngle);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = makeBrassGrad(ctx, -82, 0, 82, 108);
  rrect(ctx, -82, 0, 164, 106, 10);
  ctx.fill();
  ctx.strokeStyle = '#5c3c0e';
  ctx.lineWidth = 4;
  rrect(ctx, -74, 8, 148, 90, 6);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#221304';
  ctx.font = '800 46px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('98%', 0, 48);
  ctx.font = '700 17px "Be Vietnam Pro", sans-serif';
  ctx.fillText('NGUYÊN LIỆU', 0, 82);
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

// =========================================================================
// SCENE DISPATCHER (All 22 Fast Cuts!)
// =========================================================================
function renderSceneContent(ctx, sceneName, localT, dur, globalT) {
  CUR_SCENE = sceneName;
  CUR_GT = globalT;
  CUR_THEME = SCENE_THEMES[sceneName] || SCENE_THEMES.cone_macro;
  REMAP_ON = BRIGHT;
  try {
    renderSceneContentInner(ctx, sceneName, localT, dur, globalT);
  } finally {
    REMAP_ON = false;
  }
  drawSparkBurst(ctx, localT, sceneName);
}

function renderSceneContentInner(ctx, sceneName, localT, dur, globalT) {
  const p = clamp(localT / Math.max(0.05, dur), 0, 1);
  const drift = lerp(1.0, 1.055, easeInOutCubic(p));

  switch (sceneName) {
    case 'cone_macro': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 760, 1.1);
      drawIceCreamHero(ctx, W * 0.5, H * 0.50, 1.28 * drift, localT);
      break;
    }
    case 'counter_45k': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.46, 780, 1.0);
      drawTallyCounter(ctx, W * 0.5, H * 0.51, 1.38 * lerp(0.95, 1.06, easeOutCubic(p)), localT, dur);
      break;
    }
    case 'storefront_wide': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.05);
      drawStorefront(ctx, W * 0.5, H * 0.55, 1.24 * drift, globalT);
      // Minimal floating hook counter top-left (matching M Village shot_001-003!)
      ctx.save();
      ctx.globalAlpha = easeOutCubic(clamp(localT / 0.22, 0, 1));
      ctx.fillStyle = overlayInk(0.85);
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.fillText('CỬA HÀNG TOÀN CẦU', 70, 182);
      ctx.fillStyle = overlayInk();
      ctx.font = '800 84px "Be Vietnam Pro", sans-serif';
      ctx.fillText('45.000+', 70, 268);
      ctx.restore();
      break;
    }
    case 'vs_mcdonalds': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.50, 820, 1.0);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.52);
      ctx.scale(drift, drift);
      // Baseline brass rule
      ctx.fillStyle = makeBrassGrad(ctx, -380, 260, 380, 260);
      ctx.fillRect(-380, 260, 760, 6);

      const hMc = 440 * easeOutCubic(clamp(localT / 0.35, 0, 1));
      const hMx = 520 * easeOutCubic(clamp((localT - 0.12) / 0.42, 0, 1));

      // McDonald's Slate Tower
      ctx.fillStyle = BRIGHT ? '#2c3d59' : '#343b46';
      rrect(ctx, -280, 260 - hMc, 210, hMc, 10);
      ctx.fill();
      ctx.fillStyle = BRIGHT ? BRAND.brown : '#a8b0bc';
      ctx.font = '700 30px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("McDonald's", -175, 315);
      ctx.fillStyle = BRIGHT ? BRAND.brown : '#dce2ea';
      ctx.font = '800 44px "Be Vietnam Pro", sans-serif';
      ctx.fillText('41.800', -175, 232 - hMc);

      // Mixue Terracotta & Gold Tower overtaking!
      const mxG = ctx.createLinearGradient(70, 260 - hMx, 280, 260);
      mxG.addColorStop(0, '#e34436');
      mxG.addColorStop(1, '#9c1e14');
      ctx.fillStyle = mxG;
      rrect(ctx, 70, 260 - hMx, 210, hMx, 10);
      ctx.fill();
      ctx.strokeStyle = PAL.brassLight;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = BRIGHT ? BRAND.red : PAL.brassLight;
      ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
      ctx.fillText('MIXUE', 175, 315);
      ctx.fillStyle = BRIGHT ? BRAND.red : '#fff9ee';
      ctx.font = '800 52px "Be Vietnam Pro", sans-serif';
      ctx.fillText('45.000+', 175, 224 - hMx);
      ctx.restore();
      break;
    }
    case 'mixue_plaque': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 840, 1.15);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(drift, drift);

      // Brass museum turntable
      ctx.fillStyle = '#18120e';
      ctx.beginPath(); ctx.ellipse(0, 250, 380, 68, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = makeBrassGrad(ctx, -380, 250, 380, 250);
      ctx.lineWidth = 7; ctx.stroke();

      // Twin brass mounting columns
      for (const px of [-230, 230]) {
        ctx.fillStyle = makeBrassGrad(ctx, px - 14, 0, px + 14, 0);
        ctx.fillRect(px - 14, 85, 28, 155);
      }

      // Monumental crimson-and-gold MIXUE Plaque
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 45;
      const pg = ctx.createLinearGradient(-340, -210, 340, 130);
      pg.addColorStop(0, '#d13426');
      pg.addColorStop(1, '#8c1910');
      ctx.fillStyle = pg;
      rrect(ctx, -340, -210, 680, 340, 16);
      ctx.fill();
      ctx.strokeStyle = makeBrassGrad(ctx, -340, -210, 340, 130);
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Animated metallic light sheen sweeping across plaque
      const sheenX = lerp(-460, 460, p);
      ctx.save();
      rrect(ctx, -335, -205, 670, 330, 12);
      ctx.clip();
      const shG = ctx.createLinearGradient(sheenX - 90, -210, sheenX + 90, 130);
      shG.addColorStop(0, 'rgba(255,255,255,0)');
      shG.addColorStop(0.5, 'rgba(255,244,215,0.22)');
      shG.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shG;
      ctx.fillRect(-340, -210, 680, 340);
      ctx.restore();

      ctx.fillStyle = PAL.ivory;
      ctx.font = '800 132px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MIXUE', 0, -56);
      ctx.fillStyle = PAL.brassLight;
      ctx.font = '700 32px "Be Vietnam Pro", sans-serif';
      ctx.fillText('SINCE 1997 · ICE CREAM & TEA', 0, 56);
      ctx.restore();
      break;
    }
    case 'price_tags': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 820, 1.0);
      const drawHangTag = (tx, ty, title, price, col, delay) => {
        const k = easeOutBack(clamp((localT - delay) / 0.42, 0, 1));
        const sw = Math.sin((localT - delay) * 7) * Math.exp(-Math.max(0, localT - delay) * 3.5) * 0.08;
        ctx.save();
        ctx.translate(tx, ty - 260);
        ctx.rotate(sw);
        ctx.scale(k, k);
        // Brass hanging cord
        ctx.strokeStyle = PAL.brass;
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -180); ctx.lineTo(0, 65); ctx.stroke();
        // Tag body
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 32;
        ctx.fillStyle = col;
        rrect(ctx, -175, 50, 350, 390, 22);
        ctx.fill();
        ctx.strokeStyle = PAL.brassLight;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Eyelet hole
        ctx.fillStyle = '#120c08';
        ctx.beginPath(); ctx.arc(0, 92, 16, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PAL.brassLight; ctx.lineWidth = 4; ctx.stroke();

        ctx.fillStyle = 'rgba(255,244,225,0.82)';
        ctx.font = '700 36px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, 0, 200);
        ctx.fillStyle = PAL.brassLight;
        ctx.font = '800 64px "Be Vietnam Pro", sans-serif';
        ctx.fillText(price, 0, 305);
        ctx.restore();
      };
      drawHangTag(W * 0.31, H * 0.50, 'KEM ỐC QUẾ', '10.000Đ', '#b92b20', 0.02);
      drawHangTag(W * 0.69, H * 0.54, 'TRÀ SỮA', '25.000Đ', '#241c17', 0.25);
      break;
    }
    case 'splitflap_wide': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.46, 860, 1.0);
      drawSplitFlapBoard(ctx, W * 0.5, H * 0.50, 1.02 * lerp(0.96, 1.04, p), localT, false);
      break;
    }
    case 'splitflap_macro': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.15);
      // Crash-zoom straight onto the golden bottom row "LÃI 10.000TỶ"
      drawSplitFlapBoard(ctx, W * 0.42, H * 0.44, lerp(1.52, 1.66, easeOutCubic(p)), 5.0, true);
      break;
    }
    case 'chute_top': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.46, 820, 1.05);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.48);
      ctx.scale(drift, drift);
      // Upper red kiosk roof & glowing window
      ctx.fillStyle = PAL.red;
      rrect(ctx, -180, -340, 360, 210, 10);
      ctx.fill();
      ctx.fillStyle = '#ffe3a8';
      rrect(ctx, -110, -255, 220, 110, 6);
      ctx.fill();
      // Tilted brass coin chute
      ctx.fillStyle = makeBrassGrad(ctx, -140, -110, 140, 300);
      ctx.beginPath();
      ctx.moveTo(-110, -130); ctx.lineTo(110, -130); ctx.lineTo(190, 310); ctx.lineTo(-190, 310);
      ctx.closePath(); ctx.fill();
      // Streaming gleaming gold coins tumbling down
      for (let i = 0; i < 18; i++) {
        const cp = (localT * 1.4 + i / 18) % 1;
        const cx2 = lerp(-30, 80, cp) + Math.sin(i * 4.2) * 55;
        const cy2 = lerp(-110, 290, cp * cp);
        ctx.fillStyle = makeBrassGrad(ctx, cx2 - 28, cy2 - 28, cx2 + 28, cy2 + 28);
        ctx.beginPath();
        ctx.ellipse(cx2, cy2, 32, 22, cp * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6c4711'; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'chute_split_98': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.52, 880, 1.08);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.52);
      ctx.scale(lerp(0.98, 1.04, p), lerp(0.98, 1.04, p));

      // Outer bronze machine housing
      ctx.fillStyle = '#1b140f';
      rrect(ctx, -460, -370, 920, 710, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(216,165,74,0.34)'; ctx.lineWidth = 4; ctx.stroke();

      // Top Intake Hopper & Brass Y-Splitter Channels
      ctx.fillStyle = '#120d09';
      rrect(ctx, -420, -335, 840, 270, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(216,165,74,0.20)'; ctx.lineWidth = 2; ctx.stroke();

      // Thin left drip pipe (2%)
      ctx.strokeStyle = '#685e54';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-25, -245);
      ctx.quadraticCurveTo(-180, -210, -235, -55);
      ctx.stroke();

      // Wide gleaming brass right waterfall chute (98%!)
      const chuteG = ctx.createLinearGradient(-10, -260, 260, -50);
      chuteG.addColorStop(0, '#fae09b');
      chuteG.addColorStop(0.5, '#d8a54a');
      chuteG.addColorStop(1, '#8c5c19');
      ctx.fillStyle = chuteG;
      ctx.beginPath();
      ctx.moveTo(-18, -280);
      ctx.lineTo(82, -280);
      ctx.lineTo(295, -48);
      ctx.lineTo(125, -48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5c3b0a'; ctx.lineWidth = 4; ctx.stroke();

      // Top golden intake funnel cap
      ctx.fillStyle = makeBrassGrad(ctx, -95, -350, 95, -265);
      ctx.beginPath();
      ctx.moveTo(-98, -352); ctx.lineTo(98, -352); ctx.lineTo(66, -274); ctx.lineTo(-66, -274);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5c3b0a'; ctx.lineWidth = 4; ctx.stroke();

      // Mechanical brass diverter baffle + pivot bolt
      ctx.fillStyle = '#241c17';
      ctx.beginPath(); ctx.arc(0, -252, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PAL.brassLight; ctx.lineWidth = 4; ctx.stroke();

      // Animated coins streaming down the 98% right chute (and 1 tiny coin on left!)
      for (let i = 0; i < 12; i++) {
        const cp = (localT * 1.9 + i / 12) % 1;
        const cx2 = lerp(26, 208, cp) + Math.sin(i * 4.7) * 28;
        const cy2 = lerp(-260, -56, cp);
        ctx.fillStyle = makeBrassGrad(ctx, cx2 - 20, cy2 - 12, cx2 + 20, cy2 + 12);
        ctx.beginPath(); ctx.ellipse(cx2, cy2, 22, 13, cp * 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#68440e'; ctx.lineWidth = 2; ctx.stroke();
      }
      const lp = (localT * 0.7) % 1;
      const lx1 = lerp(-40, -235, lp);
      const ly1 = lerp(-235, -62, lp * lp);
      ctx.fillStyle = PAL.brass;
      ctx.beginPath(); ctx.ellipse(lx1, ly1, 14, 9, 0, 0, Math.PI * 2); ctx.fill();

      // Left Tray: BAN KEM 2% (just 3 lonely coins)
      ctx.fillStyle = '#15100c';
      rrect(ctx, -420, -40, 370, 345, 12);
      ctx.fill();
      ctx.strokeStyle = '#5a524a'; ctx.lineWidth = 4; ctx.stroke();
      for (const [lx, ly] of [[-290, 120], [-230, 134], [-185, 118]]) {
        ctx.fillStyle = PAL.brass;
        ctx.beginPath(); ctx.ellipse(lx, ly, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5e3d0e'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.fillStyle = '#a49b90';
      ctx.font = '700 32px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BÁN KEM', -235, 212);
      ctx.fillStyle = '#d4cbc0';
      ctx.font = '800 58px "Be Vietnam Pro", sans-serif';
      ctx.fillText('2%', -235, 275);

      // Right Tray: NGUYEN LIEU 98% (massive overflowing pyramid of gleaming gold coins!)
      ctx.fillStyle = '#19120b';
      rrect(ctx, -10, -40, 430, 345, 12);
      ctx.fill();
      ctx.strokeStyle = PAL.brassLight; ctx.lineWidth = 5; ctx.stroke();

      const showN = Math.round(lerp(36, 92, easeOutCubic(p)));
      for (let i = 0; i < showN; i++) {
        const row = Math.floor(i / 12);
        const col = i % 12;
        const spread = Math.max(22, 168 - row * 20);
        const mx = 205 + ((col / 11) - 0.5) * 2 * spread + Math.sin(i * 3.1) * 14;
        const my = 152 - row * 26 + Math.cos(i * 2.3) * 8;
        ctx.fillStyle = makeBrassGrad(ctx, mx - 24, my - 14, mx + 24, my + 14);
        ctx.beginPath(); ctx.ellipse(mx, my, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#68440e'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.fillStyle = PAL.ivory;
      ctx.font = '700 32px "Be Vietnam Pro", sans-serif';
      ctx.fillText('NGUYÊN LIỆU', 205, 212);
      ctx.fillStyle = PAL.brassLight;
      ctx.font = '800 66px "Be Vietnam Pro", sans-serif';
      ctx.fillText('98%', 205, 275);
      ctx.restore();
      break;
    }
    case 'chute_2pct_cross': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.50, 780, 1.0);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);
      ctx.scale(lerp(1.0, 1.08, p), lerp(1.0, 1.08, p));
      ctx.fillStyle = '#18120e';
      rrect(ctx, -320, -210, 640, 420, 18);
      ctx.fill();
      ctx.strokeStyle = '#6e645b'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#b4aba0';
      ctx.font = '700 44px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DOANH THU BÁN KEM', 0, -70);
      ctx.fillStyle = PAL.ivory;
      ctx.font = '800 130px "Be Vietnam Pro", sans-serif';
      ctx.fillText('2%', 0, 75);

      // Dramatic bold crimson slash drawing across!
      const sl = easeOutCubic(clamp((localT - 0.08) / 0.28, 0, 1));
      ctx.strokeStyle = PAL.redBright;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-270, 140);
      ctx.lineTo(lerp(-270, 270, sl), lerp(140, -140, sl));
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'factory_elev': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.05);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.52);
      ctx.scale(drift, drift);

      // Architectural sawtooth factory silhouette in warm brass & charcoal
      ctx.fillStyle = '#211914';
      ctx.beginPath();
      ctx.moveTo(-360, 160);
      ctx.lineTo(-360, -80);
      ctx.lineTo(-240, -190); ctx.lineTo(-240, -80);
      ctx.lineTo(-120, -190); ctx.lineTo(-120, -80);
      ctx.lineTo(0, -190); ctx.lineTo(0, -80);
      ctx.lineTo(120, -190); ctx.lineTo(120, -80);
      ctx.lineTo(360, -80); ctx.lineTo(360, 160);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAL.brass; ctx.lineWidth = 5; ctx.stroke();

      // Chimneys with soft rising steam circles
      for (const sx of [210, 290]) {
        ctx.fillStyle = makeBrassGrad(ctx, sx - 18, -290, sx + 18, -80);
        ctx.fillRect(sx - 18, -290, 36, 210);
      }

      // Warm lit factory windows
      for (let wx = -310; wx <= 260; wx += 95) {
        ctx.fillStyle = 'rgba(255,212,135,0.82)';
        rrect(ctx, wx, -10, 62, 95, 5);
        ctx.fill();
      }

      // 3 Popping Ingredient Badges: TRA · SUA · LY NHUA
      const badges = [
        { txt: 'TRÀ', x: -240, at: 0.05 },
        { txt: 'SỮA', x: 0, at: 0.25 },
        { txt: 'LY NHỰA', x: 240, at: 0.45 },
      ];
      for (const b of badges) {
        const s = easeOutBack(clamp((localT - b.at) / 0.28, 0, 1));
        if (s > 0.01) {
          ctx.save();
          ctx.translate(b.x, 275);
          ctx.scale(s, s);
          ctx.fillStyle = '#1b140f';
          rrect(ctx, -102, -42, 204, 84, 12);
          ctx.fill();
          ctx.strokeStyle = PAL.brassLight; ctx.lineWidth = 4; ctx.stroke();
          ctx.fillStyle = PAL.ivory;
          ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(b.txt, 0, 2);
          ctx.restore();
        }
      }
      ctx.restore();
      break;
    }
    case 'stamp_conveyor': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.50, 860, 1.1);
      // Sync 3 hydraulic stamp slams at 0.18 + j * (dur * 0.30)
      const period = dur * 0.30;
      let stampY = -230;
      let impact = 0;
      for (let j = 0; j < 3; j++) {
        const hit = 0.18 + j * period;
        const dt = localT - hit;
        if (dt > -0.14 && dt < 0.28) {
          if (dt <= 0) {
            const k = (dt + 0.14) / 0.14;
            stampY = lerp(-230, -32, k * k * k);
          } else {
            stampY = lerp(-32, -230, easeOutCubic(dt / 0.28));
          }
          if (Math.abs(dt) < 0.07) impact = 1 - Math.abs(dt) / 0.07;
        }
      }

      ctx.save();
      ctx.translate(W * 0.5 + Math.sin(localT * 90) * impact * 12, H * 0.52 + impact * 16);

      // Twin vertical brass hydraulic columns
      for (const px of [-245, 245]) {
        ctx.fillStyle = makeBrassGrad(ctx, px - 22, -480, px + 22, 250);
        ctx.fillRect(px - 22, -480, 44, 730);
      }

      // Conveyor belt bed & moving cleats
      ctx.fillStyle = '#1b1817';
      rrect(ctx, -490, 220, 980, 82, 10);
      ctx.fill();
      ctx.strokeStyle = PAL.brass; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = PAL.brassDark;
      for (let i = 0; i < 12; i++) {
        const cx2 = (((i / 12 + localT * 0.38) % 1) * 940) - 470;
        ctx.fillRect(cx2, 224, 10, 74);
      }

      // Crates riding along conveyor: raw kraft -> stamped crimson MIXUE!
      const labels = ['TRÀ', 'SỮA', 'LY NHỰA'];
      labels.forEach((lbl, j) => {
        const hit = 0.18 + j * period;
        const x = (localT - hit) * 560;
        if (x < -560 || x > 560) return;
        const stamped = localT >= hit;
        const dt = localT - hit;
        const sq = dt >= 0 && dt < 0.14 ? 1 - 0.18 * (1 - dt / 0.14) : 1;
        ctx.save();
        ctx.translate(x, 220);
        ctx.scale(1 + (1 - sq) * 0.3, sq);
        ctx.fillStyle = stamped ? PAL.red : '#b88c5a';
        rrect(ctx, -84, -168, 168, 168, 10);
        ctx.fill();
        ctx.strokeStyle = stamped ? PAL.brassLight : '#6c4d2a';
        ctx.lineWidth = 6; ctx.stroke();
        ctx.fillStyle = stamped ? PAL.ivory : '#342211';
        ctx.font = '800 34px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stamped ? 'MIXUE' : lbl, 0, -90);
        if (stamped) {
          ctx.fillStyle = PAL.brassLight;
          ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
          ctx.fillText(lbl, 0, -48);
        }
        ctx.restore();
      });

      // Giant Hydraulic Golden 'M' Stamp Block
      ctx.save();
      ctx.translate(0, stampY);
      ctx.fillStyle = '#cad2dc';
      ctx.fillRect(-38, -420, 76, 300);
      ctx.shadowColor = 'rgba(0,0,0,0.58)';
      ctx.shadowBlur = 35;
      ctx.fillStyle = makeBrassGrad(ctx, -180, -140, 180, 90);
      rrect(ctx, -180, -140, 360, 220, 12);
      ctx.fill();
      ctx.strokeStyle = '#6c4711'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#5c3b0a';
      ctx.font = '800 148px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('M', 4, -22);
      ctx.fillStyle = '#ffe4a0';
      ctx.fillText('M', 0, -26);
      ctx.restore();

      // Impact flash ring
      if (impact > 0.05) {
        const fg = ctx.createRadialGradient(0, 120, 10, 0, 120, 320);
        fg.addColorStop(0, `rgba(255,220,145,${impact * 0.55})`);
        fg.addColorStop(1, 'rgba(255,180,80,0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(0, 120, 320, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      break;
    }
    case 'map_network': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.50, 880, 1.0);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);
      ctx.scale(drift, drift);

      // Subtle architectural coordinate rings
      ctx.strokeStyle = 'rgba(216,165,74,0.16)';
      ctx.lineWidth = 2;
      for (const r of [140, 280, 420]) {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      }

      // 24 radial supply nodes lighting up outward from center factory!
      const nodes = [];
      for (let i = 0; i < 24; i++) {
        const ang = i * 2.39996;
        const dist = 120 + (i / 23) * 320;
        nodes.push({ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, at: (i / 24) * 0.65 });
      }
      for (const nd of nodes) {
        const k = easeOutCubic(clamp((p - nd.at) / 0.25, 0, 1));
        if (k <= 0) continue;
        ctx.strokeStyle = `rgba(246,209,128,${0.48 * k})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(nd.x * k, nd.y * k);
        ctx.stroke();

        if (k > 0.7) {
          const ns = (k - 0.7) / 0.3;
          ctx.fillStyle = PAL.redBright;
          ctx.beginPath(); ctx.arc(nd.x, nd.y, 13 * ns, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = PAL.brassLight; ctx.lineWidth = 3; ctx.stroke();
        }
      }

      // Central golden factory hub
      ctx.shadowColor = '#ffd080'; ctx.shadowBlur = 35;
      ctx.fillStyle = makeBrassGrad(ctx, -60, -60, 60, 60);
      ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#221304';
      ctx.font = '800 58px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('M', 0, 3);
      ctx.restore();
      break;
    }
    case 'gears_wide': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.1);
      const a = -0.18 + localT * 0.34;
      // Overhead glowing brass pendant lamp
      ctx.save();
      ctx.shadowColor = '#ffd080'; ctx.shadowBlur = 45;
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath(); ctx.arc(W * 0.5, 340, 26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = makeBrassGrad(ctx, W * 0.5 - 65, 290, W * 0.5 + 65, 340);
      ctx.beginPath(); ctx.moveTo(W * 0.5 - 70, 342); ctx.lineTo(W * 0.5 + 70, 342); ctx.lineTo(W * 0.5 + 24, 295); ctx.lineTo(W * 0.5 - 24, 295); ctx.closePath(); ctx.fill();

      // Precisely spaced meshing gears so outer rim labels stay 100% unobstructed!
      drawBrassGear(ctx, W * 0.25, H * 0.675, 218, 22, -a * (28 / 22) + 0.16, '', 'QUY MÔ LỚN', '');
      drawBrassGear(ctx, W * 0.75, H * 0.675, 218, 22, -a * (28 / 22) - 0.16, '', 'GIÁ VỐN RẺ', '');
      drawBrassGear(ctx, W * 0.50, H * 0.435, 286, 28, a, 'CHUỖI CUNG ỨNG', 'TỰ CHỦ 100%', 'M');
      break;
    }
    case 'gears_macro': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.15);
      const a = -0.18 + p * 0.36;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);
      ctx.scale(lerp(1.20, 1.36, easeOutCubic(p)), lerp(1.20, 1.36, easeOutCubic(p)));
      drawBrassGear(ctx, 0, 50, 330, 28, a, 'CHUỖI CUNG ỨNG', '45.000 QUÁN', 'M');
      ctx.restore();
      break;
    }
    case 'cost_curve': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.50, 840, 1.0);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);
      // Blueprint grid card
      ctx.fillStyle = '#17110d';
      rrect(ctx, -430, -300, 860, 600, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(216,165,74,0.35)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(216,165,74,0.10)'; ctx.lineWidth = 2;
      for (let gx = -330; gx <= 330; gx += 110) { ctx.beginPath(); ctx.moveTo(gx, -240); ctx.lineTo(gx, 210); ctx.stroke(); }
      for (let gy = -200; gy <= 200; gy += 100) { ctx.beginPath(); ctx.moveTo(-360, gy); ctx.lineTo(360, gy); ctx.stroke(); }

      // Competitor flat high cost line
      ctx.setLineDash([14, 12]);
      ctx.strokeStyle = '#8b93a0';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-340, -135); ctx.lineTo(340, -110); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#aeb6c2';
      ctx.font = '700 28px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('GIÁ VỐN ĐỐI THỦ', 330, -155);

      // Mixue plunging economy-of-scale golden curve
      const prog = easeOutCubic(clamp(localT / (dur * 0.65), 0, 1));
      ctx.strokeStyle = PAL.brassLight;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const steps = 40;
      let ex = -340, ey = -110;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * prog;
        const x = lerp(-340, 340, u);
        const y = -110 + Math.pow(u, 0.72) * 280;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        ex = x; ey = y;
      }
      ctx.stroke();

      ctx.fillStyle = PAL.redBright;
      ctx.beginPath(); ctx.arc(ex, ey, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PAL.ivory; ctx.lineWidth = 4; ctx.stroke();

      ctx.fillStyle = PAL.brassLight;
      ctx.font = '800 34px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('MIXUE · 45.000 QUÁN', 330, 232);
      ctx.restore();
      break;
    }
    case 'storefront_zoom': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.50, 840, 1.1);
      drawStorefront(ctx, W * 0.5, H * 0.52, lerp(1.55, 1.72, p), globalT);
      break;
    }
    case 'cloche_drop': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.15);
      const dropP = clamp(localT / 0.42, 0, 1);
      const dt = Math.max(0, localT - 0.36);
      const sw = Math.sin(dt * 10) * Math.exp(-dt * 2.8) * 0.14;
      drawGlassCloche(ctx, W * 0.5, H * 0.52, 1.24 * lerp(0.96, 1.03, p), dropP, sw);
      break;
    }
    case 'cloche_tag_98': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.1);
      const sw = Math.sin(localT * 6) * 0.04;
      // Macro push onto the golden hanging 98% price tag!
      drawGlassCloche(ctx, W * 0.18, H * 0.46, lerp(1.85, 2.02, p), 1.0, sw);
      break;
    }
    case 'cloche_pull': {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.48, 860, 1.05);
      drawGlassCloche(ctx, W * 0.5, H * 0.52, lerp(1.22, 1.02, easeOutCubic(p)), 1.0, 0.01);
      break;
    }
    case 'gallery_mosaic':
    default: {
      drawStudioBackdrop(ctx, W * 0.5, H * 0.52, 980, 1.1);
      // Grand pull-out revealing all 4 hero museum pedestals arranged in warm pools of light!
      const sc = lerp(1.12, 0.96, easeOutCubic(p));
      ctx.save();
      ctx.translate(W * 0.5, H * 0.56);
      ctx.scale(sc, sc);
      drawStorefront(ctx, -270, -140, 0.42, globalT);
      drawSplitFlapBoard(ctx, 255, -180, 0.44, 5.0, true);
      drawBrassGear(ctx, -240, 215, 130, 24, globalT * 0.5, 'CUNG ỨNG', '', 'M');
      drawGlassCloche(ctx, 225, 225, 0.56, 1.0, 0.02);
      ctx.restore();

      // Clean minimal closing CTA matching M Village shot_092!
      const a = easeOutCubic(clamp(localT / 0.35, 0, 1));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = overlayInk(0.85);
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.fillText('GỬI CHO ĐỨA BẠN', 72, 190);
      ctx.fillStyle = overlayInk();
      ctx.font = '700 46px "Be Vietnam Pro", sans-serif';
      ctx.fillText('hay uống Mixue', 72, 248);
      ctx.fillText('xem bí mật kem 10.000đ', 72, 304);
      ctx.restore();
      break;
    }
  }
}

// =========================================================================
// COMPACT UNDERSTATED KARAOKE SUBTITLES + FILMIC VIGNETTE
// =========================================================================
function drawCaptions(ctx, t, captions) {
  const line = captions.find(c => t >= c.start - 0.03 && t <= c.end);
  if (!line) return;
  const words = line.words;

  ctx.save();
  ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
  ctx.textBaseline = 'middle';
  const padX = 12, gap = 12;
  const metrics = words.map(w => ({ ...w, tw: ctx.measureText(w.word).width }));
  const totW = metrics.reduce((a, m) => a + m.tw + padX * 2, 0) + gap * (metrics.length - 1);
  const maxW = W - 120;
  const sc = totW > maxW ? maxW / totW : 1.0;

  ctx.translate(W / 2, 1665);
  ctx.scale(sc, sc);
  let cx = -totW / 2;

  for (const m of metrics) {
    const bw = m.tw + padX * 2;
    const bh = 52;
    const active = t >= m.start && t < m.end;
    const past = t >= m.end;

    if (active) {
      const pop = 1 + (1 - clamp((t - m.start) / 0.08, 0, 1)) * (BRIGHT ? 0.12 : 0.06);
      ctx.save();
      ctx.translate(cx + bw / 2, 0);
      ctx.scale(pop, pop);
      let bg = '#ffffff', fg = '#14100d';
      if (BRIGHT) {
        fg = BRAND.brown;
        if (m.emph === 'gold') bg = BRAND.yellow;
        else if (m.emph === 'red') { bg = BRAND.red; fg = '#ffffff'; }
        // Hard offset sticker shadow + brown outline
        ctx.fillStyle = 'rgba(35,24,21,0.85)';
        rrect(ctx, -bw / 2 + 2, -bh / 2 + 7, bw, bh, 12);
        ctx.fill();
        ctx.fillStyle = bg;
        rrect(ctx, -bw / 2, -bh / 2, bw, bh, 12);
        ctx.fill();
        ctx.strokeStyle = BRAND.brown;
        ctx.lineWidth = 4;
        ctx.stroke();
      } else {
        if (m.emph === 'gold') { bg = '#eab85a'; fg = '#171007'; }
        else if (m.emph === 'red') { bg = '#de4538'; fg = '#ffffff'; }
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = bg;
        rrect(ctx, -bw / 2, -bh / 2, bw, bh, 10);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.fillText(m.word, 0, 2);
      ctx.restore();
    } else if (BRIGHT) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = BRAND.brown;
      ctx.lineWidth = 9;
      ctx.globalAlpha = past ? 1 : 0.82;
      ctx.strokeText(m.word, cx + bw / 2, 2);
      ctx.fillStyle = m.emph === 'gold' ? BRAND.yellow : m.emph === 'red' ? '#ff3b47' : '#ffffff';
      ctx.fillText(m.word, cx + bw / 2, 2);
      ctx.restore();
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;
      if (m.emph === 'gold') ctx.fillStyle = past ? 'rgba(240,196,105,0.94)' : 'rgba(240,196,105,0.72)';
      else if (m.emph === 'red') ctx.fillStyle = past ? 'rgba(240,108,96,0.95)' : 'rgba(240,108,96,0.75)';
      else ctx.fillStyle = past ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.68)';
      ctx.textAlign = 'center';
      ctx.fillText(m.word, cx + bw / 2, 2);
    }
    cx += bw + gap;
  }
  ctx.restore();
}

// =========================================================================
// MAIN COMPOSITOR WITH DIRECTIONAL WHIP-PAN MOTION BLUR & FILM GRAIN
// =========================================================================
async function init() {
  await document.fonts.ready;
  const tl = await (await fetch('/v2d/build/timeline_2d.json')).json();

  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const offCur = document.createElement('canvas');
  offCur.width = W; offCur.height = H;
  const ctxCur = offCur.getContext('2d');
  const offPrev = document.createElement('canvas');
  offPrev.width = W; offPrev.height = H;
  const ctxPrev = offPrev.getContext('2d');

  const grainPat = ctx.createPattern(makeGrainCanvas(), 'repeat');

  function renderAtFrame(fIdx) {
    const t = fIdx / tl.fps;
    let cIdx = tl.cuts.findIndex(c => t >= c.start && t < c.end);
    if (cIdx < 0) cIdx = tl.cuts.length - 1;
    const cut = tl.cuts[cIdx];
    const prevCut = cIdx > 0 ? tl.cuts[cIdx - 1] : null;
    const localT = Math.max(0, t - cut.start);
    const dur = Math.max(0.1, cut.end - cut.start);

    // Draw current cut into offscreen buffer
    ctxCur.clearRect(0, 0, W, H);
    renderSceneContent(ctxCur, cut.scene, localT, dur, t);

    // Kinetic motivated transitions (whip-pan with 3-tap directional motion blur, crash zoom, warm flash!)
    const transDur = 0.16;
    ctx.clearRect(0, 0, W, H);
    if (prevCut && localT < transDur && (cut.trans === 'whip_left' || cut.trans === 'whip_up')) {
      const prevDur = Math.max(0.1, prevCut.end - prevCut.start);
      ctxPrev.clearRect(0, 0, W, H);
      renderSceneContent(ctxPrev, prevCut.scene, prevDur, prevDur, t);

      const u = easeOutExpo(localT / transDur);
      const isLeft = cut.trans === 'whip_left';
      // 3-tap directional motion-blur smear during peak whip velocity!
      const blurAmp = (1 - u) * 75;
      ctx.save();
      // Solid base pass first so bright frames never show through to the page background
      const bdx = isLeft ? -u * W : 0;
      const bdy = isLeft ? 0 : -u * H;
      ctx.drawImage(offPrev, bdx, bdy);
      ctx.drawImage(offCur, bdx + (isLeft ? W : 0), bdy + (isLeft ? 0 : H));
      [-1, 1].forEach(tap => {
        ctx.globalAlpha = 0.3;
        const dx = isLeft ? -u * W + tap * blurAmp : 0;
        const dy = isLeft ? 0 : -u * H + tap * blurAmp;
        ctx.drawImage(offPrev, dx, dy);
        ctx.drawImage(offCur, dx + (isLeft ? W : 0), dy + (isLeft ? 0 : H));
      });
      ctx.restore();
    } else if (localT < 0.18 && (cut.trans === 'zoom_in' || cut.trans === 'zoom_out')) {
      const u = easeOutCubic(localT / 0.18);
      const sc = cut.trans === 'zoom_in' ? lerp(0.86, 1.0, u) : lerp(1.16, 1.0, u);
      if (sc < 1) ctx.drawImage(offCur, 0, 0);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(sc, sc);
      ctx.drawImage(offCur, -W / 2, -H / 2);
      ctx.restore();
    } else {
      ctx.drawImage(offCur, 0, 0);
    }

    // Strobe flash on flash cuts
    if (cut.trans === 'flash' && localT < 0.20) {
      const fa = (1 - localT / 0.20) * (BRIGHT ? 0.85 : 0.55);
      ctx.fillStyle = BRIGHT ? `rgba(255,255,255,${fa})` : `rgba(255,222,168,${fa})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Vignette + Subtle Film Grain
    const vig = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.28, W / 2, H * 0.48, H * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, BRIGHT ? 'rgba(35,24,21,0.22)' : 'rgba(6,4,2,0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = grainPat;
    ctx.fillRect(0, 0, W, H);

    // Crisp compact bottom karaoke captions
    drawCaptions(ctx, t, tl.captions);
  }

  window.__TIMELINE__ = tl;
  window.__renderFrame = renderAtFrame;
  window.seek = t => renderAtFrame(t * tl.fps);
  renderAtFrame(0);
  window.__READY__ = true;
}

window.ready = init();

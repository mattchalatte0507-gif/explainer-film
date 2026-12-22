// =========================================================================
// MIXUE ORIGINAL BRAND-NATIVE 2D MOTION ENGINE (Full HD 1080x1920 @ 30fps)
// 100% original visual metaphors from Mixue's own brand universe:
// Snow King mascot, Soft-Serve & Lemonade cups, Red Flagship Kiosk,
// POS Receipt & Cash Register, 98% Giant Cup Fill, Cup-Molding Factory,
// Red Cold-Chain Fleet, Mixue Scale Flywheel, Golden Shovel Reveal!
// =========================================================================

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

// Official MIXUE Brand Palette
const B = {
  red: '#e60012',
  redDeep: '#b3000e',
  redLight: '#ff3847',
  white: '#ffffff',
  cream: '#fff8ec',
  yellow: '#f9bf2c',
  yellowLight: '#ffe37a',
  orange: '#f29600',
  blue: '#0b308e',
  blueLight: '#2c5dd4',
  blueDeep: '#061d5c',
  brown: '#231815',
  ice: '#e8f7ff',
  lemon: '#ffe64d',
  mint: '#38c793',
};

// Per-cut brand background presets (vivid rotation, never clashing with hero prop)
const BG_PRESET = {
  R: { a: '#c70010', b: '#ff3b45', pop: B.yellow, text: B.white, ray: 'rgba(255,255,255,0.10)', dot: 'rgba(35,24,21,0.08)' },
  B: { a: '#082572', b: '#2b5cd4', pop: B.yellow, text: B.white, ray: 'rgba(255,255,255,0.09)', dot: 'rgba(6,24,77,0.16)' },
  Y: { a: '#f0a800', b: '#ffe682', pop: B.red, text: B.brown, ray: 'rgba(255,255,255,0.24)', dot: 'rgba(35,24,21,0.07)' },
  O: { a: '#e57a00', b: '#ffc254', pop: B.white, text: B.brown, ray: 'rgba(255,255,255,0.17)', dot: 'rgba(35,24,21,0.07)' },
  W: { a: '#ffecd0', b: '#ffffff', pop: B.red, text: B.brown, ray: 'rgba(249,191,44,0.20)', dot: 'rgba(230,0,18,0.06)' },
  I: { a: '#cbefff', b: '#ffffff', pop: B.red, text: B.blue, ray: 'rgba(11,48,142,0.07)', dot: 'rgba(11,48,142,0.06)' },
};

const SCENE_BG = {
  cone_macro: 'R',
  counter_45k: 'B',
  storefront_wide: 'Y',
  vs_mcdonalds: 'W',
  mixue_plaque: 'B',
  price_tags: 'I',
  splitflap_wide: 'R',
  splitflap_macro: 'B',
  chute_top: 'Y',
  chute_split_98: 'I',
  chute_2pct_cross: 'R',
  factory_elev: 'W',
  stamp_conveyor: 'B',
  map_network: 'R',
  gears_wide: 'Y',
  gears_macro: 'B',
  cost_curve: 'W',
  storefront_zoom: 'O',
  cloche_drop: 'B',
  cloche_tag_98: 'R',
  cloche_pull: 'Y',
  gallery_mosaic: 'R',
};

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng32(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

function drawStar(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.44;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function goldGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0.0, '#df8200');
  g.addColorStop(0.28, B.yellow);
  g.addColorStop(0.52, '#fff0b3');
  g.addColorStop(0.76, B.yellow);
  g.addColorStop(1.0, B.orange);
  return g;
}

// =========================================================================
// BRIGHT BRAND BACKDROP + SPARKLE BURST
// =========================================================================
function drawBrandBackdrop(ctx, sceneName, globalT, sunset = false) {
  const th = BG_PRESET[SCENE_BG[sceneName] || 'R'];
  if (sunset) {
    const lg = ctx.createLinearGradient(0, 0, W * 0.35, H);
    lg.addColorStop(0, B.red);
    lg.addColorStop(0.42, B.orange);
    lg.addColorStop(0.78, B.yellow);
    lg.addColorStop(1, '#fff0b8');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.46, 60, W * 0.5, H * 0.46, H * 0.82);
    bg.addColorStop(0, th.b);
    bg.addColorStop(1, th.a);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // Rotating sunburst rays
  ctx.save();
  ctx.translate(W * 0.5, H * 0.48);
  ctx.rotate(globalT * 0.09);
  ctx.fillStyle = th.ray;
  const rays = 16;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, H * 1.25, a0, a0 + Math.PI / rays);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Bottom halftone print dots
  ctx.fillStyle = th.dot;
  for (let y = H * 0.72; y < H; y += 36) {
    const k = (y - H * 0.72) / (H * 0.28);
    for (let x = ((y / 36) % 2) * 18; x < W; x += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 2 + k * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle Mixue-themed floating shapes (snowflakes, stars, rings, ribbons)
  const rnd = rng32(hashStr(sceneName));
  for (let i = 0; i < 14; i++) {
    const bx = rnd() * W;
    const by = rnd() * H * 0.88;
    const s = 14 + rnd() * 26;
    const kind = Math.floor(rnd() * 4);
    const sp = 0.45 + rnd() * 0.7;
    const x = bx + Math.sin(globalT * sp + i) * 20;
    const y = by + Math.cos(globalT * sp * 0.8 + i * 1.6) * 16;
    const rot = globalT * sp + i;
    const col = i % 3 === 0 ? th.pop : i % 3 === 1 ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.35)';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (kind === 0) {
      drawStar(ctx, 0, 0, s * 0.55, 0);
      ctx.fill();
    } else if (kind === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 2) {
      // Minimal 6-spoke snowflake (Mixue = Honey Snow!)
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * s * 0.55, -Math.sin(a) * s * 0.55);
        ctx.lineTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSparkBurst(ctx, localT, sceneName) {
  if (localT > 0.45) return;
  const th = BG_PRESET[SCENE_BG[sceneName] || 'R'];
  const rnd = rng32(hashStr(sceneName) ^ 0x51a7);
  const u = easeOutCubic(localT / 0.45);
  ctx.save();
  ctx.globalAlpha = 1 - u;
  for (let i = 0; i < 12; i++) {
    const ang = rnd() * Math.PI * 2;
    const dist = 250 + rnd() * 240;
    const x = W * 0.5 + Math.cos(ang) * dist * (0.35 + u * 0.65);
    const y = H * 0.48 + Math.sin(ang) * dist * (0.35 + u * 0.65) * 1.15;
    const r = (10 + rnd() * 14) * (1 - u * 0.5);
    ctx.fillStyle = i % 2 ? B.white : th.pop;
    drawStar(ctx, x, y, r, ang + u * 2.2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// MIXUE ORIGINAL BRAND PROPS
// =========================================================================

// 1. Official-style SNOW KING (Tuyết Vương) Mascot — with optional Ice-Cream Scepter or Golden Shovel!
function drawSnowKing(ctx, cx, cy, scale = 1.0, opts = {}) {
  const { wave = 0, prop = 'scepter', wink = false, bounce = 0 } = opts;
  ctx.save();
  ctx.translate(cx, cy + bounce);
  ctx.scale(scale, scale);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(35,24,21,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 250, 175, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing Vivid Red Royal Cape behind body
  ctx.save();
  ctx.fillStyle = B.red;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-105, -20);
  ctx.quadraticCurveTo(-210, 95, -185, 222);
  ctx.quadraticCurveTo(0, 260, 185, 222);
  ctx.quadraticCurveTo(210, 95, 105, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cape golden trim bottom
  ctx.strokeStyle = B.yellow;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-175, 208);
  ctx.quadraticCurveTo(0, 242, 175, 208);
  ctx.stroke();
  ctx.restore();

  // Plump White Snowman Body
  const bodyG = ctx.createRadialGradient(-45, 70, 20, 0, 110, 175);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.75, '#f6f8fc');
  bodyG.addColorStop(1, '#dce5f2');
  ctx.fillStyle = bodyG;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, 115, 142, 128, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute Little Feet
  for (const fx of [-58, 58]) {
    ctx.fillStyle = B.white;
    ctx.beginPath();
    ctx.ellipse(fx, 234, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Red Royal Collar Tie
  ctx.fillStyle = B.red;
  ctx.beginPath();
  ctx.moveTo(-98, -8);
  ctx.quadraticCurveTo(0, 34, 98, -8);
  ctx.lineTo(84, 24);
  ctx.quadraticCurveTo(0, 56, -84, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Golden medallion clasp
  ctx.fillStyle = B.yellow;
  ctx.beginPath();
  ctx.arc(0, 28, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Left Arm (waving!)
  ctx.save();
  ctx.translate(-128, 56);
  ctx.rotate(-0.45 + Math.sin(wave * 6) * 0.22);
  ctx.fillStyle = B.white;
  ctx.beginPath();
  ctx.ellipse(-36, 0, 52, 28, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right Arm holding Scepter OR Giant Golden Shovel
  ctx.save();
  ctx.translate(128, 58);
  ctx.rotate(0.28 - Math.sin(wave * 5) * 0.10);

  if (prop === 'scepter') {
    // Ice-Cream Scepter!
    ctx.fillStyle = B.yellow;
    rrect(ctx, 26, -155, 18, 285, 8);
    ctx.fill();
    ctx.stroke();
    // Mini Ice-Cream Cone on top of scepter
    ctx.fillStyle = '#e5a34d';
    ctx.beginPath();
    ctx.moveTo(8, -145);
    ctx.lineTo(62, -145);
    ctx.lineTo(35, -88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = B.white;
    ctx.beginPath();
    ctx.arc(35, -162, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(35, -196, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'shovel') {
    // GIANT GOLDEN SHOVEL ("Bán xẻng cho người đào vàng"!)
    ctx.save();
    ctx.translate(38, 10);
    ctx.rotate(-0.18);
    // Wooden/Red grip handle at bottom
    ctx.fillStyle = B.red;
    rrect(ctx, -28, 128, 56, 44, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = B.blue;
    rrect(ctx, -14, 138, 28, 18, 6);
    ctx.fill();
    // Gleaming Golden Shaft
    ctx.fillStyle = goldGrad(ctx, -12, -180, 12, 130);
    rrect(ctx, -12, -165, 24, 300, 8);
    ctx.fill();
    ctx.stroke();
    // Giant Sculpted Golden Shovel Blade at top!
    ctx.fillStyle = goldGrad(ctx, -78, -320, 78, -155);
    ctx.beginPath();
    ctx.moveTo(-72, -165);
    ctx.lineTo(72, -165);
    ctx.lineTo(62, -268);
    ctx.quadraticCurveTo(0, -335, -62, -268);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Specular shine strip on shovel blade
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -195);
    ctx.lineTo(-28, -258);
    ctx.stroke();
    // Embossed 'M' on golden shovel
    ctx.fillStyle = B.brown;
    ctx.font = '800 54px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', 0, -225);
    ctx.restore();
  }

  // Right snow paw over handle
  ctx.fillStyle = B.white;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(34, 6, 44, 28, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Plump Round Head
  const headG = ctx.createRadialGradient(-38, -125, 16, 0, -95, 135);
  headG.addColorStop(0, '#ffffff');
  headG.addColorStop(0.8, '#f7f9fc');
  headG.addColorStop(1, '#dde6f2');
  ctx.fillStyle = headG;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, -96, 118, 104, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheerful Rosy Cheeks
  ctx.fillStyle = 'rgba(255,95,120,0.42)';
  ctx.beginPath(); ctx.ellipse(-66, -78, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(66, -78, 22, 13, 0, 0, Math.PI * 2); ctx.fill();

  // Expressive Eyes
  ctx.fillStyle = B.brown;
  ctx.beginPath(); ctx.arc(-40, -106, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = B.white;
  ctx.beginPath(); ctx.arc(-44, -110, 4.5, 0, Math.PI * 2); ctx.fill();

  if (wink) {
    ctx.strokeStyle = B.brown;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(40, -104, 15, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = B.brown;
    ctx.beginPath(); ctx.arc(40, -106, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = B.white;
    ctx.beginPath(); ctx.arc(36, -110, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Cute Orange Carrot-Button Nose + Happy Smile
  ctx.fillStyle = B.orange;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, -86, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -74, 28, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  // Iconic Golden Royal Crown tilted playfully on top!
  ctx.save();
  ctx.translate(4, -206);
  ctx.rotate(0.06);
  ctx.fillStyle = goldGrad(ctx, -64, -55, 64, 12);
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-58, 12);
  ctx.lineTo(-68, -48);
  ctx.lineTo(-24, -18);
  ctx.lineTo(0, -64);
  ctx.lineTo(24, -18);
  ctx.lineTo(68, -48);
  ctx.lineTo(58, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Red jewel in crown center
  ctx.fillStyle = B.red;
  ctx.beginPath(); ctx.arc(0, -14, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = B.brown; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// 2. Signature MIXUE Soft-Serve Ice Cream Cone (Crisp Pop-Vector)
function drawMixueCone(ctx, cx, cy, scale = 1.0, localT = 0, showTag = true) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Waffle cone
  ctx.save();
  ctx.shadowColor = 'rgba(35,24,21,0.28)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  const coneG = ctx.createLinearGradient(-115, 30, 115, 340);
  coneG.addColorStop(0, '#f4ba6a');
  coneG.addColorStop(0.55, '#d88c38');
  coneG.addColorStop(1, '#9c5b18');
  ctx.fillStyle = coneG;
  ctx.beginPath();
  ctx.moveTo(-116, 36);
  ctx.lineTo(116, 36);
  ctx.lineTo(10, 348);
  ctx.quadraticCurveTo(0, 364, -10, 348);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.clip();
  ctx.strokeStyle = 'rgba(92,45,10,0.34)';
  ctx.lineWidth = 3.5;
  for (let i = -320; i <= 320; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 20); ctx.lineTo(i + 260, 380); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 20); ctx.lineTo(i - 260, 380); ctx.stroke();
  }
  ctx.restore();

  // Official Vivid Red Mixue Paper Cone Wrapper
  ctx.fillStyle = B.red;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-98, 95); ctx.lineTo(98, 95); ctx.lineTo(54, 232); ctx.lineTo(-54, 232);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = B.white;
  ctx.font = '800 34px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MIXUE', 0, 174);

  // Creamy White Soft-Serve Swirls
  const tiers = [
    { y: 12, rx: 134, ry: 49 },
    { y: -56, rx: 110, ry: 42 },
    { y: -116, rx: 82, ry: 35 },
    { y: -168, rx: 54, ry: 28 },
  ];
  for (const tr of tiers) {
    ctx.save();
    const sg = ctx.createLinearGradient(-tr.rx, tr.y - tr.ry, tr.rx, tr.y + tr.ry);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.68, '#fff7e8');
    sg.addColorStop(1, '#e8d7bc');
    ctx.fillStyle = sg;
    ctx.strokeStyle = B.brown;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, tr.y, tr.rx, tr.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = B.white;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-30, -182);
  ctx.quadraticCurveTo(-8, -258, 24, -240);
  ctx.quadraticCurveTo(18, -200, 30, -182);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden Sticker Price Tag "10.000Đ"
  if (showTag) {
    const pop = easeOutBack(clamp((localT - 0.08) / 0.32, 0, 1));
    if (pop > 0.01) {
      ctx.save();
      ctx.translate(185, -135);
      ctx.scale(pop, pop);
      ctx.rotate(-0.08);
      ctx.fillStyle = B.brown;
      rrect(ctx, -116, -40, 236, 92, 16);
      ctx.fill();
      ctx.fillStyle = B.yellow;
      rrect(ctx, -122, -48, 236, 92, 16);
      ctx.fill();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = B.brown;
      ctx.font = '800 44px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('10.000Đ', -4, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}

// 3. Signature MIXUE Iced Lemonade / Milk Tea Cup (Trà Chanh Tươi + Trà Sữa)
function drawMixueCup(ctx, cx, cy, scale = 1.0, kind = 'lemonade', label = 'MIXUE') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Red Mixue Straw
  ctx.save();
  ctx.rotate(0.14);
  ctx.fillStyle = B.red;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 6;
  rrect(ctx, -14, -330, 28, 210, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Clear Cup Silhouette
  ctx.beginPath();
  ctx.moveTo(-132, -160);
  ctx.lineTo(132, -160);
  ctx.lineTo(96, 215);
  ctx.quadraticCurveTo(0, 238, -96, 215);
  ctx.closePath();

  const liqG = ctx.createLinearGradient(0, -140, 0, 225);
  if (kind === 'lemonade') {
    liqG.addColorStop(0, '#fff7a8');
    liqG.addColorStop(0.6, '#ffe047');
    liqG.addColorStop(1, '#f9bf2c');
  } else {
    liqG.addColorStop(0, '#f3d3aa');
    liqG.addColorStop(0.65, '#d69d5c');
    liqG.addColorStop(1, '#b6783a');
  }
  ctx.fillStyle = liqG;
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (kind === 'lemonade') {
    // Floating Lemon Slices & Ice Cubes
    for (const [lx, ly, r] of [[-48, -45, 42], [46, 35, 38], [-25, 130, 36]]) {
      ctx.fillStyle = '#fff59c';
      ctx.strokeStyle = '#e5a800';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (const [ix, iy] of [[32, -88], [-55, 65], [45, 145]]) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      rrect(ctx, ix - 22, iy - 22, 44, 44, 8);
      ctx.fill();
    }
  } else {
    // Boba pearls at bottom!
    ctx.fillStyle = B.brown;
    for (let i = 0; i < 14; i++) {
      const bx = -72 + (i % 7) * 24 + (i > 6 ? 8 : 0);
      const by = 188 - Math.floor(i / 7) * 24;
      ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Red Mixue Cup Band
  ctx.fillStyle = B.red;
  ctx.fillRect(-150, -25, 300, 94);
  ctx.fillStyle = B.white;
  ctx.font = '800 42px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 24);
  ctx.restore();

  // Crisp Cup Outline + Gloss Highlight
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-132, -160);
  ctx.lineTo(132, -160);
  ctx.lineTo(96, 215);
  ctx.quadraticCurveTo(0, 238, -96, 215);
  ctx.closePath();
  ctx.stroke();

  // Domed Clear Lid + Rim
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(0, -160, 128, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = B.red;
  rrect(ctx, -148, -178, 296, 30, 14);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// 4. Authentic Bright MIXUE Street Kiosk (Red-and-White Flagship with Giant Snow King!)
function drawMixueKiosk(ctx, cx, cy, scale = 1.0, localT = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Sidewalk base pad
  ctx.fillStyle = B.brown;
  rrect(ctx, -355, 255, 710, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  rrect(ctx, -345, 245, 690, 26, 13);
  ctx.fill();
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Clean White Modern Mixue Storefront Box
  ctx.fillStyle = B.white;
  rrect(ctx, -290, -240, 580, 490, 20);
  ctx.fill();
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Signature Full-Width Vivid Red MIXUE Signboard Fascia!
  ctx.fillStyle = B.red;
  rrect(ctx, -318, -285, 636, 145, 20);
  ctx.fill();
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 8;
  ctx.stroke();
  // Inner crisp white outline frame
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  rrect(ctx, -304, -271, 608, 117, 14);
  ctx.stroke();

  ctx.fillStyle = B.white;
  ctx.font = '800 84px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MIXUE', -36, -220);
  ctx.fillStyle = B.yellowLight;
  ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText('SINCE 1997 · ICE CREAM & TEA', -36, -166);

  // Iconic Snow King Head Emblem on Right of Signboard
  ctx.save();
  ctx.translate(215, -206);
  ctx.fillStyle = B.white;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 8, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = B.yellow;
  ctx.beginPath();
  ctx.moveTo(-24, -30); ctx.lineTo(-28, -52); ctx.lineTo(-10, -40); ctx.lineTo(0, -58);
  ctx.lineTo(10, -40); ctx.lineTo(28, -52); ctx.lineTo(24, -30);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = B.brown;
  ctx.beginPath(); ctx.arc(-14, 4, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, 4, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = B.orange;
  ctx.beginPath(); ctx.ellipse(0, 12, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Bright Illuminated Takeaway Counter Window + Menu Boards
  ctx.fillStyle = '#fff5d6';
  rrect(ctx, -245, -95, 360, 210, 14);
  ctx.fill();
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Hanging red menu lightboxes inside window
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === 1 ? B.yellow : B.red;
    rrect(ctx, -222 + i * 112, -78, 96, 56, 8);
    ctx.fill();
    ctx.fillStyle = i === 1 ? B.brown : B.white;
    ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText(i === 0 ? 'KEM 10K' : i === 1 ? 'TRÀ 20K' : 'SỮA 25K', -174 + i * 112, -49);
  }

  // Red & White Scalloped Sun Awning
  const stripes = 10;
  const sw = 580 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? B.red : B.white;
    ctx.fillRect(-290 + i * sw, -142, sw + 0.5, 42);
    ctx.beginPath();
    ctx.arc(-290 + (i + 0.5) * sw, -100, sw / 2, 0, Math.PI);
    ctx.fill();
  }
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 5;
  ctx.strokeRect(-290, -142, 580, 42);

  // Order Counter Shelf + 2 Mini Cups waiting for pickup
  ctx.fillStyle = B.red;
  rrect(ctx, -260, 108, 390, 28, 8);
  ctx.fill();
  ctx.stroke();
  for (const cx2 of [-140, -65]) {
    ctx.fillStyle = B.yellow;
    ctx.fillRect(cx2 - 12, 66, 24, 42);
    ctx.strokeRect(cx2 - 12, 66, 24, 42);
    ctx.fillStyle = B.red;
    ctx.fillRect(cx2 - 14, 60, 28, 8);
  }

  // Lower red tiled counter apron with giant white MIXUE badge
  ctx.fillStyle = B.red;
  rrect(ctx, -245, 136, 360, 112, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = B.white;
  ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
  ctx.fillText('ORDER HERE', -65, 194);

  // Glass Entry Door on right
  ctx.fillStyle = '#bfe8ff';
  rrect(ctx, 138, -75, 122, 323, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = B.red;
  ctx.fillRect(156, 82, 12, 56);

  // Mini Inflatable Snow King Standing Out Front Waving!
  drawSnowKing(ctx, -275, 152, 0.42, { wave: localT, prop: 'scepter', bounce: Math.abs(Math.sin(localT * 6)) * -8 });

  ctx.restore();
}

// 5. Mixue Red Cold-Chain Delivery Truck (Xe tải chuỗi lạnh Mixue)
function drawMixueTruck(ctx, cx, cy, scale = 1.0, flip = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flip ? -scale : scale, scale);

  // Cargo box
  ctx.fillStyle = B.red;
  ctx.strokeStyle = B.brown;
  ctx.lineWidth = 7;
  rrect(ctx, -180, -105, 250, 145, 14);
  ctx.fill();
  ctx.stroke();
  // White stripe + MIXUE wordmark
  ctx.fillStyle = B.white;
  ctx.fillRect(-176, -32, 242, 42);
  ctx.fillStyle = B.red;
  ctx.font = '800 30px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MIXUE', -55, -10);

  // Cab
  ctx.fillStyle = B.white;
  ctx.beginPath();
  ctx.moveTo(70, -78);
  ctx.lineTo(138, -78);
  ctx.lineTo(175, -24);
  ctx.lineTo(175, 40);
  ctx.lineTo(70, 40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Windshield
  ctx.fillStyle = '#9fdcff';
  ctx.beginPath();
  ctx.moveTo(86, -62);
  ctx.lineTo(130, -62);
  ctx.lineTo(158, -22);
  ctx.lineTo(86, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wheels
  for (const wx of [-112, 118]) {
    ctx.fillStyle = B.brown;
    ctx.beginPath(); ctx.arc(wx, 48, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = B.yellow;
    ctx.beginPath(); ctx.arc(wx, 48, 16, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// ALL 22 ORIGINAL MIXUE-NATIVE SCENES!
// =========================================================================
function renderSceneContent(ctx, sceneName, localT, dur, globalT) {
  const p = clamp(localT / Math.max(0.05, dur), 0, 1);
  const drift = lerp(1.0, 1.06, easeInOutCubic(p));
  const th = BG_PRESET[SCENE_BG[sceneName] || 'R'];

  drawBrandBackdrop(ctx, sceneName, globalT, sceneName === 'gallery_mosaic');

  switch (sceneName) {
    // CUT 1: Hero Mixue 10.000đ Soft-Serve Cone on Vivid Red
    case 'cone_macro': {
      drawMixueCone(ctx, W * 0.5, H * 0.50, 1.30 * drift, localT, true);
      break;
    }

    // CUT 2: ORIGINAL — Snow King Store-Expansion Pin Burst & Pop-Up Counter "45.000+" (NO tally counter!)
    case 'counter_45k': {
      const val = Math.round(lerp(12000, 45000, easeOutCubic(clamp(localT / (dur * 0.78), 0, 1))));
      // Orbiting mini red Mixue location pins popping around Snow King!
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + globalT * 0.45;
        const rad = 335 + (i % 2) * 58;
        const k = easeOutBack(clamp((localT - i * 0.04) / 0.25, 0, 1));
        if (k <= 0.01) continue;
        const px = W * 0.5 + Math.cos(ang) * rad;
        const py = H * 0.48 + Math.sin(ang) * rad * 0.92;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(k, k);
        ctx.fillStyle = B.red;
        ctx.strokeStyle = B.white;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, -14, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = B.white;
        ctx.font = '800 20px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('M', 0, -13);
        ctx.restore();
      }

      drawSnowKing(ctx, W * 0.5, H * 0.44, 1.05 * drift, { wave: globalT, prop: 'scepter' });

      // Giant Golden Mixue Store-Count Ribbon held below Snow King
      ctx.save();
      ctx.translate(W * 0.5, H * 0.67);
      const sc = easeOutBack(clamp(localT / 0.30, 0, 1));
      ctx.scale(sc, sc);
      ctx.fillStyle = B.brown;
      rrect(ctx, -318, -74, 648, 166, 28);
      ctx.fill();
      ctx.fillStyle = B.yellow;
      rrect(ctx, -324, -84, 648, 166, 28);
      ctx.fill();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.fillStyle = B.red;
      ctx.font = '800 94px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(val.toLocaleString('de-DE') + '+', 0, -14);
      ctx.fillStyle = B.brown;
      ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
      ctx.fillText('CỬA HÀNG TOÀN CẦU', 0, 48);
      ctx.restore();
      break;
    }

    // CUT 3: Authentic Bright Red-and-White MIXUE Street Kiosk
    case 'storefront_wide': {
      drawMixueKiosk(ctx, W * 0.5, H * 0.56, 1.18 * drift, globalT);
      // Clean minimal hook counter top-left
      ctx.save();
      ctx.globalAlpha = easeOutCubic(clamp(localT / 0.22, 0, 1));
      ctx.fillStyle = th.text;
      ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
      ctx.fillText('CỬA HÀNG TOÀN CẦU', 70, 178);
      ctx.fillStyle = B.red;
      ctx.font = '800 88px "Be Vietnam Pro", sans-serif';
      ctx.fillText('45.000+', 70, 266);
      ctx.restore();
      break;
    }

    // CUT 4: Mixue Cone-Tower Overtaking McDonald's with Snow King Crown!
    case 'vs_mcdonalds': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.54);
      ctx.scale(drift, drift);

      ctx.fillStyle = B.brown;
      rrect(ctx, -395, 255, 790, 12, 6);
      ctx.fill();

      const hMc = 420 * easeOutCubic(clamp(localT / 0.34, 0, 1));
      const hMx = 520 * easeOutCubic(clamp((localT - 0.10) / 0.38, 0, 1));

      // McDonald's Dark-Blue/Yellow bar
      ctx.fillStyle = B.blue;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 7;
      rrect(ctx, -295, 255 - hMc, 220, hMc, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = B.brown;
      ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("McDonald's", -185, 316);
      ctx.font = '800 46px "Be Vietnam Pro", sans-serif';
      ctx.fillText('41.800', -185, 224 - hMc);

      // Mixue Vivid Red Bar with Golden Crown popping on top!
      ctx.fillStyle = B.red;
      rrect(ctx, 75, 255 - hMx, 220, hMx, 18);
      ctx.fill();
      ctx.stroke();
      // White stripe detail on Mixue bar
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      rrect(ctx, 96, 275 - hMx, 30, Math.max(0, hMx - 40), 10);
      ctx.fill();

      ctx.fillStyle = B.red;
      ctx.font = '800 36px "Be Vietnam Pro", sans-serif';
      ctx.fillText('MIXUE', 185, 316);
      ctx.font = '800 56px "Be Vietnam Pro", sans-serif';
      ctx.fillText('45.000+', 185, 214 - hMx);

      // Golden Crown bouncing on top of Mixue tower!
      const crPop = easeOutBack(clamp((localT - 0.30) / 0.32, 0, 1));
      if (crPop > 0.01) {
        ctx.save();
        ctx.translate(185, 134 - hMx);
        ctx.scale(crPop, crPop);
        ctx.fillStyle = B.yellow;
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-48, 22); ctx.lineTo(-56, -24); ctx.lineTo(-20, 0); ctx.lineTo(0, -38);
        ctx.lineTo(20, 0); ctx.lineTo(56, -24); ctx.lineTo(48, 22);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    // CUT 5: Official MIXUE Hero Brand Badge + Snow King Waving!
    case 'mixue_plaque': {
      drawSnowKing(ctx, W * 0.5, H * 0.39, 1.10 * drift, { wave: globalT, prop: 'scepter' });
      ctx.save();
      ctx.translate(W * 0.5, H * 0.65);
      const sc = easeOutBack(clamp(localT / 0.32, 0, 1));
      ctx.scale(sc, sc);
      ctx.fillStyle = B.brown;
      rrect(ctx, -346, -104, 704, 222, 28);
      ctx.fill();
      ctx.fillStyle = B.red;
      rrect(ctx, -352, -112, 704, 222, 28);
      ctx.fill();
      ctx.strokeStyle = B.white;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.fillStyle = B.white;
      ctx.font = '800 124px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MIXUE', 0, -24);
      ctx.fillStyle = B.yellowLight;
      ctx.font = '800 30px "Be Vietnam Pro", sans-serif';
      ctx.fillText('SINCE 1997 · ICE CREAM & TEA', 0, 62);
      ctx.restore();
      break;
    }

    // CUT 6: REAL MIXUE PRODUCTS — Soft-Serve Cone (10.000Đ) & Iced Lemonade/Milk Tea Cup (25.000Đ)!
    case 'price_tags': {
      const k1 = easeOutBack(clamp(localT / 0.36, 0, 1));
      const k2 = easeOutBack(clamp((localT - 0.22) / 0.36, 0, 1));
      if (k1 > 0.01) {
        ctx.save();
        ctx.translate(W * 0.30, H * 0.46);
        ctx.scale(k1 * 0.88, k1 * 0.88);
        drawMixueCone(ctx, 0, 0, 1.0, 1.0, false);
        ctx.fillStyle = B.red;
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 6;
        rrect(ctx, -155, 378, 310, 96, 20);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = B.white;
        ctx.font = '800 46px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('10.000Đ', 0, 442);
        ctx.restore();
      }
      if (k2 > 0.01) {
        ctx.save();
        ctx.translate(W * 0.71, H * 0.50);
        ctx.scale(k2 * 0.88, k2 * 0.88);
        drawMixueCup(ctx, 0, 0, 1.0, 'lemonade', 'MIXUE');
        ctx.fillStyle = B.yellow;
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 6;
        rrect(ctx, -155, 280, 310, 96, 20);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = B.brown;
        ctx.font = '800 46px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('25.000Đ', 0, 344);
        ctx.restore();
      }
      break;
    }

    // CUT 7: ORIGINAL — Mixue Store Thermal POS Receipt Printing Out "KEM 10.000Đ → LÃI 10.000 TỶ!" (NO split-flap!)
    case 'splitflap_wide': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(drift, drift);

      // Red Mixue Receipt Printer Slot at top
      ctx.fillStyle = B.brown;
      rrect(ctx, -355, -420, 710, 118, 24);
      ctx.fill();
      ctx.fillStyle = B.yellow;
      rrect(ctx, -340, -405, 680, 44, 12);
      ctx.fill();
      ctx.fillStyle = B.brown;
      ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MIXUE POS · BILL #45000', 0, -374);
      ctx.fillStyle = '#090707';
      rrect(ctx, -308, -340, 616, 20, 8);
      ctx.fill();

      // Animated thermal receipt scrolling smoothly downward!
      const rollH = lerp(220, 720, easeOutCubic(clamp(localT / 0.55, 0, 1)));
      ctx.save();
      ctx.beginPath();
      ctx.rect(-320, -330, 640, 760);
      ctx.clip();

      ctx.fillStyle = B.white;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-290, -330);
      ctx.lineTo(290, -330);
      ctx.lineTo(290, -330 + rollH);
      // Zig-zag torn receipt teeth along bottom!
      const teeth = 16;
      const tw = 580 / teeth;
      for (let i = teeth; i >= 0; i--) {
        ctx.lineTo(-290 + i * tw, -330 + rollH + (i % 2 === 0 ? 0 : 22));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Receipt Contents
      ctx.fillStyle = B.red;
      ctx.font = '800 54px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MIXUE', 0, -255);
      ctx.strokeStyle = '#d8d0c8';
      ctx.setLineDash([10, 10]);
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-240, -210); ctx.lineTo(240, -210); ctx.stroke();
      ctx.setLineDash([]);

      ctx.textAlign = 'left';
      ctx.fillStyle = B.brown;
      ctx.font = '700 34px "Be Vietnam Pro", sans-serif';
      ctx.fillText('1x KEM ỐC QUẾ', -235, -142);
      ctx.fillText('1x TRÀ CHANH', -235, -78);
      ctx.textAlign = 'right';
      ctx.fillText('10.000Đ', 235, -142);
      ctx.fillText('20.000Đ', 235, -78);

      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-240, -28); ctx.lineTo(240, -28); ctx.stroke();

      // Highlighted Golden Profit Stamp at bottom of receipt!
      ctx.fillStyle = B.yellow;
      rrect(ctx, -245, 10, 490, 175, 18);
      ctx.fill();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = B.brown;
      ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
      ctx.fillText('LỢI NHUẬN MỖI NĂM', 0, 58);
      ctx.fillStyle = B.red;
      ctx.font = '800 76px "Be Vietnam Pro", sans-serif';
      ctx.fillText('10.000 TỶ', 0, 134);
      ctx.restore();
      ctx.restore();
      break;
    }

    // CUT 8: Crash-Zoom on Giant Mixue Profit Stamp "10.000 TỶ / NĂM"!
    case 'splitflap_macro': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      const sc = lerp(0.96, 1.12, easeOutCubic(p));
      ctx.scale(sc, sc);
      ctx.rotate(-0.04);

      ctx.fillStyle = B.brown;
      rrect(ctx, -405, -200, 822, 420, 34);
      ctx.fill();
      ctx.fillStyle = B.yellow;
      rrect(ctx, -415, -212, 822, 420, 34);
      ctx.fill();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.fillStyle = B.red;
      rrect(ctx, -372, -168, 736, 92, 18);
      ctx.fill();
      ctx.fillStyle = B.white;
      ctx.font = '800 40px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LỢI NHUẬN MIXUE MỖI NĂM', -4, -122);

      ctx.fillStyle = B.brown;
      ctx.font = '800 132px "Be Vietnam Pro", sans-serif';
      ctx.fillText('10.000 TỶ', -4, 38);
      ctx.fillStyle = B.red;
      ctx.font = '800 36px "Be Vietnam Pro", sans-serif';
      ctx.fillText('VND / NĂM', -4, 142);
      ctx.restore();
      break;
    }

    // CUT 9: ORIGINAL — Giant Mixue Cup Pouring Supply Crates & Ingredients! (NO coin chute!)
    case 'chute_top': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(drift, drift);
      // Red Mixue Factory Funnel pouring tea, milk, lemons & golden coins straight down!
      ctx.fillStyle = B.red;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-230, -380); ctx.lineTo(230, -380); ctx.lineTo(105, -155); ctx.lineTo(-105, -155);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = B.white;
      ctx.font = '800 48px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KHO MIXUE', 0, -275);

      // Streaming Mixue supply boxes + cups + milk cartons falling down
      const items = ['TRÀ', 'SỮA', 'LY', 'CHANH', 'KEM'];
      for (let i = 0; i < 12; i++) {
        const cp = (localT * 1.45 + i / 12) % 1;
        const ix = Math.sin(i * 3.7) * 145 * cp;
        const iy = lerp(-145, 315, cp);
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(cp * 3 + i);
        ctx.fillStyle = i % 3 === 0 ? B.red : i % 3 === 1 ? B.blue : B.white;
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 5;
        rrect(ctx, -44, -44, 88, 88, 14);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = i % 3 === 2 ? B.red : B.white;
        ctx.font = '800 22px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(items[i % items.length], 0, 2);
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    // CUT 10: ORIGINAL — Giant Transparent MIXUE Cup Split: 98% NGUYÊN LIỆU vs 2% BÁN KEM!
    case 'chute_split_98': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.52);
      ctx.scale(lerp(0.96, 1.03, p), lerp(0.96, 1.03, p));

      // Giant Clear Mixue Cup Container
      const cupPath = () => {
        ctx.beginPath();
        ctx.moveTo(-275, -310);
        ctx.lineTo(275, -310);
        ctx.lineTo(205, 330);
        ctx.quadraticCurveTo(0, 365, -205, 330);
        ctx.closePath();
      };

      cupPath();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();

      ctx.save();
      cupPath();
      ctx.clip();

      // Tiny 2% Ice-Cream Band at very bottom
      ctx.fillStyle = B.blue;
      ctx.fillRect(-300, 272, 600, 100);

      // Massive 98% Rising Vivid Red + Golden Supply Fill!
      const fillH = lerp(120, 560, easeOutCubic(clamp(localT / 0.52, 0, 1)));
      const g98 = ctx.createLinearGradient(0, 272 - fillH, 0, 272);
      g98.addColorStop(0, B.redLight);
      g98.addColorStop(1, B.red);
      ctx.fillStyle = g98;
      ctx.fillRect(-300, 272 - fillH, 600, fillH);

      // Floating Golden Ingredient Crates inside the 98% zone
      for (let i = 0; i < 10; i++) {
        const bx = -155 + (i % 4) * 102 + (i > 4 ? 25 : 0);
        const by = 185 - Math.floor(i / 4) * 110 + Math.sin(localT * 5 + i) * 6;
        ctx.fillStyle = 'rgba(249,191,44,0.28)';
        rrect(ctx, bx - 32, by - 32, 64, 64, 10);
        ctx.fill();
      }

      // Huge Bold Diegetic Typography INSIDE the cup!
      ctx.fillStyle = B.yellowLight;
      ctx.font = '800 154px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('98%', 0, -35);
      ctx.fillStyle = B.white;
      ctx.font = '800 44px "Be Vietnam Pro", sans-serif';
      ctx.fillText('BÁN NGUYÊN LIỆU', 0, 74);
      ctx.font = '700 28px "Be Vietnam Pro", sans-serif';
      ctx.fillText('CHO 45.000 CHỦ QUÁN', 0, 124);

      // Tiny 2% label at bottom
      ctx.fillStyle = B.white;
      ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
      ctx.fillText('BÁN KEM: 2%', 0, 314);
      ctx.restore();

      // Cup Outline + Red Lid + Straw
      cupPath();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.fillStyle = B.yellow;
      rrect(ctx, -298, -342, 596, 44, 20);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    // CUT 11: Dramatic Red Stamp Slam over "2% BÁN KEM"
    case 'chute_2pct_cross': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(lerp(0.98, 1.07, p), lerp(0.98, 1.07, p));

      ctx.fillStyle = B.brown;
      rrect(ctx, -335, -220, 682, 452, 30);
      ctx.fill();
      ctx.fillStyle = B.white;
      rrect(ctx, -345, -230, 682, 452, 30);
      ctx.fill();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 10;
      ctx.stroke();

      drawMixueCone(ctx, -205, 8, 0.54, 1.0, false);

      ctx.fillStyle = B.blue;
      ctx.font = '800 36px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DOANH THU BÁN KEM', 85, -78);
      ctx.fillStyle = B.brown;
      ctx.font = '800 146px "Be Vietnam Pro", sans-serif';
      ctx.fillText('2%', 85, 76);

      // Bold Red "X" Cross drawing across!
      const sl = easeOutCubic(clamp((localT - 0.06) / 0.25, 0, 1));
      ctx.strokeStyle = B.red;
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-275, 160);
      ctx.lineTo(lerp(-275, 275, sl), lerp(160, -160, sl));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-275, -160);
      ctx.lineTo(lerp(-275, 275, sl), lerp(-160, 160, sl));
      ctx.stroke();
      ctx.restore();
      break;
    }

    // CUT 12: Bright Mixue Central Mega-Factory + 3 Popping Ingredient Crates (TRÀ · SỮA · LY NHỰA)
    case 'factory_elev': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(drift, drift);

      // Clean Red-and-White Mixue Factory Silhouettes + Silos
      ctx.fillStyle = B.white;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-360, 125);
      ctx.lineTo(-360, -100);
      ctx.lineTo(-220, -210); ctx.lineTo(-220, -100);
      ctx.lineTo(-80, -210); ctx.lineTo(-80, -100);
      ctx.lineTo(60, -210); ctx.lineTo(60, -100);
      ctx.lineTo(360, -100); ctx.lineTo(360, 125);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Red Mixue Factory Roof Banner
      ctx.fillStyle = B.red;
      rrect(ctx, -360, -100, 720, 62, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = B.white;
      ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NHÀ MÁY TỰ CHỦ MIXUE', 0, -58);

      // Twin Red-Striped Silo Chimneys
      for (const sx of [205, 290]) {
        ctx.fillStyle = B.red;
        rrect(ctx, sx - 24, -295, 48, 195, 10);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = B.white;
        ctx.fillRect(sx - 21, -245, 42, 22);
      }

      // Bright Blue Factory Windows
      for (let wx = -315; wx <= 245; wx += 110) {
        ctx.fillStyle = '#9fdcff';
        rrect(ctx, wx, -12, 76, 84, 10);
        ctx.fill(); ctx.stroke();
      }

      // 3 Vibrant Popping Ingredient Badges
      const badges = [
        { txt: 'TRÀ', bg: B.mint, fg: B.white, x: -245, at: 0.04 },
        { txt: 'SỮA', bg: B.blue, fg: B.white, x: 0, at: 0.22 },
        { txt: 'LY NHỰA', bg: B.red, fg: B.white, x: 245, at: 0.40 },
      ];
      for (const bd of badges) {
        const s = easeOutBack(clamp((localT - bd.at) / 0.28, 0, 1));
        if (s > 0.01) {
          ctx.save();
          ctx.translate(bd.x, 255);
          ctx.scale(s, s);
          ctx.fillStyle = B.brown;
          rrect(ctx, -106, -42, 218, 96, 18);
          ctx.fill();
          ctx.fillStyle = bd.bg;
          rrect(ctx, -110, -48, 218, 96, 18);
          ctx.fill();
          ctx.strokeStyle = B.brown; ctx.lineWidth = 6; ctx.stroke();
          ctx.fillStyle = bd.fg;
          ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(bd.txt, -1, 2);
          ctx.restore();
        }
      }
      ctx.restore();
      break;
    }

    // CUT 13: Mixue Red-and-Gold Cup & Crate Stamping Conveyor
    case 'stamp_conveyor': {
      const period = dur * 0.30;
      let stampY = -235;
      let impact = 0;
      for (let j = 0; j < 3; j++) {
        const hit = 0.18 + j * period;
        const dt = localT - hit;
        if (dt > -0.14 && dt < 0.28) {
          if (dt <= 0) {
            const k = (dt + 0.14) / 0.14;
            stampY = lerp(-235, -35, k * k * k);
          } else {
            stampY = lerp(-35, -235, easeOutCubic(dt / 0.28));
          }
          if (Math.abs(dt) < 0.07) impact = 1 - Math.abs(dt) / 0.07;
        }
      }

      ctx.save();
      ctx.translate(W * 0.5 + Math.sin(localT * 90) * impact * 12, H * 0.52 + impact * 16);

      // Twin Golden Pillars
      for (const px of [-248, 248]) {
        ctx.fillStyle = goldGrad(ctx, px - 22, -460, px + 22, 250);
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 7;
        rrect(ctx, px - 22, -460, 44, 710, 10);
        ctx.fill(); ctx.stroke();
      }

      // Conveyor Belt
      ctx.fillStyle = B.brown;
      rrect(ctx, -490, 220, 980, 82, 16);
      ctx.fill();
      ctx.strokeStyle = B.yellow; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = B.yellow;
      for (let i = 0; i < 12; i++) {
        const cx2 = (((i / 12 + localT * 0.38) % 1) * 940) - 470;
        ctx.fillRect(cx2, 226, 12, 70);
      }

      // Raw Kraft Crates -> Stamped Vivid Red MIXUE Crates!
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
        ctx.fillStyle = stamped ? B.red : '#f0c482';
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 7;
        rrect(ctx, -86, -170, 172, 170, 16);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = stamped ? B.white : B.brown;
        ctx.font = '800 34px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stamped ? 'MIXUE' : lbl, 0, -90);
        if (stamped) {
          ctx.fillStyle = B.yellowLight;
          ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
          ctx.fillText(lbl, 0, -46);
        }
        ctx.restore();
      });

      // Giant Mixue Golden Stamp Press
      ctx.save();
      ctx.translate(0, stampY);
      ctx.fillStyle = B.white;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 7;
      ctx.fillRect(-38, -420, 76, 300);
      ctx.strokeRect(-38, -420, 76, 300);
      ctx.fillStyle = goldGrad(ctx, -185, -140, 185, 90);
      rrect(ctx, -185, -140, 370, 220, 22);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = B.red;
      ctx.font = '800 144px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('M', 0, -24);
      ctx.restore();

      if (impact > 0.05) {
        const fg = ctx.createRadialGradient(0, 120, 10, 0, 120, 340);
        fg.addColorStop(0, `rgba(255,240,165,${impact * 0.75})`);
        fg.addColorStop(1, 'rgba(255,220,100,0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(0, 120, 340, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      break;
    }

    // CUT 14: ORIGINAL — Mixue Cold-Chain Truck Fleet Fanning Out from Central Hub!
    case 'map_network': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);
      ctx.scale(drift, drift);

      // Glowing yellow delivery radar rings
      ctx.strokeStyle = 'rgba(255,230,130,0.28)';
      ctx.lineWidth = 4;
      for (const r of [160, 300, 440]) {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      }

      // 16 Radial Routes with Mini White/Gold Store Pins
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + 0.15;
        const dist = 250 + (i % 2) * 165;
        const k = easeOutCubic(clamp((p - (i / 16) * 0.45) / 0.30, 0, 1));
        if (k <= 0) continue;
        ctx.strokeStyle = B.yellowLight;
        ctx.lineWidth = 6;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * dist * k, Math.sin(ang) * dist * k);
        ctx.stroke();
        ctx.setLineDash([]);
        if (k > 0.7) {
          ctx.fillStyle = B.white;
          ctx.strokeStyle = B.brown;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, 18, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
      }

      // 2 Animated Red Mixue Cold-Chain Trucks racing left & right!
      drawMixueTruck(ctx, lerp(60, 290, easeOutCubic(p)), -195, 0.72, false);
      drawMixueTruck(ctx, lerp(-60, -290, easeOutCubic(p)), 205, 0.72, true);

      // Central Golden Mixue Warehouse Hub
      ctx.fillStyle = B.yellow;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = B.red;
      ctx.font = '800 72px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('M', 0, 4);
      ctx.restore();
      break;
    }

    // CUT 15: ORIGINAL — MIXUE SCALE FLYWHEEL RING (NO brass gears!)
    case 'gears_wide': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);
      ctx.scale(drift, drift);

      // Rotating Kinetic 3-Arrow Brand Flywheel Ring
      const rot = globalT * 0.65;
      ctx.save();
      ctx.rotate(rot);
      const R = 320;
      const segCols = [B.red, B.blue, B.white];
      for (let i = 0; i < 3; i++) {
        const a0 = (i * Math.PI * 2) / 3 + 0.14;
        const a1 = ((i + 1) * Math.PI * 2) / 3 - 0.18;
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 58;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
        ctx.strokeStyle = segCols[i];
        ctx.lineWidth = 44;
        ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();

        // Arrowhead at a1
        const ax = Math.cos(a1) * R;
        const ay = Math.sin(a1) * R;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(a1 + Math.PI / 2);
        ctx.fillStyle = segCols[i];
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, -44); ctx.lineTo(36, 16); ctx.lineTo(-36, 16);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 3 Crisp Brand Pill Nodes around the flywheel (always upright!)
      const nodes = [
        { x: 0, y: -335, title: '45.000 QUÁN', bg: B.red, fg: B.white },
        { x: 252, y: 205, title: 'MUA SỈ KHỔNG LỒ', bg: B.blue, fg: B.white },
        { x: -252, y: 205, title: 'GIÁ VỐN SIÊU RẺ', bg: B.white, fg: B.red },
      ];
      for (const nd of nodes) {
        ctx.fillStyle = B.brown;
        rrect(ctx, nd.x - 160, nd.y - 42, 326, 90, 22);
        ctx.fill();
        ctx.fillStyle = nd.bg;
        rrect(ctx, nd.x - 164, nd.y - 48, 326, 90, 22);
        ctx.fill();
        ctx.strokeStyle = B.brown; ctx.lineWidth = 7; ctx.stroke();
        ctx.fillStyle = nd.fg;
        ctx.font = '800 29px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(nd.title, nd.x, nd.y - 2);
      }

      // Snow King smiling in the center of the flywheel!
      drawSnowKing(ctx, 0, 12, 0.72, { wave: globalT, prop: 'scepter' });
      ctx.restore();
      break;
    }

    // CUT 16: ORIGINAL — Big Pop-Vector "GIÁ VỐN RẺ KỶ LỤC" Downward Price Tag Meter!
    case 'gears_macro': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(lerp(0.95, 1.06, p), lerp(0.95, 1.06, p));

      // Giant Red Downward Price-Drop Arrow
      const dropY = lerp(-120, 35, easeOutBack(clamp(localT / 0.45, 0, 1)));
      ctx.save();
      ctx.translate(0, dropY);
      ctx.fillStyle = B.brown;
      ctx.beginPath();
      ctx.moveTo(-140, -295); ctx.lineTo(156, -295); ctx.lineTo(156, -5);
      ctx.lineTo(278, -5); ctx.lineTo(8, 295); ctx.lineTo(-262, -5); ctx.lineTo(-140, -5);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = B.yellow;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-148, -305); ctx.lineTo(148, -305); ctx.lineTo(148, -15);
      ctx.lineTo(270, -15); ctx.lineTo(0, 285); ctx.lineTo(-270, -15); ctx.lineTo(-148, -15);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.fillStyle = B.red;
      ctx.font = '800 72px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('GIÁ VỐN', 0, -165);
      ctx.fillStyle = B.brown;
      ctx.font = '800 108px "Be Vietnam Pro", sans-serif';
      ctx.fillText('SIÊU RẺ', 0, -55);
      ctx.restore();
      ctx.restore();
      break;
    }

    // CUT 17: Crisp Bright Brand Cost-Curve Chart (Competitor vs Mixue Plunging Curve)
    case 'cost_curve': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);

      ctx.fillStyle = B.brown;
      rrect(ctx, -432, -295, 876, 612, 28);
      ctx.fill();
      ctx.fillStyle = B.white;
      rrect(ctx, -440, -305, 876, 612, 28);
      ctx.fill();
      ctx.strokeStyle = B.brown; ctx.lineWidth = 9; ctx.stroke();

      // Light grid
      ctx.strokeStyle = 'rgba(11,48,142,0.10)';
      ctx.lineWidth = 3;
      for (let gx = -330; gx <= 330; gx += 110) { ctx.beginPath(); ctx.moveTo(gx, -235); ctx.lineTo(gx, 215); ctx.stroke(); }
      for (let gy = -200; gy <= 200; gy += 100) { ctx.beginPath(); ctx.moveTo(-360, gy); ctx.lineTo(360, gy); ctx.stroke(); }

      // Competitor high flat line
      ctx.setLineDash([16, 12]);
      ctx.strokeStyle = B.blue;
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-340, -135); ctx.lineTo(340, -110); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = B.blue;
      ctx.font = '800 30px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('GIÁ VỐN ĐỐI THỦ', 330, -160);

      // Mixue Plunging Vivid Red Curve!
      const prog = easeOutCubic(clamp(localT / (dur * 0.62), 0, 1));
      ctx.strokeStyle = B.red;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      let ex = -340, ey = -110;
      for (let i = 0; i <= 40; i++) {
        const u = (i / 40) * prog;
        const x = lerp(-340, 340, u);
        const y = -110 + Math.pow(u, 0.72) * 285;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        ex = x; ey = y;
      }
      ctx.stroke();

      ctx.fillStyle = B.yellow;
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(ex, ey, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = B.red;
      ctx.font = '800 36px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('MIXUE · 45.000 QUÁN', 330, 238);
      ctx.restore();
      break;
    }

    // CUT 18: Push-in on Mixue Kiosk ("Khách tưởng là tiệm kem...")
    case 'storefront_zoom': {
      drawMixueKiosk(ctx, W * 0.5, H * 0.54, lerp(1.42, 1.58, p), globalT);
      break;
    }

    // CUT 19: ORIGINAL PUNCHLINE — SNOW KING HOLDING GIANT GOLDEN SHOVEL! ("Bán xẻng cho người đào vàng" — NO glass cloche!)
    case 'cloche_drop': {
      // Glowing golden burst aura behind Snow King
      const aura = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.48, 440);
      aura.addColorStop(0, 'rgba(255,230,120,0.45)');
      aura.addColorStop(1, 'rgba(255,230,120,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H);

      // Stacked Mixue Supply Crates cleanly flanking Snow King
      for (const [bx, by, col] of [[182, 1185, B.red], [888, 1185, B.yellow]]) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = col;
        ctx.strokeStyle = B.brown;
        ctx.lineWidth = 7;
        rrect(ctx, -76, -76, 152, 152, 18);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = col === B.red ? B.white : B.brown;
        ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('MIXUE', 0, 0);
        ctx.restore();
      }

      const heroPop = easeOutBack(clamp(localT / 0.36, 0, 1));
      drawSnowKing(ctx, W * 0.48, H * 0.50, 1.22 * heroPop, { wave: globalT, prop: 'shovel' });
      break;
    }

    // CUT 20: ORIGINAL — Macro Push on Stamped Mixue Franchise Supply Crate "98% NGUYÊN LIỆU"
    case 'cloche_tag_98': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(lerp(0.95, 1.08, easeOutCubic(p)), lerp(0.95, 1.08, easeOutCubic(p)));

      // Big Golden-and-White Mixue Franchise Supply Crate
      ctx.fillStyle = B.brown;
      rrect(ctx, -350, -295, 714, 604, 34);
      ctx.fill();
      ctx.fillStyle = B.yellow;
      rrect(ctx, -360, -305, 714, 604, 34);
      ctx.fill();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 10;
      ctx.stroke();

      // Red Shipping Tape Band
      ctx.fillStyle = B.red;
      ctx.fillRect(-355, -240, 704, 96);
      ctx.fillStyle = B.white;
      ctx.font = '800 44px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('MIXUE SUPPLY CHAIN', -3, -192);

      // Giant Stamped 98% Seal
      ctx.fillStyle = B.brown;
      ctx.font = '800 185px "Be Vietnam Pro", sans-serif';
      ctx.fillText('98%', -3, 25);
      ctx.fillStyle = B.red;
      ctx.font = '800 48px "Be Vietnam Pro", sans-serif';
      ctx.fillText('NGUYÊN LIỆU NHƯỢNG QUYỀN', -3, 165);
      ctx.restore();
      break;
    }

    // CUT 21: Snow King Winking with Orbiting Ice-Cream Cones & Lemonade Cups
    case 'cloche_pull': {
      drawMixueCone(ctx, W * 0.21, H * 0.42, 0.58, 1.0, false);
      drawMixueCup(ctx, W * 0.80, H * 0.44, 0.62, 'lemonade', 'MIXUE');
      drawSnowKing(ctx, W * 0.5, H * 0.52, 1.24 * lerp(1.06, 0.98, p), { wave: globalT, prop: 'scepter', wink: true });
      break;
    }

    // CUT 22: Grand MIXUE Brand Finale Collage + Clean White CTA!
    case 'gallery_mosaic':
    default: {
      const sc = lerp(1.08, 0.96, easeOutCubic(p));
      ctx.save();
      ctx.translate(W * 0.5, H * 0.59);
      ctx.scale(sc, sc);
      drawMixueKiosk(ctx, -230, -120, 0.48, globalT);
      drawMixueCup(ctx, 275, -135, 0.62, 'lemonade', 'MIXUE');
      drawMixueTruck(ctx, -210, 255, 0.72, false);
      drawSnowKing(ctx, 215, 195, 0.78, { wave: globalT, prop: 'shovel', wink: true });
      ctx.restore();

      const a = easeOutCubic(clamp(localT / 0.35, 0, 1));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(255,243,184,0.95)';
      ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
      ctx.fillText('GỬI CHO ĐỨA BẠN', 72, 190);
      ctx.fillStyle = B.white;
      ctx.font = '800 48px "Be Vietnam Pro", sans-serif';
      ctx.fillText('hay uống Mixue', 72, 252);
      ctx.fillText('xem bí mật kem 10.000đ', 72, 310);
      ctx.restore();
      break;
    }
  }

  drawSparkBurst(ctx, localT, sceneName);
}

// =========================================================================
// BRAND STICKER KARAOKE SUBTITLES (Crisp, Compact, Readable on Every Cut)
// =========================================================================
function drawCaptions(ctx, t, captions) {
  const line = captions.find(c => t >= c.start - 0.03 && t <= c.end);
  if (!line) return;
  const words = line.words;

  ctx.save();
  ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
  ctx.textBaseline = 'middle';
  const padX = 14, gap = 12;
  const metrics = words.map(w => ({ ...w, tw: ctx.measureText(w.word).width }));
  const totW = metrics.reduce((a, m) => a + m.tw + padX * 2, 0) + gap * (metrics.length - 1);
  const maxW = W - 120;
  const sc = totW > maxW ? maxW / totW : 1.0;

  ctx.translate(W / 2, 1665);
  ctx.scale(sc, sc);
  let cx = -totW / 2;

  for (const m of metrics) {
    const bw = m.tw + padX * 2;
    const bh = 54;
    const active = t >= m.start && t < m.end;
    const past = t >= m.end;

    if (active) {
      const pop = 1 + (1 - clamp((t - m.start) / 0.08, 0, 1)) * 0.12;
      ctx.save();
      ctx.translate(cx + bw / 2, 0);
      ctx.scale(pop, pop);
      let bg = B.white, fg = B.brown;
      if (m.emph === 'gold') { bg = B.yellow; fg = B.brown; }
      else if (m.emph === 'red') { bg = B.red; fg = B.white; }
      ctx.fillStyle = 'rgba(35,24,21,0.85)';
      rrect(ctx, -bw / 2 + 2, -bh / 2 + 7, bw, bh, 12);
      ctx.fill();
      ctx.fillStyle = bg;
      rrect(ctx, -bw / 2, -bh / 2, bw, bh, 12);
      ctx.fill();
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.fillText(m.word, 0, 2);
      ctx.restore();
    } else {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = B.brown;
      ctx.lineWidth = 9;
      ctx.globalAlpha = past ? 1 : 0.85;
      ctx.strokeText(m.word, cx + bw / 2, 2);
      ctx.fillStyle = m.emph === 'gold' ? B.yellow : m.emph === 'red' ? '#ff4d5a' : B.white;
      ctx.fillText(m.word, cx + bw / 2, 2);
      ctx.restore();
    }
    cx += bw + gap;
  }
  ctx.restore();
}

// =========================================================================
// MAIN COMPOSITOR (Fast Whip-Pan Motion Blur + Crash Zoom + White Strobe)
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

  function renderAtTime(t) {
    let cIdx = tl.cuts.findIndex(c => t >= c.start && t < c.end);
    if (cIdx < 0) cIdx = tl.cuts.length - 1;
    const cut = tl.cuts[cIdx];
    const prevCut = cIdx > 0 ? tl.cuts[cIdx - 1] : null;
    const localT = Math.max(0, t - cut.start);
    const dur = Math.max(0.1, cut.end - cut.start);

    ctxCur.clearRect(0, 0, W, H);
    renderSceneContent(ctxCur, cut.scene, localT, dur, t);

    const transDur = 0.16;
    ctx.clearRect(0, 0, W, H);
    if (prevCut && localT < transDur && (cut.trans === 'whip_left' || cut.trans === 'whip_up')) {
      const prevDur = Math.max(0.1, prevCut.end - prevCut.start);
      ctxPrev.clearRect(0, 0, W, H);
      renderSceneContent(ctxPrev, prevCut.scene, prevDur, prevDur, t);

      const u = easeOutExpo(localT / transDur);
      const isLeft = cut.trans === 'whip_left';
      const blurAmp = (1 - u) * 75;
      ctx.save();
      const bdx = isLeft ? -u * W : 0;
      const bdy = isLeft ? 0 : -u * H;
      ctx.drawImage(offPrev, bdx, bdy);
      ctx.drawImage(offCur, bdx + (isLeft ? W : 0), bdy + (isLeft ? 0 : H));
      [-1, 1].forEach(tap => {
        ctx.globalAlpha = 0.28;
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

    if (cut.trans === 'flash' && localT < 0.20) {
      const fa = (1 - localT / 0.20) * 0.85;
      ctx.fillStyle = `rgba(255,255,255,${fa})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle warm edge vignette (keeps center bright and vivid)
    const vig = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.34, W / 2, H * 0.48, H * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(35,24,21,0.18)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    drawCaptions(ctx, t, tl.captions);
  }

  const renderAtFrame = fIdx => renderAtTime(fIdx / tl.fps);
  window.__TIMELINE__ = tl;
  window.__renderFrame = renderAtFrame;
  window.seek = renderAtTime;
  renderAtTime(0);
  window.__READY__ = true;
}

window.ready = init();

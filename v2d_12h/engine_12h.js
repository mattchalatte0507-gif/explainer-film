// =========================================================================
// "NẾU 1 NGÀY CHỈ CÒN 12 TIẾNG?" — 2D VIETNAMESE COMEDY MOTION ENGINE
// Full HD 1080x1920 @ 30fps | 26 original cartoon-editorial cuts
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

// Bright Everyday-Life Pop Palette (follows the rhythm of Morning -> Noon -> Rush -> Night -> Weekend!)
const C = {
  ink: '#1a1d2e',
  white: '#ffffff',
  cream: '#fff8ec',
  sun: '#ffd166',
  amber: '#ff9f1c',
  orange: '#ff6b35',
  coral: '#ff476c',
  coralDeep: '#d6284c',
  sky: '#2ec4f1',
  skyLight: '#b3efff',
  indigo: '#3a2ec9',
  night: '#1b1d52',
  mint: '#1cc98e',
  mintLight: '#a9f7db',
  skin: '#ffdbb8',
  hair: '#1f2336',
  coffee: '#7a4526',
  pho: '#f5cb78',
};

const BG_PRESET = {
  SUN:   { a: '#f5a600', b: '#ffe88a', pop: C.coral, text: C.ink, ray: 'rgba(255,255,255,0.24)', dot: 'rgba(26,29,46,0.07)' },
  ORG:   { a: '#ea5822', b: '#ffb578', pop: C.sun, text: C.white, ray: 'rgba(255,255,255,0.16)', dot: 'rgba(26,29,46,0.07)' },
  SKY:   { a: '#0095d9', b: '#8de4ff', pop: C.sun, text: C.ink, ray: 'rgba(255,255,255,0.20)', dot: 'rgba(26,29,46,0.06)' },
  CORAL: { a: '#d9234b', b: '#ff7a96', pop: C.sun, text: C.white, ray: 'rgba(255,255,255,0.13)', dot: 'rgba(26,29,46,0.08)' },
  NIGHT: { a: '#15184a', b: '#4540c9', pop: C.sun, text: C.white, ray: 'rgba(255,255,255,0.09)', dot: 'rgba(255,255,255,0.06)' },
  MINT:  { a: '#099c6b', b: '#89f5cc', pop: C.coral, text: C.ink, ray: 'rgba(255,255,255,0.20)', dot: 'rgba(26,29,46,0.06)' },
  CREAM: { a: '#ffe2b8', b: '#ffffff', pop: C.coral, text: C.ink, ray: 'rgba(255,159,28,0.18)', dot: 'rgba(255,71,108,0.06)' },
};

const SCENE_BG = {
  alarm_snooze: 'SUN',
  clock_12h_warp: 'CORAL',
  bed_shock_jump: 'SKY',
  traffic_jam_vn: 'ORG',
  laptop_loading: 'SKY',
  lunch_bell_ring: 'SUN',
  pho_bowl_steam: 'CREAM',
  lunchbox_push: 'MINT',
  iced_coffee_night: 'NIGHT',
  boss_chat_ping: 'CORAL',
  countdown_3h: 'ORG',
  keyboard_fire: 'NIGHT',
  calendar_month_flip: 'SUN',
  wallet_empty_fly: 'CORAL',
  landlord_knock: 'ORG',
  popcorn_date: 'CREAM',
  midnight_chime: 'NIGHT',
  couple_run_home: 'SKY',
  tiktok_bed_glow: 'NIGHT',
  scroll_one_more: 'CORAL',
  sunrise_rooster: 'SUN',
  calendar_730_days: 'SKY',
  weekend_2x_party: 'MINT',
  confetti_dance: 'SUN',
  hug_clock_24h: 'SKY',
  collage_cta_12h: 'ORG',
};

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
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
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBackdrop(ctx, sceneName, globalT, sunset = false) {
  const th = BG_PRESET[SCENE_BG[sceneName] || 'SUN'];
  if (sunset) {
    const lg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    lg.addColorStop(0, '#ff476c');
    lg.addColorStop(0.42, '#ff8e3c');
    lg.addColorStop(0.78, '#ffd166');
    lg.addColorStop(1, '#fff3bf');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.46, 60, W * 0.5, H * 0.46, H * 0.84);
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
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, H * 1.25, a0, a0 + Math.PI / rays);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Bottom comic halftone dots
  ctx.fillStyle = th.dot;
  for (let y = H * 0.72; y < H; y += 36) {
    const k = (y - H * 0.72) / (H * 0.28);
    for (let x = ((y / 36) % 2) * 18; x < W; x += 36) {
      ctx.beginPath(); ctx.arc(x, y, 2 + k * 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Floating playful doodles (stars, rings, squiggles)
  const rnd = rng32(hashStr(sceneName));
  for (let i = 0; i < 14; i++) {
    const bx = rnd() * W, by = rnd() * H * 0.88;
    const s = 14 + rnd() * 24;
    const kind = Math.floor(rnd() * 4);
    const sp = 0.5 + rnd() * 0.7;
    const x = bx + Math.sin(globalT * sp + i) * 18;
    const y = by + Math.cos(globalT * sp * 0.8 + i * 1.5) * 16;
    const col = i % 3 === 0 ? th.pop : i % 3 === 1 ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.35)';
    ctx.save();
    ctx.translate(x, y); ctx.rotate(globalT * sp + i);
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
    if (kind === 0) { drawStar(ctx, 0, 0, s * 0.55, 0); ctx.fill(); }
    else if (kind === 1) { ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.stroke(); }
    else if (kind === 2) { ctx.beginPath(); ctx.moveTo(-s * 0.6, 0); ctx.quadraticCurveTo(-s * 0.3, -s * 0.45, 0, 0); ctx.quadraticCurveTo(s * 0.3, s * 0.45, s * 0.6, 0); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

// =========================================================================
// ORIGINAL EXPRESSIVE CARTOON CHARACTER & PROPS
// =========================================================================

// Cute Vietnamese Office Worker / Student Hero (mood: 'happy' | 'shock' | 'panic' | 'sleepy' | 'cry' | 'phone')
function drawHero(ctx, cx, cy, scale = 1.0, mood = 'happy', shirt = '#2ec4f1', t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Body / Hoodie
  ctx.fillStyle = shirt;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8;
  rrect(ctx, -95, 55, 190, 170, 56);
  ctx.fill(); ctx.stroke();
  // White collar / hoodie strings
  ctx.fillStyle = C.white;
  ctx.beginPath(); ctx.moveTo(-36, 55); ctx.lineTo(0, 96); ctx.lineTo(36, 55); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Head
  ctx.fillStyle = mood === 'phone' ? '#d8eeff' : C.skin;
  ctx.beginPath(); ctx.ellipse(0, -32, 108, 102, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Stylish dark hair tuft
  ctx.fillStyle = C.hair;
  ctx.beginPath();
  ctx.arc(0, -56, 106, Math.PI * 0.96, Math.PI * 2.04);
  ctx.quadraticCurveTo(55, -82, 15, -104);
  ctx.quadraticCurveTo(-25, -72, -104, -56);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = mood === 'panic' ? 'rgba(255,71,108,0.45)' : 'rgba(255,120,130,0.35)';
  ctx.beginPath(); ctx.ellipse(-60, -10, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(60, -10, 18, 11, 0, 0, Math.PI * 2); ctx.fill();

  // Eyes & Mouth by mood
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  if (mood === 'shock' || mood === 'panic') {
    for (const ex of [-38, 38]) {
      ctx.fillStyle = C.white;
      ctx.beginPath(); ctx.arc(ex, -32, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(ex, -32, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Wide open shocked mouth
    ctx.fillStyle = C.coral;
    ctx.beginPath(); ctx.ellipse(0, 24, 24, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Sweat drop!
    ctx.fillStyle = C.sky;
    ctx.beginPath();
    ctx.moveTo(86, -65); ctx.quadraticCurveTo(106, -32, 86, -24); ctx.quadraticCurveTo(66, -32, 86, -65);
    ctx.fill(); ctx.stroke();
  } else if (mood === 'sleepy' || mood === 'phone') {
    // Dark eye bags!
    ctx.strokeStyle = 'rgba(76,58,227,0.45)'; ctx.lineWidth = 6;
    for (const ex of [-38, 38]) {
      ctx.beginPath(); ctx.arc(ex, -22, 16, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
    if (mood === 'sleepy') {
      ctx.beginPath(); ctx.moveTo(-54, -32); ctx.lineTo(-22, -32); ctx.moveTo(22, -32); ctx.lineTo(54, -32); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 22, 16, 0, Math.PI * 2); ctx.fillStyle = C.coral; ctx.fill(); ctx.stroke();
    } else {
      for (const ex of [-38, 38]) {
        ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(ex, -34, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = C.skyLight; ctx.beginPath(); ctx.arc(ex - 3, -38, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.moveTo(-18, 18); ctx.quadraticCurveTo(0, 28, 18, 18); ctx.stroke();
    }
  } else if (mood === 'cry') {
    // Waterfall cartoon tears!
    ctx.fillStyle = C.sky;
    ctx.fillRect(-48, -22, 20, 75);
    ctx.fillRect(28, -22, 20, 75);
    ctx.beginPath(); ctx.moveTo(-52, -36); ctx.lineTo(-24, -26); ctx.moveTo(52, -36); ctx.lineTo(24, -26); ctx.stroke();
    ctx.fillStyle = C.coral;
    ctx.beginPath(); ctx.arc(0, 28, 22, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    // Happy / beaming
    for (const ex of [-38, 38]) {
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(ex, -34, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.white;
      ctx.beginPath(); ctx.arc(ex - 3, -38, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 4, 28, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  ctx.restore();
}

// Universal auto-fit text helper: guarantees text ALWAYS fits inside maxW with crisp readability!
function fitText(ctx, text, x, y, maxW, baseSize, weight = 800) {
  let sz = baseSize;
  ctx.font = `${weight} ${sz}px "Be Vietnam Pro", sans-serif`;
  const w = ctx.measureText(text).width;
  if (w > maxW && w > 0) {
    sz = Math.max(14, Math.floor(sz * (maxW / w)));
    ctx.font = `${weight} ${sz}px "Be Vietnam Pro", sans-serif`;
  }
  ctx.fillText(text, x, y);
}

// Retro Twin-Bell Alarm Clock
function drawClock(ctx, cx, cy, r, hourAng, minAng, label = '12H', bodyCol = C.coral) {
  ctx.save();
  ctx.translate(cx, cy);

  // Twin bells & feet
  ctx.fillStyle = C.sun;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 8;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * 0.62);
    ctx.beginPath(); ctx.arc(0, -r * 1.02, r * 0.32, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(s * r * 0.55, r * 0.82); ctx.lineTo(s * r * 0.78, r * 1.12); ctx.stroke();
  }

  // Outer ring & white face
  ctx.fillStyle = bodyCol;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.white;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 12 tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? C.coral : C.ink;
    ctx.lineWidth = i % 3 === 0 ? 8 : 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
    ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.stroke();
  }

  // Badge label inside clock (auto-fitted!)
  if (label) {
    const pw = r * 0.88;
    const ph = r * 0.30;
    ctx.fillStyle = C.sun;
    rrect(ctx, -pw / 2, r * 0.24, pw, ph, 12);
    ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(ctx, label, 0, r * 0.24 + ph / 2 + 1, pw - 22, Math.round(r * 0.18));
  }

  // Hands
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hourAng) * r * 0.44, Math.sin(hourAng) * r * 0.44); ctx.stroke();
  ctx.strokeStyle = C.coral; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(minAng) * r * 0.64, Math.sin(minAng) * r * 0.64); ctx.stroke();
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Sticker Badge Helper (auto-fits text cleanly inside padding, never overflows!)
function drawBadge(ctx, cx, cy, w, h, bg, fg, text, fontSize = 44) {
  ctx.save();
  ctx.translate(cx, cy);
  const bw = Math.min(w, W - 76);
  ctx.fillStyle = C.ink;
  rrect(ctx, -bw / 2 + 6, -h / 2 + 8, bw, h, 22);
  ctx.fill();
  ctx.fillStyle = bg;
  rrect(ctx, -bw / 2, -h / 2, bw, h, 22);
  ctx.fill();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  fitText(ctx, text, 0, 2, bw - 56, fontSize);
  ctx.restore();
}

// =========================================================================
// ALL 26 ORIGINAL COMEDY CUTS!
// =========================================================================
function renderSceneContent(ctx, sceneName, localT, dur, globalT) {
  const p = clamp(localT / Math.max(0.05, dur), 0, 1);
  const drift = lerp(1.0, 1.055, easeInOutCubic(p));

  drawBackdrop(ctx, sceneName, globalT, sceneName === 'collage_cta_12h');

  switch (sceneName) {
    // 1. Alarm Clock Ringing + Giant "SNOOZE +5 PHÚT" button!
    case 'alarm_snooze': {
      const shake = Math.sin(localT * 52) * 14;
      drawClock(ctx, W * 0.5 + shake, H * 0.45, 235, -Math.PI / 2, -Math.PI / 2 + localT * 1.2, '06:00', C.coral);
      // Giant SNOOZE button bouncing below
      const sc = easeOutBack(clamp((localT - 0.12) / 0.30, 0, 1));
      ctx.save();
      ctx.translate(W * 0.5, H * 0.67);
      ctx.scale(sc, sc);
      drawBadge(ctx, 0, 0, 560, 124, C.white, C.coral, 'NGỦ THÊM +5 PHÚT', 44);
      ctx.restore();
      break;
    }

    // 2. Clock hands spinning wildly -> "12H" day warps 06:00 -> 11:30!
    case 'clock_12h_warp': {
      const spin = localT * 18;
      drawClock(ctx, W * 0.5, H * 0.46, 265 * drift, spin * 0.25, spin, '12H / NGÀY', C.sun);
      drawBadge(ctx, W * 0.5, H * 0.69, 540, 114, C.white, C.ink, '06:00  ➔  11:30!', 48);
      break;
    }

    // 3. Hero jumps out of bed in total shock!
    case 'bed_shock_jump': {
      const jump = -Math.abs(Math.sin(localT * 9)) * 45;
      // Cozy bed + flying blanket
      ctx.save();
      ctx.translate(W * 0.5, H * 0.61);
      ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 8;
      rrect(ctx, -310, -30, 620, 165, 24); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.coral;
      rrect(ctx, -310, 20, 620, 115, 20); ctx.fill(); ctx.stroke();
      ctx.restore();
      drawHero(ctx, W * 0.5, H * 0.48 + jump, 1.15, 'shock', C.sun, globalT);
      drawBadge(ctx, W * 0.5, H * 0.28, 480, 102, C.coral, C.white, 'MẤT BUỔI SÁNG!!', 42);
      break;
    }

    // 4. Classic Vietnamese Scooter Traffic Jam (45 phút!)
    case 'traffic_jam_vn': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.54);
      // Road
      ctx.fillStyle = '#2c3047';
      ctx.fillRect(-540, 110, 1080, 220);
      ctx.strokeStyle = C.sun; ctx.lineWidth = 10; ctx.setLineDash([45, 35]);
      ctx.beginPath(); ctx.moveTo(-540, 220); ctx.lineTo(540, 220); ctx.stroke();
      ctx.setLineDash([]);

      // 3 Packed Vietnamese Scooters honking!
      const cols = [C.coral, C.sky, C.mint];
      for (let i = 0; i < 3; i++) {
        const sx = -260 + i * 260 + Math.sin(localT * 28 + i) * 6;
        const sy = 55 + (i === 1 ? 35 : 0);
        ctx.save();
        ctx.translate(sx, sy);
        // Rider helmet & body
        ctx.fillStyle = cols[i]; ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
        rrect(ctx, -45, -130, 90, 100, 30); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.skin;
        ctx.beginPath(); ctx.arc(0, -162, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.sun;
        ctx.beginPath(); ctx.arc(0, -172, 44, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Scooter front shield + headlight + wheels
        ctx.fillStyle = C.white;
        rrect(ctx, -56, -40, 112, 125, 28); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.sun;
        ctx.beginPath(); ctx.arc(0, -10, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.ink;
        rrect(ctx, -22, 85, 44, 52, 14); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      drawBadge(ctx, W * 0.5, H * 0.30, 560, 116, C.white, C.coral, 'KẸT XE 45 PHÚT · BÍP BÍP!', 38);
      break;
    }

    // 5. Just Opened Laptop -> "LOADING 12%..."
    case 'laptop_loading': {
      drawHero(ctx, W * 0.5, H * 0.36, 0.92, 'sleepy', C.mint, globalT);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.58);
      ctx.scale(drift, drift);
      ctx.fillStyle = C.ink;
      rrect(ctx, -295, -155, 590, 330, 26); ctx.fill();
      ctx.fillStyle = C.white;
      rrect(ctx, -275, -135, 550, 290, 16); ctx.fill();
      // Loading bar
      ctx.fillStyle = '#e5e9f5';
      rrect(ctx, -210, 10, 420, 44, 22); ctx.fill();
      ctx.fillStyle = C.sky;
      rrect(ctx, -210, 10, lerp(40, 130, p), 44, 22); ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.font = '800 40px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ĐANG MỞ MÁY...', 0, -45);
      // Laptop base
      ctx.fillStyle = '#cfd6e8'; ctx.strokeStyle = C.ink; ctx.lineWidth = 8;
      rrect(ctx, -355, 175, 710, 42, 16); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    // 6. Giant Lunch Bell Rings Immediately: "12:00 NGHỈ TRƯA!"
    case 'lunch_bell_ring': {
      const sw = Math.sin(localT * 36) * 0.14;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.45);
      ctx.rotate(sw);
      ctx.scale(drift, drift);
      // Giant Golden School/Office Bell
      ctx.fillStyle = C.coral; ctx.strokeStyle = C.ink; ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, -40, 180, Math.PI, 0);
      ctx.lineTo(230, 145); ctx.lineTo(-230, 145); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.sun;
      ctx.beginPath(); ctx.arc(0, 165, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.white;
      ctx.font = '800 84px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('12:00', 0, 62);
      ctx.restore();
      drawBadge(ctx, W * 0.5, H * 0.69, 540, 118, C.white, C.coral, 'RENG! GIỜ NGHỈ TRƯA!', 42);
      break;
    }

    // 7. Steaming Vietnamese Pho Bowl (Tô Phở Sáng!)
    case 'pho_bowl_steam': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.53);
      ctx.scale(drift, drift);
      // Rising steam curls
      ctx.strokeStyle = 'rgba(255,107,53,0.45)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      for (const sx of [-95, 0, 95]) {
        const yOff = (localT * 70) % 50;
        ctx.beginPath();
        ctx.moveTo(sx, -150 - yOff);
        ctx.quadraticCurveTo(sx + 25, -210 - yOff, sx - 10, -260 - yOff);
        ctx.stroke();
      }
      // Broth & toppings
      ctx.fillStyle = C.pho; ctx.strokeStyle = C.ink; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(0, -60, 265, 90, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Beef slices & green herbs
      ctx.fillStyle = '#9c5230';
      for (const [bx, by] of [[-90, -70], [40, -55], [-20, -90]]) {
        ctx.beginPath(); ctx.ellipse(bx, by, 52, 24, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = C.mint;
      for (const [hx, hy] of [[-130, -40], [115, -75], [20, -20], [-40, -35]]) {
        ctx.beginPath(); ctx.arc(hx, hy, 14, 0, Math.PI * 2); ctx.fill();
      }
      // Chopsticks
      ctx.strokeStyle = '#7a4526'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(-40, -70); ctx.lineTo(290, -250); ctx.moveTo(-10, -50); ctx.lineTo(310, -210); ctx.stroke();
      // Ceramic Bowl Body
      ctx.fillStyle = C.coral; ctx.strokeStyle = C.ink; ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-265, -60); ctx.quadraticCurveTo(-240, 210, 0, 215); ctx.quadraticCurveTo(240, 210, 265, -60);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.sun;
      ctx.font = '800 56px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('PHỞ SÁNG', 0, 88);
      ctx.restore();
      break;
    }

    // 8. Bento Lunchbox Shoving Pho Out! ("ĐÃ TỚI CƠM TRƯA!")
    case 'lunchbox_push': {
      const slide = easeOutBack(clamp(localT / 0.42, 0, 1));
      ctx.save();
      ctx.translate(lerp(W * 1.15, W * 0.5, slide), H * 0.50);
      ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 9;
      rrect(ctx, -310, -215, 620, 430, 36); ctx.fill(); ctx.stroke();
      // 3 Bento compartments: Cơm trắng, Trứng ốp la, Thịt kho!
      ctx.fillStyle = '#fff3d6'; rrect(ctx, -275, -180, 260, 360, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.coral; rrect(ctx, 15, -180, 260, 165, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.sun; rrect(ctx, 15, 15, 260, 165, 20); ctx.fill(); ctx.stroke();
      // Fried egg on rice
      ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(-145, 0, 75, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(-145, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = C.white;
      fitText(ctx, 'CƠM TRƯA', 145, -96, 220, 34);
      ctx.fillStyle = C.ink;
      fitText(ctx, 'CHƯA KỊP TIÊU!', 145, 98, 220, 32);
      ctx.restore();
      break;
    }

    // 9. Vietnamese Cà Phê Sữa Đá — Ice hasn't melted, Sky Turns Pitch Night!
    case 'iced_coffee_night': {
      // Glowing crescent moon + stars behind cup
      ctx.fillStyle = C.sun;
      ctx.beginPath(); ctx.arc(W * 0.78, H * 0.28, 72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a2885';
      ctx.beginPath(); ctx.arc(W * 0.81, H * 0.26, 62, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(W * 0.48, H * 0.53);
      ctx.scale(drift, drift);
      // Straw
      ctx.fillStyle = C.mint; ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
      ctx.save(); ctx.rotate(0.14); rrect(ctx, -16, -340, 32, 220, 8); ctx.fill(); ctx.stroke(); ctx.restore();
      // Glass cup with milk bottom + brown coffee top + full ice cubes!
      ctx.beginPath(); ctx.moveTo(-155, -165); ctx.lineTo(155, -165); ctx.lineTo(118, 225); ctx.lineTo(-118, 225); ctx.closePath();
      ctx.fillStyle = '#9c5a2c'; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#fff1d4'; ctx.fillRect(-160, 145, 320, 95);
      // Full unmelted ice cubes!
      ctx.fillStyle = 'rgba(220,245,255,0.85)'; ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
      for (const [ix, iy] of [[-58, -95], [44, -85], [-18, -10], [52, 42], [-58, 52]]) {
        rrect(ctx, ix - 32, iy - 32, 64, 64, 12); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-155, -165); ctx.lineTo(155, -165); ctx.lineTo(118, 225); ctx.lineTo(-118, 225); ctx.closePath(); ctx.stroke();
      ctx.restore();
      drawBadge(ctx, W * 0.5, H * 0.72, 620, 108, C.sun, C.ink, 'ĐÁ CHƯA TAN · TRỜI ĐÃ TỐI!', 34);
      break;
    }

    // 10. Boss Chat Notification Explosion ("SẾP: Chiều nộp báo cáo nhé em!")
    case 'boss_chat_ping': {
      const msgs = [
        { y: H * 0.34, txt: 'SẾP: Chiều nay nộp báo cáo nhé em!', bg: C.white, fg: C.ink, at: 0.04 },
        { y: H * 0.49, txt: 'SẾP: Nhớ làm thật kỹ nha 👍', bg: C.sun, fg: C.ink, at: 0.26 },
        { y: H * 0.64, txt: 'EM: Sếp ơi mới 9h sáng mà 😭', bg: C.ink, fg: C.white, at: 0.50 },
      ];
      for (const m of msgs) {
        const s = easeOutBack(clamp((localT - m.at) / 0.28, 0, 1));
        if (s <= 0.01) continue;
        ctx.save();
        ctx.translate(W * 0.5, m.y);
        ctx.scale(s, s);
        drawBadge(ctx, 0, 0, 820, 128, m.bg, m.fg, m.txt, 34);
        ctx.restore();
      }
      break;
    }

    // 11. Giant Red Countdown Timer "03:00:00"
    case 'countdown_3h': {
      const pulse = 1 + Math.sin(localT * 24) * 0.03;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(pulse * drift, pulse * drift);
      ctx.fillStyle = C.ink;
      rrect(ctx, -400, -175, 800, 350, 36); ctx.fill();
      ctx.strokeStyle = C.sun; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = C.coral;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const sec = Math.max(0, 59 - Math.floor(localT * 18));
      fitText(ctx, `02:59:${String(sec).padStart(2, '0')}`, 0, -12, 700, 130);
      ctx.fillStyle = C.sun;
      fitText(ctx, 'CHIỀU NAY = CÒN ĐÚNG 3 TIẾNG!', 0, 108, 700, 36);
      ctx.restore();
      break;
    }

    // 12. Hero Typing on Burning Keyboard!
    case 'keyboard_fire': {
      const sh = Math.sin(localT * 58) * 10;
      drawHero(ctx, W * 0.5 + sh, H * 0.38, 1.05, 'panic', C.coral, globalT);
      // Burning keyboard!
      ctx.save();
      ctx.translate(W * 0.5, H * 0.62);
      // Flames behind keyboard
      for (let i = -3; i <= 3; i++) {
        const fh = 85 + Math.sin(localT * 24 + i * 2) * 35;
        ctx.fillStyle = i % 2 === 0 ? C.orange : C.sun;
        ctx.beginPath();
        ctx.moveTo(i * 85 - 45, 0); ctx.quadraticCurveTo(i * 85, -fh - 40, i * 85 + 45, 0); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 8;
      rrect(ctx, -350, -25, 700, 145, 22); ctx.fill(); ctx.stroke();
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 10; c++) {
          ctx.fillStyle = (r + c + Math.floor(localT * 16)) % 5 === 0 ? C.coral : '#dce2f2';
          rrect(ctx, -320 + c * 65, -4 + r * 40, 52, 28, 6); ctx.fill();
        }
      }
      ctx.restore();
      break;
    }

    // 13. Monthly Calendar Pages Flying Off at 2× Speed!
    case 'calendar_month_flip': {
      const day = Math.min(30, 1 + Math.floor(easeOutCubic(p) * 30));
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(drift, drift);
      ctx.fillStyle = C.ink; rrect(ctx, -278, -280, 572, 578, 34); ctx.fill();
      ctx.fillStyle = C.white; rrect(ctx, -286, -290, 572, 578, 34); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = C.coral; rrect(ctx, -286, -290, 572, 138, 34); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.white; ctx.font = '800 54px "Be Vietnam Pro", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('THÁNG NÀY (×2)', 0, -206);
      ctx.fillStyle = C.ink; ctx.font = '800 220px "Be Vietnam Pro", sans-serif';
      ctx.fillText(String(day), 0, 110);
      ctx.restore();
      break;
    }

    // 14. Empty Wallet with Flying Cash & Buzzing Fly!
    case 'wallet_empty_fly': {
      drawHero(ctx, W * 0.5, H * 0.34, 0.88, 'cry', C.sky, globalT);
      ctx.save();
      ctx.translate(W * 0.5, H * 0.59);
      // Brown leather wallet opening empty
      ctx.fillStyle = '#8b4d24'; ctx.strokeStyle = C.ink; ctx.lineWidth = 9;
      rrect(ctx, -240, -110, 480, 235, 32); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.sun; rrect(ctx, 135, -35, 125, 85, 22); ctx.fill(); ctx.stroke();
      // Banknotes flying away upward (readable upright!)
      for (let i = 0; i < 4; i++) {
        const fly = easeOutCubic(clamp(localT / 0.85, 0, 1));
        ctx.save();
        ctx.translate(-150 + i * 100, -135 - fly * (155 + i * 28));
        ctx.rotate(-0.18 + i * 0.12 + Math.sin(localT * 6 + i) * 0.12);
        ctx.fillStyle = C.mint; ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
        rrect(ctx, -56, -28, 112, 56, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.white; ctx.font = '800 24px "Be Vietnam Pro", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('500K', 0, 8);
        ctx.restore();
      }
      ctx.restore();
      drawBadge(ctx, W * 0.5, H * 0.74, 480, 100, C.white, C.coral, 'SỐ DƯ: 0 ĐỒNG 💸', 40);
      break;
    }

    // 15. Landlord Knocking on Door ("CỐC CỐC · TIỀN TRỌ!")
    case 'landlord_knock': {
      const knock = Math.abs(Math.sin(localT * 18)) * 16;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.50);
      ctx.scale(drift, drift);
      // Wooden apartment door
      ctx.fillStyle = '#d98c45'; ctx.strokeStyle = C.ink; ctx.lineWidth = 10;
      rrect(ctx, -250, -340, 500, 660, 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c47933';
      rrect(ctx, -200, -280, 400, 240, 12); ctx.fill(); ctx.stroke();
      rrect(ctx, -200, 10, 400, 250, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.sun; ctx.beginPath(); ctx.arc(195, -10, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Giant Red Rent Bill stuck on door!
      ctx.save();
      ctx.translate(0, -140 + knock);
      drawBadge(ctx, 0, 0, 460, 148, C.white, C.coral, 'CỐC CỐC! TIỀN TRỌ!', 36);
      ctx.restore();
      ctx.restore();
      break;
    }

    // 16. Movie Date with Giant Striped Popcorn Bucket!
    case 'popcorn_date': {
      drawHero(ctx, W * 0.30, H * 0.42, 0.85, 'happy', C.sky, globalT);
      drawHero(ctx, W * 0.70, H * 0.42, 0.85, 'happy', C.coral, globalT);
      // Giant striped popcorn bucket in center foreground
      ctx.save();
      ctx.translate(W * 0.5, H * 0.62);
      ctx.scale(drift, drift);
      // Popcorn clouds
      ctx.fillStyle = C.sun; ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
      for (const [px, py, r] of [[-75, -110, 44], [0, -135, 52], [75, -110, 44], [-38, -85, 42], [42, -85, 42]]) {
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-135, -90); ctx.lineTo(135, -90); ctx.lineTo(100, 175); ctx.lineTo(-100, 175); ctx.closePath();
      ctx.fillStyle = C.white; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = C.coral;
      for (let x = -135; x < 140; x += 68) ctx.fillRect(x, -95, 34, 280);
      ctx.restore();
      ctx.stroke();
      drawBadge(ctx, 0, 40, 230, 74, C.sun, C.ink, 'BẮP RANG', 30);
      ctx.restore();
      break;
    }

    // 17. Dramatic Midnight 00:00 Flash!
    case 'midnight_chime': {
      drawClock(ctx, W * 0.5, H * 0.47, 255 * drift, -Math.PI / 2, -Math.PI / 2, '00:00', C.indigo);
      drawBadge(ctx, W * 0.5, H * 0.69, 520, 116, C.sun, C.ink, 'NỬA ĐÊM RỒI!!', 48);
      break;
    }

    // 18. Couple Running Home in Opposite Directions!
    case 'couple_run_home': {
      const run = easeOutCubic(p) * 260;
      drawHero(ctx, W * 0.42 - run, H * 0.50, 0.90, 'panic', C.sky, globalT);
      drawHero(ctx, W * 0.58 + run, H * 0.50, 0.90, 'panic', C.coral, globalT);
      drawBadge(ctx, W * 0.5, H * 0.30, 560, 114, C.white, C.coral, 'AI VỀ NHÀ NẤY! 🏃💨', 44);
      break;
    }

    // 19. Night Owl Scrolling Phone Under Blanket (Blue Glow!)
    case 'tiktok_bed_glow': {
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.52, 40, W * 0.5, H * 0.52, 420);
      glow.addColorStop(0, 'rgba(46,196,241,0.52)');
      glow.addColorStop(1, 'rgba(46,196,241,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      drawHero(ctx, W * 0.5, H * 0.43, 1.15, 'phone', C.indigo, globalT);
      // Glowing smartphone in front
      ctx.save();
      ctx.translate(W * 0.5, H * 0.64);
      ctx.fillStyle = C.ink; rrect(ctx, -110, -145, 220, 290, 28); ctx.fill();
      ctx.fillStyle = C.skyLight; rrect(ctx, -92, -125, 184, 250, 18); ctx.fill();
      ctx.fillStyle = C.ink; ctx.font = '800 32px "Be Vietnam Pro", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('LƯỚT TÍ', 0, -20);
      ctx.fillText('RỒI NGỦ', 0, 26);
      ctx.restore();
      break;
    }

    // 20. "1 VIDEO NỮA THÔI..." Fast Scroll Loop!
    case 'scroll_one_more': {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(drift, drift);
      ctx.fillStyle = C.ink; rrect(ctx, -245, -355, 490, 710, 48); ctx.fill();
      ctx.fillStyle = C.white; rrect(ctx, -220, -325, 440, 650, 34); ctx.fill();
      ctx.save();
      rrect(ctx, -220, -325, 440, 650, 34); ctx.clip();
      const sy = (localT * 680) % 340;
      const cardCols = [C.coral, C.sun, C.sky, C.mint];
      for (let i = -1; i < 3; i++) {
        ctx.fillStyle = cardCols[(i + 4) % 4];
        rrect(ctx, -195, i * 340 - sy - 160, 390, 310, 24); ctx.fill();
        ctx.fillStyle = C.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText(ctx, '1 CLIP NỮA THÔI!', 0, i * 340 - sy - 5, 340, 38);
      }
      ctx.restore();
      ctx.restore();
      break;
    }

    // 21. Blinding Sunrise + Cartoon Rooster "Ò Ó O!"
    case 'sunrise_rooster': {
      // Giant blazing morning sun rising
      const sy = lerp(H * 0.62, H * 0.44, easeOutBack(clamp(localT / 0.45, 0, 1)));
      ctx.fillStyle = C.white;
      ctx.beginPath(); ctx.arc(W * 0.5, sy, 235, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.sun; ctx.strokeStyle = C.ink; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(W * 0.5, sy, 200, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Smiling sun face
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(W * 0.5 - 52, sy - 20, 16, 0, Math.PI * 2); ctx.arc(W * 0.5 + 52, sy - 20, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(W * 0.5, sy + 12, 46, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      drawBadge(ctx, W * 0.5, H * 0.69, 640, 124, C.coral, C.white, 'Ò Ó O! SÁNG TRƯNG RỒI!', 40);
      break;
    }

    // 22. Calendar Racing to "730 NGÀY / NĂM"!
    case 'calendar_730_days': {
      const d = Math.round(lerp(365, 730, easeOutCubic(clamp(localT / 0.72, 0, 1))));
      ctx.save();
      ctx.translate(W * 0.5, H * 0.49);
      ctx.scale(drift, drift);
      ctx.fillStyle = C.ink; rrect(ctx, -310, -270, 636, 560, 36); ctx.fill();
      ctx.fillStyle = C.white; rrect(ctx, -318, -280, 636, 560, 36); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = C.mint; rrect(ctx, -318, -280, 636, 138, 36); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = C.white;
      fitText(ctx, '1 NĂM MỚI CÓ TỚI', 0, -210, 560, 48);
      ctx.fillStyle = C.coral; ctx.font = '800 185px "Be Vietnam Pro", sans-serif';
      ctx.fillText(String(d), 0, 62);
      ctx.fillStyle = C.ink;
      fitText(ctx, 'NGÀY / NĂM!', 0, 206, 540, 48);
      ctx.restore();
      break;
    }

    // 23. Weekend x2 Party Banner! ("THỨ 7 · CHỦ NHẬT ×2!")
    case 'weekend_2x_party': {
      const pop = easeOutBack(clamp(localT / 0.34, 0, 1));
      ctx.save();
      ctx.translate(W * 0.5, H * 0.48);
      ctx.scale(pop * drift, pop * drift);
      drawBadge(ctx, 0, -110, 680, 150, C.sun, C.ink, 'THỨ 7 · CHỦ NHẬT', 56);
      drawBadge(ctx, 0, 95, 520, 165, C.coral, C.white, 'NHANH GẤP ×2!', 64);
      ctx.restore();
      break;
    }

    // 24. Hero Dancing Happily in Confetti!
    case 'confetti_dance': {
      const bounce = -Math.abs(Math.sin(localT * 12)) * 38;
      drawHero(ctx, W * 0.5, H * 0.49 + bounce, 1.24, 'happy', C.mint, globalT);
      drawBadge(ctx, W * 0.5, H * 0.71, 560, 114, C.white, C.coral, 'CUỐI TUẦN LẠI TỚI RỒI 🎉', 38);
      break;
    }

    // 25. Hero Hugging the Precious "24H" Clock Tightly!
    case 'hug_clock_24h': {
      drawHero(ctx, W * 0.38, H * 0.49, 1.08, 'happy', C.coral, globalT);
      drawClock(ctx, W * 0.63, H * 0.52, 185, -Math.PI / 4, Math.PI / 6, '24 GIỜ', C.sun);
      drawBadge(ctx, W * 0.5, H * 0.72, 620, 112, C.white, C.ink, 'TRẢ LẠI 24 TIẾNG CHO TÔI!!', 38);
      break;
    }

    // 26. Grand Comedy Finale Collage + Clean Minimal CTA!
    case 'collage_cta_12h':
    default: {
      const sc = lerp(1.06, 0.96, easeOutCubic(p));
      ctx.save();
      ctx.translate(W * 0.5, H * 0.60);
      ctx.scale(sc, sc);
      drawClock(ctx, -235, -135, 130, localT * 3, localT * 12, '12H', C.coral);
      drawHero(ctx, 215, -125, 0.78, 'shock', C.sky, globalT);
      drawBadge(ctx, -210, 185, 340, 110, C.white, C.coral, '730 NGÀY', 44);
      drawBadge(ctx, 210, 185, 340, 110, C.sun, C.ink, '48H / NGÀY?', 42);
      ctx.restore();

      const a = easeOutCubic(clamp(localT / 0.32, 0, 1));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff3bf';
      ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
      ctx.fillText('GỬI NGAY CHO ĐỨA BẠN', 72, 190);
      ctx.fillStyle = C.white;
      ctx.font = '800 46px "Be Vietnam Pro", sans-serif';
      ctx.fillText('hay kêu ước gì 1 ngày', 72, 250);
      ctx.fillText('có 48 tiếng xem nhé!', 72, 308);
      ctx.restore();
      break;
    }
  }
}

// =========================================================================
// COMPACT STICKER KARAOKE SUBTITLES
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
      let bg = C.white, fg = C.ink;
      if (m.emph === 'gold') { bg = C.sun; fg = C.ink; }
      else if (m.emph === 'red') { bg = C.coral; fg = C.white; }
      ctx.fillStyle = 'rgba(26,29,46,0.85)';
      rrect(ctx, -bw / 2 + 2, -bh / 2 + 7, bw, bh, 12); ctx.fill();
      ctx.fillStyle = bg;
      rrect(ctx, -bw / 2, -bh / 2, bw, bh, 12); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = fg; ctx.textAlign = 'center';
      ctx.fillText(m.word, 0, 2);
      ctx.restore();
    } else {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = C.ink; ctx.lineWidth = 9;
      ctx.globalAlpha = past ? 1 : 0.85;
      ctx.strokeText(m.word, cx + bw / 2, 2);
      ctx.fillStyle = m.emph === 'gold' ? C.sun : m.emph === 'red' ? '#ff5c7c' : C.white;
      ctx.fillText(m.word, cx + bw / 2, 2);
      ctx.restore();
    }
    cx += bw + gap;
  }
  ctx.restore();
}

// =========================================================================
// COMPOSITOR (Whip-Pan Motion Blur + Crash Zoom + White Strobe)
// =========================================================================
async function init() {
  await document.fonts.ready;
  const tl = await (await fetch('/v2d_12h/build/timeline_12h_hai.json')).json();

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

    const transDur = 0.15;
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
    } else if (localT < 0.16 && (cut.trans === 'zoom_in' || cut.trans === 'zoom_out')) {
      const u = easeOutCubic(localT / 0.16);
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

    const vig = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.34, W / 2, H * 0.48, H * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(26,29,46,0.16)');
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

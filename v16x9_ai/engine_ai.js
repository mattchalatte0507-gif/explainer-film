// =========================================================================
// "BONG BÓNG AI 1.000 TỶ USD?" — 16:9 CINEMATIC ILLUSTRATED FILM ENGINE
// Full-bleed Kurzgesagt / Ted-Ed scenic worlds (ZERO slide cards, ZERO pills!)
// Layered skies, atmospheric depth, volumetric lighting, scale & storytelling.
// =========================================================================

const W = 1920;
const H = 1080;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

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

// Cinematic Atmospheric Sky + Starfield + Soft Volumetric Sun/Moon Glow
function drawSky(ctx, topCol, midCol, botCol, stars = 60, seed = 'sky') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, topCol);
  g.addColorStop(0.58, midCol);
  g.addColorStop(1, botCol);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (stars > 0) {
    const rnd = rng32(hashStr(seed));
    for (let i = 0; i < stars; i++) {
      const sx = rnd() * W;
      const sy = rnd() * H * 0.62;
      const r = 1.2 + rnd() * 2.6;
      ctx.fillStyle = `rgba(255,248,230,${0.25 + rnd() * 0.65})`;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Rolling Layered Kurzgesagt Hills / Mountains
function drawHills(ctx, baseY, amp, freq, phase, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 24) {
    const y = baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 2.1 - phase) * (amp * 0.35);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

// Soft Fluffy Layered Cloud / Steam Plume
function drawCloud(ctx, cx, cy, scale, col) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = col;
  for (const [x, y, r] of [[-70, 12, 42], [-22, -16, 56], [38, -8, 48], [84, 14, 36], [0, 20, 44]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Minimal Cinematic Human Silhouette (gives instant monumental scale!)
function drawPersonSilhouette(ctx, x, y, scale = 1.0, col = '#080e24') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, -54, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -40); ctx.lineTo(12, -40); ctx.lineTo(16, -6); ctx.lineTo(8, -6);
  ctx.lineTo(9, 24); ctx.lineTo(2, 24); ctx.lineTo(0, -2); ctx.lineTo(-2, 24);
  ctx.lineTo(-9, 24); ctx.lineTo(-8, -6); ctx.lineTo(-16, -6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Clean Floating Cinema Typography (NO boxes, NO pills, subtle atmospheric shadow)
function drawCinemaTitle(ctx, text, x, y, maxW, size, col = '#ffffff', align = 'left', weight = 800) {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(5,10,28,0.65)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = col;
  fitText(ctx, text, x, y, maxW, size, weight);
  ctx.restore();
}

// =========================================================================
// 9 FULL-BLEED CINEMATIC KEYFRAMES (16:9 — 1920x1080, ZERO SLIDE CARDS!)
// =========================================================================
export const KEYFRAMES = [
  { id: 'c01_monolith',    ch: 'Ch.1 Hook',     title: 'Thung lũng $1.000 Tỷ & Siêu khối AI' },
  { id: 'c02_apollo',      ch: 'Ch.1 Tỷ lệ',    title: 'Tên lửa Apollo vs. Siêu đô thị AI' },
  { id: 'c03_bubble_city', ch: 'Ch.1 Câu hỏi',  title: 'Thành phố ánh sáng hay Bong bóng vỡ?' },
  { id: 'c04_cutaway',     ch: 'Ch.2 Hạ tầng',  title: 'Mặt cắt Siêu nhà máy AI 3 tầng' },
  { id: 'c05_nuclear',     ch: 'Ch.2 Năng lượng', title: 'Hoàng hôn Điện hạt nhân → Data Center' },
  { id: 'c06_tsunami',     ch: 'Ch.3 Rủi ro',   title: 'Sóng thần đầu tư $1T vs. Con thuyền nhỏ' },
  { id: 'c07_graveyard',   ch: 'Ch.3 Khấu hao', title: 'Cầu đường sắt 50 năm vs. Núi chip 3 năm' },
  { id: 'c08_agents',      ch: 'Ch.4 AI Agent', title: '1 Con người + Đàn đồng nghiệp số' },
  { id: 'c09_orbit_cta',   ch: 'Ch.5 Kết luận', title: 'Bình minh quỹ đạo — Hạ tầng ở lại' },
];

export function renderKeyframe(ctx, sceneId, p = 0.85) {
  switch (sceneId) {
    // ---------------------------------------------------------------------
    // C01: MONUMENTAL CANYON — 5 Big Tech Obelisks pouring rivers of molten gold into a Colossal AI Monolith
    // ---------------------------------------------------------------------
    case 'c01_monolith': {
      drawSky(ctx, '#09102b', '#18245c', '#452b6e', 85, 'c01');

      // Radiant golden volumetric light halo behind the central AI Monolith
      const halo = ctx.createRadialGradient(W * 0.5, 560, 40, W * 0.5, 560, 620);
      halo.addColorStop(0, 'rgba(255,200,70,0.62)');
      halo.addColorStop(0.45, 'rgba(255,110,90,0.20)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

      // Distant misty mountain ridge
      drawHills(ctx, 640, 85, 0.0028, 0.8, '#171d4a');

      // 5 Towering Big Tech Obelisks flanking the valley, pouring glowing golden rivers into center!
      const towers = [
        { x: 185, h: 370, name: 'AMAZON', col: '#ff9f1c' },
        { x: 430, h: 420, name: 'GOOGLE', col: '#3b82f6' },
        { x: 1490, h: 430, name: 'MICROSOFT', col: '#00c2ff' },
        { x: 1735, h: 360, name: 'META · ORACLE', col: '#ff4d6d' },
      ];
      towers.forEach(t => {
        // Golden liquid-capital arc pouring into the monolith
        ctx.save();
        ctx.strokeStyle = 'rgba(255,204,77,0.35)'; ctx.lineWidth = 22;
        ctx.beginPath(); ctx.moveTo(t.x, 700 - t.h * 0.72); ctx.quadraticCurveTo(W * 0.5, 420, W * 0.5, 540); ctx.stroke();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.stroke();
        ctx.restore();

        // Tower silhouette with glowing vertical strips
        ctx.fillStyle = '#0e1638';
        ctx.fillRect(t.x - 52, 720 - t.h, 104, t.h + 120);
        ctx.fillStyle = t.col;
        ctx.fillRect(t.x - 52, 720 - t.h, 104, 10);
        for (let wy = 750 - t.h; wy < 680; wy += 28) {
          ctx.fillStyle = 'rgba(255,235,170,0.35)';
          ctx.fillRect(t.x - 34, wy, 68, 8);
        }
        drawCinemaTitle(ctx, t.name, t.x, 700 - t.h - 28, 220, 22, '#ffd166', 'center', 700);
      });

      // Colossal Central AI Monolith Cube rising from the valley!
      const mx = W * 0.5, my = 520;
      const mg = ctx.createLinearGradient(mx - 190, my - 290, mx + 190, my + 240);
      mg.addColorStop(0, '#1e3a8a'); mg.addColorStop(0.5, '#0f2052'); mg.addColorStop(1, '#09112e');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(mx, my - 310); ctx.lineTo(mx + 220, my - 190); ctx.lineTo(mx + 220, my + 260);
      ctx.lineTo(mx - 220, my + 260); ctx.lineTo(mx - 220, my - 190); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38d9ff'; ctx.lineWidth = 5; ctx.stroke();
      // Glowing cyan neural circuits etched onto monolith face
      ctx.strokeStyle = 'rgba(56,217,255,0.45)'; ctx.lineWidth = 3;
      for (let i = -140; i <= 140; i += 70) {
        ctx.beginPath(); ctx.moveTo(mx + i, my - 170); ctx.lineTo(mx + i, my + 220); ctx.stroke();
      }
      drawCinemaTitle(ctx, '$1.000 TỶ', mx, my + 12, 380, 86, '#ffffff', 'center', 800);
      drawCinemaTitle(ctx, 'CÚ ĐẶT CƯỢC AI 2026', mx, my - 72, 360, 26, '#ffd166', 'center', 700);

      // Foreground Dark Cliff Edge + 2 Tiny Human Silhouettes Gazing in Awe!
      drawHills(ctx, 845, 55, 0.0022, 2.5, '#070b1d');
      drawPersonSilhouette(ctx, 820, 858, 1.35, '#030612');
      drawPersonSilhouette(ctx, 875, 864, 1.15, '#030612');
      break;
    }

    // ---------------------------------------------------------------------
    // C02: APOLLO MOON LAUNCHPAD vs. COLOSSAL 3.5x AI MEGAPOLIS UNDER GIANT MOON
    // ---------------------------------------------------------------------
    case 'c02_apollo': {
      drawSky(ctx, '#0c1638', '#22336e', '#f2845c', 75, 'c02');

      // Giant Luminous Full Moon upper-left!
      const moonG = ctx.createRadialGradient(420, 240, 20, 420, 240, 180);
      moonG.addColorStop(0, '#fffdf2'); moonG.addColorStop(0.65, '#ffe5a3'); moonG.addColorStop(1, 'rgba(255,229,163,0)');
      ctx.fillStyle = moonG; ctx.beginPath(); ctx.arc(420, 240, 180, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff9e6'; ctx.beginPath(); ctx.arc(420, 240, 108, 0, Math.PI * 2); ctx.fill();
      // Subtle moon craters
      ctx.fillStyle = 'rgba(210,185,135,0.35)';
      ctx.beginPath(); ctx.arc(388, 222, 22, 0, Math.PI * 2); ctx.arc(452, 265, 16, 0, Math.PI * 2); ctx.fill();

      // Distant warm twilight hills
      drawHills(ctx, 790, 48, 0.003, 1.2, '#2b224a');

      // LEFT: Saturn V Rocket Launching with Billowing Golden Exhaust Plume!
      const rx = 430, ry = 550;
      const exhaust = ctx.createLinearGradient(rx, ry + 70, rx, 890);
      exhaust.addColorStop(0, '#fff8c9'); exhaust.addColorStop(0.5, '#ffb703'); exhaust.addColorStop(1, 'rgba(255,90,60,0)');
      ctx.fillStyle = exhaust;
      ctx.beginPath(); ctx.moveTo(rx - 22, ry + 70); ctx.lineTo(rx + 22, ry + 70); ctx.lineTo(rx + 78, 880); ctx.lineTo(rx - 78, 880); ctx.closePath(); ctx.fill();
      drawCloud(ctx, rx - 55, 865, 1.4, 'rgba(255,224,160,0.85)');
      drawCloud(ctx, rx + 58, 860, 1.5, 'rgba(255,200,130,0.85)');

      // Sleek Saturn V vector body
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(rx, ry - 150); ctx.lineTo(rx + 26, ry - 85); ctx.lineTo(rx + 26, ry + 70); ctx.lineTo(rx - 26, ry + 70); ctx.lineTo(rx - 26, ry - 85); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#121829'; ctx.fillRect(rx - 26, ry - 40, 52, 24); ctx.fillRect(rx - 26, ry + 26, 26, 28);
      ctx.fillStyle = '#f73b52';
      ctx.beginPath(); ctx.moveTo(rx - 26, ry + 20); ctx.lineTo(rx - 52, ry + 74); ctx.lineTo(rx - 26, ry + 70); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(rx + 26, ry + 20); ctx.lineTo(rx + 52, ry + 74); ctx.lineTo(rx + 26, ry + 70); ctx.closePath(); ctx.fill();

      // RIGHT: Colossal 3.5x Taller Glowing AI Server Megastructure Towering to the Top of the Frame!
      const bx = 1320;
      const megaGlow = ctx.createRadialGradient(bx, 480, 60, bx, 480, 520);
      megaGlow.addColorStop(0, 'rgba(36,200,255,0.35)'); megaGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = megaGlow; ctx.fillRect(750, 0, 1170, H);

      for (const [ox, w, h, col] of [[-240, 160, 560, '#10214f'], [220, 170, 520, '#10214f'], [-110, 210, 740, '#16306e'], [70, 210, 680, '#13285e']]) {
        ctx.fillStyle = col;
        ctx.fillRect(bx + ox - w / 2, 880 - h, w, h);
        ctx.fillStyle = '#24c8ff';
        ctx.fillRect(bx + ox - w / 2, 880 - h, w, 8);
        for (let wy = 910 - h; wy < 850; wy += 24) {
          ctx.fillStyle = wy % 72 === 0 ? 'rgba(255,183,3,0.75)' : 'rgba(56,217,255,0.42)';
          ctx.fillRect(bx + ox - w / 2 + 18, wy, w - 36, 7);
        }
      }
      // Ground Silhouette
      ctx.fillStyle = '#090e21'; ctx.fillRect(0, 880, W, 200);
      drawCinemaTitle(ctx, 'APOLLO · ~$280 TỶ', rx, 955, 420, 38, '#ffe07d', 'center', 800);
      drawCinemaTitle(ctx, 'HẠ TẦNG AI 2026 · ~$1.000 TỶ', bx, 955, 680, 44, '#ffffff', 'center', 800);
      drawCinemaTitle(ctx, 'GẤP 3,5× CHI PHÍ LÊN MẶT TRĂNG — CHỈ TRONG 1 NĂM', bx, 1012, 740, 22, '#6ff0c2', 'center', 700);
      break;
    }

    // ---------------------------------------------------------------------
    // C03: DRAMATIC SKYLINE SPLIT — Sunlit Emerald Futuristic City vs. Giant Cracking Soap Bubble over Dark Wall St
    // ---------------------------------------------------------------------
    case 'c03_bubble_city': {
      // LEFT WORLD: Bright Sunlit Future Electric City
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W * 0.5, H); ctx.clip();
      drawSky(ctx, '#067a63', '#1cc98e', '#ffe49e', 0, 'c03l');
      // Radiant morning sun
      ctx.fillStyle = '#fff5cc'; ctx.beginPath(); ctx.arc(460, 340, 120, 0, Math.PI * 2); ctx.fill();
      drawHills(ctx, 760, 45, 0.004, 0.4, '#0c5c52');
      // Sleek sunlit glass towers with glowing golden power bridges
      for (const [x, w, h] of [[120, 110, 340], [260, 130, 460], [430, 145, 540], [610, 125, 420], [770, 115, 360]]) {
        ctx.fillStyle = '#0c3a40';
        ctx.fillRect(x, 860 - h, w, h + 220);
        ctx.fillStyle = 'rgba(255,235,155,0.72)';
        for (let wy = 885 - h; wy < 830; wy += 32) ctx.fillRect(x + 18, wy, w - 36, 12);
      }
      // Glowing electric transit arcs across city
      ctx.strokeStyle = '#ffe07d'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(60, 650); ctx.quadraticCurveTo(460, 560, 940, 640); ctx.stroke();
      drawCinemaTitle(ctx, 'MẠNG ĐIỆN MỚI', 480, 175, 760, 68, '#ffffff', 'center', 800);
      ctx.restore();

      // RIGHT WORLD: Stormy Coral-Dark Wall Street with Colossal Cracking Bubble!
      ctx.save();
      ctx.beginPath(); ctx.rect(W * 0.5, 0, W * 0.5, H); ctx.clip();
      drawSky(ctx, '#26091e', '#6e142f', '#d92648', 40, 'c03r');
      // Dark ominous skyscraper silhouettes at bottom
      for (const [x, w, h] of [[1010, 120, 290], [1160, 140, 380], [1340, 160, 420], [1540, 135, 340], [1710, 130, 280]]) {
        ctx.fillStyle = '#140817';
        ctx.fillRect(x, 900 - h, w, h + 180);
      }
      // Giant Iridescent Fragile Soap Bubble hovering over the city!
      const bx = 1440, by = 520, br = 245;
      const bub = ctx.createRadialGradient(bx - 75, by - 85, 25, bx, by, br);
      bub.addColorStop(0, 'rgba(255,255,255,0.72)');
      bub.addColorStop(0.55, 'rgba(255,140,180,0.20)');
      bub.addColorStop(0.85, 'rgba(56,217,255,0.28)');
      bub.addColorStop(1, 'rgba(255,230,130,0.65)');
      ctx.fillStyle = bub; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.stroke();
      // Jagged lightning crack!
      ctx.strokeStyle = '#ffe07d'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx + 110, by - 190); ctx.lineTo(bx + 45, by - 80); ctx.lineTo(bx + 92, by - 20); ctx.lineTo(bx + 15, by + 95); ctx.stroke();
      drawCinemaTitle(ctx, 'BONG BÓNG VỠ?', 1440, 175, 760, 68, '#ffe07d', 'center', 800);
      ctx.restore();

      // Dramatic thin glowing seam down center
      ctx.fillStyle = '#ffffff'; ctx.fillRect(W * 0.5 - 3, 0, 6, H);
      break;
    }

    // ---------------------------------------------------------------------
    // C04: ARCHITECTURAL 3-LEVEL CUTAWAY OF AN AI MEGAFACTORY (NO CARDS!)
    // ---------------------------------------------------------------------
    case 'c04_cutaway': {
      drawSky(ctx, '#0c183b', '#1c3266', '#2a467d', 45, 'c04');
      // Earth cross-section layers filling bottom 72% of screen!
      ctx.fillStyle = '#182447'; ctx.fillRect(0, 310, W, 240); // Level 1: Silicon Foundry
      ctx.fillStyle = '#111b38'; ctx.fillRect(0, 550, W, 260); // Level 2: Mega Server Hall
      ctx.fillStyle = '#1c1426'; ctx.fillRect(0, 810, W, 270); // Level 3: Underground Power Grid

      // Glowing floor slabs dividing the 3 subterranean/surface levels
      for (const [fy, col] of [[310, '#38d9ff'], [550, '#0bb57d'], [810, '#ffb703']]) {
        ctx.fillStyle = col; ctx.fillRect(0, fy, W, 8);
      }

      // Level 1 Visual: Glowing Golden Chip Wafer Lithography Chambers
      for (let x = 220; x <= 1220; x += 240) {
        ctx.fillStyle = '#223a75'; ctx.fillRect(x, 365, 165, 145);
        ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(x + 82, 438, 42, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#38d9ff'; ctx.lineWidth = 4; ctx.stroke();
      }
      drawCinemaTitle(ctx, '01 · CHIP GPU', 1420, 415, 420, 44, '#38d9ff', 'left', 800);
      drawCinemaTitle(ctx, 'Hàng trăm nghìn bộ xử lý', 1420, 465, 420, 24, '#cbd5e1', 'left', 500);

      // Level 2 Visual: Endless Perspective Row of Illuminated Liquid-Cooled Server Racks
      for (let x = 140; x <= 1280; x += 95) {
        ctx.fillStyle = '#091026'; ctx.fillRect(x, 595, 68, 185);
        for (let wy = 612; wy < 760; wy += 22) {
          ctx.fillStyle = (x + wy) % 3 === 0 ? '#0bb57d' : '#24c8ff';
          ctx.fillRect(x + 12, wy, 44, 7);
        }
      }
      drawCinemaTitle(ctx, '02 · DATA CENTER', 1420, 665, 440, 44, '#6ff0c2', 'left', 800);
      drawCinemaTitle(ctx, 'Nhà máy điện toán 24/7', 1420, 715, 440, 24, '#cbd5e1', 'left', 500);

      // Level 3 Visual: Glowing Molten-Gold Underground Power Conduits & Turbines
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(80, 940); ctx.lineTo(1320, 940); ctx.stroke();
      for (let x = 240; x <= 1180; x += 310) {
        ctx.fillStyle = '#f73b52'; ctx.beginPath(); ctx.arc(x, 940, 56, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe07d'; ctx.beginPath(); ctx.arc(x, 940, 26, 0, Math.PI * 2); ctx.fill();
      }
      drawCinemaTitle(ctx, '03 · ĐIỆN NĂNG', 1420, 915, 440, 44, '#ffb703', 'left', 800);
      drawCinemaTitle(ctx, '~$200 tỷ USD hạ tầng lưới điện', 1420, 965, 440, 24, '#cbd5e1', 'left', 500);

      drawCinemaTitle(ctx, 'TIỀN NGHÌN TỶ CHẢY VÀO 3 THỨ RẤT THẬT', W / 2, 165, 1480, 54, '#ffffff', 'center', 800);
      break;
    }

    // ---------------------------------------------------------------------
    // C05: KURZGESAGT TWILIGHT LANDSCAPE — Nuclear Cooling Towers -> High-Voltage Grid -> Riverside AI Data Center
    // ---------------------------------------------------------------------
    case 'c05_nuclear': {
      drawSky(ctx, '#0b1437', '#262b69', '#f47b60', 70, 'c05');

      // Warm twilight sunset glow behind distant hills
      const sunG = ctx.createRadialGradient(W * 0.48, 720, 30, W * 0.48, 720, 560);
      sunG.addColorStop(0, 'rgba(255,214,112,0.58)'); sunG.addColorStop(1, 'rgba(244,123,96,0)');
      ctx.fillStyle = sunG; ctx.fillRect(0, 0, W, H);

      drawHills(ctx, 680, 62, 0.0024, 0.5, '#2b2454');
      drawHills(ctx, 760, 42, 0.0032, 2.2, '#181c42');

      // LEFT: Sculpted Nuclear Cooling Towers + Sunset-Lit Layered Steam Plumes
      for (const [tx, tw, th] of [[240, 210, 310], [455, 175, 260]]) {
        drawCloud(ctx, tx + 40, 770 - th - 65, 1.35, 'rgba(255,220,175,0.68)');
        drawCloud(ctx, tx + 115, 770 - th - 135, 1.15, 'rgba(255,195,155,0.42)');
        const tg = ctx.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0);
        tg.addColorStop(0, '#9eb3d6'); tg.addColorStop(0.55, '#e8eef7'); tg.addColorStop(1, '#5d6e96');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(tx - tw / 2, 810);
        ctx.quadraticCurveTo(tx - tw * 0.28, 810 - th * 0.55, tx - tw * 0.34, 810 - th);
        ctx.lineTo(tx + tw * 0.34, 810 - th);
        ctx.quadraticCurveTo(tx + tw * 0.28, 810 - th * 0.55, tx + tw / 2, 810);
        ctx.closePath(); ctx.fill();
      }

      // CENTER: Perspective Row of Silhouetted Power Pylons carrying Crackling Golden Cables!
      const pylons = [[740, 0.72, 740], [955, 1.0, 810], [1165, 0.82, 775]];
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(490, 600); ctx.quadraticCurveTo(620, 660, 740, 520);
      ctx.quadraticCurveTo(850, 590, 955, 495); ctx.quadraticCurveTo(1065, 575, 1165, 535);
      ctx.quadraticCurveTo(1250, 595, 1340, 550); ctx.stroke();
      pylons.forEach(([px, sc, py]) => {
        ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
        ctx.strokeStyle = '#0e132e'; ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-48, 0); ctx.lineTo(0, -350); ctx.lineTo(48, 0);
        ctx.moveTo(-78, -265); ctx.lineTo(78, -265);
        ctx.moveTo(-60, -180); ctx.lineTo(60, -180);
        ctx.stroke(); ctx.restore();
      });

      // RIGHT: Sprawling Illuminated Riverside AI Mega Data Center
      for (const [dx, dw, dh] of [[1310, 210, 250], [1490, 260, 340], [1710, 175, 220]]) {
        ctx.fillStyle = '#0f1d45'; ctx.fillRect(dx, 820 - dh, dw, dh);
        ctx.fillStyle = '#24c8ff'; ctx.fillRect(dx, 820 - dh, dw, 7);
        for (let wy = 845 - dh; wy < 795; wy += 24) {
          ctx.fillStyle = wy % 48 === 0 ? '#6ff0c2' : 'rgba(56,217,255,0.65)';
          ctx.fillRect(dx + 18, wy, dw - 36, 8);
        }
      }

      // Shimmering Lake Reflection at bottom!
      const lake = ctx.createLinearGradient(0, 820, 0, H);
      lake.addColorStop(0, '#12183a'); lake.addColorStop(1, '#070a1c');
      ctx.fillStyle = lake; ctx.fillRect(0, 820, W, 260);
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(56,217,255,0.22)' : 'rgba(255,209,102,0.22)';
        ctx.fillRect(1320 + (i % 5) * 95, 845 + i * 11, 75, 4);
      }

      drawCinemaTitle(ctx, 'ĐIỆN HẠT NHÂN NUÔI AI 24/7', W / 2, 145, 1300, 58, '#ffffff', 'center', 800);
      drawCinemaTitle(ctx, 'Gần $200 tỷ USD đổ vào hạ tầng năng lượng', W / 2, 215, 1100, 28, '#ffe07d', 'center', 600);
      break;
    }

    // ---------------------------------------------------------------------
    // C06: CINEMATIC METAPHOR — Giant Golden Wave ($1,000B Capex) Towering Over Tiny Wooden Boat (Revenue)
    // ---------------------------------------------------------------------
    case 'c06_tsunami': {
      drawSky(ctx, '#141a3a', '#2c2559', '#f73b52', 55, 'c06');

      // Colossal Curling Golden-Coral Tsunami Wave on the Left/Center!
      const wg = ctx.createLinearGradient(0, 180, 1280, 950);
      wg.addColorStop(0, '#ffd166'); wg.addColorStop(0.55, '#f73b52'); wg.addColorStop(1, '#6e1033');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, H); ctx.lineTo(0, 220);
      ctx.bezierCurveTo(480, 110, 940, 160, 1120, 440);
      ctx.bezierCurveTo(960, 390, 860, 520, 1080, 740);
      ctx.lineTo(W, 790); ctx.lineTo(W, H); ctx.closePath();
      ctx.fill();

      // Luminous spray foam along wave crest
      for (const [fx, fy, fr] of [[1040, 330, 38], [1110, 415, 32], [955, 255, 44], [1155, 480, 22]]) {
        ctx.fillStyle = 'rgba(255,245,215,0.85)';
        ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      }
      drawCinemaTitle(ctx, 'CHI PHÍ ĐẦU TƯ', 470, 500, 620, 36, '#ffe07d', 'center', 700);
      drawCinemaTitle(ctx, '$1.000 TỶ', 470, 590, 680, 124, '#ffffff', 'center', 800);

      // Tiny Brave Paper/Wooden Boat on the right riding choppy waves!
      const bx = 1520, by = 775;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.14);
      ctx.fillStyle = '#0bb57d';
      ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(110, 0); ctx.lineTo(75, 46); ctx.lineTo(-75, 46); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(75, -10); ctx.lineTo(0, -10); ctx.closePath(); ctx.fill();
      ctx.restore();
      drawCinemaTitle(ctx, 'DOANH THU AI HIỆN TẠI', bx, 600, 440, 30, '#6ff0c2', 'center', 800);

      // Foreground deep ocean wave
      drawHills(ctx, 880, 36, 0.006, 1.1, '#0b122b');
      break;
    }

    // ---------------------------------------------------------------------
    // C07: DEPRECIATION LANDSCAPE — Ancient 50-Year Railway Bridge vs. Neon Mountain of Obsolete 3-Year GPUs
    // ---------------------------------------------------------------------
    case 'c07_graveyard': {
      drawSky(ctx, '#0d1b3e', '#26386e', '#ff8c61', 50, 'c07');

      // LEFT: Timeless Stone Arched Railway Viaduct (50+ Years)
      ctx.fillStyle = '#1b2c52';
      ctx.fillRect(0, 560, 880, 48);
      for (let ax = 60; ax <= 740; ax += 190) {
        ctx.fillStyle = '#142242';
        ctx.fillRect(ax, 608, 48, 300);
        ctx.beginPath(); ctx.arc(ax + 119, 690, 72, Math.PI, 0); ctx.lineWidth = 44; ctx.strokeStyle = '#142242'; ctx.stroke();
      }
      drawCinemaTitle(ctx, 'ĐƯỜNG SẮT · 50+ NĂM', 420, 470, 620, 42, '#6ff0c2', 'center', 800);

      // RIGHT: Towering Smoking Mountain of Discarded GPU Chips (3-5 Years!)
      const gx = 1440;
      ctx.fillStyle = '#241333';
      ctx.beginPath(); ctx.moveTo(980, 920); ctx.lineTo(gx, 340); ctx.lineTo(1920, 920); ctx.closePath(); ctx.fill();
      // Glowing scattered GPU tiles tumbling down the e-waste mountain
      const rnd = rng32(777);
      for (let i = 0; i < 34; i++) {
        const t = rnd();
        const py = lerp(390, 870, t);
        const spread = t * 410;
        const px = gx + (rnd() - 0.5) * 2 * spread;
        ctx.save(); ctx.translate(px, py); ctx.rotate((rnd() - 0.5) * 1.4);
        ctx.fillStyle = i % 3 === 0 ? '#f73b52' : '#3a4b7c';
        ctx.fillRect(-26, -16, 52, 32);
        ctx.fillStyle = '#ffb703'; ctx.fillRect(-10, -8, 20, 16);
        ctx.restore();
      }
      drawCinemaTitle(ctx, 'CHIP AI · CHỈ 3–5 NĂM', gx, 250, 620, 48, '#ff7a8a', 'center', 800);

      drawHills(ctx, 920, 32, 0.003, 0.9, '#080e24');
      break;
    }

    // ---------------------------------------------------------------------
    // C08: SUNLIT FUTURISTIC STUDIO — 1 Calm Human Surrounded by Orbiting Holographic AI Agents
    // ---------------------------------------------------------------------
    case 'c08_agents': {
      drawSky(ctx, '#09243d', '#0f4c6b', '#1cc98e', 35, 'c08');

      // Soft glowing panoramic studio window light beams
      const beam = ctx.createRadialGradient(W * 0.5, 560, 40, W * 0.5, 560, 640);
      beam.addColorStop(0, 'rgba(111,240,194,0.34)'); beam.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beam; ctx.fillRect(0, 0, W, H);

      // Sleek minimalist desk silhouette at bottom center
      ctx.fillStyle = '#071829'; ctx.fillRect(580, 790, 760, 24);
      // Human silhouette calmly orchestrating in center!
      drawPersonSilhouette(ctx, W * 0.5, 765, 3.0, '#071829');

      // 4 Glowing Holographic AI Agent Orbs effortlessly orbiting with luminous trails!
      ctx.strokeStyle = 'rgba(111,240,194,0.35)'; ctx.lineWidth = 4; ctx.setLineDash([16, 14]);
      ctx.beginPath(); ctx.ellipse(W * 0.5, 540, 560, 260, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      const orbs = [
        { x: 430, y: 450, label: 'LẬP TRÌNH', col: '#24c8ff' },
        { x: 740, y: 290, label: 'PHÂN TÍCH', col: '#ffd166' },
        { x: 1180, y: 290, label: 'VẬN HÀNH', col: '#6ff0c2' },
        { x: 1490, y: 450, label: 'SÁNG TẠO', col: '#ff7a8a' },
      ];
      orbs.forEach(o => {
        const og = ctx.createRadialGradient(o.x, o.y, 10, o.x, o.y, 110);
        og.addColorStop(0, o.col); og.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = og; ctx.beginPath(); ctx.arc(o.x, o.y, 110, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(o.x, o.y, 44, 0, Math.PI * 2); ctx.fill();
        // Cute glowing agent eyes
        ctx.fillStyle = '#09243d';
        ctx.beginPath(); ctx.arc(o.x - 14, o.y - 2, 6, 0, Math.PI * 2); ctx.arc(o.x + 14, o.y - 2, 6, 0, Math.PI * 2); ctx.fill();
        drawCinemaTitle(ctx, o.label, o.x, o.y + 82, 260, 28, '#ffffff', 'center', 800);
      });

      drawCinemaTitle(ctx, 'ĐỒNG NGHIỆP SỐ AI AGENT · NĂNG SUẤT +6%', W / 2, 955, 1320, 44, '#ffe07d', 'center', 800);
      break;
    }

    // ---------------------------------------------------------------------
    // C09: ORBITAL SUNRISE OVER EARTH — Fiber-Optic Golden Glow + Clean Cinema Finale CTA
    // ---------------------------------------------------------------------
    case 'c09_orbit_cta':
    default: {
      drawSky(ctx, '#040817', '#0b163b', '#172e66', 120, 'c09');

      // Breathtaking Orbital Sunrise Limb along the bottom horizon!
      const limbG = ctx.createRadialGradient(W * 0.5, 1680, 680, W * 0.5, 1680, 1180);
      limbG.addColorStop(0, '#0a1e4d');
      limbG.addColorStop(0.68, '#1446d6');
      limbG.addColorStop(0.76, '#38d9ff');
      limbG.addColorStop(0.80, '#ffe07d');
      limbG.addColorStop(0.88, 'rgba(255,183,3,0.18)');
      limbG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = limbG; ctx.fillRect(0, 0, W, H);

      // Curved Earth Horizon Sphere
      ctx.fillStyle = '#0a1940';
      ctx.beginPath(); ctx.arc(W * 0.5, 1740, 960, Math.PI * 1.15, Math.PI * 1.85); ctx.fill();
      ctx.strokeStyle = '#6ff0c2'; ctx.lineWidth = 6; ctx.stroke();

      // Golden illuminated global fiber-optic network arcs arching across Earth's horizon!
      ctx.strokeStyle = 'rgba(255,209,102,0.75)'; ctx.lineWidth = 4;
      for (const [x1, x2, h] of [[380, 920, 690], [720, 1340, 640], [1050, 1580, 700]]) {
        ctx.beginPath(); ctx.moveTo(x1, 860); ctx.quadraticCurveTo((x1 + x2) / 2, h, x2, 860); ctx.stroke();
      }

      // Clean Cinema-Title Typography floating in open starfield (ZERO boxes!)
      drawCinemaTitle(ctx, 'BONG BÓNG CÓ THỂ VỠ,', W / 2, 285, 1400, 72, '#ffffff', 'center', 800);
      drawCinemaTitle(ctx, 'NHƯNG HẠ TẦNG SẼ Ở LẠI.', W / 2, 385, 1400, 76, '#ffd166', 'center', 800);
      drawCinemaTitle(ctx, 'Theo bạn: đây là cú nổ bong bóng hay bình minh kỷ nguyên mới? Bình luận bên dưới nhé!', W / 2, 505, 1380, 30, 'rgba(255,255,255,0.82)', 'center', 500);
      break;
    }
  }
}

async function init() {
  await document.fonts.ready;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');

  window.__KEYFRAMES__ = KEYFRAMES;
  window.__renderKeyframe = (sceneId, p = 0.85) => {
    ctx.clearRect(0, 0, W, H);
    renderKeyframe(ctx, sceneId, p);
  };
  window.__renderKeyframe(KEYFRAMES[0].id, 0.85);
  window.__READY__ = true;
}

window.ready = init();

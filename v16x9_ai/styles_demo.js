// ============================================================================
// 4 Distinct 16:9 Pure-Code Visual Art Directions (1920x1080)
// Topic: "Bong bóng AI $1.000 Tỷ — Điện hạt nhân nuôi Siêu trung tâm dữ liệu AI"
// ============================================================================
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const W = 1920, H = 1080;

  const SANS = '"Inter", "Noto Sans", "DejaVu Sans", sans-serif';
  const SERIF = '"Georgia", "Liberation Serif", "DejaVu Serif", serif';
  const MONO = '"JetBrains Mono", "DejaVu Sans Mono", monospace';

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function fitText(ctx, text, x, y, maxW, baseSize, weight = 800, family = SANS, align = 'left') {
    let size = baseSize;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    while (size > 12) {
      ctx.font = `${weight} ${size}px ${family}`;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 2;
    }
    ctx.fillText(text, x, y);
    return size;
  }

  // Subtle procedural paper/film grain overlay
  function drawPaperGrain(ctx, seed, alpha = 0.04, step = 6) {
    const r = rng(seed);
    ctx.save();
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        const v = r();
        if (v > 0.65) {
          ctx.fillStyle = `rgba(30,24,18,${alpha * (v - 0.5)})`;
          ctx.fillRect(x, y, step * 0.7, step * 0.7);
        } else if (v < 0.25) {
          ctx.fillStyle = `rgba(255,255,255,${alpha * 0.8})`;
          ctx.fillRect(x, y, step * 0.6, step * 0.6);
        }
      }
    }
    ctx.restore();
  }

  // ==========================================================================
  // STYLE 1: EDITORIAL PAPER-CUT & RISOGRAPH (Vox x The New Yorker)
  // ==========================================================================
  function drawStyle1_PaperCut() {
    // Warm cream newsprint background
    ctx.fillStyle = '#F5EFE2';
    ctx.fillRect(0, 0, W, H);

    // Subtle editorial register dots in corners
    ctx.strokeStyle = 'rgba(20,20,20,0.16)';
    ctx.lineWidth = 1.5;
    for (const [cx, cy] of [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]]) {
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx + 16, cy); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16); ctx.stroke();
    }

    // Back Layer: Risograph Ochre Sun Circle (with slight offset ink misregistration!)
    ctx.save();
    ctx.fillStyle = 'rgba(244, 162, 97, 0.35)';
    ctx.beginPath(); ctx.arc(985, 420, 290, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F4A261';
    ctx.beginPath(); ctx.arc(970, 410, 290, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Layered Paper-Cut Rolling Hills with real soft paper drop shadows
    function paperHill(baseY, amp, freq, phase, color, shadowY = 12) {
      ctx.save();
      ctx.shadowColor = 'rgba(24, 18, 12, 0.22)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = -shadowY;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-20, H + 20);
      for (let x = -20; x <= W + 20; x += 24) {
        const y = baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 1.9) * (amp * 0.3);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W + 20, H + 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    paperHill(680, 45, 0.0028, 0.4, '#DCE5D5', 10);
    paperHill(770, 36, 0.0036, 2.1, '#264653', 14);

    // LEFT: Paper-Cut Nuclear Cooling Towers with Bold Black Ink Lines + Risograph Blue Offset
    function drawCutTower(tx, by, tw, th) {
      ctx.save();
      // Paper-cut layered clouds rising behind tower
      for (const [ox, oy, r, col] of [[25, -th - 55, 58, '#FFFBF2'], [88, -th - 95, 72, '#FFFBF2'], [165, -th - 125, 56, '#F0E6D2']]) {
        ctx.shadowColor = 'rgba(20,20,20,0.16)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(tx + ox, by + oy, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#181818'; ctx.lineWidth = 3; ctx.stroke();
      }

      // Risograph Cobalt offset ghost behind tower
      ctx.fillStyle = 'rgba(29, 78, 216, 0.22)';
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2 + 12, by + 6);
      ctx.quadraticCurveTo(tx - tw * 0.26 + 12, by - th * 0.55 + 6, tx - tw * 0.34 + 12, by - th + 6);
      ctx.lineTo(tx + tw * 0.34 + 12, by - th + 6);
      ctx.quadraticCurveTo(tx + tw * 0.26 + 12, by - th * 0.55 + 6, tx + tw / 2 + 12, by + 6);
      ctx.closePath(); ctx.fill();

      // Main cut-paper cream tower with shadow & ink outline
      ctx.shadowColor = 'rgba(20,20,20,0.28)'; ctx.shadowBlur = 18; ctx.shadowOffsetX = 8; ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2, by);
      ctx.quadraticCurveTo(tx - tw * 0.26, by - th * 0.55, tx - tw * 0.34, by - th);
      ctx.lineTo(tx + tw * 0.34, by - th);
      ctx.quadraticCurveTo(tx + tw * 0.26, by - th * 0.55, tx + tw / 2, by);
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#161616'; ctx.lineWidth = 4.5; ctx.stroke();

      // Red architectural stripe band
      ctx.fillStyle = '#E63946';
      ctx.fillRect(tx - tw * 0.31, by - th + 22, tw * 0.62, 18);
      ctx.strokeRect(tx - tw * 0.31, by - th + 22, tw * 0.62, 18);
      ctx.restore();
    }

    drawCutTower(250, 815, 220, 320);
    drawCutTower(485, 830, 185, 265);

    // CENTER: Hand-Drawn Editorial Flow Conduit (Big Red Energy/Money Pipe with Ink Hatching!)
    ctx.save();
    ctx.strokeStyle = '#E63946';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(575, 650);
    ctx.bezierCurveTo(760, 560, 940, 740, 1140, 610);
    ctx.stroke();
    // Dashed white flow dashes inside
    ctx.strokeStyle = '#FFFDF8';
    ctx.lineWidth = 5;
    ctx.setLineDash([18, 18]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Bold arrow head
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.moveTo(1185, 588); ctx.lineTo(1118, 575); ctx.lineTo(1142, 642); ctx.closePath(); ctx.fill();
    ctx.restore();

    // RIGHT: Paper-Cut Cobalt Blue AI Mega Data Center Monoliths + Yellow Window Stripes
    const bldgs = [
      [1210, 210, 410, '#1D4ED8'],
      [1400, 240, 520, '#153A9E'],
      [1620, 195, 360, '#2563EB'],
    ];
    for (const [bx, bw, bh, col] of bldgs) {
      ctx.save();
      ctx.shadowColor = 'rgba(18,18,18,0.28)'; ctx.shadowBlur = 20; ctx.shadowOffsetX = 10; ctx.shadowOffsetY = 10;
      ctx.fillStyle = col;
      ctx.fillRect(bx, 845 - bh, bw, bh);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#151515'; ctx.lineWidth = 4.5;
      ctx.strokeRect(bx, 845 - bh, bw, bh);
      // Warm yellow paper strips for server racks
      for (let wy = 875 - bh; wy < 820; wy += 28) {
        ctx.fillStyle = wy % 56 === 0 ? '#F4A261' : '#FFFDF8';
        ctx.fillRect(bx + 22, wy, bw - 44, 10);
      }
      ctx.restore();
    }

    // Foreground Cut-Paper Dark Ink Strip
    paperHill(870, 24, 0.004, 1.0, '#161616', 16);

    // SIGNATURE EDITORIAL PROP: Angled Red Rubber Stamp "BONG BÓNG?"
    ctx.save();
    ctx.translate(935, 370);
    ctx.rotate(-0.16);
    ctx.strokeStyle = '#E63946';
    ctx.lineWidth = 7;
    ctx.strokeRect(-185, -48, 370, 96);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-175, -38, 350, 76);
    ctx.fillStyle = '#E63946';
    fitText(ctx, 'BONG BÓNG HAY ĐIỆN LƯỚI?', 0, 2, 330, 30, 900, SANS, 'center');
    ctx.restore();

    // Editorial Serif Masthead (Open Paper Space — NOT a card!)
    ctx.fillStyle = '#E63946';
    ctx.fillRect(92, 92, 90, 8);
    ctx.fillStyle = '#151515';
    fitText(ctx, 'CÚ ĐẶT CƯỢC $1.000 TỶ', 92, 165, 1100, 74, 900, SERIF, 'left');
    ctx.fillStyle = '#334155';
    fitText(ctx, 'Khi Big Tech phải mua cả điện hạt nhân để nuôi bộ não AI chạy 24/7', 92, 232, 1100, 30, 500, SANS, 'left');

    // Bottom foreground clean caption
    ctx.fillStyle = '#F5EFE2';
    fitText(ctx, 'STYLE 1 · EDITORIAL PAPER-CUT & RISOGRAPH (VOX × NEW YORKER)', 92, 985, 1300, 28, 800, MONO, 'left');
    ctx.fillStyle = '#F4A261';
    fitText(ctx, 'SÁNG · BÁO CHÍ · THỦ CÔNG', W - 92, 985, 500, 26, 800, MONO, 'right');

    drawPaperGrain(ctx, 101, 0.045, 5);
  }

  // ==========================================================================
  // STYLE 2: ISOMETRIC DIORAMA 2.5D (Monument Valley / SimCity)
  // ==========================================================================
  function drawStyle2_Isometric() {
    // Bright sunlit pastel sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#D8F3EC');
    sky.addColorStop(0.55, '#EEF9F5');
    sky.addColorStop(1, '#FFF3DC');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Soft sunlit glow top-left
    const sun = ctx.createRadialGradient(340, 220, 20, 340, 220, 480);
    sun.addColorStop(0, 'rgba(255, 238, 175, 0.85)');
    sun.addColorStop(1, 'rgba(255, 238, 175, 0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);

    // True Isometric Projection Helper
    const OX = 960, OY = 630, TILE = 66;
    const COS30 = Math.cos(Math.PI / 6), SIN30 = 0.5;
    function iso(gx, gy, gz = 0) {
      return [
        OX + (gx - gy) * TILE * COS30,
        OY + (gx + gy) * TILE * SIN30 - gz * TILE,
      ];
    }

    function isoBox(gx, gy, gz, w, d, h, topCol, leftCol, rightCol) {
      const p000 = iso(gx, gy, gz);
      const p100 = iso(gx + w, gy, gz);
      const p110 = iso(gx + w, gy + d, gz);
      const p010 = iso(gx, gy + d, gz);
      const p001 = iso(gx, gy, gz + h);
      const p101 = iso(gx + w, gy, gz + h);
      const p111 = iso(gx + w, gy + d, gz + h);
      const p011 = iso(gx, gy + d, gz + h);

      // Left face (gy + d)
      ctx.fillStyle = leftCol;
      ctx.beginPath();
      ctx.moveTo(...p010); ctx.lineTo(...p110); ctx.lineTo(...p111); ctx.lineTo(...p011);
      ctx.closePath(); ctx.fill();

      // Right face (gx + w)
      ctx.fillStyle = rightCol;
      ctx.beginPath();
      ctx.moveTo(...p100); ctx.lineTo(...p110); ctx.lineTo(...p111); ctx.lineTo(...p101);
      ctx.closePath(); ctx.fill();

      // Top face
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.moveTo(...p001); ctx.lineTo(...p101); ctx.lineTo(...p111); ctx.lineTo(...p011);
      ctx.closePath(); ctx.fill();
    }

    // Floating Diorama Platform Base (Monument Valley Slab!)
    isoBox(-8.5, -5.2, -1.2, 17, 10.4, 1.2, '#8AD8B8', '#56A98F', '#3A8271');
    // Subtle road/plaza inlay slabs
    isoBox(-7.8, -4.4, 0.01, 6.2, 8.8, 0.12, '#DDEEE8', '#B8D8CE', '#9AC2B6'); // Nuclear Zone
    isoBox(1.2, -4.4, 0.01, 6.6, 8.8, 0.12, '#DCEAF7', '#B3CEE8', '#8EB1D4');   // AI Campus Zone

    // Glowing Golden River / Power Conduit bridging the two zones!
    isoBox(-1.6, -1.1, 0.05, 2.8, 2.2, 0.16, '#FFD166', '#F4A261', '#E76F51');
    isoBox(-1.6, -0.35, 0.22, 2.8, 0.7, 0.08, '#FFF5C0', '#FFD166', '#F4A261');

    // LEFT ZONE: 2.5D Isometric Nuclear Turbine Hall + Twin Sculpted Cooling Towers
    isoBox(-7.0, -3.2, 0.13, 3.2, 2.6, 1.3, '#FFF8EB', '#F6BD60', '#E09F3E');
    // Cooling Tower 1 & 2 (cylindrical/hyperbolic iso projection)
    function isoCoolingTower(gx, gy, r, h) {
      const [bx, by] = iso(gx, gy, 0.13);
      const [tx, ty] = iso(gx, gy, 0.13 + h);
      // Soft shadow on ground
      ctx.fillStyle = 'rgba(30, 70, 65, 0.18)';
      ctx.beginPath(); ctx.ellipse(bx + 36, by + 12, r * 1.15, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      // Tower body
      const g = ctx.createLinearGradient(bx - r, by, bx + r, by);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.55, '#E2ECE9'); g.addColorStop(1, '#9EB8B3');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(bx - r, by);
      ctx.quadraticCurveTo(bx - r * 0.62, (by + ty) * 0.5, tx - r * 0.72, ty);
      ctx.lineTo(tx + r * 0.72, ty);
      ctx.quadraticCurveTo(bx + r * 0.62, (by + ty) * 0.5, bx + r, by);
      ctx.closePath(); ctx.fill();
      // Top rim ellipse
      ctx.fillStyle = '#4B6B70';
      ctx.beginPath(); ctx.ellipse(tx, ty, r * 0.72, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      // Soft white Monument Valley steam spheres
      for (const [ox, oy, sr] of [[8, -32, 34], [38, -74, 46], [85, -108, 38]]) {
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath(); ctx.arc(tx + ox, ty + oy, sr, 0, Math.PI * 2); ctx.fill();
      }
    }
    isoCoolingTower(-5.5, 1.5, 68, 3.0);
    isoCoolingTower(-3.1, 0.8, 56, 2.5);

    // CENTER: Glowing Isometric Power Pylon & Arched Golden Cables
    const [p1x, p1y] = iso(-2.0, -0.2, 2.3);
    const [p2x, p2y] = iso(0.0, -0.2, 2.8);
    const [p3x, p3y] = iso(2.0, -0.2, 2.6);
    isoBox(-0.2, -0.4, 0.2, 0.4, 0.4, 2.7, '#FF7B54', '#E65C4F', '#C9403A');
    ctx.strokeStyle = '#FFB703'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y); ctx.quadraticCurveTo((p1x + p2x) / 2, p2y + 55, p2x, p2y);
    ctx.quadraticCurveTo((p2x + p3x) / 2, p2y + 55, p3x, p3y);
    ctx.stroke();

    // RIGHT ZONE: Monumental Multi-Tiered Isometric AI Data Center Campus!
    isoBox(2.2, -3.4, 0.13, 4.4, 3.0, 2.4, '#48CAE4', '#0077B6', '#023E8A');
    isoBox(2.8, -2.8, 2.53, 3.2, 1.8, 1.6, '#90E0EF', '#0096C7', '#0353A4');
    isoBox(3.4, -2.2, 4.13, 2.0, 0.9, 0.6, '#FFD166', '#F4A261', '#E76F51'); // Glowing AI Core Penthouse
    // Secondary Data Hall + Coral Accent
    isoBox(1.8, 0.5, 0.13, 3.4, 2.8, 1.8, '#FF8FA3', '#E63946', '#B5173B');
    isoBox(5.5, 0.4, 0.13, 1.8, 2.5, 2.6, '#48CAE4', '#0077B6', '#023E8A');

    // Glowing cyan server rack lights on the right face of main AI tower
    for (let lv = 0.5; lv <= 2.1; lv += 0.45) {
      const [sx1, sy1] = iso(6.62, -3.1, lv);
      const [sx2, sy2] = iso(6.62, -0.7, lv);
      ctx.strokeStyle = '#90E0EF'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(sx1, sy1); ctx.lineTo(sx2, sy2); ctx.stroke();
    }

    // Little Isometric Pastel Trees for Scale!
    for (const [tx, ty] of [[-7.2, 3.3], [-6.2, 3.7], [-2.2, 3.2], [0.8, 3.4], [6.6, 3.5], [1.6, -3.9]]) {
      const [x, y] = iso(tx, ty, 0.13);
      ctx.fillStyle = '#8D6E63'; ctx.fillRect(x - 4, y - 18, 8, 18);
      ctx.fillStyle = '#2A9D8F'; ctx.beginPath(); ctx.arc(x, y - 30, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#52B788'; ctx.beginPath(); ctx.arc(x - 5, y - 35, 11, 0, Math.PI * 2); ctx.fill();
    }

    // Clean Open-Sky Title (Floating lightly in sunlit sky)
    ctx.fillStyle = '#0F2C3D';
    fitText(ctx, 'SIÊU HẠ TẦNG AI · $1.000 TỶ', 92, 118, 1050, 62, 900, SANS, 'left');
    ctx.fillStyle = '#2A9D8F';
    fitText(ctx, 'MỘT THẾ GIỚI LIỀN MẠCH: TỪ LÒ PHẢN ỨNG ĐẾN ĐÁM MÂY TRÍ TUỆ', 92, 178, 1100, 26, 700, SANS, 'left');

    ctx.fillStyle = '#0F2C3D';
    fitText(ctx, 'STYLE 2 · ISOMETRIC DIORAMA 2.5D (MONUMENT VALLEY / SIMCITY)', 92, 1015, 1250, 26, 800, MONO, 'left');
    ctx.fillStyle = '#E63946';
    fitText(ctx, 'TƯƠI SÁNG · SA BÀN 3D GIẢ LẬP', W - 92, 1015, 520, 26, 800, MONO, 'right');
  }

  // ==========================================================================
  // STYLE 3: TACTICAL MAP & DOCUMENTARY (Johnny Harris)
  // ==========================================================================
  function drawStyle3_TacticalMap() {
    // Rich cartographic parchment base
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 120, W * 0.5, H * 0.5, 1200);
    bg.addColorStop(0, '#EFE8D8');
    bg.addColorStop(1, '#D7CCB6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle Lat/Lon Map Grid
    ctx.strokeStyle = 'rgba(62, 54, 42, 0.12)';
    ctx.lineWidth = 1.2;
    for (let x = 0; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Procedural Topographic Elevation Contour Lines!
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 92, 68, 0.22)';
    ctx.lineWidth = 2;
    const centers = [[420, 560, 1.0], [1080, 420, 1.25], [1480, 680, 0.9]];
    for (const [cx, cy, sc] of centers) {
      for (let ring = 1; ring <= 8; ring++) {
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.12) {
          const rad = (ring * 52 * sc) * (1 + 0.16 * Math.sin(a * 3 + ring) + 0.08 * Math.cos(a * 5));
          const px = cx + Math.cos(a) * rad * 1.35;
          const py = cy + Math.sin(a) * rad * 0.78;
          if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Olive-Tint Stylized Landmass Region
    ctx.save();
    ctx.fillStyle = 'rgba(125, 138, 108, 0.20)';
    ctx.strokeStyle = 'rgba(65, 76, 56, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(160, 320); ctx.lineTo(680, 260); ctx.lineTo(1320, 280); ctx.lineTo(1740, 390);
    ctx.lineTo(1640, 820); ctx.lineTo(1180, 890); ctx.lineTo(540, 830); ctx.lineTo(220, 740);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Glowing Crimson & Amber Power / Fiber Corridor Arteries
    const nodes = [
      { x: 430, y: 580, label: 'THREE MILE ISLAND', sub: 'ĐIỆN HẠT NHÂN · 835 MW', col: '#D97706' },
      { x: 930, y: 450, label: 'VIRGINIA DATA ALLEY', sub: 'CỤM SERVER AI LỚN NHẤT TG', col: '#C81D25' },
      { x: 1390, y: 610, label: 'TEXAS MEGA-CLUSTER', sub: 'LƯỚI ĐIỆN ĐỘC LẬP · $100B+', col: '#C81D25' },
    ];

    // Curved dashed strategic supply lines
    ctx.save();
    ctx.strokeStyle = '#C81D25';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    ctx.quadraticCurveTo(680, 420, nodes[1].x, nodes[1].y);
    ctx.quadraticCurveTo(1180, 460, nodes[2].x, nodes[2].y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 119, 6, 0.7)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    ctx.quadraticCurveTo(860, 740, nodes[2].x, nodes[2].y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Radar Target Pins + Tactical Callout Tags
    for (const n of nodes) {
      ctx.save();
      ctx.strokeStyle = n.col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(n.x, n.y, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(200, 29, 37, 0.25)';
      ctx.beginPath(); ctx.arc(n.x, n.y, 76, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = n.col;
      ctx.beginPath(); ctx.arc(n.x, n.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath(); ctx.arc(n.x, n.y, 5, 0, Math.PI * 2); ctx.fill();

      // Clean dark documentary strip tag (NOT a rounded white slide card!)
      const tagY = n.label === 'VIRGINIA DATA ALLEY' ? n.y - 210 : n.y + 58;
      ctx.fillStyle = '#1E241E';
      ctx.fillRect(n.x - 140, tagY, 280, 40);
      ctx.fillStyle = '#F7F3E9';
      fitText(ctx, n.label, n.x, tagY + 20, 260, 20, 800, MONO, 'center');
      ctx.fillStyle = '#4B3F30';
      fitText(ctx, n.sub, n.x, tagY + 56, 300, 18, 700, SANS, 'center');
      ctx.restore();
    }

    // SIGNATURE DOCUMENTARY PROP: Physical Magnifying Glass Lens zooming into Virginia Cluster!
    ctx.save();
    const lx = 930, ly = 450, lr = 148;
    // Handle
    ctx.strokeStyle = '#2A221B'; ctx.lineWidth = 24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lx + 108, ly + 108); ctx.lineTo(lx + 210, ly + 210); ctx.stroke();
    // Glass interior tint + zoomed circuit grid
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(20, 32, 28, 0.14)'; ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
    ctx.strokeStyle = 'rgba(200, 29, 37, 0.45)'; ctx.lineWidth = 2;
    for (let g = -lr; g <= lr; g += 26) {
      ctx.beginPath(); ctx.moveTo(lx + g, ly - lr); ctx.lineTo(lx + g, ly + lr); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx - lr, ly + g); ctx.lineTo(lx + lr, ly + g); ctx.stroke();
    }
    ctx.restore();
    // Brass & Dark Steel Ring
    ctx.strokeStyle = '#2A221B'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(lx, ly, lr - 8, 0, Math.PI * 2); ctx.stroke();

    // Tilted Newspaper Clipping pinned in top-right (Johnny Harris signature!)
    ctx.save();
    ctx.translate(1545, 225);
    ctx.rotate(0.05);
    ctx.shadowColor = 'rgba(20,16,10,0.28)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-250, -95, 500, 190);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#2B251D'; ctx.lineWidth = 2; ctx.strokeRect(-250, -95, 500, 190);
    ctx.fillStyle = '#C81D25'; ctx.fillRect(-230, -76, 175, 26);
    ctx.fillStyle = '#FFFDF8'; fitText(ctx, 'FINANCIAL TIMES · 2026', -142, -63, 165, 13, 800, MONO, 'center');
    ctx.fillStyle = '#181818';
    fitText(ctx, 'BIG TECH CHI $1.000 TỶ', -230, -16, 460, 34, 900, SERIF, 'left');
    ctx.fillStyle = '#4B443A';
    fitText(ctx, 'Tái khởi động nhà máy điện hạt nhân', -230, 34, 460, 22, 600, SERIF, 'left');
    fitText(ctx, 'để gánh cơn khát năng lượng AI.', -230, 62, 460, 22, 600, SERIF, 'left');
    // Red pushpin
    ctx.fillStyle = '#C81D25'; ctx.beginPath(); ctx.arc(0, -84, 11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Documentary Map Header & Coordinates
    ctx.fillStyle = '#1E241E';
    fitText(ctx, 'HỒ SƠ ĐIỀU TRA: BẢN ĐỒ ĐIỆN NĂNG AI', 92, 108, 1120, 52, 900, SANS, 'left');
    ctx.fillStyle = '#C81D25';
    fitText(ctx, 'COORD 38.9072° N, 77.0369° W  //  NGUỒN ĐIỆN 24/7  //  ~$200B GRID CAPEX', 92, 160, 1100, 21, 700, MONO, 'left');

    // Bottom dark map legend strip
    ctx.fillStyle = '#1E241E';
    ctx.fillRect(0, 968, W, 112);
    ctx.fillStyle = '#EFE8D8';
    fitText(ctx, 'STYLE 3 · TACTICAL MAP & DOCUMENTARY (JOHNNY HARRIS)', 92, 1024, 1250, 27, 800, MONO, 'left');
    ctx.fillStyle = '#D97706';
    fitText(ctx, 'BẢN ĐỒ · PHIM TÀI LIỆU · ĐIỀU TRA', W - 92, 1024, 560, 25, 800, MONO, 'right');

    drawPaperGrain(ctx, 303, 0.055, 5);
  }

  // ==========================================================================
  // STYLE 4: VINTAGE 1960s NASA / ATOMIC AGE POSTER
  // ==========================================================================
  function drawStyle4_VintagePoster() {
    // Deep Espresso outer poster border + Warm Butter Cream interior
    ctx.fillStyle = '#231A16';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FDF2DA';
    ctx.fillRect(36, 36, W - 72, H - 72);

    // Clip inside poster frame
    ctx.save();
    ctx.beginPath(); ctx.rect(36, 36, W - 72, H - 72); ctx.clip();

    // Iconic 1960s Radial Sunburst Beams from center-horizon!
    const sx = W * 0.52, sy = 760;
    const rays = 24;
    for (let i = 0; i < rays; i++) {
      if (i % 2 !== 0) continue;
      const a1 = (i / rays) * Math.PI * 2;
      const a2 = ((i + 1) / rays) * Math.PI * 2;
      ctx.fillStyle = 'rgba(242, 183, 5, 0.24)';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a1) * 1800, sy + Math.sin(a1) * 1800);
      ctx.lineTo(sx + Math.cos(a2) * 1800, sy + Math.sin(a2) * 1800);
      ctx.closePath();
      ctx.fill();
    }

    // Giant Burnt Tangerine Retro Sun Disc
    ctx.fillStyle = '#E85D26';
    ctx.beginPath(); ctx.arc(sx, 540, 310, 0, Math.PI * 2); ctx.fill();

    // Authentic Halftone Dot Pattern inside lower half of sun!
    ctx.save();
    ctx.beginPath(); ctx.arc(sx, 540, 310, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#231A16';
    for (let hy = 520; hy < 860; hy += 18) {
      const r = Math.min(7, (hy - 500) / 48);
      for (let hx = sx - 320; hx < sx + 320; hx += 18) {
        ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // Sweeping Mid-Century Atomic Orbital Rings around the Sun!
    ctx.save();
    ctx.translate(sx, 540);
    for (const rot of [-0.42, 0.42]) {
      ctx.save(); ctx.rotate(rot);
      ctx.strokeStyle = '#231A16'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(0, 0, 560, 145, 0, 0, Math.PI * 2); ctx.stroke();
      // Orbiting golden electron dot
      ctx.fillStyle = '#F2B705'; ctx.strokeStyle = '#231A16'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(560, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Vintage Teal Midground Horizon Mesa
    ctx.fillStyle = '#0E6B6E';
    ctx.beginPath();
    ctx.moveTo(0, 740); ctx.lineTo(520, 690); ctx.lineTo(1260, 750); ctx.lineTo(W, 670);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    // LEFT: Heroic Retro Saturn V Rocket Launching on Diagonal Thrust Arc!
    ctx.save();
    ctx.translate(390, 510);
    ctx.rotate(0.22);
    // Bold cream-mustard exhaust triangle
    ctx.fillStyle = '#F2B705';
    ctx.beginPath(); ctx.moveTo(-26, 95); ctx.lineTo(26, 95); ctx.lineTo(105, 420); ctx.lineTo(-105, 420); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FDF2DA';
    ctx.beginPath(); ctx.moveTo(-14, 95); ctx.lineTo(14, 95); ctx.lineTo(48, 360); ctx.lineTo(-48, 360); ctx.closePath(); ctx.fill();
    // Rocket fuselage
    ctx.fillStyle = '#FDF2DA'; ctx.strokeStyle = '#231A16'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -175); ctx.lineTo(34, -95); ctx.lineTo(34, 95); ctx.lineTo(-34, 95); ctx.lineTo(-34, -95); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#231A16'; ctx.fillRect(-34, -35, 68, 28);
    ctx.fillStyle = '#E85D26';
    ctx.beginPath(); ctx.moveTo(-34, 35); ctx.lineTo(-68, 105); ctx.lineTo(-34, 95); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, 35); ctx.lineTo(68, 105); ctx.lineTo(34, 95); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // RIGHT: Monumental Brutalist Atomic Cooling Tower + Retro AI Megastructure Silhouette
    ctx.fillStyle = '#231A16';
    for (const [rx, rw, rh] of [[1260, 140, 440], [1425, 195, 560], [1645, 145, 390]]) {
      ctx.fillRect(rx, 870 - rh, rw, rh);
      ctx.fillStyle = '#F2B705';
      for (let wy = 900 - rh; wy < 840; wy += 32) {
        ctx.fillRect(rx + 22, wy, rw - 44, 12);
      }
      ctx.fillStyle = '#231A16';
    }

    // Foreground Espresso Silhouette Strip
    ctx.fillStyle = '#231A16';
    ctx.fillRect(0, 865, W, 220);

    // Bold 1960s Geometric Poster Typography (Top Banner)
    ctx.fillStyle = '#231A16';
    fitText(ctx, 'KỶ NGUYÊN ĐIỆN TOÁN 2026', W / 2, 122, 1620, 82, 900, SANS, 'center');
    ctx.fillStyle = '#0E6B6E';
    fitText(ctx, 'TỪ APOLLO LÊN MẶT TRĂNG ($280 TỶ) ĐẾN SIÊU HẠ TẦNG AI ($1.000 TỶ)', W / 2, 196, 1580, 30, 800, SANS, 'center');

    // Bottom Espresso Banner Text
    ctx.fillStyle = '#FDF2DA';
    fitText(ctx, 'STYLE 4 · VINTAGE 1960s NASA / ATOMIC AGE POSTER', 92, 965, 1220, 28, 800, MONO, 'left');
    ctx.fillStyle = '#F2B705';
    fitText(ctx, 'RETRO · ẤM ÁP · KHÁC BIỆT 100%', W - 92, 965, 540, 26, 800, MONO, 'right');

    ctx.restore();
    drawPaperGrain(ctx, 404, 0.06, 5);
  }

  window.renderStyle = function (styleId) {
    ctx.clearRect(0, 0, W, H);
    if (styleId === 's1_papercut') drawStyle1_PaperCut();
    else if (styleId === 's2_isometric') drawStyle2_Isometric();
    else if (styleId === 's3_tactical') drawStyle3_TacticalMap();
    else if (styleId === 's4_vintage') drawStyle4_VintagePoster();
  };

  window.renderStyle('s1_papercut');
})();

// ============================================================================
// KURZGESAGT-STYLE LINELESS VECTOR STORYTELLING + ORIGINAL CUTE MASCOTS (16:9)
// Zero black outlines · Lush gradients · Crescent shading · Expressive characters
// ============================================================================
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const W = 1920, H = 1080;
  const FONT = '"Inter", "Noto Sans", "DejaVu Sans", sans-serif';

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function fitText(ctx, text, x, y, maxW, baseSize, weight = 800, align = 'center') {
    let size = baseSize;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    while (size > 12) {
      ctx.font = `${weight} ${size}px ${FONT}`;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 2;
    }
    ctx.fillText(text, x, y);
    return size;
  }

  function drawSky(top, mid, bot, starCount = 65, seed = 1) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = rng(seed);
    for (let i = 0; i < starCount; i++) {
      const sx = r() * W, sy = r() * H * 0.62;
      const rad = 1.4 + r() * 3.0;
      ctx.fillStyle = `rgba(255,250,235,${0.25 + r() * 0.65})`;
      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Signature Kurzgesagt Geometric Pill-Cloud (flat bottom + layered circles!)
  function drawKurzCloud(x, y, sc, col, shadowCol = null) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(sc, sc);
    if (shadowCol) {
      ctx.fillStyle = shadowCol;
      ctx.beginPath(); ctx.roundRect(-130, 8, 260, 42, 21); ctx.fill();
    }
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(-130, -2, 260, 46, 23);
    ctx.arc(-68, -8, 42, 0, Math.PI * 2);
    ctx.arc(-8, -26, 56, 0, Math.PI * 2);
    ctx.arc(62, -10, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Signature Kurzgesagt Layered Rolling Hills
  function drawHills(baseY, amp, freq, phase, colTop, colBot) {
    const g = ctx.createLinearGradient(0, baseY - amp, 0, H);
    g.addColorStop(0, colTop); g.addColorStop(1, colBot);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) {
      const y = baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 1.7 + phase) * (amp * 0.3);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }

  // Signature Kurzgesagt Geometric Trees (circles + slender trunks, lineless!)
  function drawKurzTree(x, y, sc, col1, col2) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = '#3B2F4A';
    ctx.beginPath(); ctx.roundRect(-6, -42, 12, 46, 5); ctx.fill();
    ctx.fillStyle = col2;
    ctx.beginPath(); ctx.arc(0, -68, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col1;
    ctx.beginPath(); ctx.arc(-10, -76, 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Soft Glowing Floating Title (zero box, zero slide vibe!)
  function drawFloatTitle(text, x, y, maxW, size, col = '#FFFFFF', align = 'center', weight = 900) {
    ctx.save();
    ctx.shadowColor = 'rgba(8, 12, 32, 0.55)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = col;
    fitText(ctx, text, x, y, maxW, size, weight, align);
    ctx.restore();
  }

  // ==========================================================================
  // ORIGINAL LINELESS MASCOT: "PILL-PAL" (Adorable Geometric Character!)
  // ==========================================================================
  function drawPillPal(x, y, sc, opts = {}) {
    const {
      bodyTop = '#38BDF8', bodyBot = '#0284C7', faceCol = '#FFF5E4',
      mood = 'happy', hatCol = null, tieCol = null, facing = 1, lean = 0
    } = opts;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    ctx.scale(sc, sc);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(6, 12, 32, 0.25)';
    ctx.beginPath(); ctx.ellipse(0, 62, 38, 10, 0, 0, Math.PI * 2); ctx.fill();

    // Cute pill-shaped lineless legs
    ctx.fillStyle = bodyBot;
    ctx.beginPath();
    ctx.roundRect(-20, 34, 14, 28, 7);
    ctx.roundRect(6, 34, 14, 28, 7);
    ctx.fill();

    // Smooth shaded pill body (NO black outline!)
    const bg = ctx.createLinearGradient(-34, -46, 34, 46);
    bg.addColorStop(0, bodyTop); bg.addColorStop(1, bodyBot);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(-34, -48, 68, 92, 34); ctx.fill();

    // Rim highlight on left edge
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.roundRect(-28, -40, 14, 68, 7); ctx.fill();

    // Cute warm face disc
    ctx.fillStyle = faceCol;
    ctx.beginPath(); ctx.ellipse(facing * 6, -16, 24, 20, 0, 0, Math.PI * 2); ctx.fill();

    // Expressive eyes!
    const ex = facing * 8;
    if (mood === 'panic' || mood === 'sweat') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(ex - 9, -18, 5.5, 0, Math.PI * 2); ctx.arc(ex + 9, -18, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex - 10.5, -20, 2, 0, Math.PI * 2); ctx.arc(ex + 8, -20, 1.6, 0, Math.PI * 2); ctx.fill();
      // Little O panic mouth
      ctx.fillStyle = '#E11D48';
      ctx.beginPath(); ctx.ellipse(ex, -5, 6, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      // Glowing cyan sweat drop
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath(); ctx.arc(-28 * facing, -36, 5, 0, Math.PI * 2); ctx.fill();
    } else if (mood === 'chill') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.roundRect(ex - 16, -24, 14, 9, 4); ctx.roundRect(ex + 2, -24, 14, 9, 4); ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(ex - 13, -22, 5, 3); ctx.fillRect(ex + 5, -22, 5, 3);
      ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, -10, 6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(ex - 8, -18, 4.8, 0, Math.PI * 2); ctx.arc(ex + 8, -18, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex - 9.5, -19.5, 1.8, 0, Math.PI * 2); ctx.arc(ex + 6.5, -19.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath(); ctx.arc(ex - 14, -12, 3.5, 0, Math.PI * 2); ctx.arc(ex + 14, -12, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // Optional Tie
    if (tieCol) {
      ctx.fillStyle = tieCol;
      ctx.beginPath(); ctx.moveTo(facing * 4, 8); ctx.lineTo(facing * 4 + 7, 28); ctx.lineTo(facing * 4, 36); ctx.lineTo(facing * 4 - 7, 28); ctx.closePath(); ctx.fill();
    }
    // Optional Hard-hat / Cap
    if (hatCol) {
      ctx.fillStyle = hatCol;
      ctx.beginPath(); ctx.arc(0, -42, 28, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-34, -44, 68, 9, 4); ctx.fill();
    }
    ctx.restore();
  }

  // Cute Lineless Glowing Orb-Agent Bot!
  function drawOrbAgent(x, y, sc, colA, colB, mood = 'happy', label = '') {
    ctx.save();
    ctx.translate(x, y); ctx.scale(sc, sc);
    // Soft luminous halo
    const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 74);
    glow.addColorStop(0, colA + '55'); glow.addColorStop(1, colA + '00');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();

    // Sphere body with Kurzgesagt crescent shading
    const g = ctx.createLinearGradient(-38, -38, 38, 38);
    g.addColorStop(0, colA); g.addColorStop(1, colB);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
    // Glossy visor screen
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.roundRect(-28, -16, 56, 30, 15); ctx.fill();

    if (mood === 'derp') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(-11, -3, 7, 0, Math.PI * 2); ctx.arc(11, 2, 4.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(-11, -1, 5.5, 0, Math.PI * 2); ctx.arc(11, -1, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-13, -3, 2, 0, Math.PI * 2); ctx.arc(9, -3, 2, 0, Math.PI * 2); ctx.fill();
    }
    if (label) {
      ctx.fillStyle = '#FFFFFF';
      fitText(ctx, label, 0, 62, 160, 18, 800, 'center');
    }
    ctx.restore();
  }

  // ==========================================================================
  // FRAME 1: NUÔI SIÊU LÕI AI $1.000 TỶ (Kurzgesagt Dusk + Cute Big Tech Crew!)
  // ==========================================================================
  function drawF1_FeedCore() {
    drawSky('#0C1538', '#232B6B', '#F06A5B', 75, 11);

    // Warm sunset sun disc behind horizon
    const sunG = ctx.createRadialGradient(960, 740, 30, 960, 740, 520);
    sunG.addColorStop(0, 'rgba(255, 224, 130, 0.72)'); sunG.addColorStop(1, 'rgba(240, 106, 91, 0)');
    ctx.fillStyle = sunG; ctx.fillRect(0, 0, W, H);

    drawKurzCloud(280, 250, 1.1, 'rgba(255, 210, 175, 0.35)');
    drawKurzCloud(1580, 210, 1.25, 'rgba(255, 200, 170, 0.28)');

    drawHills(690, 58, 0.0024, 0.5, '#342966', '#1B1945');
    drawHills(795, 34, 0.0032, 2.0, '#171C42', '#0D102B');

    // RIGHT: Monumental Luminous Lineless AI Core Golem!
    const gx = 1360, gy = 560;
    const aura = ctx.createRadialGradient(gx, gy, 50, gx, gy, 420);
    aura.addColorStop(0, 'rgba(56, 217, 255, 0.45)'); aura.addColorStop(1, 'rgba(56, 217, 255, 0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(gx, gy, 420, 0, Math.PI * 2); ctx.fill();

    // Orbiting golden energy ring behind Core
    ctx.save(); ctx.translate(gx, gy - 40); ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(0, 0, 310, 82, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Sculpted lineless Core body with crescent highlight
    const cg = ctx.createLinearGradient(gx - 220, gy - 260, gx + 220, gy + 260);
    cg.addColorStop(0, '#4F46E5'); cg.addColorStop(0.55, '#312E81'); cg.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.roundRect(gx - 215, gy - 245, 430, 480, 96); ctx.fill();
    // Bright cyan rim on left
    ctx.fillStyle = 'rgba(56, 217, 255, 0.28)';
    ctx.beginPath(); ctx.roundRect(gx - 195, gy - 220, 44, 420, 22); ctx.fill();

    // Glossy visor with huge adorable glowing eyes!
    ctx.fillStyle = '#090D24';
    ctx.beginPath(); ctx.roundRect(gx - 165, gy - 170, 330, 145, 48); ctx.fill();
    for (const ex of [gx - 68, gx + 68]) {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(ex, gy - 98, 40, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex - 13, gy - 112, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 13, gy - 84, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Glowing golden intake mouth!
    ctx.fillStyle = '#140B29';
    ctx.beginPath(); ctx.roundRect(gx - 125, gy + 25, 250, 130, 55); ctx.fill();
    const mg = ctx.createRadialGradient(gx, gy + 95, 10, gx, gy + 95, 120);
    mg.addColorStop(0, '#FFD166'); mg.addColorStop(1, 'rgba(255,107,74,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.roundRect(gx - 115, gy + 35, 230, 110, 48); ctx.fill();

    // Sparkling Stream of Golden Energy Orbs & GPU Chips flying from Big Tech Crew into AI Core!
    const stream = [[560, 690, 24], [690, 620, 28], [820, 575, 26], [960, 580, 30], [1095, 625, 28], [1220, 665, 22]];
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)'; ctx.lineWidth = 28; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(460, 740); ctx.bezierCurveTo(750, 510, 990, 550, 1270, 670); ctx.stroke();
    for (const [ox, oy, or] of stream) {
      ctx.fillStyle = '#FFD166';
      ctx.beginPath(); ctx.arc(ox, oy, or, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath(); ctx.arc(ox - or * 0.3, oy - or * 0.3, or * 0.32, 0, Math.PI * 2); ctx.fill();
    }

    // LEFT FOREGROUND: 4 Adorable Sweating Big Tech Pill-Pals hustling!
    drawPillPal(220, 785, 1.35, { bodyTop: '#38BDF8', bodyBot: '#0284C7', mood: 'sweat', tieCol: '#FFD166', lean: 0.14 });
    drawPillPal(375, 795, 1.42, { bodyTop: '#34D399', bodyBot: '#059669', mood: 'panic', tieCol: '#F43F5E', lean: 0.18 });
    drawPillPal(535, 805, 1.32, { bodyTop: '#FB923C', bodyBot: '#EA580C', mood: 'sweat', hatCol: '#FFD166', lean: 0.16 });
    drawPillPal(690, 820, 1.25, { bodyTop: '#A78BFA', bodyBot: '#6D28D9', mood: 'panic', tieCol: '#38BDF8', lean: 0.20 });

    drawFloatTitle('CÚ ĐẶT CƯỢC $1.000 TỶ', 960, 128, 1400, 78, '#FFFFFF', 'center', 900);
    drawFloatTitle('Khi Big Tech dốc cạn ví để nuôi "đứa trẻ AI" tham ăn nhất lịch sử', 960, 198, 1300, 30, '#FFE08A', 'center', 600);
  }

  // ==========================================================================
  // FRAME 2: ĐÁNH THỨC THÁP ĐIỆN HẠT NHÂN (Lush Kurzgesagt Sunset + Humor!)
  // ==========================================================================
  function drawF2_NuclearWakeup() {
    drawSky('#0E2148', '#2E437A', '#F99D6B', 55, 22);

    // Radiant golden sun right behind valley
    ctx.fillStyle = '#FFE599';
    ctx.beginPath(); ctx.arc(920, 720, 185, 0, Math.PI * 2); ctx.fill();

    drawKurzCloud(240, 240, 1.0, 'rgba(255, 232, 200, 0.55)');
    drawKurzCloud(1420, 210, 1.15, 'rgba(255, 220, 190, 0.45)');

    drawHills(690, 52, 0.0025, 0.9, '#3D487A', '#222854');
    drawHills(775, 36, 0.0033, 2.5, '#1B5E63', '#0D3845');

    // Cute Kurzgesagt trees lining the valley
    for (const [tx, ty, sc] of [[680, 795, 0.8], [750, 810, 0.95], [1080, 805, 0.9], [1160, 795, 0.78]]) {
      drawKurzTree(tx, ty, sc, '#34D399', '#059669');
    }

    // LEFT: Sculpted Lineless Nuclear Cooling Towers + Startled Cute Eyes!
    function drawKurzTower(tx, by, tw, th, withFace = false) {
      // Fluffy geometric Kurzgesagt steam clouds rising!
      drawKurzCloud(tx + 35, by - th - 55, 0.95, '#FFF1DF', 'rgba(249,157,107,0.35)');
      drawKurzCloud(tx + 120, by - th - 125, 0.78, 'rgba(255,241,223,0.75)');

      const tg = ctx.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0);
      tg.addColorStop(0, '#FFFFFF'); tg.addColorStop(0.58, '#DCE6F2'); tg.addColorStop(1, '#8FA6C7');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2, by);
      ctx.quadraticCurveTo(tx - tw * 0.25, by - th * 0.55, tx - tw * 0.34, by - th);
      ctx.lineTo(tx + tw * 0.34, by - th);
      ctx.quadraticCurveTo(tx + tw * 0.25, by - th * 0.55, tx + tw / 2, by);
      ctx.closePath(); ctx.fill();
      // Coral warning band
      ctx.fillStyle = '#FF6B4A';
      ctx.fillRect(tx - tw * 0.31, by - th + 24, tw * 0.62, 18);

      if (withFace) {
        // Adorable wide-awake startled eyes (lineless!)
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(tx - 34, by - 195, 24, 0, Math.PI * 2); ctx.arc(tx + 34, by - 195, 19, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath(); ctx.arc(tx - 26, by - 195, 8, 0, Math.PI * 2); ctx.arc(tx + 40, by - 195, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath(); ctx.ellipse(tx + 2, by - 135, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
        // Cute cyan sweat droplet
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.arc(tx - 92, by - 235, 11, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawKurzTower(235, 825, 210, 320, false);
    drawKurzTower(465, 845, 255, 380, true);

    // Glowing Golden Power Conduit arching across the valley with pulsing energy orbs!
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)'; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(570, 710); ctx.bezierCurveTo(780, 560, 1020, 760, 1270, 620); ctx.stroke();
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(570, 710); ctx.bezierCurveTo(780, 560, 1020, 760, 1270, 620); ctx.stroke();
    for (const [px, py] of [[730, 642], [910, 660], [1095, 672]]) {
      ctx.fillStyle = '#FFFBEB'; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
    }

    // RIGHT: Sleek Sunlit Sapphire AI Data Center wearing a Cool Glowing Visor!
    const dx = 1270, dy = 400, dw = 460, dh = 445;
    const dg = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
    dg.addColorStop(0, '#0EA5E9'); dg.addColorStop(0.55, '#0369A1'); dg.addColorStop(1, '#0C4A6E');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 46); ctx.fill();
    // Glowing cyan roof bar
    ctx.fillStyle = '#7DD3FC'; ctx.beginPath(); ctx.roundRect(dx + 32, dy + 22, dw - 64, 14, 7); ctx.fill();
    // Cool dark visor + glowing cyan smile!
    ctx.fillStyle = '#082F49';
    ctx.beginPath(); ctx.roundRect(dx + 58, dy + 82, dw - 116, 110, 34); ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath(); ctx.roundRect(dx + 100, dy + 114, 95, 24, 12); ctx.roundRect(dx + 265, dy + 114, 95, 24, 12); ctx.fill();
    ctx.strokeStyle = '#6EE7B7'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(dx + dw / 2, dy + 215, 36, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // Illuminated server rack strips
    for (let wy = dy + 285; wy <= dy + 390; wy += 34) {
      ctx.fillStyle = wy % 68 === 0 ? '#FFD166' : '#7DD3FC';
      ctx.beginPath(); ctx.roundRect(dx + 66, wy, dw - 132, 14, 7); ctx.fill();
    }

    // Shimmering lake foreground
    const lake = ctx.createLinearGradient(0, 835, 0, H);
    lake.addColorStop(0, '#0F2547'); lake.addColorStop(1, '#081229');
    ctx.fillStyle = lake; ctx.fillRect(0, 835, W, 245);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,209,102,0.22)' : 'rgba(56,217,255,0.20)';
      ctx.beginPath(); ctx.roundRect(180 + i * 118, 868 + (i % 4) * 32, 82, 7, 4); ctx.fill();
    }

    drawFloatTitle('ĐÁNH THỨC ĐIỆN HẠT NHÂN NUÔI AI 24/7', 960, 118, 1520, 68, '#FFFFFF', 'center', 900);
    drawFloatTitle('Gần $200 tỷ USD đổ vào lưới điện — đến nhà máy hạt nhân ngủ đông cũng bị gọi dậy!', 960, 184, 1420, 28, '#FFE599', 'center', 600);
  }

  // ==========================================================================
  // FRAME 3: SÓNG THẦN $1.000 TỶ VS. CON THUYỀN NHỎ & 2 CHÚ PHỐ WALL!
  // ==========================================================================
  function drawF3_TsunamiBoat() {
    drawSky('#09112B', '#1C2657', '#4C2A6A', 65, 33);

    // Giant Stylized Kurzgesagt Curling Coral-Gold Tsunami Wave!
    const wg = ctx.createLinearGradient(0, 190, 1280, 960);
    wg.addColorStop(0, '#FFD166'); wg.addColorStop(0.45, '#FF6B4A'); wg.addColorStop(1, '#B91C4A');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, 250);
    ctx.bezierCurveTo(440, 140, 950, 160, 1190, 400);
    ctx.bezierCurveTo(1000, 355, 860, 490, 995, 675);
    ctx.bezierCurveTo(1180, 860, 1520, 845, W, 765);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();

    // Inner deep wave shadow arc (Kurzgesagt crescent depth!)
    ctx.fillStyle = 'rgba(130, 18, 62, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, 560);
    ctx.bezierCurveTo(420, 480, 760, 560, 940, 780);
    ctx.lineTo(W, 840); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();

    // Cute geometric circular foam bubbles at the curling crest!
    for (const [fx, fy, fr] of [[1175, 395, 34], [1238, 435, 24], [1120, 358, 22], [1278, 485, 16], [1065, 335, 15]]) {
      ctx.fillStyle = '#FFF7ED';
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
    }

    drawFloatTitle('CHI PHÍ ĐẦU TƯ AI', 460, 455, 620, 34, '#FFF7ED', 'center', 800);
    drawFloatTitle('$1.000 TỶ', 460, 548, 700, 122, '#FFFFFF', 'center', 900);

    // RIGHT: Tiny Bright-Mint Paper Boat with 2 Panicked Little Pill-Pals!
    const bx = 1525, by = 795;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.08);
    // Boat characters inside!
    drawPillPal(-34, -46, 0.72, { bodyTop: '#38BDF8', bodyBot: '#0284C7', mood: 'panic', tieCol: '#EF4444', facing: -1 });
    drawPillPal(26, -42, 0.68, { bodyTop: '#A78BFA', bodyBot: '#6D28D9', mood: 'sweat', tieCol: '#FFD166', facing: -1 });
    // Tiny cute umbrella!
    ctx.fillStyle = '#FACC15';
    ctx.beginPath(); ctx.arc(-44, -108, 36, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#FFF7ED'; ctx.fillRect(-46, -108, 4, 42);
    // Mint boat hull
    ctx.fillStyle = '#10B981';
    ctx.beginPath(); ctx.moveTo(-115, -10); ctx.lineTo(115, -10); ctx.lineTo(76, 44); ctx.lineTo(-76, 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#34D399';
    ctx.beginPath(); ctx.moveTo(-115, -10); ctx.lineTo(0, -10); ctx.lineTo(-15, 44); ctx.lineTo(-76, 44); ctx.closePath(); ctx.fill();
    ctx.restore();

    drawFloatTitle('DOANH THU AI HIỆN TẠI', bx, 585, 480, 32, '#6EE7B7', 'center', 800);
    drawFloatTitle('(Và chip GPU chỉ 3–5 năm là lỗi thời!)', bx, 632, 520, 22, '#CBD5E1', 'center', 600);

    // Deep foreground ocean swell
    ctx.fillStyle = '#081028';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 895);
    ctx.quadraticCurveTo(480, 815, 960, 895); ctx.quadraticCurveTo(1440, 965, W, 865);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();

    drawFloatTitle('KHOẢNG CÁCH NGHÌN TỶ ĐÔ — BONG BÓNG CÓ NỔ?', 960, 108, 1520, 62, '#FFFFFF', 'center', 900);
  }

  // ==========================================================================
  // FRAME 4: 1 NGƯỜI + ĐÀN ĐỆ TỬ AI AGENT (Joyful Bright Kurzgesagt Future!)
  // ==========================================================================
  function drawF4_AgentsFuture() {
    drawSky('#0B525B', '#14919B', '#9BF6D5', 24, 44);

    // Warm radiant morning sun behind hills
    const sunG = ctx.createRadialGradient(960, 560, 40, 960, 560, 480);
    sunG.addColorStop(0, 'rgba(255, 248, 200, 0.72)'); sunG.addColorStop(1, 'rgba(155, 246, 213, 0)');
    ctx.fillStyle = sunG; ctx.fillRect(0, 0, W, H);

    drawKurzCloud(290, 245, 1.05, 'rgba(255,255,255,0.68)');
    drawKurzCloud(1600, 235, 1.15, 'rgba(255,255,255,0.58)');

    drawHills(755, 48, 0.0026, 0.4, '#137A7F', '#0B4F59');
    drawHills(845, 32, 0.0034, 1.9, '#0F6A64', '#083D40');

    // Cute trees on horizon
    for (const [tx, ty, sc] of [[180, 835, 1.0], [295, 865, 0.85], [1630, 855, 0.95], [1750, 830, 1.1]]) {
      drawKurzTree(tx, ty, sc, '#6EE7B7', '#10B981');
    }

    // Glowing floating glass terrace
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(960, 840, 310, 44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.ellipse(960, 835, 250, 28, 0, 0, Math.PI * 2); ctx.fill();

    // Dashed glowing orbital ring around the chill human boss!
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.setLineDash([14, 14]);
    ctx.beginPath(); ctx.ellipse(960, 560, 560, 225, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // CENTER: Chill Smiling Human Pill-Pal in sunglasses!
    drawPillPal(960, 725, 2.0, { bodyTop: '#FFD166', bodyBot: '#F59E0B', mood: 'chill', facing: 1 });

    // 4 Adorable Glowing Lineless AI Agent Orbs orbiting!
    drawOrbAgent(430, 565, 1.35, '#38BDF8', '#0284C7', 'happy', 'LẬP TRÌNH 24/7');
    drawOrbAgent(690, 365, 1.25, '#A78BFA', '#6D28D9', 'happy', 'PHÂN TÍCH');
    drawOrbAgent(1230, 365, 1.25, '#34D399', '#059669', 'happy', 'VẬN HÀNH');
    drawOrbAgent(1495, 565, 1.35, '#FB7185', '#E11D48', 'derp', 'ẢO GIÁC?!');

    // Hilarious tiny glowing SQUARE EARTH conjured by the derpy agent!
    ctx.save();
    ctx.translate(1645, 455); ctx.rotate(0.16);
    ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.roundRect(-28, -28, 56, 56, 8); ctx.fill();
    ctx.fillStyle = '#34D399'; ctx.fillRect(-18, -16, 22, 16); ctx.fillRect(2, 4, 16, 14);
    ctx.restore();
    drawFloatTitle('Trái Đất hình vuông!', 1650, 520, 220, 18, '#FFE4E6', 'center', 800);

    drawFloatTitle('KỶ NGUYÊN AI AGENT: 1 NGƯỜI DẪN CẢ ĐỘI QUÂN SỐ', 960, 118, 1560, 62, '#FFFFFF', 'center', 900);
    drawFloatTitle('Từ chatbot trả lời câu hỏi → đồng nghiệp số tự làm việc (dù đôi khi hơi ngáo!)', 960, 184, 1400, 28, '#FEF08A', 'center', 600);
  }

  window.renderKurz = function (id) {
    ctx.clearRect(0, 0, W, H);
    if (id === 'f1') drawF1_FeedCore();
    else if (id === 'f2') drawF2_NuclearWakeup();
    else if (id === 'f3') drawF3_TsunamiBoat();
    else if (id === 'f4') drawF4_AgentsFuture();
  };

  window.renderKurz('f1');
})();

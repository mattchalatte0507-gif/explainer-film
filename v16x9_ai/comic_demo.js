// ============================================================================
// FUN CHARACTER-DRIVEN COMIC STORYTIME EXPLAINER (1920x1080)
// Style: Oversimplified x Kurzgesagt Comedy x Pop-Art Animation
// ============================================================================
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const W = 1920, H = 1080;

  const FONT = '"Inter", "Noto Sans", "DejaVu Sans", sans-serif';
  const INK = '#1B1918';

  function fitText(ctx, text, x, y, maxW, baseSize, weight = 900, align = 'center') {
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

  function drawBurstBG(bgCol, rayCol, cx, cy, rays = 20) {
    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    for (let i = 0; i < rays; i++) {
      if (i % 2 !== 0) continue;
      const a1 = (i / rays) * Math.PI * 2;
      const a2 = ((i + 1) / rays) * Math.PI * 2;
      ctx.fillStyle = rayCol;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a1) * 2200, cy + Math.sin(a1) * 2200);
      ctx.lineTo(cx + Math.cos(a2) * 2200, cy + Math.sin(a2) * 2200);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Expressive Comic Speech Bubble with pointer tail!
  function drawSpeechBubble(x, y, w, h, tailX, tailY, lines, bg = '#FFFFFF', textCol = INK) {
    ctx.save();
    // Comic offset drop shadow
    ctx.fillStyle = 'rgba(27,25,24,0.18)';
    ctx.beginPath(); ctx.roundRect(x - w / 2 + 10, y - h / 2 + 10, w, h, 36); ctx.fill();

    // Main bubble + tail
    ctx.fillStyle = bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 36);
    ctx.fill(); ctx.stroke();

    // Tail triangle
    const baseDx = tailX > x ? Math.min(w * 0.25, 60) : Math.max(-w * 0.25, -60);
    const baseY = tailY > y ? y + h / 2 - 4 : y - h / 2 + 4;
    ctx.beginPath();
    ctx.moveTo(x + baseDx - 22, baseY);
    ctx.lineTo(tailX, tailY);
    ctx.lineTo(x + baseDx + 22, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + baseDx - 22, baseY);
    ctx.lineTo(tailX, tailY);
    ctx.lineTo(x + baseDx + 22, baseY);
    ctx.stroke();

    // Text lines
    ctx.fillStyle = textCol;
    const step = h / (lines.length + 1);
    lines.forEach((ln, idx) => {
      fitText(ctx, ln, x, y - h / 2 + step * (idx + 1), w - 44, lines.length > 1 ? 30 : 34, 900, 'center');
    });
    ctx.restore();
  }

  // Cute comic sweat drop!
  function drawSweat(x, y, sc = 1) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(18, 4, 0, 22);
    ctx.quadraticCurveTo(-18, 4, 0, -24);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Expressive Cartoon Character Builder (Oversimplified / Storytime style)
  function drawCartoonPerson(x, y, sc, opts = {}) {
    const {
      suitCol = '#2563EB', tieCol = '#EF4444', skinCol = '#FFE0B5',
      mood = 'sweat', label = '', facing = 1, armRaise = 0
    } = opts;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.ellipse(0, 128, 65, 16, 0, 0, Math.PI * 2); ctx.fill();

    // Legs
    ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-20, 68); ctx.lineTo(-26, 122); ctx.moveTo(20, 68); ctx.lineTo(26, 122); ctx.stroke();

    // Bean-shaped torso
    ctx.fillStyle = suitCol;
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(-48, -28, 96, 102, 34); ctx.fill(); ctx.stroke();

    // Cute tie or shirt collar
    if (tieCol) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.moveTo(-16, -28); ctx.lineTo(16, -28); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = tieCol;
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(10, 32); ctx.lineTo(0, 48); ctx.lineTo(-10, 32); ctx.closePath(); ctx.fill();
      ctx.stroke();
    }

    // Arms
    ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-46, 0); ctx.lineTo(-82, 26 - armRaise * 55);
    ctx.moveTo(46, 0); ctx.lineTo(82 * facing, 20 - armRaise * 65);
    ctx.stroke();

    // Big expressive head!
    ctx.fillStyle = skinCol;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, -78, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Eyes & Mouth by mood
    const ex = facing * 12;
    if (mood === 'panic' || mood === 'sweat') {
      // Big panicked comic eyes (one huge, one smaller!)
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex - 16, -84, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex + 18, -86, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(ex - 14, -84, 4.5, 0, Math.PI * 2); ctx.arc(ex + 19, -86, 4, 0, Math.PI * 2); ctx.fill();
      // Wavy panicked mouth
      ctx.fillStyle = '#991B1B';
      ctx.beginPath(); ctx.ellipse(ex + 2, -52, 16, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawSweat(-54, -95, 0.9);
      drawSweat(58, -108, 0.7);
    } else if (mood === 'chill') {
      // Cool sunglasses / smug smile
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.roundRect(ex - 30, -96, 28, 18, 6); ctx.roundRect(ex + 4, -96, 28, 18, 6); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(ex + 2, -62, 14, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    } else if (mood === 'shock') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex - 15, -84, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex + 18, -84, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(ex - 15, -84, 3.5, 0, Math.PI * 2); ctx.arc(ex + 18, -84, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(ex - 18, -56, 36, 18, 8); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke();
    }

    // Chest badge label if provided
    if (label) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-52, 18, 104, 32, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      fitText(ctx, label, 0, 34, 92, 16, 900, 'center');
    }
    ctx.restore();
  }

  // Cute Little AI Agent Bot!
  function drawMiniBot(x, y, sc, col, mood = 'happy', prop = '') {
    ctx.save();
    ctx.translate(x, y); ctx.scale(sc, sc);
    // Antenna
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, -76); ctx.stroke();
    ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(0, -82, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Round chubby TV-head body
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(-54, -48, 108, 92, 28); ctx.fill(); ctx.stroke();
    // Screen face
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.roundRect(-40, -34, 80, 56, 16); ctx.fill();

    // Glowing cute eyes
    ctx.fillStyle = mood === 'derp' ? '#F43F5E' : '#34D399';
    if (mood === 'derp') {
      // Goofy crossed / spiral eyes!
      ctx.beginPath(); ctx.arc(-16, -12, 11, 0, Math.PI * 2); ctx.arc(16, -2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-14, 10); ctx.quadraticCurveTo(0, 2, 16, 12); ctx.stroke();
    } else if (mood === 'speed') {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-26, -16, 18, 8); ctx.fillRect(8, -16, 18, 8);
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-10, 4, 20, 6);
    } else {
      ctx.beginPath(); ctx.arc(-16, -8, 8, 0, Math.PI * 2); ctx.arc(16, -8, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 2, 10, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    }

    // Cute red tie on robot!
    ctx.fillStyle = '#EF4444'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(12, 70); ctx.lineTo(0, 82); ctx.lineTo(-12, 70); ctx.closePath(); ctx.fill(); ctx.stroke();

    if (prop) {
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-64, 92, 128, 34, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      fitText(ctx, prop, 0, 109, 114, 17, 900, 'center');
    }
    ctx.restore();
  }

  // Comic Action Sticker Badge (e.g. "BÙM!", "$1.000 TỶ!")
  function drawComicStamp(x, y, text, bg = '#EF4444', fg = '#FFFFFF', rot = -0.1) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.roundRect(-142, -38, 296, 86, 16); ctx.fill();
    ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(-150, -46, 296, 86, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg;
    fitText(ctx, text, -2, -3, 268, 36, 900, 'center');
    ctx.restore();
  }

  // ==========================================================================
  // PANEL 1: NUÔI "BÉ AI KHỔNG LỒ" — BIG TECH XÚC $1.000 TỶ ĐỔ VÀO MỒM!
  // ==========================================================================
  function drawComic1_FeedMonster() {
    drawBurstBG('#FFF3C4', '#FFE58F', 1240, 560, 22);

    // Bright green cartoon ground
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.rect(-10, 825, W + 20, 270); ctx.fill(); ctx.stroke();

    // GIANT CHUBBY HUNGRY AI MONSTER-BOT on the Right!
    const mx = 1320, my = 540;
    ctx.save();
    // Monster shadow
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(mx, 845, 290, 38, 0, 0, Math.PI * 2); ctx.fill();

    // Giant round robot body
    ctx.fillStyle = '#6366F1'; ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(mx - 250, my - 250, 500, 530, 110); ctx.fill(); ctx.stroke();
    // Belly screen
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath(); ctx.roundRect(mx - 190, my - 195, 380, 175, 42); ctx.fill(); ctx.stroke();
    // Huge shiny puppy-dog AI eyes!
    for (const ex of [mx - 80, mx + 80]) {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(ex, my - 108, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex - 14, my - 122, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 14, my - 92, 8, 0, Math.PI * 2); ctx.fill();
    }
    // GIANT WIDE-OPEN HUNGRY MOUTH!
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath(); ctx.roundRect(mx - 155, my + 20, 310, 175, 65); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath(); ctx.ellipse(mx, my + 165, 110, 34, 0, Math.PI, 0); ctx.fill();

    // Antenna glowing yellow
    ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(mx, my - 250); ctx.lineTo(mx, my - 325); ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath(); ctx.arc(mx, my - 340, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Flying Cash Stacks & Golden Coins soaring straight into Monster's mouth!
    const cash = [[680, 560, -0.3], [790, 490, -0.15], [910, 485, 0.1], [1030, 540, 0.28], [1145, 610, 0.12]];
    for (const [cx, cy, rot] of cash) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.fillStyle = '#22C55E'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect(-52, -26, 104, 52, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A'; ctx.fillRect(-16, -26, 32, 52); ctx.strokeRect(-16, -26, 32, 52);
      ctx.fillStyle = INK; fitText(ctx, '$', 0, 2, 28, 28, 900, 'center');
      ctx.restore();
    }

    // 3 Panicked Big Tech Execs shoveling money!
    drawCartoonPerson(250, 725, 1.15, { suitCol: '#2563EB', tieCol: '#FACC15', mood: 'sweat', label: 'META', armRaise: 0.7 });
    drawCartoonPerson(445, 735, 1.18, { suitCol: '#0F172A', tieCol: '#38BDF8', mood: 'panic', label: 'MSFT', armRaise: 0.9 });
    drawCartoonPerson(640, 745, 1.12, { suitCol: '#EA580C', tieCol: '#FFFFFF', mood: 'sweat', label: 'AMZN', armRaise: 0.6 });

    // Speech Bubbles!
    drawSpeechBubble(1540, 185, 480, 145, 1380, 280, ['"NỮA ĐI!! ĐÓI GPU QUÁ!!"', '— BÉ AI 2026 —'], '#FFFFFF', '#E11D48');
    drawSpeechBubble(430, 315, 520, 140, 460, 560, ['"Xúc nhanh lên tụi bây ơi,', 'hụt 1 nhịp là thua!"'], '#FEF9C3', INK);

    drawComicStamp(920, 130, 'CÚ ĐỐT $1.000 TỶ!', '#EF4444', '#FFFFFF', -0.05);

    ctx.fillStyle = INK;
    fitText(ctx, 'CẢNH 1 · NHÂN HÓA BIG TECH XÚC TIỀN NUÔI "BÉ AI"', 70, 965, 1300, 32, 900, 'left');
    ctx.fillStyle = '#FFFFFF';
    fitText(ctx, 'VUI · CUỐN · TẤU HÀI', W - 70, 965, 480, 30, 900, 'right');
  }

  // ==========================================================================
  // PANEL 2: BÉ AI CẮM PHÍCH ĐIỆN THẲNG VÀO THÁP HẠT NHÂN HOẢNG HỐT!
  // ==========================================================================
  function drawComic2_NuclearPlug() {
    drawBurstBG('#E0F2FE', '#BAE6FD', 600, 520, 18);

    // Meadow floor
    ctx.fillStyle = '#4ADE80'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.fillRect(-10, 825, W + 20, 270); ctx.strokeRect(-10, 825, W + 20, 270);

    // LEFT: Anthropomorphic Nuclear Cooling Tower with PANICKED CARTOON FACE!
    const tx = 480, by = 835, tw = 340, th = 450;
    // Cartoon puff clouds shooting out the top in shock!
    for (const [ox, oy, r] of [[-55, -th - 65, 68], [35, -th - 110, 82], [135, -th - 75, 64]]) {
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(tx + ox, by + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Tower body
    ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = INK; ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(tx - tw / 2, by);
    ctx.quadraticCurveTo(tx - tw * 0.25, by - th * 0.55, tx - tw * 0.34, by - th);
    ctx.lineTo(tx + tw * 0.34, by - th);
    ctx.quadraticCurveTo(tx + tw * 0.25, by - th * 0.55, tx + tw / 2, by);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Yellow radiation stripe
    ctx.fillStyle = '#FACC15'; ctx.fillRect(tx - 102, by - th + 35, 204, 34); ctx.strokeRect(tx - 102, by - th + 35, 204, 34);

    // PANICKED EYES & SCREAMING MOUTH ON THE NUCLEAR TOWER!!
    ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(tx - 46, by - 255, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx + 46, by - 255, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(tx - 38, by - 255, 9, 0, Math.PI * 2); ctx.arc(tx + 50, by - 255, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath(); ctx.ellipse(tx, by - 165, 42, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawSweat(tx - 145, by - 295, 1.4);
    drawSweat(tx + 145, by - 320, 1.1);

    // Giant Electrical Outlet on side of Nuclear Tower + Thick Crackling Cable!
    ctx.fillStyle = '#334155'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(tx + 108, by - 135, 76, 86, 14); ctx.fill(); ctx.stroke();

    // Thick comic power cord + electric sparks running to giant AI Server Rack on right!
    ctx.strokeStyle = INK; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx + 184, by - 92); ctx.bezierCurveTo(840, 700, 960, 880, 1260, 680); ctx.stroke();
    ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(tx + 184, by - 92); ctx.bezierCurveTo(840, 700, 960, 880, 1260, 680); ctx.stroke();

    // Comic lightning bolts crackling!
    for (const [lx, ly] of [[780, 690], [960, 740], [1120, 710]]) {
      ctx.fillStyle = '#FACC15'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 44); ctx.lineTo(lx - 18, ly); ctx.lineTo(lx + 4, ly);
      ctx.lineTo(lx - 10, ly + 44); ctx.lineTo(lx + 24, ly - 8); ctx.lineTo(lx + 2, ly - 8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // RIGHT: Smug Overclocked AI Data Center sipping electricity with a straw/plug!
    ctx.fillStyle = '#0EA5E9'; ctx.strokeStyle = INK; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.roundRect(1240, 355, 420, 480, 40); ctx.fill(); ctx.stroke();
    // Cool sunglasses on Data Center!
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.roundRect(1310, 440, 125, 62, 16); ctx.roundRect(1465, 440, 125, 62, 16); ctx.fill();
    ctx.fillRect(1430, 460, 40, 14);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(1328, 456, 35, 14); ctx.fillRect(1483, 456, 35, 14);
    // Happy slurping smile
    ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(1450, 560, 48, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    // Blinking server bars
    for (let wy = 650; wy <= 775; wy += 42) {
      ctx.fillStyle = '#FEF08A'; ctx.fillRect(1300, wy, 300, 18); ctx.strokeRect(1300, wy, 300, 18);
    }

    drawSpeechBubble(385, 165, 560, 145, 470, 350, ['"Ê TỪ TỪ THÔI MÁ ƠI!!"', '"Tui mới ngủ dậy mà hút 835MW?!"'], '#FFFFFF', '#DC2626');
    drawSpeechBubble(1450, 180, 500, 130, 1450, 340, ['"Hút tí điện hạt nhân', 'cho tỉnh táo chạy 24/7 nha!"'], '#FEF9C3', INK);

    ctx.fillStyle = INK;
    fitText(ctx, 'CẢNH 2 · THÁP ĐIỆN HẠT NHÂN BỊ DATA CENTER HÚT ĐIỆN 24/7', 70, 965, 1380, 32, 900, 'left');
    ctx.fillStyle = '#FFFFFF';
    fitText(ctx, 'BIỂU CẢM · BONG BÓNG THOẠI', W - 70, 965, 480, 28, 900, 'right');
  }

  // ==========================================================================
  // PANEL 3: QUẢ BÓNG BAY $1.000 TỶ SẮP NỔ VS. CON HEO ĐẤT DOANH THU BÉ XÍU!
  // ==========================================================================
  function drawComic3_BubblePiggy() {
    drawBurstBG('#FFE4E6', '#FECDD3', 640, 440, 20);

    // Floor
    ctx.fillStyle = '#FDE047'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.fillRect(-10, 825, W + 20, 270); ctx.strokeRect(-10, 825, W + 20, 270);

    // GIANT OVERINFLATED TREMBLING RED BALLOON ($1.000 TỶ)!
    const bx = 610, by = 435, br = 315;
    ctx.fillStyle = '#EF4444'; ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Glossy cartoon highlight
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(bx - 125, by - 125, 78, 42, -0.6, 0, Math.PI * 2); ctx.fill();
    // Balloon knot + string
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.moveTo(bx, by + br); ctx.lineTo(bx - 28, by + br + 34); ctx.lineTo(bx + 28, by + br + 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Jagged white stress cracks!
    ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(bx + 170, by - 220); ctx.lineTo(bx + 115, by - 120); ctx.lineTo(bx + 165, by - 65); ctx.lineTo(bx + 90, by + 20); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    fitText(ctx, 'ĐẦU TƯ AI', bx, by - 65, 480, 48, 900, 'center');
    ctx.fillStyle = '#FEF08A';
    fitText(ctx, '$1.000 TỶ', bx, by + 35, 520, 108, 900, 'center');

    // Sweating Wall Street Investor holding his chest in panic!
    drawCartoonPerson(1155, 705, 1.38, { suitCol: '#1E293B', tieCol: '#EF4444', mood: 'shock', label: 'WALL ST', facing: 1, armRaise: 0.85 });

    // TINY CUTE PINK PIGGY BANK labeled "DOANH THU" with 2 sad little coins!
    const px = 1580, py = 780;
    ctx.fillStyle = '#F472B6'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(px, py, 78, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Snout & ear
    ctx.beginPath(); ctx.ellipse(px + 72, py - 4, 22, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(px + 28, py - 18, 6, 0, Math.PI * 2); ctx.fill();
    // Little coin slot + 1 tiny coin dropping
    ctx.fillRect(px - 22, py - 52, 44, 8);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath(); ctx.arc(px, py - 95, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; fitText(ctx, '$', px, py - 94, 30, 22, 900, 'center');

    // Comic arrow pointing down at tiny piggy bank
    ctx.fillStyle = '#1E293B';
    fitText(ctx, 'DOANH THU HIỆN TẠI', px, 610, 420, 32, 900, 'center');
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(px, 638); ctx.lineTo(px, 675); ctx.stroke();

    drawSpeechBubble(1360, 225, 620, 155, 1185, 480, ['"Bỏ 1.000 tỷ mà heo đất kêu', 'đúng 2 tiếng leng keng vậy trời?!"'], '#FFFFFF', INK);
    drawComicStamp(185, 165, 'SẮP NỔ?!', '#FACC15', INK, -0.14);

    ctx.fillStyle = INK;
    fitText(ctx, 'CẢNH 3 · BÓNG BAY $1.000 TỶ VS. CON HEO ĐẤT DOANH THU', 70, 965, 1380, 32, 900, 'left');
    ctx.fillStyle = '#DC2626';
    fitText(ctx, 'TƯƠNG PHẢN HÀI HƯỚC', W - 70, 965, 460, 28, 900, 'right');
  }

  // ==========================================================================
  // PANEL 4: 1 SẾP UỐNG TRÀ ĐÁ + 4 ĐỆ TỬ AI AGENT CHẠY LOẠN XẠ!
  // ==========================================================================
  function drawComic4_AgentsChaos() {
    drawBurstBG('#ECFDF5', '#D1FAE5', 960, 560, 20);

    // Warm studio wooden floor
    ctx.fillStyle = '#F59E0B'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.fillRect(-10, 825, W + 20, 270); ctx.strokeRect(-10, 825, W + 20, 270);

    // CENTER: Chill Human sipping iced tea in sunglasses!
    drawCartoonPerson(960, 695, 1.38, { suitCol: '#10B981', tieCol: '', mood: 'chill', label: 'BẠN (SẾP)', armRaise: 0.25 });

    // 4 Expressive Mini AI Agents orbiting & doing chaotic work!
    drawMiniBot(320, 520, 1.25, '#38BDF8', 'speed', 'CODE 24/7');
    drawMiniBot(620, 390, 1.15, '#A78BFA', 'happy', 'LÀM SLIDE');
    drawMiniBot(1300, 390, 1.15, '#F472B6', 'happy', 'PHÂN TÍCH');
    drawMiniBot(1600, 540, 1.28, '#FB923C', 'derp', 'ẢO GIÁC!!');

    // Comic smoke puff from the speed-coding bot
    for (const [sx, sy, sr] of [[240, 410, 28], [205, 360, 38], [260, 330, 24]]) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    drawSpeechBubble(960, 145, 760, 130, 960, 460, ['"Tuyển 4 đệ tử AI miễn phí: 3 đứa làm cực đỉnh,', 'còn 1 đứa thỉnh thoảng... tự chế số liệu!"'], '#FFFFFF', INK);
    drawSpeechBubble(1600, 270, 380, 115, 1600, 420, ['"Trái Đất hình vuông nha sếp!"'], '#FEE2E2', '#DC2626');

    ctx.fillStyle = INK;
    fitText(ctx, 'CẢNH 4 · KỶ NGUYÊN AI AGENT — 1 NGƯỜI DẪN CẢ ĐỘI QUÂN SỐ', 70, 965, 1380, 32, 900, 'left');
    ctx.fillStyle = '#FFFFFF';
    fitText(ctx, 'GẦN GŨI · ĐỜI THƯỜNG', W - 70, 965, 460, 28, 900, 'right');
  }

  window.renderPanel = function (id) {
    ctx.clearRect(0, 0, W, H);
    if (id === 'p1') drawComic1_FeedMonster();
    else if (id === 'p2') drawComic2_NuclearPlug();
    else if (id === 'p3') drawComic3_BubblePiggy();
    else if (id === 'p4') drawComic4_AgentsChaos();
  };

  window.renderPanel('p1');
})();

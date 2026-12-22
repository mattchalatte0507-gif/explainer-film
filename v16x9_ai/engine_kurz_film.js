// ============================================================================
// BONG BÓNG AI $1.000 TỶ — KURZGESAGT DYNAMIC MOTION CINEMA ENGINE (v2)
// Pure Canvas2D · 1920x1080 @ 30fps · 100% deterministic window.seek(t)
// Features: Dynamic Camera Rig (zoom/pan/shake), Staged Beat Choreography,
//           Squash-and-Stretch Character Acting, Particle Bursts, Iris Wipes
// ============================================================================
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const W = 1920, H = 1080;
  const FONT = '"Inter", "Noto Sans", "DejaVu Sans", sans-serif';

  let TIMELINE = null;

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t), 3); }
  function easeInOutCubic(t) {
    const x = clamp(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1, x = clamp(t);
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }
  function easeOutElastic(t) {
    const x = clamp(t);
    if (x === 0 || x === 1) return x;
    return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI) / 3) + 1;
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

  function drawGlowText(text, x, y, maxW, size, col = '#FFFFFF', align = 'center', weight = 900) {
    ctx.save();
    ctx.shadowColor = 'rgba(8, 12, 32, 0.58)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = col;
    fitText(ctx, text, x, y, maxW, size, weight, align);
    ctx.restore();
  }

  // Dynamic Camera Rig Helper
  function beginCamera(cx = W / 2, cy = H / 2, zoom = 1, rot = 0, shakeMag = 0, t = 0) {
    ctx.save();
    const sx = shakeMag > 0 ? Math.sin(t * 73) * shakeMag : 0;
    const sy = shakeMag > 0 ? Math.cos(t * 89) * shakeMag : 0;
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.rotate(rot);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
  }
  function endCamera() { ctx.restore(); }

  // Radial Particle Explosion / Pop Burst!
  function drawBurstParticles(x, y, progress, col1 = '#FFD166', col2 = '#38BDF8', count = 16, maxR = 170) {
    if (progress <= 0 || progress >= 1) return;
    const p = easeOutCubic(progress);
    const alpha = 1 - progress;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Shockwave ring
    ctx.strokeStyle = col1;
    ctx.lineWidth = Math.max(1, 10 * (1 - p));
    ctx.beginPath(); ctx.arc(x, y, p * maxR * 1.15, 0, Math.PI * 2); ctx.stroke();
    // Flying geometric shards & dots
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 2) * 0.15;
      const dist = p * maxR * (0.65 + (i % 3) * 0.25);
      const px = x + Math.cos(a) * dist;
      const py = y + Math.sin(a) * dist;
      const rad = (1 - progress) * (i % 2 === 0 ? 12 : 7);
      ctx.fillStyle = i % 2 === 0 ? col1 : col2;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawKurzBubble(x, y, w, h, tailX, tailY, text, bg = '#FFFDF8', fg = '#0F172A', pop = 1) {
    if (pop <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    const s = easeOutBack(pop);
    ctx.scale(s, s);
    ctx.shadowColor = 'rgba(8, 12, 32, 0.32)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.45); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, h / 2 - 4);
    ctx.lineTo((tailX - x) / Math.max(s, 0.1), (tailY - y) / Math.max(s, 0.1));
    ctx.lineTo(18, h / 2 - 4);
    ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = fg;
    fitText(ctx, text, 0, 1, w - 44, 30, 900, 'center');
    ctx.restore();
  }

  function drawSky(top, mid, bot, starCount = 65, seed = 1, t = 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(0.56, mid); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, H + 600);
    const r = rng(seed);
    for (let i = 0; i < starCount; i++) {
      const sx = r() * W, sy = r() * H * 0.64;
      const rad = 1.3 + r() * 2.8;
      const tw = 0.55 + 0.45 * Math.sin(t * (2.0 + r() * 2.5) + i * 1.7);
      ctx.fillStyle = `rgba(255,250,235,${(0.25 + r() * 0.65) * tw})`;
      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
    }
  }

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

  function drawHills(baseY, amp, freq, phase, colTop, colBot) {
    const g = ctx.createLinearGradient(0, baseY - amp, 0, H + 200);
    g.addColorStop(0, colTop); g.addColorStop(1, colBot);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-300, H + 300);
    for (let x = -300; x <= W + 300; x += 28) {
      const y = baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 1.7 + phase) * (amp * 0.3);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 300, H + 300); ctx.closePath(); ctx.fill();
  }

  function drawKurzTree(x, y, sc, col1, col2, sway = 0) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(sway); ctx.scale(sc, sc);
    ctx.fillStyle = '#3B2F4A';
    ctx.beginPath(); ctx.roundRect(-6, -42, 12, 46, 5); ctx.fill();
    ctx.fillStyle = col2;
    ctx.beginPath(); ctx.arc(0, -68, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col1;
    ctx.beginPath(); ctx.arc(-10, -76, 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Expressive Squash-and-Stretch Pill-Pal Character!
  function drawPillPal(x, y, sc, opts = {}) {
    const {
      bodyTop = '#38BDF8', bodyBot = '#0284C7', faceCol = '#FFF5E4',
      mood = 'happy', hatCol = null, tieCol = null, facing = 1, lean = 0,
      hop = 0, squash = 0, t = 0, runSpeed = 9
    } = opts;
    ctx.save();
    const jumpY = Math.abs(hop) * 24;
    ctx.translate(x, y - jumpY);
    ctx.rotate(lean);
    const sx = sc * (1 + squash * 0.16);
    const sy = sc * (1 - squash * 0.14);
    ctx.scale(sx, sy);

    ctx.fillStyle = 'rgba(6, 12, 32, 0.24)';
    ctx.beginPath(); ctx.ellipse(0, 62 + jumpY / sc, 38 * (1 - Math.abs(hop) * 0.22), 10, 0, 0, Math.PI * 2); ctx.fill();

    const legSwing = Math.sin(t * runSpeed) * (Math.abs(hop) > 0.01 ? 11 : 0);
    ctx.fillStyle = bodyBot;
    ctx.beginPath();
    ctx.roundRect(-20 + legSwing * 0.4, 34 + legSwing * 0.5, 14, 28, 7);
    ctx.roundRect(6 - legSwing * 0.4, 34 - legSwing * 0.5, 14, 28, 7);
    ctx.fill();

    const bg = ctx.createLinearGradient(-34, -46, 34, 46);
    bg.addColorStop(0, bodyTop); bg.addColorStop(1, bodyBot);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(-34, -48, 68, 92, 34); ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.roundRect(-28, -40, 14, 68, 7); ctx.fill();

    ctx.fillStyle = faceCol;
    ctx.beginPath(); ctx.ellipse(facing * 6, -16, 24, 20, 0, 0, Math.PI * 2); ctx.fill();

    const ex = facing * 8;
    if (mood === 'panic' || mood === 'sweat') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(ex - 9, -18, 5.5, 0, Math.PI * 2); ctx.arc(ex + 9, -18, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(ex - 10.5, -20, 2, 0, Math.PI * 2); ctx.arc(ex + 8, -20, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E11D48';
      ctx.beginPath(); ctx.ellipse(ex, -5, 6, 7.5 + Math.sin(t * 18) * 2.0, 0, 0, Math.PI * 2); ctx.fill();
      const sw = (t * 40) % 24;
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath(); ctx.arc(-28 * facing - sw * 0.3 * facing, -36 + sw * 0.6, 5 * (1 - sw / 28), 0, Math.PI * 2); ctx.fill();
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

    if (tieCol) {
      ctx.fillStyle = tieCol;
      ctx.beginPath(); ctx.moveTo(facing * 4, 8); ctx.lineTo(facing * 4 + 7, 28); ctx.lineTo(facing * 4, 36); ctx.lineTo(facing * 4 - 7, 28); ctx.closePath(); ctx.fill();
    }
    if (hatCol) {
      ctx.fillStyle = hatCol;
      ctx.beginPath(); ctx.arc(0, -42, 28, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-34, -44, 68, 9, 4); ctx.fill();
    }
    ctx.restore();
  }

  function drawOrbAgent(x, y, sc, colA, colB, mood = 'happy', label = '', t = 0) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 3.5) * 12);
    ctx.scale(sc, sc);
    const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 78);
    glow.addColorStop(0, colA + '60'); glow.addColorStop(1, colA + '00');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.fill();

    const g = ctx.createLinearGradient(-38, -38, 38, 38);
    g.addColorStop(0, colA); g.addColorStop(1, colB);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.roundRect(-28, -16, 56, 30, 15); ctx.fill();

    if (mood === 'derp') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(-11, -3 + Math.sin(t * 9) * 3, 7.5, 0, Math.PI * 2);
      ctx.arc(11, 2 - Math.sin(t * 9) * 3, 4.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(-11, -1, 5.5, 0, Math.PI * 2); ctx.arc(11, -1, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-13, -3, 2, 0, Math.PI * 2); ctx.arc(9, -3, 2, 0, Math.PI * 2); ctx.fill();
    }
    if (label) drawGlowText(label, 0, 64, 180, 19, '#FFFFFF', 'center', 800);
    ctx.restore();
  }

  // ==================== 15 CHOREOGRAPHED KURZGESAGT WORLDS ====================
  function renderScene(scene, sub, t, lt, dur, st) {
    const p = clamp(lt / Math.max(dur, 0.1));

    switch (scene) {
      // 1. FEED THE GROWING AI CORE (Staged Entrance -> Shout Shake -> Coin Barrage!)
      case 'feed_core': {
        // Camera: starts tight on cute AI Core (sub 0), shakes on shout (sub 1), pulls back wide for Big Tech barrage (sub 2)!
        const camZoom = sub === 0 ? lerp(1.38, 1.18, easeInOutCubic(p))
          : (sub === 1 ? 1.24 : lerp(1.24, 1.0, easeOutCubic(clamp(lt * 1.4))));
        const camX = sub === 0 ? lerp(1320, 1220, easeInOutCubic(p))
          : (sub === 1 ? 1280 : lerp(1280, 960, easeOutCubic(clamp(lt * 1.4))));
        const camY = sub === 0 ? 540 : (sub === 1 ? 475 : lerp(475, 540, easeOutCubic(clamp(lt * 1.4))));
        const shake = sub === 1 ? Math.max(0, 14 * (1 - lt * 1.1)) : 0;

        beginCamera(camX, camY, camZoom, 0, shake, t);
        drawSky('#0C1538', '#232B6B', '#F06A5B', 75, 11, t);
        const sunG = ctx.createRadialGradient(960, 740, 30, 960, 740, 560);
        sunG.addColorStop(0, 'rgba(255, 224, 130, 0.72)'); sunG.addColorStop(1, 'rgba(240, 106, 91, 0)');
        ctx.fillStyle = sunG; ctx.fillRect(-200, -200, W + 400, H + 400);

        drawKurzCloud(280 + st * 14, 220, 1.1, 'rgba(255, 210, 175, 0.35)');
        drawKurzCloud(1580 - st * 12, 190, 1.25, 'rgba(255, 200, 170, 0.28)');
        drawHills(690, 58, 0.0024, 0.5, '#342966', '#1B1945');
        drawHills(795, 34, 0.0032, 2.0, '#171C42', '#0D102B');

        // AI Core physically GROWS as it gets fed!
        const entryPop = easeOutBack(clamp(st * 1.6));
        const growth = sub === 0 ? 0.78 + 0.14 * p : (sub === 1 ? 0.96 + Math.sin(t * 18) * 0.04 : 0.96 + 0.22 * easeOutCubic(p));
        const gx = 1350, gy = 555 + Math.sin(t * 3.2) * 12;

        ctx.save();
        ctx.translate(gx, gy);
        ctx.scale(entryPop * growth, entryPop * growth);

        const aura = ctx.createRadialGradient(0, 0, 50, 0, 0, 420);
        aura.addColorStop(0, 'rgba(56, 217, 255, 0.50)'); aura.addColorStop(1, 'rgba(56, 217, 255, 0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, 420, 0, Math.PI * 2); ctx.fill();

        ctx.save(); ctx.translate(0, -40); ctx.rotate(-0.22 + t * 0.65);
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.ellipse(0, 0, 315, 82, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        const cg = ctx.createLinearGradient(-220, -260, 220, 260);
        cg.addColorStop(0, '#4F46E5'); cg.addColorStop(0.55, '#312E81'); cg.addColorStop(1, '#1E1B4B');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.roundRect(-215, -245, 430, 480, 96); ctx.fill();
        ctx.fillStyle = 'rgba(56, 217, 255, 0.28)'; ctx.beginPath(); ctx.roundRect(-195, -220, 44, 420, 22); ctx.fill();

        ctx.fillStyle = '#090D24'; ctx.beginPath(); ctx.roundRect(-165, -170, 330, 145, 48); ctx.fill();
        const eyeSc = sub === 1 ? 1.18 + Math.sin(t * 20) * 0.08 : 1.0;
        for (const ex of [-68, 68]) {
          ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(ex, -98, 40 * eyeSc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex - 13, -112, 14, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 13, -84, 7, 0, Math.PI * 2); ctx.fill();
        }
        const mouthH = sub === 1 ? 160 + Math.sin(t * 26) * 20 : (sub === 2 ? 135 + Math.sin(t * 14) * 14 : 65 + p * 55);
        ctx.fillStyle = '#140B29'; ctx.beginPath(); ctx.roundRect(-125, 25, 250, mouthH, 55); ctx.fill();
        const mg = ctx.createRadialGradient(0, 95, 10, 0, 95, 120);
        mg.addColorStop(0, '#FFD166'); mg.addColorStop(1, 'rgba(255,107,74,0)');
        ctx.fillStyle = mg; ctx.beginPath(); ctx.roundRect(-115, 35, 230, Math.max(20, mouthH - 20), 48); ctx.fill();
        ctx.restore();

        // Shockwave rings when shouting on sub===1!
        if (sub === 1) {
          drawBurstParticles(gx, gy + 40, clamp(lt * 1.4), '#FFD166', '#38BDF8', 18, 420);
        }

        // 4 Big Tech Pill-Pals SPRINT IN from left & launch a furious coin/GPU barrage!
        const runIn = sub === 0 ? easeOutCubic(clamp((st - 1.2) * 0.6)) : 1.0;
        const crew = [
          { tx: 210, y: 790, sc: 1.38, c1: '#38BDF8', c2: '#0284C7', mood: 'sweat', tie: '#FFD166', hat: null },
          { tx: 370, y: 800, sc: 1.44, c1: '#34D399', c2: '#059669', mood: 'panic', tie: '#F43F5E', hat: null },
          { tx: 530, y: 810, sc: 1.34, c1: '#FB923C', c2: '#EA580C', mood: 'sweat', tie: null, hat: '#FFD166' },
          { tx: 690, y: 825, sc: 1.28, c1: '#A78BFA', c2: '#6D28D9', mood: 'panic', tie: '#38BDF8', hat: null },
        ];
        crew.forEach((m, idx) => {
          const px = lerp(-180 - idx * 90, m.tx, clamp(runIn * 1.25 - idx * 0.08));
          const hop = Math.sin(t * 11 + idx * 1.3);
          drawPillPal(px, m.y, m.sc, {
            bodyTop: m.c1, bodyBot: m.c2, mood: m.mood, tieCol: m.tie, hatCol: m.hat,
            lean: 0.18 + Math.sin(t * 11 + idx) * 0.06, hop, squash: Math.cos(t * 11 + idx) * 0.4, t, runSpeed: 14
          });
        });

        // Rapid-fire barrage of glowing coins & GPU cubes flying into the AI Core!
        if (runIn > 0.5) {
          const nOrbs = sub === 2 ? 12 : 6;
          for (let k = 0; k < nOrbs; k++) {
            const u = ((t * 1.25 + k / nOrbs) % 1);
            const sx = 350 + (k % 4) * 110;
            const ox = lerp(sx, gx - 50, u);
            const oy = lerp(760, gy + 70, u) - Math.sin(u * Math.PI) * (210 + (k % 3) * 55);
            ctx.save(); ctx.translate(ox, oy); ctx.rotate(t * 6 + k);
            if (k % 2 === 0) {
              ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#FFFBEB'; ctx.beginPath(); ctx.arc(-6, -6, 7, 0, Math.PI * 2); ctx.fill();
            } else {
              ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.roundRect(-20, -16, 40, 32, 7); ctx.fill();
              ctx.fillStyle = '#FFD166'; ctx.fillRect(-10, -8, 20, 16);
            }
            ctx.restore();
          }
        }

        if (sub === 1) {
          drawKurzBubble(gx - 90, 165, 440, 96, gx - 10, 285, 'NỮA ĐI! THÊM GPU ĐI!', '#FFFDF8', '#E11D48', clamp(lt * 4.0));
        }
        endCamera();
        break;
      }

      // 2. BIG TECH OBELISKS ERUPTING + ROLLING $1.000 TỶ ODOMETER!
      case 'bigtech_race': {
        const impact = sub === 1 ? clamp(lt * 1.8) : 0;
        const shake = sub === 1 ? Math.max(0, 16 * (1 - lt * 1.8)) : 0;
        const zoom = sub === 1 ? lerp(1.0, 1.08, easeOutCubic(p)) : lerp(1.08, 1.0, easeOutCubic(p));
        beginCamera(W / 2, H / 2, zoom, 0, shake, t);

        drawSky('#091336', '#182A66', '#332C6B', 80, 12, t);
        drawHills(750, 52, 0.0028, 0.6, '#1E2556', '#0E1436');
        drawHills(850, 30, 0.0038, 1.9, '#11183B', '#080C21');

        const pillars = [
          { x: 240, h: 460, col: '#38BDF8', name: 'MICROSOFT', delay: 0.0 },
          { x: 480, h: 520, col: '#34D399', name: 'GOOGLE', delay: 0.45 },
          { x: 1440, h: 500, col: '#FB923C', name: 'AMAZON', delay: 0.90 },
          { x: 1680, h: 440, col: '#A78BFA', name: 'META', delay: 1.35 },
        ];
        pillars.forEach((pl, i) => {
          const rise = easeOutBack(clamp((st - pl.delay) * 1.35));
          const ch = pl.h * rise;
          const topY = 890 - ch;
          if (rise > 0.7) {
            // Animated energy beam pouring to center
            const py = topY + 110;
            ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)'; ctx.lineWidth = 22; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(pl.x, py); ctx.quadraticCurveTo((pl.x + 960) / 2, py - 95, 960, 490); ctx.stroke();
            for (let k = 0; k < 5; k++) {
              const u = (t * 1.15 + k / 5 + i * 0.17) % 1;
              const px = lerp(pl.x, 960, u);
              const qy = lerp(py, 490, u) - Math.sin(u * Math.PI) * 58;
              ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(px, qy, 12, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.fillStyle = '#13204D';
          ctx.beginPath(); ctx.roundRect(pl.x - 62, topY, 124, ch + 80, 18); ctx.fill();
          ctx.fillStyle = pl.col;
          ctx.beginPath(); ctx.roundRect(pl.x - 62, topY, 124, 14, 7); ctx.fill();
          for (let wy = topY + 35; wy < 840; wy += 30) {
            ctx.fillStyle = ((wy + Math.floor(t * 6) * 30) % 90 === 0) ? pl.col : 'rgba(255,255,255,0.20)';
            ctx.beginPath(); ctx.roundRect(pl.x - 40, wy, 80, 9, 4); ctx.fill();
          }
          if (rise > 0.6) drawGlowText(pl.name, pl.x, topY - 32, 200, 24, pl.col, 'center', 800);
        });

        // Center Colossal Crystal Monolith ERUPTING on sub===1!
        const mRise = sub === 0 ? easeOutCubic(clamp(st * 0.35)) * 0.45 : lerp(0.45, 1.0, easeOutBack(clamp(lt * 1.4)));
        const mh = 560 * mRise;
        const mg = ctx.createLinearGradient(760, 880 - mh, 1160, 880);
        mg.addColorStop(0, '#0EA5E9'); mg.addColorStop(0.5, '#3B82F6'); mg.addColorStop(1, '#1E1B4B');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(960, 840 - mh - 95); ctx.lineTo(1165, 840 - mh + 15);
        ctx.lineTo(1165, 920); ctx.lineTo(755, 920); ctx.lineTo(755, 840 - mh + 15);
        ctx.closePath(); ctx.fill();

        if (sub === 1) {
          drawBurstParticles(960, 480, clamp(lt * 1.1), '#FFD166', '#38BDF8', 22, 460);
          // Live rolling odometer counter $0 -> $1.000 TỶ!
          const val = Math.round(easeOutCubic(clamp(lt * 0.85)) * 1000);
          const txt = val >= 1000 ? '$1.000 TỶ' : `$${val} TỶ`;
          const pulse = 1 + Math.sin(t * 6) * 0.03;
          ctx.save(); ctx.translate(960, 560); ctx.scale(pulse, pulse);
          drawGlowText(txt, 0, 0, 380, 94, '#FFD166', 'center', 900);
          drawGlowText('HẠ TẦNG AI 2026', 0, 76, 340, 26, '#E0F2FE', 'center', 800);
          ctx.restore();
        }
        endCamera();
        break;
      }

      // 3. APOLLO ROCKET IGNITION & LAUNCH -> DRAMATIC PAN TO 3.5x AI MEGASTRUCTURE!
      case 'apollo_scale': {
        const camX = sub === 0 ? lerp(460, 560, easeInOutCubic(p)) : lerp(560, 960, easeOutCubic(clamp(lt * 1.1)));
        const camZoom = sub === 0 ? lerp(1.42, 1.28, easeInOutCubic(p)) : lerp(1.28, 1.0, easeOutCubic(clamp(lt * 1.1)));
        const shake = sub === 0 ? (p > 0.15 && p < 0.7 ? 7 : 0) : Math.max(0, 12 * (1 - lt * 1.5));
        beginCamera(camX, 540, camZoom, 0, shake, t);

        drawSky('#080F2B', '#1C265C', '#4A316B', 90, 13, t);
        ctx.fillStyle = '#FFF5D6'; ctx.beginPath(); ctx.arc(430, 240, 125, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(210,185,135,0.32)';
        ctx.beginPath(); ctx.arc(390, 212, 24, 0, Math.PI * 2); ctx.arc(460, 258, 18, 0, Math.PI * 2); ctx.fill();

        drawHills(790, 48, 0.003, 1.2, '#2B224A', '#12122E');

        // LEFT: Saturn V IGNITES & BLASTS OFF from ground up into the sky!
        const launchP = sub === 0 ? easeInOutCubic(clamp((p - 0.1) / 0.85)) : 1.0;
        const rx = 430, ry = lerp(780, 495, launchP) + (sub === 1 ? Math.sin(t * 3) * 10 : 0);
        const exhaust = ctx.createLinearGradient(rx, ry + 70, rx, 900);
        exhaust.addColorStop(0, '#FFFBEB'); exhaust.addColorStop(0.45, '#FFB703'); exhaust.addColorStop(1, 'rgba(255,90,60,0)');
        ctx.fillStyle = exhaust;
        ctx.beginPath(); ctx.moveTo(rx - 22, ry + 70); ctx.lineTo(rx + 22, ry + 70); ctx.lineTo(rx + 95, 900); ctx.lineTo(rx - 95, 900); ctx.closePath(); ctx.fill();

        // Expanding rocket smoke clouds!
        const puff = 0.8 + launchP * 0.65;
        drawKurzCloud(rx - 65 * puff, 860, 0.9 * puff, 'rgba(255,228,175,0.88)');
        drawKurzCloud(rx + 68 * puff, 855, 1.0 * puff, 'rgba(255,205,140,0.85)');

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.moveTo(rx, ry - 155); ctx.lineTo(rx + 28, ry - 85); ctx.lineTo(rx + 28, ry + 72); ctx.lineTo(rx - 28, ry + 72); ctx.lineTo(rx - 28, ry - 85); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0F172A'; ctx.fillRect(rx - 28, ry - 38, 56, 24);
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath(); ctx.moveTo(rx - 28, ry + 22); ctx.lineTo(rx - 54, ry + 76); ctx.lineTo(rx - 28, ry + 72); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(rx + 28, ry + 22); ctx.lineTo(rx + 54, ry + 76); ctx.lineTo(rx + 28, ry + 72); ctx.closePath(); ctx.fill();

        // RIGHT: Colossal 3.5x AI Megastructure TELESCOPING UPWARD rapidly on sub===1!
        const bx = 1320;
        const towers = [[-240, 160, 560, '#10214F', 0.0], [220, 170, 520, '#10214F', 0.15], [-110, 210, 740, '#16306E', 0.25], [70, 210, 680, '#13285E', 0.35]];
        towers.forEach(([ox, w, h, col, del]) => {
          const grow = sub === 1 ? easeOutBack(clamp((lt - del) * 1.3)) : 0.05;
          const ch = Math.max(0, h * grow);
          ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(bx + ox - w / 2, 880 - ch, w, ch + 40, 16); ctx.fill();
          ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.roundRect(bx + ox - w / 2, 880 - ch, w, 10, 5); ctx.fill();
          for (let wy = 910 - ch; wy < 850; wy += 26) {
            ctx.fillStyle = ((wy + Math.floor(t * 5) * 26) % 78 === 0) ? '#FFD166' : 'rgba(56,217,255,0.45)';
            ctx.beginPath(); ctx.roundRect(bx + ox - w / 2 + 18, wy, w - 36, 7, 3); ctx.fill();
          }
        });
        ctx.fillStyle = '#090E21'; ctx.fillRect(-200, 880, W + 400, 300);
        drawGlowText('APOLLO · ~$280 TỶ', rx, 965, 420, 42, '#FFE07D', 'center', 900);
        if (sub === 1) {
          drawGlowText('HẠ TẦNG AI · $1.000 TỶ (3,5×)', bx, 965, 760, 46, '#38BDF8', 'center', 900);
        }
        endCamera();
        break;
      }

      // 4. DRAMATIC SPLIT WIPE: SUNLIT CITY -> CRIMSON CURTAIN SLICES IN + CRACKING BUBBLE!
      case 'split_question': {
        const splitX = sub === 0 ? lerp(W + 100, W * 0.5, easeOutCubic(clamp((p - 0.55) / 0.45))) : W * 0.5;
        const shake = (sub === 1 && lt > 0.6 && lt < 1.3) ? 14 * (1 - (lt - 0.6) / 0.7) : 0;
        beginCamera(W / 2, H / 2, 1.0, 0, shake, t);

        // Left World: Sunlit Emerald City (buildings sprout up!)
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, splitX, H); ctx.clip();
        drawSky('#067A63', '#1CC98E', '#FFE49E', 0, 14, t);
        ctx.fillStyle = '#FFF5CC'; ctx.beginPath(); ctx.arc(460, 340, 120 + Math.sin(t * 2) * 8, 0, Math.PI * 2); ctx.fill();
        drawHills(760, 45, 0.004, 0.4, '#0C5C52', '#063B38');
        const blds = [[120, 110, 340], [260, 130, 460], [430, 145, 540], [610, 125, 420], [770, 115, 360]];
        blds.forEach(([x, w, h], i) => {
          const rise = easeOutBack(clamp((st - i * 0.1) * 1.5));
          const ch = h * rise;
          ctx.fillStyle = '#0C3A40'; ctx.beginPath(); ctx.roundRect(x, 860 - ch, w, ch + 220, 14); ctx.fill();
          ctx.fillStyle = 'rgba(255,235,155,0.75)';
          for (let wy = 885 - ch; wy < 830; wy += 32) ctx.beginPath(), ctx.roundRect(x + 18, wy, w - 36, 12, 5), ctx.fill();
        });
        ctx.strokeStyle = '#FFE07D'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(40, 650); ctx.quadraticCurveTo(460, 540 + Math.sin(t * 3) * 18, 950, 640); ctx.stroke();
        // Speeding golden light train along the arc
        const tu = (t * 0.65) % 1;
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(lerp(40, 950, tu), 645 - Math.sin(tu * Math.PI) * 55, 12, 0, Math.PI * 2); ctx.fill();
        drawPillPal(480, 880, 1.25, { bodyTop: '#FFD166', bodyBot: '#F59E0B', mood: 'happy', hop: Math.sin(t * 6), t });
        drawGlowText('MẠNG ĐIỆN MỚI', 480, 165, 760, 64, '#FFFFFF', 'center', 900);
        ctx.restore();

        // Right World: Crimson Curtain + Inflating & Cracking Bubble!
        if (splitX < W) {
          ctx.save();
          ctx.beginPath(); ctx.rect(splitX, 0, W - splitX, H); ctx.clip();
          drawSky('#26091E', '#6E142F', '#D92648', 40, 15, t);
          for (const [x, w, h] of [[1010, 120, 290], [1160, 140, 380], [1340, 160, 420], [1540, 135, 340], [1710, 130, 280]]) {
            ctx.fillStyle = '#140817'; ctx.beginPath(); ctx.roundRect(x, 900 - h, w, h + 180, 10); ctx.fill();
          }
          const inflate = sub === 1 ? easeOutBack(clamp(lt * 1.4)) : 0.4;
          const vib = sub === 1 ? Math.sin(t * 42) * 9 : 0;
          const bx = 1440 + vib, by = 520, br = 250 * inflate;
          const bub = ctx.createRadialGradient(bx - 75, by - 85, 25, bx, by, Math.max(10, br));
          bub.addColorStop(0, 'rgba(255,255,255,0.75)');
          bub.addColorStop(0.55, 'rgba(255,140,180,0.22)');
          bub.addColorStop(0.85, 'rgba(56,217,255,0.32)');
          bub.addColorStop(1, 'rgba(255,230,130,0.68)');
          ctx.fillStyle = bub; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
          if (sub === 1 && lt > 0.6) {
            const cp = clamp((lt - 0.6) * 4);
            ctx.strokeStyle = '#FFE07D'; ctx.lineWidth = 10; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(bx + 110, by - 190);
            ctx.lineTo(lerp(bx + 110, bx + 45, cp), lerp(by - 190, by - 80, cp));
            if (cp > 0.5) ctx.lineTo(bx + 92, by - 20);
            if (cp > 0.8) ctx.lineTo(bx + 15, by + 95);
            ctx.stroke();
            drawBurstParticles(bx + 65, by - 50, clamp((lt - 0.6) * 1.5), '#FFE07D', '#FF6B4A', 14, 240);
          }
          drawGlowText('BONG BÓNG VỠ?', 1440, 165, 760, 64, '#FFE07D', 'center', 900);
          ctx.restore();
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(splitX - 3, 0, 6, H);
        }
        endCamera();
        break;
      }

      // 5. KURZGESAGT IRIS-OPEN CHAPTER CARD (with Chapter 1..5 Progress Dots!)
      case 'chapter_card': {
        const meta = {
          1: { tag: 'CHƯƠNG 01', title: 'CÚ ĐẶT CƯỢC $1.000 TỶ', c1: '#0C1538', c2: '#312E81', acc: '#FFD166' },
          2: { tag: 'CHƯƠNG 02', title: 'TIỀN NGHÌN TỶ CHẢY ĐI ĐÂU?', c1: '#0C183B', c2: '#1D4ED8', acc: '#38BDF8' },
          3: { tag: 'CHƯƠNG 03', title: 'VÌ SAO PHỐ WALL ĐỔ MỒ HÔI?', c1: '#2A0A22', c2: '#991B1B', acc: '#FFD166' },
          4: { tag: 'CHƯƠNG 04', title: 'CON BÀI LẬT NGƯỢC: AI AGENT', c1: '#064E3B', c2: '#0F766E', acc: '#6EE7B7' },
          5: { tag: 'CHƯƠNG 05', title: 'BONG BÓNG HAY TƯƠNG LAI?', c1: '#09102E', c2: '#312E81', acc: '#FFD166' },
        }[sub] || { tag: 'CHƯƠNG', title: '', c1: '#09102E', c2: '#1E293B', acc: '#38BDF8' };

        drawSky(meta.c1, meta.c2, meta.c1, 70, 20 + sub, t);
        ctx.save(); ctx.translate(W / 2, H / 2);
        const pop = easeOutBack(clamp(lt * 2.2));
        for (let i = 1; i <= 3; i++) {
          ctx.save(); ctx.rotate(t * (i % 2 ? 0.55 : -0.42));
          ctx.strokeStyle = meta.acc + (i === 1 ? '77' : '38');
          ctx.lineWidth = 5; ctx.setLineDash([32, 18]);
          ctx.beginPath(); ctx.arc(0, 0, (170 + i * 115) * pop, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = meta.acc;
          ctx.beginPath(); ctx.arc((170 + i * 115) * pop, 0, 12, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.scale(pop, pop);
        drawGlowText(meta.tag, 0, -64, 600, 36, meta.acc, 'center', 800);
        drawGlowText(meta.title, 0, 18, 1480, 76, '#FFFFFF', 'center', 900);
        // 5-chapter progress dots!
        for (let d = 1; d <= 5; d++) {
          ctx.fillStyle = d === sub ? meta.acc : 'rgba(255,255,255,0.28)';
          ctx.beginPath(); ctx.arc((d - 3) * 38, 118, d === sub ? 10 : 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        break;
      }

      // 6. SILICON CHIP FOUNDRY (Lasers Drop -> Spark -> Chips Multiply into Matrix!)
      case 'cutaway_chips': {
        const zoom = sub === 2 ? lerp(1.0, 0.88, easeOutCubic(p)) : lerp(1.12, 1.0, easeOutCubic(p));
        beginCamera(W / 2, H / 2, zoom, 0, 0, t);
        drawSky('#09132E', '#172957', '#1E3A75', 30, 31, t);

        if (sub === 2) {
          // GPU Chip Matrix Multiplying across the screen!
          const cols = 7, rows = 4;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const del = (r * cols + c) * 0.04;
              const sc = easeOutBack(clamp((lt - del) * 2.5));
              const cx = 240 + c * 240, cy = 220 + r * 175;
              ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
              ctx.fillStyle = '#1E3A8A'; ctx.beginPath(); ctx.roundRect(-72, -58, 144, 116, 18); ctx.fill();
              ctx.fillStyle = ((r + c + Math.floor(t * 5)) % 3 === 0) ? '#FFD166' : '#38BDF8';
              ctx.beginPath(); ctx.roundRect(-42, -32, 84, 64, 12); ctx.fill();
              ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }
          }
        } else {
          ctx.fillStyle = '#0F1B3D'; ctx.fillRect(-200, 720, W + 400, 450);
          ctx.fillStyle = '#1E293B'; ctx.fillRect(-200, 680, W + 400, 46);
          for (let rx = ((t * 220) % 120) - 120; rx < W + 120; rx += 120) {
            ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(rx, 703, 12, 0, Math.PI * 2); ctx.fill();
          }
          const armDrop = easeOutBack(clamp(st * 1.4));
          for (let i = 0; i < 4; i++) {
            const cx = 310 + i * 430;
            const ay = lerp(-120, 70, armDrop);
            const zap = Math.sin(t * 14 + i * 1.5) > 0.1;
            if (zap && armDrop > 0.8) {
              ctx.fillStyle = 'rgba(56, 217, 255, 0.34)';
              ctx.beginPath(); ctx.moveTo(cx - 26, ay + 65); ctx.lineTo(cx + 26, ay + 65); ctx.lineTo(cx + 95, 580); ctx.lineTo(cx - 95, 580); ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(cx - 55, ay, 110, 70, 16); ctx.fill();
            const chipX = ((cx + t * 220) % (W + 240)) - 120;
            const popY = Math.abs(Math.sin(t * 8 + i)) * 14;
            ctx.fillStyle = '#1E3A8A'; ctx.beginPath(); ctx.roundRect(chipX - 72, 540 - popY, 144, 138, 22); ctx.fill();
            ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.roundRect(chipX - 42, 570 - popY, 84, 78, 14); ctx.fill();
            ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(chipX, 609 - popY, 20, 0, Math.PI * 2); ctx.fill();
          }
          drawPillPal(240, 875, 1.45, { bodyTop: '#38BDF8', bodyBot: '#0284C7', hatCol: '#FFD166', mood: 'happy', hop: Math.sin(t * 6), t });
          drawPillPal(1680, 875, 1.45, { bodyTop: '#34D399', bodyBot: '#059669', hatCol: '#FFD166', mood: 'happy', facing: -1, hop: Math.sin(t * 6 + 1.5), t });
        }
        endCamera();
        break;
      }

      // 7. DATA CENTER FLY-THROUGH + OVERHEAT RED -> LIQUID COOLING FLUSH!
      case 'cutaway_dc': {
        const zoom = sub === 0 ? lerp(0.92, 1.14, easeInOutCubic(p)) : lerp(1.14, 1.0, easeOutCubic(p));
        beginCamera(W / 2, H / 2, zoom, 0, 0, t);
        const coolWave = sub === 1 ? easeInOutCubic(clamp(lt * 0.55)) : 0;
        // Background shifts from hot crimson-amber to cool ice-blue as liquid cooling flushes!
        drawSky(coolWave > 0.35 ? '#061A38' : '#1E0E2E', coolWave > 0.35 ? '#0D3366' : '#3B1836', '#133163', 20, 32, t);

        for (let i = 0; i < 11; i++) {
          const rx = 120 + i * 160;
          const rackCool = coolWave > (i / 11);
          ctx.fillStyle = '#0A1633'; ctx.beginPath(); ctx.roundRect(rx, 240, 115, 580, 18); ctx.fill();
          ctx.fillStyle = rackCool ? '#22D3EE' : (sub === 1 ? '#FB7185' : '#38BDF8');
          ctx.beginPath(); ctx.roundRect(rx, 240, 115, 10, 5); ctx.fill();
          for (let wy = 280; wy < 785; wy += 32) {
            const on = ((i * 5 + Math.floor(wy / 32) + Math.floor(t * 7)) % 4) !== 0;
            ctx.fillStyle = on ? (rackCool ? '#34D399' : (sub === 1 ? '#FB7185' : '#38BDF8')) : 'rgba(56,217,255,0.14)';
            ctx.beginPath(); ctx.roundRect(rx + 20, wy, 75, 11, 5); ctx.fill();
          }
        }
        // High-pressure cyan liquid-cooling wave surging left -> right!
        const pipeLen = sub === 1 ? W * clamp(lt * 0.85) : W;
        ctx.strokeStyle = 'rgba(34,211,238,0.30)'; ctx.lineWidth = 28; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 870); ctx.lineTo(W, 870); ctx.stroke();
        ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 22;
        ctx.beginPath(); ctx.moveTo(0, 870); ctx.lineTo(pipeLen, 870); ctx.stroke();
        for (let px = ((t * 420) % 160) - 160; px < pipeLen; px += 160) {
          ctx.fillStyle = '#E0F2FE'; ctx.beginPath(); ctx.roundRect(px, 862, 68, 16, 8); ctx.fill();
        }
        endCamera();
        break;
      }

      // 8. NUCLEAR WAKEUP (Sleeping Zzz -> Giant Plug SLAMS In -> Tower JOLTS AWAKE!)
      case 'nuclear_wakeup': {
        const plugHit = sub === 2 ? easeOutCubic(clamp(lt * 1.4)) : (sub > 2 ? 1.0 : 0.0);
        const justHit = (sub === 2 && lt > 0.6 && lt < 1.3);
        const shake = justHit ? 18 * (1 - (lt - 0.6) / 0.7) : (sub === 3 ? 6 : 0);
        const camX = sub === 3 ? lerp(960, 560, easeOutCubic(clamp(lt * 1.5))) : (sub === 4 ? lerp(560, 960, easeOutCubic(clamp(lt * 1.2))) : 960);
        const camZoom = sub === 3 ? lerp(1.0, 1.32, easeOutCubic(clamp(lt * 1.5))) : (sub === 4 ? lerp(1.32, 1.0, easeOutCubic(clamp(lt * 1.2))) : 1.0);
        const camY = sub === 3 ? lerp(540, 485, easeOutCubic(clamp(lt * 1.5))) : (sub === 4 ? lerp(485, 540, easeOutCubic(clamp(lt * 1.2))) : 540);
        beginCamera(camX, camY, camZoom, 0, shake, t);

        drawSky('#0E2148', '#2E437A', '#F99D6B', 55, 22, t);
        ctx.fillStyle = '#FFE599'; ctx.beginPath(); ctx.arc(920, 720, 185, 0, Math.PI * 2); ctx.fill();
        drawKurzCloud(240 + st * 8, 220, 1.0, 'rgba(255, 232, 200, 0.55)');
        drawKurzCloud(1420 - st * 8, 195, 1.15, 'rgba(255, 220, 190, 0.45)');
        drawHills(690, 52, 0.0025, 0.9, '#3D487A', '#222854');
        drawHills(775, 36, 0.0033, 2.5, '#1B5E63', '#0D3845');
        for (const [tx, ty, sc] of [[680, 795, 0.8], [750, 810, 0.95], [1080, 805, 0.9], [1160, 795, 0.78]]) {
          drawKurzTree(tx, ty, sc, '#34D399', '#059669', Math.sin(t * 2.5 + tx) * 0.05);
        }

        const awake = (sub === 2 && lt > 0.6) || sub >= 3;
        function drawTower(tx, by, tw, th, withFace = false) {
          const puffSpeed = awake ? 55 : 18;
          const puff = (t * puffSpeed) % 60;
          drawKurzCloud(tx + 35 + puff * 0.7, by - th - 55 - puff * 0.8, awake ? 1.15 : 0.85, '#FFF1DF', 'rgba(249,157,107,0.35)');
          drawKurzCloud(tx + 115 + puff * 1.1, by - th - 125 - puff * 0.9, awake ? 0.95 : 0.65, 'rgba(255,241,223,0.75)');

          ctx.save();
          const jolt = (withFace && justHit) ? Math.sin((lt - 0.6) * 28) * 0.08 : 0;
          ctx.translate(tx, by);
          ctx.scale(1 - jolt, 1 + jolt);
          const tg = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
          tg.addColorStop(0, '#FFFFFF'); tg.addColorStop(0.58, '#DCE6F2'); tg.addColorStop(1, '#8FA6C7');
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.moveTo(-tw / 2, 0); ctx.quadraticCurveTo(-tw * 0.25, -th * 0.55, -tw * 0.34, -th);
          ctx.lineTo(tw * 0.34, -th); ctx.quadraticCurveTo(tw * 0.25, -th * 0.55, tw / 2, 0);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#FF6B4A'; ctx.fillRect(-tw * 0.31, -th + 24, tw * 0.62, 18);

          if (withFace) {
            if (!awake) {
              // PEACEFULLY SLEEPING EYES + Floating Zzz!
              ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 6; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.arc(-34, -195, 16, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
              ctx.beginPath(); ctx.arc(34, -195, 16, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
              ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.ellipse(0, -145, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
              for (let z = 0; z < 3; z++) {
                const zp = (t * 0.6 + z * 0.33) % 1;
                ctx.globalAlpha = 1 - zp;
                drawGlowText('Z', 85 + zp * 55, -260 - zp * 95, 50, 26 + zp * 16, '#FFE599', 'center', 900);
                ctx.globalAlpha = 1;
              }
            } else {
              // STARTLED WIDE-AWAKE EYES!
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath(); ctx.arc(-34, -195, 27, 0, Math.PI * 2); ctx.arc(34, -195, 22, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#0F172A';
              ctx.beginPath(); ctx.arc(-26, -195, 8, 0, Math.PI * 2); ctx.arc(40, -195, 7, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#F43F5E';
              ctx.beginPath(); ctx.ellipse(2, -135, 20, 24 + Math.sin(t * 20) * 6, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#38BDF8';
              ctx.beginPath(); ctx.arc(-92, -235 + ((t * 50) % 28), 11, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        }
        drawTower(235, 825, 210, 320, false);
        drawTower(465, 845, 255, 380, true);

        // Animated Power Cable SHOOTING from Data Center to Nuclear Tower on sub===2!
        if (plugHit > 0.01) {
          const endX = lerp(1270, 570, plugHit);
          const endY = lerp(620, 710, plugHit);
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)'; ctx.lineWidth = 30; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(1270, 620); ctx.quadraticCurveTo((1270 + endX) / 2, 740, endX, endY); ctx.stroke();
          ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 10;
          ctx.beginPath(); ctx.moveTo(1270, 620); ctx.quadraticCurveTo((1270 + endX) / 2, 740, endX, endY); ctx.stroke();
          // Plug head!
          ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.roundRect(endX - 24, endY - 20, 48, 40, 10); ctx.fill();
          if (justHit) drawBurstParticles(570, 710, clamp((lt - 0.6) * 1.6), '#FFD166', '#38BDF8', 18, 220);
          if (awake) {
            for (let k = 0; k < 6; k++) {
              const u = (t * 1.4 + k / 6) % 1;
              const px = lerp(570, 1270, u);
              const py = lerp(710, 620, u) + Math.sin(u * Math.PI) * 35;
              ctx.fillStyle = '#FFFBEB'; ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
            }
          }
        }

        // Cool Sunglasses Sapphire Data Center!
        const dx = 1270, dy = 400 + Math.sin(t * 3) * 7, dw = 460, dh = 445;
        const dg = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
        dg.addColorStop(0, '#0EA5E9'); dg.addColorStop(0.55, '#0369A1'); dg.addColorStop(1, '#0C4A6E');
        ctx.fillStyle = dg; ctx.beginPath(); ctx.roundRect(dx, dy, dw, dh, 46); ctx.fill();
        ctx.fillStyle = '#7DD3FC'; ctx.beginPath(); ctx.roundRect(dx + 32, dy + 22, dw - 64, 14, 7); ctx.fill();
        ctx.fillStyle = '#082F49'; ctx.beginPath(); ctx.roundRect(dx + 58, dy + 82, dw - 116, 110, 34); ctx.fill();
        ctx.fillStyle = awake ? '#FFD166' : '#38BDF8';
        ctx.beginPath(); ctx.roundRect(dx + 100, dy + 114, 95, 24, 12); ctx.roundRect(dx + 265, dy + 114, 95, 24, 12); ctx.fill();
        ctx.strokeStyle = '#6EE7B7'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(dx + dw / 2, dy + 215, 36, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        for (let wy = dy + 285; wy <= dy + 390; wy += 34) {
          ctx.fillStyle = ((wy + Math.floor(t * (awake ? 10 : 4)) * 34) % 68 === 0) ? '#FFD166' : '#7DD3FC';
          ctx.beginPath(); ctx.roundRect(dx + 66, wy, dw - 132, 14, 7); ctx.fill();
        }

        const lake = ctx.createLinearGradient(0, 835, 0, H + 200);
        lake.addColorStop(0, '#0F2547'); lake.addColorStop(1, '#081229');
        ctx.fillStyle = lake; ctx.fillRect(-300, 835, W + 600, 400);
        for (let i = 0; i < 14; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,209,102,0.22)' : 'rgba(56,217,255,0.20)';
          ctx.beginPath(); ctx.roundRect(180 + i * 118 + Math.sin(t * 2.5 + i) * 18, 868 + (i % 4) * 32, 82, 7, 4); ctx.fill();
        }

        if (sub === 3) {
          drawKurzBubble(520, 215, 420, 96, 465, 360, '835 MW LUÔN HẢ?!', '#FFFDF8', '#E11D48', clamp(lt * 3.5));
        }
        endCamera();
        break;
      }

      // 9. TSUNAMI REVEAL (Starts Zoomed Tight on Peaceful Boat -> Dramatic Pull-Back Reveals Colossal Wave!)
      case 'tsunami_boat': {
        const pullBack = sub === 0 ? 0.0 : (sub === 1 ? easeInOutCubic(p) : 1.0);
        const camX = lerp(1525, 960, pullBack);
        const camY = lerp(740, 540, pullBack);
        const camZoom = lerp(1.85, 1.0, pullBack);
        const shake = (sub === 1 && p > 0.4) ? 10 * (1 - p) : 0;
        beginCamera(camX, camY, camZoom, 0, shake, t);

        drawSky('#09112B', '#1C2657', '#4C2A6A', 65, 33, t);

        // Colossal Tsunami Wave SURGING UP from left as camera pulls back!
        const waveRise = sub === 0 ? 0.15 : (sub === 1 ? lerp(0.15, 1.0, easeOutCubic(p)) : 1.0);
        const swell = Math.sin(t * 2.8) * 20;
        const wyOff = (1 - waveRise) * 650;
        const wg = ctx.createLinearGradient(0, 180 + wyOff, 1280, 960);
        wg.addColorStop(0, '#FFD166'); wg.addColorStop(0.45, '#FF6B4A'); wg.addColorStop(1, '#B91C4A');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(-200, H + 200); ctx.lineTo(-200, 250 + swell + wyOff);
        ctx.bezierCurveTo(440, 140 + swell + wyOff, 950, 160 + swell + wyOff, 1190, 400 + swell + wyOff);
        ctx.bezierCurveTo(1000, 355 + swell + wyOff, 860, 490 + swell + wyOff, 995, 675 + wyOff * 0.4);
        ctx.bezierCurveTo(1180, 860, 1520, 845, W + 200, 765);
        ctx.lineTo(W + 200, H + 200); ctx.closePath(); ctx.fill();

        if (waveRise > 0.5) {
          for (const [fx, fy, fr] of [[1175, 395, 34], [1238, 435, 24], [1120, 358, 22], [1278, 485, 16], [1065, 335, 15]]) {
            ctx.fillStyle = '#FFF7ED';
            ctx.beginPath(); ctx.arc(fx + Math.cos(t * 4 + fx) * 12, fy + swell + wyOff + Math.sin(t * 5 + fy) * 12, fr, 0, Math.PI * 2); ctx.fill();
          }
          drawGlowText('CHI PHÍ ĐẦU TƯ AI', 460, 455 + swell * 0.4 + wyOff, 620, 36, '#FFF7ED', 'center', 800);
          drawGlowText('$1.000 TỶ', 460, 552 + swell * 0.4 + wyOff, 700, 128, '#FFFFFF', 'center', 900);
        }

        // Bobbing Mint Paper Boat + Pill-Pals switching Happy -> PANIC + Umbrella Pop!
        const panicked = sub >= 1;
        const bx = 1525, by = 795 + Math.sin(t * 4.2) * (panicked ? 20 : 8);
        ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.08 + Math.sin(t * 4.2) * (panicked ? 0.12 : 0.04));
        drawPillPal(-34, -46, 0.76, { bodyTop: '#38BDF8', bodyBot: '#0284C7', mood: panicked ? 'panic' : 'happy', tieCol: '#EF4444', facing: -1, t });
        drawPillPal(26, -42, 0.72, { bodyTop: '#A78BFA', bodyBot: '#6D28D9', mood: panicked ? 'sweat' : 'happy', tieCol: '#FFD166', facing: -1, t });
        // Tiny yellow umbrella POPS open when they see the wave!
        const umbPop = sub >= 2 ? easeOutBack(clamp(lt * 3.5 + (sub > 2 ? 1 : 0))) : 0;
        if (umbPop > 0.01) {
          ctx.save(); ctx.translate(-44, -66); ctx.scale(umbPop, umbPop);
          ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(0, -42, 38, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#FFF7ED'; ctx.fillRect(-2, -42, 4, 42);
          ctx.restore();
        }
        ctx.fillStyle = '#10B981';
        ctx.beginPath(); ctx.moveTo(-115, -10); ctx.lineTo(115, -10); ctx.lineTo(76, 44); ctx.lineTo(-76, 44); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#34D399';
        ctx.beginPath(); ctx.moveTo(-115, -10); ctx.lineTo(0, -10); ctx.lineTo(-15, 44); ctx.lineTo(-76, 44); ctx.closePath(); ctx.fill();
        ctx.restore();

        drawGlowText('DOANH THU AI', bx, 585, 420, 36, '#6EE7B7', 'center', 900);
        if (sub === 3) {
          drawKurzBubble(1480, 380, 440, 96, 1520, 520, 'CHIẾC THUYỀN GIẤY?!', '#FFFDF8', '#E11D48', clamp(lt * 3.5));
        }

        ctx.fillStyle = '#081028';
        ctx.beginPath(); ctx.moveTo(-200, H + 200); ctx.lineTo(-200, 895);
        ctx.quadraticCurveTo(480, 815 + Math.sin(t * 3) * 18, 960, 895);
        ctx.quadraticCurveTo(1440, 965 - Math.sin(t * 3) * 18, W + 200, 865);
        ctx.lineTo(W + 200, H + 200); ctx.closePath(); ctx.fill();
        endCamera();
        break;
      }

      // 10. 50-YEAR TRAIN BRIDGE -> PAN TO GRAVITY-RAINING GPU CHIP MOUNTAIN!
      case 'rail_vs_gpu': {
        const camX = sub <= 1 ? lerp(520, 580, p) : lerp(580, 960, easeInOutCubic(clamp((lt + (sub - 2) * 3) * 0.6)));
        const camZoom = sub <= 1 ? 1.22 : lerp(1.22, 1.0, easeOutCubic(clamp(lt * 0.9)));
        beginCamera(camX, 560, camZoom, 0, (sub === 3 && lt < 0.8) ? 10 * (1 - lt) : 0, t);

        drawSky('#0A122E', '#1E2859', '#3D2754', 65, 41, t);
        drawHills(835, 30, 0.003, 0.8, '#171C42', '#0B0F26');

        // LEFT: Stone Railway Viaduct building up + fast glowing train with smoke!
        ctx.fillStyle = '#334155'; ctx.fillRect(-100, 620, 960, 46);
        for (let ax = 60; ax <= 720; ax += 195) {
          ctx.fillStyle = '#1E293B'; ctx.fillRect(ax, 666, 56, 260);
          ctx.beginPath(); ctx.arc(ax + 125, 720, 72, Math.PI, 0); ctx.fillStyle = '#334155'; ctx.fill();
        }
        const trainX = ((t * 280) % 1080) - 220;
        ctx.save(); ctx.beginPath(); ctx.rect(-100, 440, 980, 220); ctx.clip();
        ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.roundRect(trainX, 558, 220, 62, 18); ctx.fill();
        ctx.fillStyle = '#FFD166';
        for (let wx = 20; wx <= 165; wx += 48) ctx.beginPath(), ctx.roundRect(trainX + wx, 574, 30, 22, 6), ctx.fill();
        // Train smoke puffs
        for (let s = 0; s < 3; s++) {
          ctx.fillStyle = `rgba(255,255,255,${0.55 - s * 0.16})`;
          ctx.beginPath(); ctx.arc(trainX + 185 - s * 36, 535 - s * 22, 14 + s * 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        drawGlowText('ĐƯỜNG SẮT · 50+ NĂM', 430, 445, 580, 44, '#6EE7B7', 'center', 900);

        // RIGHT: Growing GPU Chip Mountain physically piling up as chips rain down!
        const growM = sub <= 1 ? 0.15 : (sub === 2 ? lerp(0.15, 0.78, easeOutCubic(p)) : lerp(0.78, 1.08, easeOutCubic(p)));
        ctx.fillStyle = '#1E1433';
        ctx.beginPath(); ctx.moveTo(1000, 920); ctx.lineTo(1460, 920 - 540 * growM); ctx.lineTo(1960, 920); ctx.closePath(); ctx.fill();
        const r = rng(777);
        const visibleChips = Math.floor(38 * growM);
        for (let i = 0; i < visibleChips; i++) {
          const row = r();
          const cx = 1460 + (r() - 0.5) * 680 * row;
          const cy = (920 - 480 * growM) + row * 440 * growM;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(r() * 3);
          ctx.fillStyle = i % 3 === 0 ? '#F43F5E' : (i % 3 === 1 ? '#38BDF8' : '#FFD166');
          ctx.beginPath(); ctx.roundRect(-24, -18, 48, 36, 7); ctx.fill();
          ctx.fillStyle = '#0F172A'; ctx.fillRect(-10, -8, 20, 16);
          ctx.restore();
        }
        if (sub >= 2) {
          for (let k = 0; k < 7; k++) {
            const u = ((t * 1.45 + k / 7) % 1);
            const fy = lerp(80, 920 - 460 * growM + 80, u * u); // Gravity acceleration!
            const fx = 1240 + k * 72;
            ctx.save(); ctx.translate(fx, fy); ctx.rotate(t * 4 + k);
            ctx.fillStyle = '#FB7185'; ctx.beginPath(); ctx.roundRect(-22, -16, 44, 32, 6); ctx.fill();
            ctx.restore();
          }
          drawGlowText('CHIP AI · CHỈ 3–5 NĂM', 1460, 240, 580, 48, '#FB7185', 'center', 900);
        }
        endCamera();
        break;
      }

      // 11. PRISONER'S DILEMMA — ACCELERATING TREADMILLS + ANIME SPEED LINES!
      case 'prisoner_dilemma': {
        const accel = sub === 1 ? lerp(1.4, 2.8, p) : lerp(0.8, 1.4, p);
        beginCamera(W / 2, H / 2, lerp(1.0, 1.08, p), 0, sub === 1 ? 4 : 0, t);
        drawSky('#121638', '#252B66', '#3B2866', 45, 51, t);
        // Horizontal anime speed lines rushing past!
        ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 4;
        for (let i = 0; i < 16; i++) {
          const lx = W - ((t * 950 * accel + i * 270) % (W + 400)) + 200;
          const ly = 160 + (i * 53) % 520;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - 180 * accel, ly); ctx.stroke();
        }
        ctx.fillStyle = '#0C102B'; ctx.fillRect(-200, 740, W + 400, 400);

        const runners = [
          { x: 340, colA: '#38BDF8', colB: '#0284C7', name: 'MSFT' },
          { x: 750, colA: '#34D399', colB: '#059669', name: 'GOOG' },
          { x: 1170, colA: '#FB923C', colB: '#EA580C', name: 'AMZN' },
          { x: 1580, colA: '#A78BFA', colB: '#6D28D9', name: 'META' },
        ];
        runners.forEach((rn, i) => {
          ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.roundRect(rn.x - 145, 700, 290, 46, 23); ctx.fill();
          ctx.fillStyle = rn.colA;
          for (let bx = -110 + ((t * 280 * accel) % 60); bx <= 105; bx += 60) {
            ctx.beginPath(); ctx.roundRect(rn.x + bx, 715, 28, 12, 6); ctx.fill();
          }
          drawPillPal(rn.x, 625, 1.48, {
            bodyTop: rn.colA, bodyBot: rn.colB, mood: 'panic',
            lean: 0.20 + accel * 0.06, hop: Math.sin(t * 12 * accel + i),
            squash: Math.cos(t * 12 * accel + i) * 0.5, t, runSpeed: 12 * accel
          });
          drawGlowText(rn.name, rn.x, 810, 220, 32, rn.colA, 'center', 900);
        });
        drawGlowText('KHÔNG AI DÁM DỪNG LẠI!', 960, 175, 1100, 66, '#FFD166', 'center', 900);
        endCamera();
        break;
      }

      // 12. CHATBOT -> EXPLOSIVE METAMORPHOSIS INTO MULTI-TOOL AI AGENT!
      case 'chatbot_to_agent': {
        const camX = sub === 0 ? 520 : lerp(520, 960, easeOutCubic(clamp(lt * 1.3)));
        const camZoom = sub === 0 ? 1.35 : lerp(1.35, 1.0, easeOutCubic(clamp(lt * 1.3)));
        beginCamera(camX, 540, camZoom, 0, (sub === 1 && lt < 0.6) ? 10 * (1 - lt / 0.6) : 0, t);
        drawSky('#09293B', '#115E6B', '#28968D', 35, 61, t);

        // Left: Simple typing Chatbot bubble
        ctx.save(); ctx.translate(480, 540 + Math.sin(t * 2.5) * 10);
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.roundRect(-165, -110, 330, 210, 48); ctx.fill();
        for (let d = 0; d < 3; d++) {
          const dy = Math.sin(t * 7 - d * 0.9) * 10;
          ctx.fillStyle = '#E0F2FE'; ctx.beginPath(); ctx.arc((d - 1) * 60, -5 + dy, 18, 0, Math.PI * 2); ctx.fill();
        }
        drawGlowText('CHATBOT', 0, 165, 320, 38, '#CBD5E1', 'center', 800);
        ctx.restore();

        if (sub === 1) {
          const beamP = easeOutCubic(clamp(lt * 1.8));
          const bx2 = lerp(700, 1160, beamP);
          ctx.strokeStyle = 'rgba(255,209,102,0.50)'; ctx.lineWidth = 22; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(700, 540); ctx.lineTo(bx2, 540); ctx.stroke();
          for (let k = 0; k < 5; k++) {
            const px = lerp(700, bx2, (t * 1.3 + k / 5) % 1);
            ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(px, 540, 16, 0, Math.PI * 2); ctx.fill();
          }
          const ax = 1420, ay = 540;
          const agPop = easeOutBack(clamp((lt - 0.25) * 2.0));
          drawBurstParticles(ax, ay, clamp((lt - 0.25) * 1.4), '#FFD166', '#6EE7B7', 20, 340);
          if (agPop > 0.01) {
            ctx.save(); ctx.translate(ax, ay); ctx.scale(agPop, agPop);
            for (let i = 0; i < 6; i++) {
              const a = t * 1.8 + (i / 6) * Math.PI * 2;
              const ox = Math.cos(a) * 195, oy = Math.sin(a) * 195;
              ctx.fillStyle = i % 2 === 0 ? '#FFD166' : '#6EE7B7';
              ctx.beginPath(); ctx.arc(ox, oy, 24, 0, Math.PI * 2); ctx.fill();
            }
            drawOrbAgent(0, 0, 2.35, '#38BDF8', '#2563EB', 'happy', '', t);
            drawGlowText('AI AGENT TỰ HÀNH ĐỘNG', 0, 260, 520, 40, '#FFD166', 'center', 900);
            ctx.restore();
          }
        }
        endCamera();
        break;
      }

      // 13. AI AGENTS FUTURE (Agents Fly In One-By-One -> Zoom to Derp Agent Conjuring Square Earth!)
      case 'agents_future': {
        const camX = (sub === 2 || sub === 3) ? lerp(960, 1380, easeOutCubic(clamp((lt + (sub === 3 ? 2 : 0)) * 0.9)))
          : (sub === 4 ? lerp(1380, 960, easeOutCubic(clamp(lt * 1.2))) : 960);
        const camY = (sub === 2 || sub === 3) ? lerp(540, 490, easeOutCubic(clamp(lt * 1.1))) : 540;
        const camZoom = (sub === 2 || sub === 3) ? lerp(1.0, 1.38, easeOutCubic(clamp((lt + (sub === 3 ? 2 : 0)) * 0.9)))
          : (sub === 4 ? lerp(1.38, 1.0, easeOutCubic(clamp(lt * 1.2))) : 1.0);
        beginCamera(camX, camY, camZoom, 0, 0, t);

        drawSky('#0B525B', '#14919B', '#9BF6D5', 24, 44, t);
        const sunG = ctx.createRadialGradient(960, 560, 40, 960, 560, 520);
        sunG.addColorStop(0, 'rgba(255, 248, 200, 0.72)'); sunG.addColorStop(1, 'rgba(155, 246, 213, 0)');
        ctx.fillStyle = sunG; ctx.fillRect(-200, -200, W + 400, H + 400);

        drawKurzCloud(290 + st * 10, 220, 1.05, 'rgba(255,255,255,0.68)');
        drawKurzCloud(1600 - st * 10, 210, 1.15, 'rgba(255,255,255,0.58)');
        drawHills(755, 48, 0.0026, 0.4, '#137A7F', '#0B4F59');
        drawHills(845, 32, 0.0034, 1.9, '#0F6A64', '#083D40');
        for (const [tx, ty, sc] of [[180, 835, 1.0], [295, 865, 0.85], [1630, 855, 0.95], [1750, 830, 1.1]]) {
          drawKurzTree(tx, ty, sc, '#6EE7B7', '#10B981', Math.sin(t * 2.5 + tx) * 0.05);
        }

        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(960, 840, 310, 44, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.ellipse(960, 835, 250, 28, 0, 0, Math.PI * 2); ctx.fill();

        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.setLineDash([14, 14]);
        ctx.lineDashOffset = -t * 35;
        ctx.beginPath(); ctx.ellipse(960, 560, 560, 225, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]); ctx.restore();

        const bossPop = easeOutBack(clamp(st * 1.8));
        drawPillPal(960, 725, 2.0 * bossPop, { bodyTop: '#FFD166', bodyBot: '#F59E0B', mood: 'chill', facing: 1, hop: Math.sin(t * 3) * 0.2, t });

        // 4 Agents FLY IN sequentially on sub===1!
        const agents = [
          { x: 430, y: 565, sc: 1.35, c1: '#38BDF8', c2: '#0284C7', mood: 'happy', lbl: 'LẬP TRÌNH', del: 0.0 },
          { x: 690, y: 365, sc: 1.25, c1: '#A78BFA', c2: '#6D28D9', mood: 'happy', lbl: 'PHÂN TÍCH', del: 0.5 },
          { x: 1230, y: 365, sc: 1.25, c1: '#34D399', c2: '#059669', mood: 'happy', lbl: 'VẬN HÀNH', del: 1.0 },
          { x: 1495, y: 565, sc: 1.42, c1: '#FB7185', c2: '#E11D48', mood: 'derp', lbl: 'ẢO GIÁC?!', del: 1.5 },
        ];
        agents.forEach((a, i) => {
          const fly = sub === 0 ? easeOutBack(clamp((st - 1.0 - i * 0.25) * 1.4)) : 1.0;
          if (fly <= 0.01) return;
          const ax = lerp(i < 2 ? -150 : W + 150, a.x, fly);
          const ay = lerp(150, a.y, fly);
          const sc = (i === 3 && (sub === 2 || sub === 3)) ? 1.58 : a.sc;
          drawOrbAgent(ax, ay, sc, a.c1, a.c2, a.mood, a.lbl, t + i * 0.8);
        });

        if (sub >= 2) {
          const sqPop = easeOutBack(clamp(lt * 2.5 + (sub > 2 ? 1 : 0)));
          ctx.save();
          ctx.translate(1685, 415 + Math.sin(t * 4.5) * 12);
          ctx.rotate(t * 1.4); ctx.scale(sqPop, sqPop);
          ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.roundRect(-36, -36, 72, 72, 10); ctx.fill();
          ctx.fillStyle = '#34D399'; ctx.fillRect(-24, -22, 28, 22); ctx.fillRect(4, 6, 22, 18);
          ctx.restore();
          if (sub === 2) drawBurstParticles(1685, 415, clamp(lt * 1.4), '#FB7185', '#FACC15', 14, 150);
        }
        if (sub === 3) {
          drawKurzBubble(1450, 220, 440, 96, 1500, 440, 'TRÁI ĐẤT HÌNH VUÔNG!', '#FFFDF8', '#E11D48', clamp(lt * 3.5));
        }
        if (sub === 4) {
          // Golden productivity wave rippling outward!
          drawBurstParticles(960, 680, (lt * 0.45) % 1, '#FFD166', '#6EE7B7', 20, 750);
        }
        endCamera();
        break;
      }

      // 14. HISTORY OF BUBBLES (Line Draws -> 1840s & 2000 Bubbles INFLATE & POP into Infrastructure!)
      case 'history_bubbles': {
        drawSky('#09102E', '#1B2559', '#312E81', 75, 71, t);
        const lineP = sub === 0 ? easeOutCubic(clamp(lt * 0.9)) : 1.0;
        ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(160, 620); ctx.lineTo(lerp(160, 1760, lineP), 620); ctx.stroke();

        const eras = [
          { x: 380, yr: '1840s', name: 'ĐƯỜNG SẮT', col: '#FFD166', popAt: 0.6 },
          { x: 960, yr: '2000', name: 'DOT-COM & CÁP QUANG', col: '#38BDF8', popAt: 2.8 },
          { x: 1540, yr: '2026', name: 'HẠ TẦNG AI', col: '#34D399', popAt: 99 },
        ];
        eras.forEach((e, i) => {
          const nodePop = easeOutBack(clamp((st - i * 0.35) * 2.0));
          if (nodePop <= 0.01) return;
          ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(e.x, 620, 32 * nodePop, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(e.x, 620, 14 * nodePop, 0, Math.PI * 2); ctx.fill();

          const popped = (sub === 1 && lt > e.popAt) || (sub >= 2 && e.popAt < 10);
          if (popped) {
            const popProg = sub === 1 ? clamp((lt - e.popAt) * 1.4) : 1.0;
            if (popProg < 1) drawBurstParticles(e.x, 385, popProg, '#FB7185', e.col, 18, 220);
            ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)'; ctx.lineWidth = 5; ctx.setLineDash([14, 16]);
            ctx.beginPath(); ctx.arc(e.x, 385, 118, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
            drawGlowText('HẠ TẦNG Ở LẠI', e.x, 385, 220, 26, e.col, 'center', 900);
          } else {
            const br = (112 + Math.sin(t * 4 + i) * 10) * nodePop;
            const bg = ctx.createRadialGradient(e.x - 30, 355, 10, e.x, 385, Math.max(10, br));
            bg.addColorStop(0, 'rgba(255,255,255,0.68)'); bg.addColorStop(1, e.col + '55');
            ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(e.x, 385, br, 0, Math.PI * 2); ctx.fill();
            drawGlowText(e.yr, e.x, 385, 200, 42, '#FFFFFF', 'center', 900);
          }
          drawGlowText(e.yr, e.x, 700, 260, 42, e.col, 'center', 900);
          drawGlowText(e.name, e.x, 755, 380, 26, '#E2E8F0', 'center', 800);
        });
        break;
      }

      // 15. GRAND ORBITAL SUNRISE FINALE (Slow Majestic Pull-Back + Golden Dawn + Fiber Network!)
      case 'orbit_finale':
      default: {
        const pull = easeInOutCubic(clamp(st / 18));
        beginCamera(W / 2, 560, lerp(1.18, 1.0, pull), 0, 0, t);
        drawSky('#050A1F', '#0C1740', '#182D6B', 120, 81, t);

        const ey = lerp(1800, 1700, pull);
        const glow = ctx.createRadialGradient(W / 2, ey, 720, W / 2, ey, 1180);
        glow.addColorStop(0, 'rgba(56, 217, 255, 0.90)');
        glow.addColorStop(0.35, 'rgba(255, 209, 102, 0.55)');
        glow.addColorStop(1, 'rgba(5, 10, 31, 0)');
        ctx.fillStyle = glow; ctx.fillRect(-200, 340, W + 400, 840);

        const earth = ctx.createRadialGradient(W / 2, ey - 100, 200, W / 2, ey, 940);
        earth.addColorStop(0, '#0EA5E9'); earth.addColorStop(0.75, '#0369A1'); earth.addColorStop(1, '#082F49');
        ctx.fillStyle = earth;
        ctx.beginPath(); ctx.arc(W / 2, ey, 900, Math.PI * 1.15, Math.PI * 1.85); ctx.closePath(); ctx.fill();

        for (let i = 0; i < 5; i++) {
          ctx.strokeStyle = i % 2 === 1 ? '#FFD166' : '#38BDF8';
          ctx.lineWidth = 4;
          const x1 = 220 + i * 140, x2 = 1700 - i * 140;
          ctx.beginPath();
          ctx.moveTo(x1, 965);
          ctx.quadraticCurveTo(W / 2, 630 + i * 48 + Math.sin(t * 2 + i) * 14, x2, 965);
          ctx.stroke();
          const u = (t * 0.55 + i * 0.21) % 1;
          const px = lerp(x1, x2, u);
          const py = 965 - Math.sin(u * Math.PI) * (270 - i * 42);
          ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
        }

        if (sub >= 1) {
          const tp = easeOutCubic(clamp((lt + (sub - 1) * 3) * 0.8));
          ctx.globalAlpha = tp;
          drawGlowText('BONG BÓNG CÓ THỂ VỠ,', W / 2, 305 - (1 - tp) * 24, 1440, 74, '#FFFFFF', 'center', 900);
          drawGlowText('NHƯNG HẠ TẦNG SẼ Ở LẠI.', W / 2, 398 - (1 - tp) * 24, 1440, 78, '#FFD166', 'center', 900);
          ctx.globalAlpha = 1;
        }
        if (sub >= 3) {
          drawGlowText('Bong bóng thế kỷ hay bình minh kỷ nguyên mới? Bình luận bên dưới nhé!', W / 2, 505, 1340, 30, '#BAE6FD', 'center', 700);
        }
        endCamera();
        break;
      }
    }
  }

  function findCut(t) {
    if (!TIMELINE || !TIMELINE.cuts.length) return null;
    const cuts = TIMELINE.cuts;
    for (let i = 0; i < cuts.length; i++) {
      if (t < cuts[i].end || i === cuts.length - 1) {
        // Compute sceneStart (start time of first contiguous cut with same scene)
        let sIdx = i;
        while (sIdx > 0 && cuts[sIdx - 1].scene === cuts[i].scene && cuts[sIdx - 1].chapter === cuts[i].chapter) {
          sIdx--;
        }
        return { cut: cuts[i], idx: i, sceneStart: cuts[sIdx].start };
      }
    }
    return { cut: cuts[cuts.length - 1], idx: cuts.length - 1, sceneStart: cuts[cuts.length - 1].start };
  }

  window.seek = function (t) {
    ctx.clearRect(0, 0, W, H);
    const hit = findCut(t);
    if (!hit) return;
    const { cut, idx, sceneStart } = hit;
    const lt = Math.max(0, t - cut.start);
    const dur = Math.max(0.1, cut.end - cut.start);
    const st = Math.max(0, t - sceneStart);

    renderScene(cut.scene, cut.sub, t, lt, dur, st);

    // Kurzgesagt Circular Iris Wipe Transition when entering a NEW scene!
    const prev = idx > 0 ? TIMELINE.cuts[idx - 1] : null;
    if (prev && prev.scene !== cut.scene && lt < 0.36) {
      const tp = easeOutCubic(lt / 0.36);
      const maxR = Math.hypot(W / 2, H / 2) * 1.1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(W / 2, H / 2, tp * maxR, 0, Math.PI * 2, true);
      ctx.fillStyle = '#090E24';
      ctx.fill('evenodd');
      // Glowing cyan/gold iris ring edge!
      ctx.strokeStyle = 'rgba(56, 217, 255, 0.7)';
      ctx.lineWidth = Math.max(2, 16 * (1 - tp));
      ctx.beginPath(); ctx.arc(W / 2, H / 2, tp * maxR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    if (t < 0.35) {
      ctx.fillStyle = `rgba(8, 12, 30, ${1 - t / 0.35})`;
      ctx.fillRect(0, 0, W, H);
    } else if (TIMELINE && t > TIMELINE.duration - 0.6) {
      const a = clamp((t - (TIMELINE.duration - 0.6)) / 0.6);
      ctx.fillStyle = `rgba(8, 12, 30, ${a})`;
      ctx.fillRect(0, 0, W, H);
    }
  };

  async function init() {
    const res = await fetch('build/timeline_ai_16x9.json');
    TIMELINE = await res.json();
    window.TIMELINE = TIMELINE;
    window.seek(0);
    return true;
  }

  window.ready = init();
})();

// ============================================================================
// VÌ SAO BẠN MẤT TẬP TRUNG VÌ XEM NỘI DUNG NGẮN? — 9:16 STUDIO ENGINE
// Applies ALL Kurzgesagt × HyperFrames × Vox Studio Laws:
//   - 85/10/5 Color Rationing + WCAG AAA Contrast
//   - Offline Baloo 2 (800) + Nunito (700) Vietnamese Typography
//   - ZERO fake idle Math.sin(t) bobbing (elements land & hold still!)
//   - Continuous Camera Travel + Motivated Match-Cuts + 3-Layer Parallax
//   - 12fps Tactile Accent Details + 30fps Silky Camera
// ============================================================================
(function () {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const W = 1080, H = 1920;

  const DISPLAY = '"Baloo 2", sans-serif';
  const BODY = '"Nunito", sans-serif';

  // Locked 85/10/5 Design Tokens (WCAG AAA verified!)
  const TOKENS = {
    bgDeep: '#0B122B',
    bgMid: '#152047',
    bgAlert: '#240A1E',
    bgCalm: '#072E2B',
    textLight: '#F8FAFC',
    textMuted: '#CBD5E1',
    gold: '#FFD166',
    coral: '#FF5C7A',
    coralSoft: '#FF8FA3',
    mint: '#34D399',
    cyan: '#38BDF8',
  };

  let TIMELINE = null;

  function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutExpo(t) { const x = clamp(t); return x === 1 ? 1 : 1 - Math.pow(2, -10 * x); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t), 3); }
  function easeInOutCubic(t) { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1, x = clamp(t);
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function fitText(ctx, text, x, y, maxW, baseSize, weight = 800, family = DISPLAY, align = 'center') {
    let size = baseSize;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    while (size > 14) {
      ctx.font = `${weight} ${size}px ${family}`;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 2;
    }
    ctx.fillText(text, x, y);
  }

  function beginCamera(cx = W / 2, cy = H / 2, zoom = 1, shake = 0, t = 0) {
    ctx.save();
    const sx = shake > 0 ? Math.sin(t * 85) * shake : 0;
    const sy = shake > 0 ? Math.cos(t * 97) * shake : 0;
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
  }
  function endCamera() { ctx.restore(); }

  // Deterministic 12fps tactile spark burst (animate on twos!)
  function drawTactileSparks(x, y, progress, col = TOKENS.gold, count = 12, maxR = 160) {
    if (progress <= 0 || progress >= 1) return;
    // Quantize to 12fps steps for handcrafted Vox/Kurzgesagt feel
    const q = Math.floor(progress * 10) / 10;
    const p = easeOutCubic(q);
    ctx.save();
    ctx.globalAlpha = 1 - q;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, 10 * (1 - p));
    ctx.beginPath(); ctx.arc(x, y, p * maxR, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r1 = p * maxR * 0.72;
      const r2 = p * maxR * 1.15;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Original Adorable Lineless Brain Mascot (Kurzgesagt flat crescent shading!)
  function drawBrainMascot(x, y, sc, opts = {}) {
    const {
      mood = 'happy', // 'happy' | 'overload' | 'sleepy' | 'cool'
      squash = 0,
      tint = 0,       // 0 = soft pink, 1 = overheated red
      sunglassesDrop = 0,
      t = 0
    } = opts;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc * (1 + squash * 0.14), sc * (1 - squash * 0.12));

    // Soft ground shadow
    ctx.fillStyle = 'rgba(4, 8, 22, 0.30)';
    ctx.beginPath(); ctx.ellipse(0, 118, 112, 22, 0, 0, Math.PI * 2); ctx.fill();

    // Sculpted lineless brain lobes (overlapping soft circles, NO black outline!)
    const colA = tint > 0.5 ? '#FF5C7A' : '#FF8FA3';
    const colB = tint > 0.5 ? '#BE123C' : '#F43F5E';
    const g = ctx.createLinearGradient(-110, -100, 110, 100);
    g.addColorStop(0, colA); g.addColorStop(1, colB);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(-62, -26, 66, 0, Math.PI * 2);
    ctx.arc(62, -26, 66, 0, Math.PI * 2);
    ctx.arc(-50, 32, 58, 0, Math.PI * 2);
    ctx.arc(50, 32, 58, 0, Math.PI * 2);
    ctx.arc(0, -48, 68, 0, Math.PI * 2);
    ctx.arc(0, 26, 66, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cream rim highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath(); ctx.arc(-44, -66, 26, 0, Math.PI * 2); ctx.fill();

    // Brain wrinkle groove accents (soft darker tone, lineless)
    ctx.strokeStyle = 'rgba(136, 19, 55, 0.35)';
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-56, -34, 24, 0.4, 2.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(56, -34, 24, 0.8, 2.7); ctx.stroke();

    // Cute Face!
    if (mood === 'overload') {
      // Spiral / wide stressed eyes + open shocked mouth
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-36, -6, 24, 0, Math.PI * 2); ctx.arc(36, -6, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(-36, -6, 7, 0, Math.PI * 2); ctx.arc(36, -6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4C0519';
      ctx.beginPath(); ctx.ellipse(0, 44, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    } else if (mood === 'sleepy') {
      // Heavy droopy eyelids + big yawn!
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-36, -4, 20, 0, Math.PI); ctx.arc(36, -4, 20, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(-36, 4, 6, 0, Math.PI * 2); ctx.arc(36, 4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#881337';
      ctx.beginPath(); ctx.ellipse(0, 48, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // Crisp happy eyes
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(-36, -6, 12, 0, Math.PI * 2); ctx.arc(36, -6, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-40, -10, 4.5, 0, Math.PI * 2); ctx.arc(32, -10, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 26, 22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }

    // Cool Sunglasses drop-in on 'cool' mood!
    if (mood === 'cool' && sunglassesDrop > 0.01) {
      const sy = lerp(-150, -24, easeOutBack(sunglassesDrop));
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-78, sy, 68, 38, 12);
      ctx.roundRect(10, sy, 68, 38, 12);
      ctx.fill();
      ctx.fillRect(-14, sy + 10, 28, 8);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(-66, sy + 8, 22, 8);
      ctx.fillRect(22, sy + 8, 22, 8);
    }

    ctx.restore();
  }

  function renderScene(scene, sub, t, lt, dur, st) {
    const p = clamp(lt / Math.max(dur, 0.1));

    switch (scene) {
      // ======================================================================
      // 1. PHONE HOOK (Swipe Cards -> Match-Cut Zoom THROUGH Screen!)
      // ======================================================================
      case 'phone_hook': {
        // Match-cut zoom straight into the phone screen in final 0.55s!
        const zoomP = clamp((lt - (dur - 0.55)) / 0.55);
        const camZoom = lerp(1.0, 2.8, easeInOutCubic(zoomP));
        beginCamera(W / 2, H / 2 + 40, camZoom, 0, t);

        // 85% Calm Deep Navy Background
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, TOKENS.bgDeep); bg.addColorStop(1, TOKENS.bgMid);
        ctx.fillStyle = bg; ctx.fillRect(-300, -300, W + 600, H + 600);

        // Phone bezel landing cleanly with expo.out (holds STILL once landed!)
        const phoneEnter = easeOutExpo(clamp(lt * 2.2));
        const py = lerp(H + 400, 1020, phoneEnter);

        ctx.save();
        ctx.translate(W / 2, py);
        // Subtle glow behind phone
        const gl = ctx.createRadialGradient(0, 0, 80, 0, 0, 480);
        gl.addColorStop(0, 'rgba(255, 209, 102, 0.22)'); gl.addColorStop(1, 'rgba(11, 18, 43, 0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, 480, 0, Math.PI * 2); ctx.fill();

        // Phone outer body
        ctx.fillStyle = '#1E293B';
        ctx.beginPath(); ctx.roundRect(-275, -490, 550, 980, 64); ctx.fill();
        // Phone screen clip
        ctx.save();
        ctx.beginPath(); ctx.roundRect(-248, -455, 496, 910, 46); ctx.clip();
        ctx.fillStyle = '#0F172A'; ctx.fillRect(-248, -455, 496, 910);

        // 4 Rapidly Swiping Short-Video Cards (triggered at exact 0.35s, 1.10s, 2.15s!)
        const swipeIdx =
          easeOutExpo(clamp((lt - 0.35) / 0.32)) +
          easeOutExpo(clamp((lt - 1.10) / 0.32)) +
          easeOutExpo(clamp((lt - 2.15) / 0.32));

        const cards = [
          { col: '#1E3A8A', acc: '#38BDF8', tag: 'CLIP #1 · 0:15' },
          { col: '#581C87', acc: '#FFD166', tag: 'CLIP #12 · 0:12' },
          { col: '#881337', acc: '#FF8FA3', tag: 'CLIP #47 · 0:09' },
          { col: '#0F172A', acc: '#FFD166', tag: 'CLIP #99 · ...' },
        ];
        cards.forEach((c, idx) => {
          const cy = (idx - swipeIdx) * 910;
          ctx.fillStyle = c.col; ctx.fillRect(-248, cy - 455, 496, 910);
          // Minimalist play circle & video waveform bars
          ctx.fillStyle = c.acc;
          ctx.beginPath(); ctx.arc(0, cy - 40, 88, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0B122B';
          ctx.beginPath(); ctx.moveTo(-22, cy - 72); ctx.lineTo(42, cy - 40); ctx.lineTo(-22, cy - 8); ctx.closePath(); ctx.fill();
          // Right-side like/comment dots
          for (let d = 0; d < 3; d++) {
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.beginPath(); ctx.arc(192, cy + 120 + d * 82, 24, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#F8FAFC';
          fitText(ctx, c.tag, -210, cy + 340, 340, 32, 800, DISPLAY, 'left');
        });
        ctx.restore();
        ctx.restore();

        endCamera();
        break;
      }

      // ======================================================================
      // 2. DOPAMINE SLOT MACHINE INSIDE THE BRAIN (Physical Lever + Coin Shower!)
      // ======================================================================
      case 'slot_brain': {
        // Starts zoomed in from the Match-Cut and settles cleanly to 1.0!
        const camZoom = sub === 0 ? lerp(1.32, 1.0, easeOutExpo(clamp(lt * 2.4))) : 1.0;
        const shake = (sub === 0 && lt > 1.38 && lt < 1.65) ? 10 * (1 - (lt - 1.38) / 0.27) : 0;
        beginCamera(W / 2, H / 2, camZoom, shake, t);

        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0D1536'); bg.addColorStop(1, '#1A1C4B');
        ctx.fillStyle = bg; ctx.fillRect(-200, -200, W + 400, H + 400);

        // Slot Machine Cabinet (lands cleanly & holds STILL!)
        const mx = W / 2, my = 1040;
        ctx.fillStyle = '#1E2A5E';
        ctx.beginPath(); ctx.roundRect(mx - 360, my - 340, 720, 680, 56); ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.roundRect(mx - 310, my - 375, 620, 56, 28); ctx.fill();
        ctx.fillStyle = '#0B122B';
        fitText(ctx, 'JACKPOT · 3 GIÂY', mx, my - 347, 560, 30, 800, DISPLAY, 'center');

        // Physical Side Lever pulling down at lt = 0.25s with back.out weight!
        const pull = sub === 0
          ? (lt < 0.25 ? 0 : (lt < 0.55 ? easeOutBack((lt - 0.25) / 0.30) : Math.max(0, 1 - (lt - 0.55) / 0.35)))
          : 0;
        const leverY = lerp(my - 190, my + 120, pull);
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 24; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx + 360, my - 20); ctx.lineTo(mx + 425, my - 20); ctx.lineTo(mx + 425, leverY); ctx.stroke();
        ctx.fillStyle = TOKENS.coral;
        ctx.beginPath(); ctx.arc(mx + 425, leverY, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(mx + 412, leverY - 14, 14, 0, Math.PI * 2); ctx.fill();

        // Custom 100% Lineless Vector Icons (ZERO system emojis!)
        function drawSlotIcon(kind, ix, iy, sc = 1) {
          ctx.save();
          ctx.translate(ix, iy); ctx.scale(sc, sc);
          if (kind === 0) {
            // Sculpted Kurzgesagt Flame (coral outer + golden core)
            ctx.fillStyle = '#FF5C7A';
            ctx.beginPath();
            ctx.moveTo(0, -56);
            ctx.bezierCurveTo(38, -22, 48, 16, 26, 44);
            ctx.bezierCurveTo(14, 56, -14, 56, -26, 44);
            ctx.bezierCurveTo(-48, 16, -38, -22, 0, -56);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#FFD166';
            ctx.beginPath();
            ctx.moveTo(0, -24);
            ctx.bezierCurveTo(22, -4, 24, 20, 12, 36);
            ctx.bezierCurveTo(4, 44, -4, 44, -12, 36);
            ctx.bezierCurveTo(-24, 20, -22, -4, 0, -24);
            ctx.closePath(); ctx.fill();
          } else if (kind === 1) {
            // Crisp Lineless Social Heart (coral-pink with glossy rim!)
            ctx.fillStyle = '#FF5C7A';
            ctx.beginPath();
            ctx.moveTo(0, 48);
            ctx.bezierCurveTo(-56, 12, -58, -36, -24, -44);
            ctx.bezierCurveTo(-8, -48, 0, -32, 0, -22);
            ctx.bezierCurveTo(0, -32, 8, -48, 24, -44);
            ctx.bezierCurveTo(58, -36, 56, 12, 0, 48);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.32)';
            ctx.beginPath(); ctx.ellipse(-20, -22, 10, 6, -0.5, 0, Math.PI * 2); ctx.fill();
          } else {
            // Sharp Luminous Dopamine Lightning Bolt!
            ctx.fillStyle = '#FFD166';
            ctx.beginPath();
            ctx.moveTo(10, -56); ctx.lineTo(-32, 6); ctx.lineTo(2, 6);
            ctx.lineTo(-12, 56); ctx.lineTo(34, -10); ctx.lineTo(0, -10);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }

        // 3 Reels spinning and locking cleanly at 0.90s, 1.15s, 1.40s!
        const lockTimes = [0.90, 1.15, 1.40];
        for (let r = 0; r < 3; r++) {
          const rx = mx - 210 + r * 210;
          ctx.fillStyle = '#0B122B';
          ctx.beginPath(); ctx.roundRect(rx - 86, my - 180, 172, 230, 26); ctx.fill();
          const locked = sub >= 1 || lt >= lockTimes[r];
          ctx.save();
          ctx.beginPath(); ctx.roundRect(rx - 86, my - 180, 172, 230, 26); ctx.clip();
          if (!locked && lt > 0.25) {
            const offset = ((t * 1400 + r * 90) % 240) - 120;
            drawSlotIcon((Math.floor(t * 18) + r) % 3, rx, my - 65 + offset, 0.92);
          } else {
            const bounce = sub === 0 ? easeOutBack(clamp((lt - lockTimes[r]) * 5)) : 1;
            drawSlotIcon(r, rx, my - 65, bounce);
          }
          ctx.restore();
        }

        // Jackpot Coin Fountain erupting on sub===1! (custom vector bolt on coin!)
        if (sub === 1) {
          drawTactileSparks(mx, my + 240, clamp(lt * 1.3), TOKENS.gold, 14, 240);
          for (let k = 0; k < 14; k++) {
            const u = (lt * 1.15 + k / 14) % 1;
            const dir = (k % 2 === 0 ? 1 : -1) * (120 + (k * 37) % 280);
            const cx = mx + dir * u;
            const cy = my + 190 - Math.sin(u * Math.PI) * 260 + u * u * 360;
            ctx.fillStyle = TOKENS.gold;
            ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0B122B';
            ctx.beginPath();
            ctx.moveTo(cx + 3, cy - 14); ctx.lineTo(cx - 9, cy + 2); ctx.lineTo(cx, cy + 2);
            ctx.lineTo(cx - 3, cy + 14); ctx.lineTo(cx + 9, cy - 2); ctx.lineTo(cx, cy - 2);
            ctx.closePath(); ctx.fill();
          }
          // Live Rising Dopamine Bar at bottom!
          const fillW = 580 * easeOutCubic(p);
          ctx.fillStyle = '#0B122B'; ctx.beginPath(); ctx.roundRect(mx - 290, my + 170, 580, 48, 24); ctx.fill();
          ctx.fillStyle = TOKENS.gold; ctx.beginPath(); ctx.roundRect(mx - 290, my + 170, fillW, 48, 24); ctx.fill();
        }
        endCamera();
        break;
      }

      // ======================================================================
      // 3. NEURAL HIGHWAY — CONTINUOUS CAMERA PAN + 3-LAYER Z-SPACE PARALLAX!
      // ======================================================================
      case 'neural_rush': {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0B122B'); bg.addColorStop(1, '#1E113A');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // Camera travels continuously horizontally across a wide neural world!
        const travel = easeInOutCubic(p) * 1400;

        // LAYER 1 (0.2x Far Parallax): Distant soft synaptic nodes
        ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
        for (let i = 0; i < 8; i++) {
          const nx = (i * 340 - travel * 0.2 + 2400) % 2400 - 200;
          const ny = 420 + (i % 3) * 420;
          ctx.beginPath(); ctx.arc(nx, ny, 78, 0, Math.PI * 2); ctx.fill();
        }

        // LAYER 2 (1.0x Midground): Glowing Neural Highway + Rapid 3s Dopamine Pulses!
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.28)'; ctx.lineWidth = 34; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-100, 1040); ctx.bezierCurveTo(360, 860, 720, 1220, W + 100, 1040); ctx.stroke();
        ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(-100, 1040); ctx.bezierCurveTo(360, 860, 720, 1220, W + 100, 1040); ctx.stroke();

        // High-speed golden Dopamine orbs racing along the wire!
        for (let k = 0; k < 6; k++) {
          const u = (lt * 0.95 + k / 6) % 1;
          const ox = lerp(-80, W + 80, u);
          const oy = 1040 - Math.sin(u * Math.PI * 2) * 95;
          ctx.fillStyle = TOKENS.gold; ctx.beginPath(); ctx.arc(ox, oy, 32, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFFBEB'; ctx.beginPath(); ctx.arc(ox - 9, oy - 9, 10, 0, Math.PI * 2); ctx.fill();
        }

        // Rising Tolerance Threshold Line climbing upward!
        const lineY = lerp(1360, 760, easeOutExpo(p));
        ctx.strokeStyle = TOKENS.coral; ctx.lineWidth = 8; ctx.setLineDash([22, 16]);
        ctx.beginPath(); ctx.moveTo(80, lineY); ctx.lineTo(W - 80, lineY); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = TOKENS.coralSoft;
        fitText(ctx, 'NGƯỠNG CHÁN ĐANG TĂNG ▲', W / 2, lineY - 40, 820, 34, 800, DISPLAY, 'center');

        // LAYER 3 (3.0x Blurred Foreground Occluder — HyperFrames Depth Secret!)
        const fgX = W + 240 - p * 2200;
        ctx.save();
        ctx.filter = 'blur(18px)';
        ctx.fillStyle = 'rgba(8, 12, 30, 0.72)';
        ctx.beginPath(); ctx.roundRect(fgX, 260, 150, 1480, 75); ctx.fill();
        ctx.restore();
        break;
      }

      // ======================================================================
      // 4. OVERLOAD 10× (Overheated Lineless Brain + Vertical Gauge Slam!)
      // ======================================================================
      case 'overload': {
        const shake = lt < 0.65 ? 14 * (1 - lt / 0.65) : 0;
        beginCamera(W / 2, H / 2, lerp(1.08, 1.0, easeOutExpo(clamp(lt * 2))), shake, t);

        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, TOKENS.bgAlert); bg.addColorStop(1, '#3D0B28');
        ctx.fillStyle = bg; ctx.fillRect(-200, -200, W + 400, H + 400);

        // Steam bursts shooting out of the Brain's ears (12fps tactile feel!)
        const q = Math.floor((lt * 12)) % 6;
        for (const dir of [-1, 1]) {
          ctx.fillStyle = 'rgba(255, 228, 230, 0.78)';
          ctx.beginPath(); ctx.arc(W / 2 + dir * (220 + q * 24), 920 - q * 16, 36 + q * 5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(W / 2 + dir * (280 + q * 32), 870 - q * 24, 24 + q * 4, 0, Math.PI * 2); ctx.fill();
        }

        drawBrainMascot(W / 2, 1020, 1.85, {
          mood: 'overload', tint: 1.0,
          squash: lt < 0.35 ? Math.sin(lt * 18) * 0.45 : 0, t
        });

        // Clean Vertical Tolerance Bar hitting 10x!
        const barH = 420 * easeOutExpo(clamp(lt * 1.4));
        ctx.fillStyle = 'rgba(11, 18, 43, 0.65)';
        ctx.beginPath(); ctx.roundRect(W / 2 - 280, 1340, 560, 56, 28); ctx.fill();
        ctx.fillStyle = TOKENS.coral;
        ctx.beginPath(); ctx.roundRect(W / 2 - 280, 1340, (barH / 420) * 560, 56, 28); ctx.fill();

        endCamera();
        break;
      }

      // ======================================================================
      // 5. BORING BOOK -> SLEEPY BRAIN SLAMS RED ALARM BUTTON ("CHÁN QUÁ!!")
      // ======================================================================
      case 'boring_book': {
        const slam = sub === 1 ? clamp((lt - 0.35) / 0.25) : 0;
        const shake = (sub === 1 && lt >= 0.35 && lt < 0.80) ? 16 * (1 - (lt - 0.35) / 0.45) : 0;
        beginCamera(W / 2, H / 2, 1.0, shake, t);

        // Quiet muted slate study room
        ctx.fillStyle = '#111A38'; ctx.fillRect(-100, -100, W + 200, H + 200);
        // Desk surface
        ctx.fillStyle = '#1E293B'; ctx.fillRect(-100, 1240, W + 200, 740);

        // Open Book on desk (lands cleanly on sub===0!)
        const bookIn = sub === 0 ? easeOutExpo(clamp(lt * 2.4)) : 1.0;
        ctx.save();
        ctx.translate(W / 2, lerp(1650, 1210, bookIn));
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath(); ctx.roundRect(-290, -45, 284, 90, 12); ctx.roundRect(6, -45, 284, 90, 12); ctx.fill();
        ctx.fillStyle = '#94A3B8';
        for (let ly = -22; ly <= 22; ly += 18) {
          ctx.fillRect(-250, ly, 200, 6);
          ctx.fillRect(46, ly, 200, 6);
        }
        ctx.restore();

        // Painfully slow reading progress bar crawling at 0.5%
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath(); ctx.roundRect(220, 1360, 640, 26, 13); ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath(); ctx.roundRect(220, 1360, 32 + p * 28, 26, 13); ctx.fill();

        // Sleepy Brain Mascot sitting above book!
        drawBrainMascot(W / 2, 870, 1.55, {
          mood: sub === 1 && lt > 0.35 ? 'overload' : 'sleepy',
          tint: sub === 1 && lt > 0.35 ? 1 : 0,
          squash: (sub === 1 && lt >= 0.35 && lt < 0.65) ? 0.55 : 0, t
        });

        // GIANT RED ALARM BUTTON pops up & gets SLAMMED on sub===1!
        if (sub === 1) {
          const btnPop = easeOutBack(clamp(lt * 3.5));
          const press = slam > 0 ? Math.sin(slam * Math.PI) * 28 : 0;
          ctx.save();
          ctx.translate(W / 2, 1570);
          ctx.scale(btnPop, btnPop);
          // Button base
          ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(-210, 12, 420, 74, 30); ctx.fill();
          // Red dome button depressed on press!
          ctx.fillStyle = TOKENS.coral;
          ctx.beginPath(); ctx.roundRect(-175, -58 + press, 350, 96 - press * 0.5, 42); ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          fitText(ctx, 'CHÁN QUÁ!!', 0, -10 + press * 0.5, 310, 44, 800, DISPLAY, 'center');
          ctx.restore();
          if (lt >= 0.35) drawTactileSparks(W / 2, 1520, clamp((lt - 0.35) * 1.8), TOKENS.coral, 14, 260);
        }
        endCamera();
        break;
      }

      // ======================================================================
      // 6. KINETIC TRUTH (Ultra-clean stage for GSAP Kinetic Typography!)
      // ======================================================================
      case 'kinetic_truth': {
        ctx.fillStyle = TOKENS.bgDeep; ctx.fillRect(0, 0, W, H);
        // Subtle radial focus spotlight
        const sp = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 620);
        sp.addColorStop(0, 'rgba(56, 189, 248, 0.16)'); sp.addColorStop(1, 'rgba(11, 18, 43, 0)');
        ctx.fillStyle = sp; ctx.fillRect(0, 0, W, H);

        // Single clean animated ECG/speed line drawing across the center-lower area
        const drawX = lerp(120, W - 120, easeOutExpo(p));
        ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(120, 1240);
        for (let x = 120; x <= drawX; x += 12) {
          const mid = Math.abs(x - W / 2);
          const spike = mid < 90 ? Math.sin((x - W / 2) * 0.07) * 90 * (1 - mid / 90) : 0;
          ctx.lineTo(x, 1240 - spike);
        }
        ctx.stroke();
        break;
      }

      // ======================================================================
      // 7. MORNING RESET (Emerald-Mint Calm + Cool Brain + Radiant Lightbulb!)
      // ======================================================================
      case 'morning_reset':
      default: {
        // Shape-flood expansion from center into peaceful Morning Mint!
        const flood = sub === 0 ? easeOutExpo(clamp(lt * 2.2)) : 1.0;
        ctx.fillStyle = TOKENS.bgDeep; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.beginPath(); ctx.arc(W / 2, H / 2, flood * 1400, 0, Math.PI * 2); ctx.clip();
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, TOKENS.bgCalm); bg.addColorStop(1, '#115E59');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // Warm morning sunrise halo behind Brain
        const sun = ctx.createRadialGradient(W / 2, 1020, 40, W / 2, 1020, 520);
        sun.addColorStop(0, 'rgba(52, 211, 153, 0.35)'); sun.addColorStop(1, 'rgba(7, 46, 43, 0)');
        ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);

        // Sleeping Face-Down Phone cleanly tucked on the bottom-left
        ctx.fillStyle = '#0F172A';
        ctx.beginPath(); ctx.roundRect(W / 2 - 210, 1340, 420, 68, 24); ctx.fill();
        ctx.fillStyle = TOKENS.mint;
        fitText(ctx, 'ĐIỆN THOẠI TẠM NGHỈ · 20 PHÚT', W / 2, 1374, 380, 24, 700, BODY, 'center');

        // Cool Brain Mascot putting on sunglasses on sub===1!
        const sgDrop = sub === 1 ? clamp(lt * 2.5) : 0;
        drawBrainMascot(W / 2, 1060, 1.75, {
          mood: sub === 1 ? 'cool' : 'happy',
          sunglassesDrop: sgDrop, t
        });

        // Radiant Golden Lightbulb POPS ON above Brain on sub===1!
        if (sub === 1) {
          const bulbPop = easeOutBack(clamp((lt - 0.18) * 3.0));
          if (bulbPop > 0.01) {
            ctx.save();
            ctx.translate(W / 2, 660);
            ctx.scale(bulbPop, bulbPop);
            const lg = ctx.createRadialGradient(0, 0, 16, 0, 0, 180);
            lg.addColorStop(0, 'rgba(255, 209, 102, 0.72)'); lg.addColorStop(1, 'rgba(255, 209, 102, 0)');
            ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 180, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = TOKENS.gold;
            ctx.beginPath(); ctx.arc(0, -14, 58, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.roundRect(-28, 30, 56, 36, 10); ctx.fill();
            ctx.fillStyle = '#334155';
            ctx.beginPath(); ctx.roundRect(-24, 62, 48, 22, 8); ctx.fill();
            ctx.restore();
            drawTactileSparks(W / 2, 646, clamp((lt - 0.22) * 1.4), TOKENS.gold, 12, 190);
          }
        }
        ctx.restore();
        break;
      }
    }
  }

  function findCut(t) {
    if (!TIMELINE || !TIMELINE.cuts.length) return null;
    const cuts = TIMELINE.cuts;
    for (let i = 0; i < cuts.length; i++) {
      if (t < cuts[i].end || i === cuts.length - 1) {
        let sIdx = i;
        while (sIdx > 0 && cuts[sIdx - 1].scene === cuts[i].scene) sIdx--;
        return { cut: cuts[i], idx: i, sceneStart: cuts[sIdx].start };
      }
    }
    return { cut: cuts[cuts.length - 1], idx: cuts.length - 1, sceneStart: cuts[cuts.length - 1].start };
  }

  window.seek = function (t) {
    ctx.clearRect(0, 0, W, H);
    const hit = findCut(t);
    if (!hit) return;
    const { cut, sceneStart } = hit;
    const lt = Math.max(0, t - cut.start);
    const dur = Math.max(0.1, cut.end - cut.start);
    const st = Math.max(0, t - sceneStart);
    renderScene(cut.scene, cut.sub, t, lt, dur, st);

    if (t < 0.20) {
      ctx.fillStyle = `rgba(11, 18, 43, ${1 - t / 0.20})`;
      ctx.fillRect(0, 0, W, H);
    } else if (TIMELINE && t > TIMELINE.duration - 0.40) {
      ctx.fillStyle = `rgba(7, 46, 43, ${clamp((t - (TIMELINE.duration - 0.40)) / 0.40)})`;
      ctx.fillRect(0, 0, W, H);
    }
  };

  async function init() {
    await document.fonts.ready;
    const res = await fetch('build/timeline_focus_9x16.json');
    TIMELINE = await res.json();
    window.TIMELINE = TIMELINE;
    window.seek(0);
    return true;
  }

  window.ready = init();
})();

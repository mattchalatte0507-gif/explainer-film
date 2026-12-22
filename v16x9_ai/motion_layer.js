// ============================================================================
// HYPERFRAMES-STYLE GSAP KINETIC TYPOGRAPHY & MOTION GRAPHICS LAYER
// Driven deterministically by GSAP master timeline synced to window.seek(t)
// ============================================================================
(function () {
  const layer = document.getElementById('motion-layer');
  const svg = document.getElementById('hf-svg');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  let masterTL = null;

  function el(tag, cls, parent = layer) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    parent.appendChild(node);
    return node;
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    svg.appendChild(node);
    return node;
  }

  // 1. 3D Masked Kinetic Typography Slam (word-by-word stagger + optional underline)
  function addKineticPhrase(tl, start, dur, tokens, opts = {}) {
    const {
      x = 960, y = 140, width = 1480, fontSize = 68,
      underlineCol = null
    } = opts;

    const wrap = el('div', 'hf-kinetic-wrap');
    wrap.style.left = `${x - width / 2}px`;
    wrap.style.top = `${y - fontSize * 0.8}px`;
    wrap.style.width = `${width}px`;

    const wordEls = tokens.map(tk => {
      const mask = el('span', 'hf-word-mask', wrap);
      const w = el('span', `hf-word ${tk.style || ''}`, mask);
      w.style.fontSize = `${tk.size || fontSize}px`;
      w.style.color = tk.color || '#FFFFFF';
      w.textContent = tk.text;
      return w;
    });

    // Optional self-drawing SVG kinetic underline!
    let line = null;
    if (underlineCol) {
      const lw = Math.min(540, width * 0.42);
      const pathD = `M ${x - lw / 2} ${y + fontSize * 0.65} Q ${x} ${y + fontSize * 0.50} ${x + lw / 2} ${y + fontSize * 0.68}`;
      line = svgEl('path', {
        d: pathD, fill: 'none', stroke: underlineCol,
        'stroke-width': '7', 'stroke-linecap': 'round',
        'stroke-dasharray': '700', 'stroke-dashoffset': '700',
        opacity: '0'
      });
    }

    const enter = Math.min(0.55, dur * 0.25);
    const exitAt = start + Math.max(0.4, dur - 0.32);

    tl.set(wrap, { opacity: 1 }, start);
    tl.fromTo(wordEls,
      { yPercent: 120, rotateX: -55, opacity: 0, scale: 0.92 },
      { yPercent: 0, rotateX: 0, opacity: 1, scale: 1, duration: enter, stagger: 0.065, ease: 'expo.out' },
      start
    );
    if (line) {
      tl.set(line, { opacity: 0.95 }, start + 0.12);
      tl.to(line, { attr: { 'stroke-dashoffset': 0 }, duration: 0.48, ease: 'power3.out' }, start + 0.12);
      tl.to(line, { opacity: 0, duration: 0.25 }, exitAt);
    }
    tl.to(wordEls,
      { yPercent: -115, opacity: 0, duration: 0.28, stagger: 0.025, ease: 'power2.in' },
      exitAt
    );
    tl.set(wrap, { opacity: 0 }, exitAt + 0.32);
  }

  // 2. Liquid-Glass Live Counting Metric Callout (HyperFrames KPI Style)
  function addMetricCard(tl, start, dur, opts = {}) {
    const {
      x = 80, y = 70, label = 'CAPEX 2026', from = 0, to = 1000,
      prefix = '$', suffix = ' TỶ', color = '#FFD166', alignRight = false
    } = opts;
    const card = el('div', 'hf-metric');
    if (alignRight) card.style.right = `${x}px`;
    else card.style.left = `${x}px`;
    card.style.top = `${y}px`;

    const lbl = el('div', 'hf-metric-label', card);
    const dot = el('span', 'hf-dot', lbl);
    dot.style.background = color;
    dot.style.color = color;
    const lblTxt = el('span', '', lbl);
    lblTxt.textContent = label;

    const valEl = el('div', 'hf-metric-val', card);
    valEl.style.color = color;
    valEl.textContent = `${prefix}${from}${suffix}`;

    const counter = { v: from };
    const exitAt = start + Math.max(0.5, dur - 0.30);

    tl.fromTo(card,
      { opacity: 0, y: 28, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(1.6)' },
      start
    );
    tl.to(counter, {
      v: to,
      duration: Math.min(1.3, dur * 0.5),
      ease: 'expo.out',
      onUpdate: () => {
        const n = Math.round(counter.v);
        const fmt = n >= 1000 ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(n);
        valEl.textContent = `${prefix}${fmt}${suffix}`;
      }
    }, start + 0.08);
    tl.to(card, { opacity: 0, y: -18, duration: 0.28, ease: 'power2.in' }, exitAt);
  }

  // 3. Self-Drawing Curved SVG Motion Callout Arrow!
  function addSvgCallout(tl, start, dur, x1, y1, cx, cy, x2, y2, label, col = '#FFD166') {
    const path = svgEl('path', {
      d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
      fill: 'none', stroke: col, 'stroke-width': '5',
      'stroke-linecap': 'round', 'stroke-dasharray': '650', 'stroke-dashoffset': '650',
      opacity: '0'
    });
    const dot = svgEl('circle', { cx: x2, cy: y2, r: '9', fill: col, opacity: '0' });
    const txt = svgEl('text', {
      x: x1, y: y1 - 18, fill: col, 'font-size': '24', 'font-weight': '900',
      'text-anchor': 'middle', opacity: '0',
      style: 'text-shadow: 0 4px 16px rgba(0,0,0,0.7);'
    });
    txt.textContent = label;

    const exitAt = start + Math.max(0.5, dur - 0.28);
    tl.set(path, { opacity: 0.95 }, start);
    tl.to(path, { attr: { 'stroke-dashoffset': 0 }, duration: 0.48, ease: 'power2.out' }, start);
    tl.to(dot, { opacity: 1, duration: 0.18 }, start + 0.35);
    tl.to(txt, { opacity: 1, duration: 0.25 }, start + 0.12);
    tl.to([path, dot, txt], { opacity: 0, duration: 0.26 }, exitAt);
  }

  // 4. Sleek 3-Step Animated Progress Tracker for Chapter 2 (01 -> 02 -> 03)
  function addChapter2Tracker(tl, start, dur, activeNum) {
    const box = el('div', 'hf-steps');
    const items = ['01 · CHIP GPU', '02 · DATA CENTER', '03 · ĐIỆN HẠT NHÂN'];
    const rowEls = items.map((txt, idx) => {
      const n = idx + 1;
      const cls = n === activeNum ? 'hf-step-item active' : (n < activeNum ? 'hf-step-item done' : 'hf-step-item');
      const r = el('div', cls, box);
      r.textContent = (n < activeNum ? '✓ ' : (n === activeNum ? '▶ ' : '○ ')) + txt;
      return r;
    });
    const exitAt = start + Math.max(0.5, dur - 0.28);
    tl.set(box, { opacity: 1 }, start);
    tl.fromTo(rowEls,
      { x: -50, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.38, stagger: 0.08, ease: 'power3.out' },
      start
    );
    tl.to(box, { opacity: 0, x: -30, duration: 0.25 }, exitAt);
  }

  function buildMasterTimeline(timeline) {
    const tl = gsap.timeline({ paused: true });
    const byId = {};
    timeline.cuts.forEach(c => { byId[c.id] = c; });

    function cutSpan(id1, id2 = id1) {
      const a = byId[id1], b = byId[id2];
      if (!a || !b) return null;
      return { start: a.start, dur: Math.max(0.6, b.end - a.start) };
    }

    // ---- CHƯƠNG 1: HOOK + $1.000 TỶ + APOLLO ----
    let s = cutSpan('c01');
    if (s) addKineticPhrase(tl, s.start + 0.3, s.dur - 0.4, [
      { text: 'ĐỨA TRẺ', color: '#FFFFFF' },
      { text: 'THAM ĂN NHẤT', style: 'accent' },
      { text: 'LỊCH SỬ', color: '#FFFFFF' },
    ], { y: 120, fontSize: 66, underlineCol: '#FFD166' });

    s = cutSpan('c04', 'c05');
    if (s) addMetricCard(tl, s.start + 0.3, s.dur - 0.3, {
      x: 64, y: 64, label: 'ĐẦU TƯ HẠ TẦNG AI 2026', from: 120, to: 1000,
      prefix: '$', suffix: ' TỶ', color: '#FFD166'
    });

    s = cutSpan('c06', 'c07');
    if (s) {
      addMetricCard(tl, byId['c06'].start + 0.4, byId['c06'].end - byId['c06'].start + 1.8, {
        x: 64, y: 64, label: 'CHƯƠNG TRÌNH APOLLO', from: 0, to: 280,
        prefix: '~$', suffix: ' TỶ', color: '#FFE07D'
      });
      addKineticPhrase(tl, byId['c07'].start + 0.2, byId['c07'].end - byId['c07'].start - 0.3, [
        { text: 'GẤP', color: '#FFFFFF' },
        { text: '3,5 LẦN', style: 'cyan', size: 74 },
        { text: 'APOLLO', color: '#FFFFFF' },
      ], { x: 840, y: 155, width: 720, fontSize: 52, underlineCol: '#38BDF8' });
    }

    // ---- CHƯƠNG 2: 3-STEP TRACKER + CALLOUTS ----
    s = cutSpan('c11', 'c13');
    if (s) addChapter2Tracker(tl, s.start + 0.2, s.dur - 0.3, 1);

    s = cutSpan('c14', 'c15');
    if (s) addChapter2Tracker(tl, s.start + 0.2, s.dur - 0.3, 2);

    s = cutSpan('c16', 'c20');
    if (s) {
      addChapter2Tracker(tl, s.start + 0.2, s.dur - 0.3, 3);
      addMetricCard(tl, byId['c17'].start + 0.2, byId['c18'].end - byId['c17'].start, {
        x: 64, y: 64, label: 'HẠ TẦNG LƯỚI ĐIỆN AI', from: 0, to: 200,
        prefix: '~$', suffix: ' TỶ', color: '#FFD166', alignRight: true
      });
    }

    // ---- CHƯƠNG 3: TSUNAMI + KHẤU HAO 3-5 NĂM + PRISONER'S DILEMMA ----
    s = cutSpan('c23', 'c24');
    if (s) addSvgCallout(tl, s.start + 0.8, s.dur - 0.8, 1280, 480, 1400, 470, 1485, 675, 'DOANH THU HIỆN TẠI!', '#6EE7B7');

    s = cutSpan('c27');
    if (s) addKineticPhrase(tl, s.start + 0.4, s.dur - 0.4, [
      { text: 'ÁC MỘNG', color: '#FFFFFF' },
      { text: 'KHẤU HAO', style: 'coral', size: 86 },
    ], { y: 130, fontSize: 66, underlineCol: '#FB7185' });

    s = cutSpan('c29', 'c30');
    if (s) addMetricCard(tl, s.start + 0.3, s.dur - 0.3, {
      x: 64, y: 64, label: 'VÒNG ĐỜI CHIP GPU', from: 50, to: 4,
      prefix: 'CHỈ ~', suffix: ' NĂM', color: '#FB7185', alignRight: false
    });

    s = cutSpan('c32');
    if (s) addKineticPhrase(tl, s.start + 0.3, s.dur - 0.3, [
      { text: 'CHẬM 1 NHỊP =', color: '#FFFFFF' },
      { text: 'BỊ XÓA SỔ', style: 'coral', size: 74 },
    ], { y: 925, fontSize: 56, underlineCol: '#FB7185' });

    // ---- CHƯƠNG 4: AI AGENT METAMORPHOSIS ----
    s = cutSpan('c35');
    if (s) addKineticPhrase(tl, s.start + 0.25, s.dur - 0.3, [
      { text: 'ĐỒNG NGHIỆP SỐ', style: 'cyan', size: 70 },
      { text: 'TỰ HÀNH ĐỘNG', color: '#FFFFFF', size: 70 },
    ], { y: 125, fontSize: 64, underlineCol: '#38BDF8' });

    s = cutSpan('c40');
    if (s) addMetricCard(tl, s.start + 0.25, s.dur - 0.3, {
      x: 64, y: 64, label: 'GIÁ TRỊ NĂNG SUẤT MỞ RA', from: 0, to: 1000,
      prefix: '+$', suffix: ' TỶ+', color: '#6EE7B7', alignRight: true
    });

    // ---- CHƯƠNG 5: HISTORY + GRAND FINALE ----
    s = cutSpan('c42');
    if (s) addKineticPhrase(tl, s.start + 0.3, s.dur - 0.3, [
      { text: 'CÂU TRẢ LỜI:', color: '#CBD5E1', size: 52 },
      { text: 'RẤT CÓ THỂ LÀ CẢ HAI!', style: 'accent', size: 68 },
    ], { y: 130, fontSize: 62, underlineCol: '#FFD166' });

    tl.pause(0);
    return tl;
  }

  // Chain cleanly onto engine_kurz_film.js's window.ready & window.seek(t)!
  const origReady = window.ready;
  const origSeek = window.seek;

  window.seek = function (t) {
    if (origSeek) origSeek(t);
    if (masterTL) masterTL.seek(t, false);
  };

  window.ready = Promise.resolve(origReady).then(() => {
    if (window.TIMELINE) {
      masterTL = buildMasterTimeline(window.TIMELINE);
      window.seek(0);
    }
    return true;
  });
})();

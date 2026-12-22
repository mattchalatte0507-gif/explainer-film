// ============================================================================
// HYPERFRAMES GSAP KINETIC TYPOGRAPHY & LIVE METRICS (9:16 VERTICAL)
// Rule: STRICTLY expo.out / power4.out on text & UI — NEVER bounce on text/UI!
// ============================================================================
(function () {
  const layer = document.getElementById('motion-layer');
  const svg = document.getElementById('hf-svg');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let masterTL = null;

  function el(tag, cls, parent = layer) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    parent.appendChild(n);
    return n;
  }

  function svgEl(tag, attrs = {}) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.appendChild(n);
    return n;
  }

  // Masked kinetic headline: lands cleanly with expo.out and HOLDS DEAD STILL!
  function addPhrase(tl, start, dur, tokens, opts = {}) {
    const { y = 260, fontSize = 72, underlineCol = null, underlineY = null } = opts;
    const wrap = el('div', 'hf-phrase');
    wrap.style.top = `${y}px`;

    const words = tokens.map(tk => {
      const m = el('span', 'hf-mask', wrap);
      const w = el('span', 'hf-w', m);
      w.style.fontSize = `${tk.size || fontSize}px`;
      w.style.color = tk.color || '#F8FAFC';
      w.textContent = tk.text;
      return w;
    });

    let line = null;
    if (underlineCol) {
      const uy = underlineY || (y + fontSize * 1.42);
      line = svgEl('path', {
        d: `M 280 ${uy} Q 540 ${uy - 14} 800 ${uy + 4}`,
        fill: 'none', stroke: underlineCol, 'stroke-width': '8',
        'stroke-linecap': 'round', 'stroke-dasharray': '700', 'stroke-dashoffset': '700',
        opacity: '0'
      });
    }

    const exitAt = start + Math.max(0.45, dur - 0.28);
    tl.set(wrap, { opacity: 1 }, start);
    tl.fromTo(words,
      { yPercent: 115, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.42, stagger: 0.06, ease: 'expo.out' },
      start
    );
    if (line) {
      tl.set(line, { opacity: 0.95 }, start + 0.14);
      tl.to(line, { attr: { 'stroke-dashoffset': 0 }, duration: 0.45, ease: 'expo.out' }, start + 0.14);
      tl.to(line, { opacity: 0, duration: 0.22 }, exitAt);
    }
    tl.to(words, { yPercent: -110, opacity: 0, duration: 0.24, stagger: 0.02, ease: 'power3.in' }, exitAt);
    tl.set(wrap, { opacity: 0 }, exitAt + 0.26);
  }

  // Clean KPI Chip (NO bounce — pure expo.out landing & live number!)
  function addChip(tl, start, dur, opts = {}) {
    const { y = 210, label = '', from = 0, to = 60, fmt = (v) => String(Math.round(v)), color = '#FFD166' } = opts;
    const chip = el('div', 'hf-chip');
    chip.style.left = '50%';
    chip.style.top = `${y}px`;
    chip.style.transform = 'translateX(-50%)';

    const lEl = el('div', 'hf-chip-lbl', chip); lEl.textContent = label;
    const vEl = el('div', 'hf-chip-val', chip); vEl.style.color = color; vEl.textContent = fmt(from);

    const obj = { v: from };
    const exitAt = start + Math.max(0.45, dur - 0.26);
    tl.fromTo(chip, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }, start);
    tl.to(obj, {
      v: to, duration: Math.min(1.4, dur * 0.6), ease: 'power2.out',
      onUpdate: () => { vEl.textContent = fmt(obj.v); }
    }, start + 0.10);
    tl.to(chip, { opacity: 0, y: -16, duration: 0.24, ease: 'power3.in' }, exitAt);
  }

  function buildTimeline(timeline) {
    const tl = gsap.timeline({ paused: true });
    const byId = {};
    timeline.cuts.forEach(c => { byId[c.id] = c; });

    // f01: Clock ticks 00:05 -> 01:00!
    if (byId.f01) {
      const c = byId.f01;
      addChip(tl, c.start + 0.1, c.end - c.start - 0.5, {
        y: 230, label: 'THỜI GIAN LƯỚT', from: 5, to: 60,
        fmt: (v) => {
          const m = Math.round(v);
          return m >= 60 ? '01:00' : `00:${String(m).padStart(2, '0')}`;
        },
        color: '#FFD166'
      });
    }

    // f02-f03: Dopamine Slot Machine headline
    if (byId.f02 && byId.f03) {
      addPhrase(tl, byId.f02.start + 0.15, byId.f03.end - byId.f02.start - 0.2, [
        { text: 'MÁY ĐÁNH BẠC', color: '#F8FAFC' },
        { text: 'DOPAMINE', color: '#FFD166', size: 84 },
      ], { y: 250, fontSize: 66, underlineCol: '#FFD166', underlineY: 382 });
    }

    // f04: 3-second dopamine spikes
    if (byId.f04) {
      const c = byId.f04;
      addPhrase(tl, c.start + 0.15, c.end - c.start - 0.2, [
        { text: 'KÍCH THÍCH', color: '#F8FAFC' },
        { text: 'MỖI 3 GIÂY', color: '#FFD166' },
      ], { y: 270, fontSize: 68 });
    }

    // f05: 1x -> 10x Overload Counter!
    if (byId.f05) {
      const c = byId.f05;
      addChip(tl, c.start + 0.1, c.end - c.start - 0.15, {
        y: 260, label: 'NGƯỠNG CHÁN CỦA NÃO', from: 1, to: 10,
        fmt: (v) => `GẤP ${Math.round(v)}×`, color: '#FF8FA3'
      });
    }

    // f06: Boring Book
    if (byId.f06) {
      const c = byId.f06;
      addPhrase(tl, c.start + 0.15, c.end - c.start - 0.15, [
        { text: '30 GIÂY', color: '#CBD5E1' },
        { text: 'KHÔNG CÓ GÌ NỔ...', color: '#F8FAFC' },
      ], { y: 280, fontSize: 58 });
    }

    // f08: Kinetic Truth Centerpiece!
    if (byId.f08) {
      const c = byId.f08;
      addPhrase(tl, c.start + 0.10, c.end - c.start - 0.15, [
        { text: 'KHÔNG LƯỜI.', color: '#F8FAFC', size: 84 },
        { text: 'CHỈ NGHIỆN', color: '#CBD5E1', size: 70 },
        { text: 'TỐC ĐỘ!', color: '#FFD166', size: 96 },
      ], { y: 740, fontSize: 80, underlineCol: '#FFD166', underlineY: 1020 });
    }

    // f09-f10: Morning Reset 20 Minutes!
    if (byId.f09 && byId.f10) {
      addPhrase(tl, byId.f09.start + 0.15, byId.f10.end - byId.f09.start - 0.25, [
        { text: 'CẤT ĐIỆN THOẠI', color: '#F8FAFC' },
        { text: '20 PHÚT', color: '#34D399', size: 88 },
        { text: 'MỖI SÁNG', color: '#F8FAFC' },
      ], { y: 240, fontSize: 66, underlineCol: '#34D399', underlineY: 486 });
    }

    tl.pause(0);
    return tl;
  }

  const origReady = window.ready;
  const origSeek = window.seek;
  window.seek = function (t) {
    if (origSeek) origSeek(t);
    if (masterTL) masterTL.seek(t, false);
  };
  window.ready = Promise.resolve(origReady).then(() => {
    if (window.TIMELINE) {
      masterTL = buildTimeline(window.TIMELINE);
      window.seek(0);
    }
    return true;
  });
})();

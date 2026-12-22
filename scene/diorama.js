import * as THREE from 'three';

const W = 720;
const H = 1280;

// Easing helpers
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutCubic = t => {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeOutBack = t => {
  t = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

// High-DPI CanvasTexture helper
function makeCanvasTex(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// Create warm studio environment map via PMREM so brass/gold/glass gleam realistically
function buildWarmStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x120c08);

  const addPanel = (color, intensity, pos, rot, scale) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    envScene.add(m);
  };

  // Overhead warm museum softbox
  addPanel(0xffdfad, 3.2, [0, 10, 0], [Math.PI / 2, 0, 0], [14, 14, 1]);
  // Golden rim strips left & right
  addPanel(0xffb562, 2.4, [-12, 4, 4], [0, Math.PI / 2, 0], [10, 6, 1]);
  addPanel(0xffcfa0, 1.8, [12, 5, -3], [0, -Math.PI / 2, 0], [10, 6, 1]);
  // Subtle cool fill strip for metallic contrast
  addPanel(0x6d87b0, 1.1, [0, 3, -12], [0, 0, 0], [12, 5, 1]);
  // Front warm reflection card
  addPanel(0xffe7c4, 1.5, [0, 6, 12], [0, Math.PI, 0], [10, 5, 1]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

// Shared Materials Library
function createMaterials() {
  return {
    floor: new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.34, metalness: 0.15 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0x1a130f, roughness: 0.28, metalness: 0.2 }),
    plinthTop: new THREE.MeshStandardMaterial({ color: 0x201711, roughness: 0.22, metalness: 0.28 }),
    wall: new THREE.MeshStandardMaterial({ color: 0x16100b, roughness: 0.78, metalness: 0.08 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd4a44c, roughness: 0.24, metalness: 0.92 }),
    brassDark: new THREE.MeshStandardMaterial({ color: 0x8a6428, roughness: 0.36, metalness: 0.88 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf0bf5a, roughness: 0.2, metalness: 0.95 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.16, metalness: 0.96 }),
    redBrand: new THREE.MeshStandardMaterial({ color: 0xc42d23, roughness: 0.42, metalness: 0.08 }),
    redDark: new THREE.MeshStandardMaterial({ color: 0x8b1c15, roughness: 0.48, metalness: 0.1 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xf1e7d8, roughness: 0.56, metalness: 0.04 }),
    warmWhite: new THREE.MeshStandardMaterial({ color: 0xf8f3eb, roughness: 0.45, metalness: 0.02 }),
    slate: new THREE.MeshStandardMaterial({ color: 0x2d323a, roughness: 0.55, metalness: 0.2 }),
    charcoal: new THREE.MeshStandardMaterial({ color: 0x1c1b1e, roughness: 0.45, metalness: 0.3 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.62, metalness: 0.05 }),
    kraft: new THREE.MeshStandardMaterial({ color: 0xc29868, roughness: 0.72, metalness: 0.02 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x456b38, roughness: 0.78, metalness: 0.02 }),
    velvet: new THREE.MeshStandardMaterial({ color: 0x9c1e1e, roughness: 0.88, metalness: 0.04 }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: 0xffdfaa,
      emissive: 0xffb85c,
      emissiveIntensity: 1.65,
      roughness: 0.25,
    }),
    softGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0d4,
      emissive: 0xffd088,
      emissiveIntensity: 1.15,
      roughness: 0.3,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xfff8ee,
      roughness: 0.05,
      metalness: 0.05,
      transparent: true,
      opacity: 0.26,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

// Helper: museum pedestal with brass ring
function createPedestal(mats, radius = 2.4, height = 1.6, square = false) {
  const g = new THREE.Group();
  if (square) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(radius * 2, height, radius * 2), mats.plinth);
    base.position.y = -height / 2;
    base.receiveShadow = true;
    base.castShadow = true;
    g.add(base);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(radius * 2 + 0.08, 0.08, radius * 2 + 0.08), mats.brass);
    rim.position.y = -0.02;
    g.add(rim);
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, height, 48), mats.plinth);
    base.position.y = -height / 2;
    base.receiveShadow = true;
    base.castShadow = true;
    g.add(base);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, 0.09, 48), mats.plinthTop);
    disc.position.y = 0.045;
    disc.receiveShadow = true;
    g.add(disc);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.95, 0.04, 16, 64), mats.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.07;
    g.add(ring);
  }
  return g;
}

// Helper: cute stylized miniature figurine
function createFigurine(mats, coatColor = 0x3b4d63, pantColor = 0x22262e) {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.65 });
  const pantMat = new THREE.MeshStandardMaterial({ color: pantColor, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xefc8a6, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1714, roughness: 0.7 });

  // Legs
  for (const sx of [-0.042, 0.042]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.22, 10), pantMat);
    leg.position.set(sx, 0.11, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.085, 0.24, 12), coatMat);
  torso.position.y = 0.32;
  torso.castShadow = true;
  g.add(torso);
  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), skinMat);
  head.position.y = 0.50;
  head.castShadow = true;
  g.add(head);
  // Hair cap
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 0.51;
  g.add(hair);
  // Tiny Mixue cup in hand!
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.06, 10), mats.warmWhite);
  cup.position.set(0.095, 0.31, 0.04);
  g.add(cup);
  return g;
}

// =========================================================================
// EXHIBIT 1: Mixue Flagship Storefront & Mini Street Block (Shot 1)
// =========================================================================
function buildStorefrontExhibit(mats) {
  const root = new THREE.Group();
  root.position.set(-7.2, 0, 0.4);
  root.add(createPedestal(mats, 3.0, 2.2, false));

  // Paved stone base slab
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(2.78, 2.8, 0.12, 48), mats.cream);
  slab.position.y = 0.12;
  slab.receiveShadow = true;
  root.add(slab);

  // Hero Mixue 3-story storefront
  const store = new THREE.Group();
  store.position.set(0, 0.18, -0.35);

  // Main upper body
  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.2, 1.5), mats.cream);
  upper.position.y = 1.6;
  upper.castShadow = true;
  upper.receiveShadow = true;
  store.add(upper);

  // Terracotta red ground-floor facade surround
  const lowerBack = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.08, 1.56), mats.redBrand);
  lowerBack.position.y = 0.54;
  lowerBack.castShadow = true;
  lowerBack.receiveShadow = true;
  store.add(lowerBack);

  // Warm glowing recessed shop interior
  const interior = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.82, 0.12), mats.warmGlow);
  interior.position.set(0, 0.46, 0.74);
  store.add(interior);

  // Dark mullions + red columns
  for (const x of [-0.95, -0.45, 0.45, 0.95]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.08, 0.22), mats.redBrand);
    col.position.set(x, 0.54, 0.82);
    col.castShadow = true;
    store.add(col);
  }

  // Entry stairs
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.2 + s * 0.14), mats.warmWhite);
    step.position.set(0, 0.03 + (2 - s) * 0.055, 0.86 + s * 0.11);
    step.receiveShadow = true;
    store.add(step);
  }

  // Striped red-and-cream awning
  const awningTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#c93026' : '#f7efe3';
      ctx.fillRect((i * w) / stripes, 0, w / stripes + 1, h);
    }
  });
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.08, 0.52),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.65 })
  );
  awning.position.set(0, 1.08, 0.96);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  store.add(awning);

  // Upper floor windows (2 rows x 3 cols) glowing softly
  for (let r = 0; r < 2; r++) {
    for (let c = -1; c <= 1; c++) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.1), mats.charcoal);
      frame.position.set(c * 0.64, 1.56 + r * 0.66, 0.74);
      store.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.12), mats.softGlow);
      pane.position.set(c * 0.64, 1.56 + r * 0.66, 0.74);
      store.add(pane);
    }
  }

  // Red fascia cornice + glowing MIXUE sign
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 1.62), mats.redBrand);
  fascia.position.y = 2.75;
  fascia.castShadow = true;
  store.add(fascia);

  const signTex = makeCanvasTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#c42d23';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f3cb74';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 84px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MIXUE', w / 2, h / 2 + 4);
  });
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.52, 0.14),
    [mats.brass, mats.brass, mats.brass, mats.brass, new THREE.MeshStandardMaterial({ map: signTex, emissive: 0x44110b, roughness: 0.3 }), mats.redDark]
  );
  signBoard.position.set(0, 3.16, 0.55);
  signBoard.castShadow = true;
  store.add(signBoard);

  // Cute stylized Snowman mascot sculpture on roof right!
  const snow = new THREE.Group();
  snow.position.set(0.75, 2.95, 0.55);
  const sBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), mats.warmWhite);
  sBody.position.y = 0.16;
  const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), mats.warmWhite);
  sHead.position.y = 0.40;
  const sCape = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.24, 16), mats.redBrand);
  sCape.position.set(0, 0.24, -0.04);
  const sCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.09, 6), mats.gold);
  sCrown.position.y = 0.55;
  snow.add(sBody, sHead, sCape, sCrown);
  store.add(snow);

  // Flanking miniature buildings for rich street depth
  const leftB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 1.25), mats.slate);
  leftB.position.set(-1.72, 1.05, -0.45);
  leftB.castShadow = true;
  store.add(leftB);
  for (let r = 0; r < 3; r++) {
    const wGlow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.08), mats.softGlow);
    wGlow.position.set(-1.72, 0.52 + r * 0.58, 0.17);
    store.add(wGlow);
  }

  const rightB = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 1.2), mats.wood);
  rightB.position.set(1.70, 0.88, -0.5);
  rightB.castShadow = true;
  store.add(rightB);
  for (let r = 0; r < 2; r++) {
    const wGlow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.08), mats.softGlow);
    wGlow.position.set(1.70, 0.55 + r * 0.62, 0.1);
    store.add(wGlow);
  }

  // Potted mini trees on sidewalk
  for (const x of [-1.2, 1.2]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.14, 12), mats.redDark);
    pot.position.set(x, 0.07, 1.12);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), mats.foliage);
    bush.position.set(x, 0.25, 1.12);
    bush.castShadow = true;
    store.add(pot, bush);
  }

  root.add(store);

  // Animated customers walking up to the storefront
  const figs = [];
  const figConfigs = [
    { x0: -0.35, z0: 1.85, x1: -0.25, z1: 0.72, coat: 0x3b4d63 },
    { x0: 0.35, z0: 2.05, x1: 0.22, z1: 0.92, coat: 0x8f553b },
    { x0: -0.95, z0: 1.55, x1: -0.72, z1: 1.15, coat: 0x456352 },
    { x0: 0.85, z0: 1.65, x1: 0.68, z1: 1.25, coat: 0x5c4768 },
  ];
  for (const fc of figConfigs) {
    const f = createFigurine(mats, fc.coat);
    f.position.set(fc.x0, 0.18, fc.z0);
    f.rotation.y = Math.PI;
    root.add(f);
    figs.push({ mesh: f, ...fc });
  }

  // Dedicated warm spotlight
  const spot = new THREE.SpotLight(0xffd296, 42, 18, Math.PI / 4.2, 0.75, 1.4);
  spot.position.set(-5.8, 7.2, 4.0);
  spot.target.position.set(-7.2, 1.4, 0.4);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;

  return {
    root,
    spot,
    spotTarget: spot.target,
    update(localT) {
      const p = clamp(localT / 4.0, 0, 1);
      figs.forEach((f, i) => {
        const fp = clamp(p * 1.1 - i * 0.08, 0, 1);
        f.mesh.position.x = lerp(f.x0, f.x1, fp);
        f.mesh.position.z = lerp(f.z0, f.z1, fp);
        f.mesh.position.y = 0.18 + Math.abs(Math.sin(localT * 9 + i * 2)) * 0.03;
      });
    },
  };
}

// =========================================================================
// EXHIBIT 2: Hero MIXUE Monument & Ice-Cream Turntable (Shot 2)
// =========================================================================
function buildIntroMonument(mats) {
  const root = new THREE.Group();
  root.position.set(-2.8, 0, -3.6);
  root.add(createPedestal(mats, 2.2, 2.2, false));

  const turntable = new THREE.Group();
  turntable.position.y = 0.1;

  // Stepped brass base
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.82, 0.16, 48), mats.charcoal);
  step1.position.y = 0.08;
  step1.receiveShadow = true;
  turntable.add(step1);

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.035, 16, 64), mats.gold);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.16;
  turntable.add(ring1);

  // Monumental MIXUE sculpted plaque
  const plaqueTex = makeCanvasTex(1024, 512, (ctx, w, h) => {
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#c82b21');
    grd.addColorStop(1, '#8c1812');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f0c264';
    ctx.lineWidth = 18;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.fillStyle = '#fff9f0';
    ctx.font = '800 170px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MIXUE', w / 2, h / 2 - 20);
    ctx.fillStyle = '#f5cb75';
    ctx.font = '700 42px "Be Vietnam Pro", sans-serif';
    ctx.fillText('SINCE 1997 · ICE CREAM & TEA', w / 2, h / 2 + 120);
  });

  const monument = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 1.15, 0.28),
    [mats.gold, mats.gold, mats.gold, mats.gold, new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.28, metalness: 0.15 }), mats.redDark]
  );
  monument.position.set(0, 1.08, -0.15);
  monument.castShadow = true;
  turntable.add(monument);

  // Twin brass pillars holding plaque
  for (const x of [-0.9, 0.9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.55, 16), mats.brass);
    post.position.set(x, 0.35, -0.15);
    turntable.add(post);
  }

  // Sculpted stylized soft-serve ice cream cone in foreground left
  const coneGroup = new THREE.Group();
  coneGroup.position.set(-0.82, 0.16, 0.72);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.6 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 24), coneMat);
  cone.rotation.x = Math.PI;
  cone.position.y = 0.38;
  cone.castShadow = true;
  coneGroup.add(cone);
  // Swirl tiers
  for (let i = 0; i < 4; i++) {
    const r = 0.21 - i * 0.042;
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(r, 0.075 - i * 0.01, 14, 24), mats.warmWhite);
    swirl.rotation.x = Math.PI / 2;
    swirl.position.y = 0.74 + i * 0.105;
    swirl.castShadow = true;
    coneGroup.add(swirl);
  }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 14), mats.warmWhite);
  tip.position.y = 1.16;
  coneGroup.add(tip);
  turntable.add(coneGroup);

  // Stylized bubble-tea cup foreground right
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0.84, 0.16, 0.72);
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.62, 24), mats.cream);
  cupBody.position.y = 0.31;
  cupBody.castShadow = true;
  const cupSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.20, 0.24, 24), mats.redBrand);
  cupSleeve.position.y = 0.35;
  const cupLid = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.glass);
  cupLid.position.y = 0.62;
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10), mats.redBrand);
  straw.position.set(0.05, 0.80, 0);
  straw.rotation.z = -0.16;
  cupGroup.add(cupBody, cupSleeve, cupLid, straw);
  turntable.add(cupGroup);

  root.add(turntable);

  const spot = new THREE.SpotLight(0xffdca8, 45, 16, Math.PI / 4.5, 0.8, 1.4);
  spot.position.set(-1.6, 6.8, 0.2);
  spot.target.position.set(-2.8, 1.0, -3.6);
  spot.castShadow = true;

  return {
    root,
    spot,
    spotTarget: spot.target,
    update(localT) {
      turntable.rotation.y = -0.25 + localT * 0.28;
    },
  };
}

// =========================================================================
// EXHIBIT 3: Mechanical Solari Split-Flap Airport Board (Shot 3)
// =========================================================================
function buildSplitFlapExhibit(mats) {
  const root = new THREE.Group();
  root.position.set(3.2, 0, -3.8);
  root.add(createPedestal(mats, 2.5, 2.2, true));

  // Decorative warm gold Vietnam-map wall frame behind the board
  const mapTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#18110c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(212,164,76,0.22)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // Warm glow dots
    const pts = [[190,110],[230,210],[285,310],[245,400],[340,180]];
    for (const [px, py] of pts) {
      const g = ctx.createRadialGradient(px, py, 2, px, py, 34);
      g.addColorStop(0, 'rgba(255,212,130,0.9)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 36, py - 36, 72, 72);
    }
  });
  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 3.6, 0.14),
    new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.6 })
  );
  backPanel.position.set(0, 1.9, -1.0);
  root.add(backPanel);

  // Twin bronze floor stanchions
  for (const x of [-1.6, 1.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.1), mats.brassDark);
    leg.position.set(x, 1.1, 0);
    leg.castShadow = true;
    root.add(leg);
  }

  // Board outer casing + brushed brass bezel
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.95, 0.05);
  const casing = new THREE.Mesh(new THREE.BoxGeometry(3.75, 1.42, 0.24), mats.charcoal);
  casing.castShadow = true;
  boardGroup.add(casing);

  // Brass top/bottom trim bars
  for (const y of [-0.72, 0.72]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.06, 0.28), mats.brass);
    bar.position.y = y;
    boardGroup.add(bar);
  }

  // Dynamic high-res CanvasTexture for the 2x14 mechanical split-flap cells
  const row1Target = ' KEM 10.000 Đ ';
  const row2Target = 'LÃI 10.000+ TỶ';
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZĐÃỶ+. ';

  const flapCanvas = document.createElement('canvas');
  flapCanvas.width = 1120;
  flapCanvas.height = 420;
  const fctx = flapCanvas.getContext('2d');
  const flapTex = new THREE.CanvasTexture(flapCanvas);
  flapTex.colorSpace = THREE.SRGBColorSpace;
  flapTex.anisotropy = 8;

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.56, 1.24),
    new THREE.MeshStandardMaterial({ map: flapTex, roughness: 0.36, metalness: 0.12 })
  );
  screenMesh.position.z = 0.126;
  boardGroup.add(screenMesh);
  root.add(boardGroup);

  function drawSplitFlap(localT) {
    const w = flapCanvas.width;
    const h = flapCanvas.height;
    fctx.fillStyle = '#0e0c0b';
    fctx.fillRect(0, 0, w, h);

    const rows = [
      { target: row1Target, y: 26, color: '#fff8ee', startAt: 0.08 },
      { target: row2Target, y: 224, color: '#f5c45e', startAt: 0.42 },
    ];
    const cols = 14;
    const cellW = (w - 40) / cols;
    const cellH = 168;

    rows.forEach((row, rIdx) => {
      for (let c = 0; c < cols; c++) {
        const chTarget = row.target[c] || ' ';
        const x = 20 + c * cellW + 4;
        const cw = cellW - 8;
        const lockTime = row.startAt + c * 0.055 + 0.35;
        let ch = chTarget;
        let flipPhase = 0;

        if (localT < row.startAt + c * 0.03) {
          ch = ' ';
        } else if (localT < lockTime) {
          const step = Math.floor((localT - row.startAt) * 16 + c * 3 + rIdx * 7);
          ch = alphabet[Math.abs(step) % alphabet.length];
          flipPhase = ((localT * 16 + c * 0.3) % 1);
        }

        // Cell housing
        fctx.fillStyle = '#1b1817';
        fctx.fillRect(x, row.y, cw, cellH);
        fctx.strokeStyle = '#080707';
        fctx.lineWidth = 3;
        fctx.strokeRect(x, row.y, cw, cellH);

        // Subtle upper-half highlight gradient
        const gTop = fctx.createLinearGradient(0, row.y, 0, row.y + cellH / 2);
        gTop.addColorStop(0, '#2a2422');
        gTop.addColorStop(1, '#1a1615');
        fctx.fillStyle = gTop;
        fctx.fillRect(x + 2, row.y + 2, cw - 4, cellH / 2 - 3);

        // Character
        fctx.fillStyle = row.color;
        fctx.font = '800 84px "Be Vietnam Pro", sans-serif';
        fctx.textAlign = 'center';
        fctx.textBaseline = 'middle';
        fctx.save();
        if (flipPhase > 0.01) {
          // Simulate vertical squashing during mechanical flap drop
          const sy = Math.max(0.25, Math.abs(Math.cos(flipPhase * Math.PI)));
          fctx.translate(x + cw / 2, row.y + cellH / 2);
          fctx.scale(1, sy);
          fctx.fillText(ch, 0, 4);
        } else {
          fctx.fillText(ch, x + cw / 2, row.y + cellH / 2 + 4);
        }
        fctx.restore();

        // Center horizontal mechanical hinge split line
        fctx.fillStyle = '#070606';
        fctx.fillRect(x, row.y + cellH / 2 - 2, cw, 5);
        // Tiny brass hinge pins on sides
        fctx.fillStyle = '#8b6830';
        fctx.fillRect(x + 2, row.y + cellH / 2 - 4, 4, 8);
        fctx.fillRect(x + cw - 6, row.y + cellH / 2 - 4, 4, 8);
      }
    });
    flapTex.needsUpdate = true;
  }

  drawSplitFlap(5.0);

  const spot = new THREE.SpotLight(0xffe0b2, 46, 16, Math.PI / 4, 0.72, 1.3);
  spot.position.set(3.2, 6.4, 0.6);
  spot.target.position.set(3.2, 1.9, -3.8);
  spot.castShadow = true;

  return {
    root,
    spot,
    spotTarget: spot.target,
    update(localT) {
      drawSplitFlap(localT);
    },
  };
}

// =========================================================================
// EXHIBIT 4: Brass Revenue-Splitting Chute & Coin Mountain (Shot 4)
// =========================================================================
function buildCoinSplitExhibit(mats) {
  const root = new THREE.Group();
  root.position.set(7.5, 0, 0.2);
  root.add(createPedestal(mats, 2.7, 2.2, true));

  // Upper raised platform with mini red Mixue kiosk
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 1.6), mats.plinthTop);
  deck.position.set(0, 2.25, -1.1);
  deck.castShadow = true;
  root.add(deck);

  const miniKiosk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.8), mats.redBrand);
  miniKiosk.position.set(0, 2.76, -1.1);
  miniKiosk.castShadow = true;
  root.add(miniKiosk);
  const miniGlow = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.1), mats.warmGlow);
  miniGlow.position.set(0, 2.68, -0.68);
  root.add(miniGlow);

  // Tilted brass chute funneling down to lower trays
  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.6), mats.brassDark);
  chute.position.set(0, 1.45, -0.35);
  chute.rotation.x = 0.62;
  chute.castShadow = true;
  root.add(chute);

  // Brass splitter wedge in center (directing 98% right!)
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.5), mats.gold);
  splitter.position.set(-0.22, 1.62, -0.35);
  splitter.rotation.x = 0.62;
  splitter.rotation.y = -0.22;
  root.add(splitter);

  // Two lower collection trays + engraved Vietnamese label plaques
  const makePlaque = (title, pct, accent) =>
    makeCanvasTex(512, 220, (ctx, w, h) => {
      ctx.fillStyle = '#1b1511';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#e8dfd2';
      ctx.font = '700 46px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, w / 2, 82);
      ctx.fillStyle = accent;
      ctx.font = '800 84px "Be Vietnam Pro", sans-serif';
      ctx.fillText(pct, w / 2, 174);
    });

  // Left tray: BAN KEM 2%
  const leftTray = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 1.9), mats.plinthTop);
  leftTray.position.set(-1.18, 0.16, 0.72);
  leftTray.receiveShadow = true;
  root.add(leftTray);

  const leftSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.66, 0.08),
    [mats.brass, mats.brass, mats.brass, mats.brass, new THREE.MeshStandardMaterial({ map: makePlaque('BÁN KEM', '2%', '#9b958d'), roughness: 0.35 }), mats.charcoal]
  );
  leftSign.position.set(-1.18, 0.52, 1.68);
  leftSign.rotation.x = -0.25;
  root.add(leftSign);

  // Right tray: NGUYEN LIEU 98%
  const rightTray = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 1.9), mats.plinthTop);
  rightTray.position.set(1.08, 0.16, 0.72);
  rightTray.receiveShadow = true;
  root.add(rightTray);

  const rightSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.66, 0.08),
    [mats.gold, mats.gold, mats.gold, mats.gold, new THREE.MeshStandardMaterial({ map: makePlaque('NGUYÊN LIỆU', '98%', '#f2c15a'), roughness: 0.3 }), mats.charcoal]
  );
  rightSign.position.set(1.08, 0.52, 1.68);
  rightSign.rotation.x = -0.25;
  root.add(rightSign);

  // Coin geometry
  const coinGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.045, 20);

  // Left: just 3 lonely coins
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(coinGeo, mats.brass);
    c.position.set(-1.3 + i * 0.28, 0.25 + (i === 1 ? 0.04 : 0), 0.65 + (i % 2) * 0.22);
    c.rotation.z = (i - 1) * 0.08;
    c.castShadow = true;
    root.add(c);
  }

  // Right: growing mountain of 95 gleaming golden coins
  const moundCoins = [];
  for (let i = 0; i < 95; i++) {
    const c = new THREE.Mesh(coinGeo, mats.gold);
    // Golden-angle spiral pile
    const layer = Math.floor(i / 16);
    const r = Math.max(0.08, (0.76 - layer * 0.11)) * Math.sqrt(((i * 0.618033) % 1));
    const ang = i * 2.39996;
    const cx = 1.08 + Math.cos(ang) * r;
    const cz = 0.68 + Math.sin(ang) * r;
    const cy = 0.25 + layer * 0.065 + ((i * 17) % 10) * 0.006;
    c.position.set(cx, cy, cz);
    c.rotation.set(((i % 5) - 2) * 0.12, ang, ((i % 7) - 3) * 0.1);
    c.castShadow = true;
    root.add(c);
    moundCoins.push({ mesh: c, appearAt: (i / 95) * 2.6, targetY: cy });
  }

  // Live falling coins streaming down chute into the 98% tray
  const fallingCoins = [];
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(coinGeo, mats.gold);
    c.castShadow = true;
    root.add(c);
    fallingCoins.push({ mesh: c, phase: i / 16, jitter: ((i * 37) % 10 - 5) * 0.045 });
  }

  const spot = new THREE.SpotLight(0xffd79b, 48, 16, Math.PI / 4, 0.75, 1.3);
  spot.position.set(7.8, 7.2, 3.6);
  spot.target.position.set(7.5, 0.9, 0.5);
  spot.castShadow = true;

  return {
    root,
    spot,
    spotTarget: spot.target,
    update(localT) {
      moundCoins.forEach(mc => {
        const s = easeOutBack((localT - mc.appearAt) / 0.25);
        mc.mesh.scale.setScalar(clamp(s, 0.001, 1));
      });
      fallingCoins.forEach(fc => {
        const p = (localT * 0.85 + fc.phase) % 1;
        // Slide down chute then arc into right tray
        const x = lerp(0.06, 1.08 + fc.jitter * 6, easeInOutCubic(p));
        const y = lerp(2.15, 0.52, p * p);
        const z = lerp(-0.85, 0.62 + fc.jitter * 4, p);
        fc.mesh.position.set(x, y, z);
        fc.mesh.rotation.x = p * 9.0;
        fc.mesh.rotation.z = p * 6.0;
      });
    },
  };
}

// =========================================================================
// EXHIBIT 5: Conveyor Belt & Giant Brass Hydraulic 'M' Stamp (Shot 5)
// =========================================================================
function buildStampExhibit(mats) {
  const root = new THREE.Group();
  root.position.set(4.6, 0, 4.8);
  root.add(createPedestal(mats, 2.7, 2.2, true));

  // Conveyor bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.36, 1.75), mats.charcoal);
  bed.position.y = 0.28;
  bed.receiveShadow = true;
  bed.castShadow = true;
  root.add(bed);

  // Brass guide rails
  for (const z of [-0.88, 0.88]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.1, 0.08), mats.brass);
    rail.position.set(0, 0.5, z);
    root.add(rail);
  }

  // Moving brass cleats on belt
  const cleats = [];
  for (let i = 0; i < 12; i++) {
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 1.55), mats.brassDark);
    cl.position.y = 0.47;
    root.add(cl);
    cleats.push(cl);
  }

  // Twin vertical brass hydraulic guide columns
  for (const x of [-1.25, 1.25]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 24), mats.brass);
    col.position.set(x, 2.2, -0.55);
    col.castShadow = true;
    root.add(col);
  }

  // Giant golden hydraulic M stamp head
  const stampGroup = new THREE.Group();
  stampGroup.position.set(0, 2.65, 0);

  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.6, 24), mats.chrome);
  piston.position.y = 1.9;
  stampGroup.add(piston);

  const stampTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#f4cc72');
    grd.addColorStop(0.5, '#d69d3b');
    grd.addColorStop(1, '#a97422');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#754e13';
    ctx.lineWidth = 18;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    // Embossed M
    ctx.fillStyle = '#6f4810';
    ctx.font = '800 300px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', w / 2 + 6, h / 2 + 16);
    ctx.fillStyle = '#ffe5a3';
    ctx.fillText('M', w / 2, h / 2 + 10);
  });

  const dieBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 1.48, 1.32),
    [mats.gold, mats.gold, mats.gold, mats.brassDark, new THREE.MeshStandardMaterial({ map: stampTex, roughness: 0.24, metalness: 0.88 }), mats.gold]
  );
  dieBlock.castShadow = true;
  stampGroup.add(dieBlock);

  const dieLip = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 1.44), mats.brass);
  dieLip.position.y = -0.78;
  stampGroup.add(dieLip);
  root.add(stampGroup);

  // Supply crates riding along the conveyor (raw -> stamped MIXUE!)
  const rawLabels = ['TRÀ', 'SỮA', 'LY NHỰA'];
  const makeCrateMat = (label, stamped) => {
    const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = stamped ? '#c42d23' : '#b88e5d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = stamped ? '#f4cb72' : '#735331';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = stamped ? '#ffffff' : '#3a2614';
      ctx.font = stamped ? '800 54px "Be Vietnam Pro", sans-serif' : '800 50px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stamped ? 'MIXUE' : label, w / 2, h / 2 - (stamped ? 18 : 0));
      if (stamped) {
        ctx.fillStyle = '#f4cb72';
        ctx.font = '700 30px "Be Vietnam Pro", sans-serif';
        ctx.fillText(label, w / 2, h / 2 + 42);
      }
    });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: stamped ? 0.34 : 0.72 });
  };

  const crates = rawLabels.map((lbl, idx) => {
    const rawM = makeCrateMat(lbl, false);
    const stpM = makeCrateMat(lbl, true);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.84), rawM);
    mesh.position.set(-2.2 + idx * 1.9, 0.9, 0.1);
    mesh.castShadow = true;
    root.add(mesh);
    return { mesh, rawM, stpM, idx };
  });

  const spot = new THREE.SpotLight(0xffd79a, 50, 16, Math.PI / 4, 0.72, 1.3);
  spot.position.set(4.8, 7.2, 8.6);
  spot.target.position.set(4.6, 1.4, 4.8);
  spot.castShadow = true;

  return {
    root,
    spot,
    spotTarget: spot.target,
    update(localT, shotDur) {
      // Sync 3 rhythmic hydraulic stamp slams to audio (0.45 + j * shotDur * 0.28)
      const period = shotDur * 0.28;
      let stampY = 2.65;
      let impactIntensity = 0;

      for (let j = 0; j < 3; j++) {
        const hitT = 0.45 + j * period;
        const dt = localT - hitT;
        if (dt > -0.18 && dt < 0.35) {
          if (dt <= 0) {
            const k = (dt + 0.18) / 0.18;
            stampY = lerp(2.65, 1.72, k * k * k);
          } else {
            const k = dt / 0.35;
            stampY = lerp(1.72, 2.65, easeOutCubic(k));
          }
          if (Math.abs(dt) < 0.09) {
            impactIntensity = 1 - Math.abs(dt) / 0.09;
          }
        }
      }
      stampGroup.position.y = stampY;

      // Move cleats continuously
      cleats.forEach((cl, i) => {
        const x = (((i / 12) + localT * 0.26) % 1) * 4.8 - 2.4;
        cl.position.x = x;
      });

      // Position crates smoothly so each reaches x=0 right on its stamp slam
      crates.forEach((cr, j) => {
        const hitT = 0.45 + j * period;
        const x = (localT - hitT) * 1.85;
        cr.mesh.position.x = x;
        const visible = x > -2.4 && x < 2.45;
        cr.mesh.visible = visible;
        const stamped = localT >= hitT;
        cr.mesh.material = stamped ? cr.stpM : cr.rawM;
        // Brief squash on impact
        const dt = localT - hitT;
        const sq = dt >= 0 && dt < 0.16 ? 1 - 0.16 * (1 - dt / 0.16) : 1;
        cr.mesh.scale.set(1 + (1 - sq) * 0.4, sq, 1 + (1 - sq) * 0.4);
        cr.mesh.position.y = 0.48 + 0.42 * sq;
      });

      return impactIntensity;
    },
  };
}

// =========================================================================
// EXHIBIT 6: Giant Interlocking Machined Brass Gears Under Table (Shot 6)
// =========================================================================
function createExtrudedGear(outerR, innerR, teeth, depth, mat) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.76;
    const rRoot = outerR - 0.16;
    if (i === 0) shape.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
    else shape.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
    shape.lineTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
  }
  shape.closePath();

  // Central hole
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeEngravedGearDisc(radius, textTop, textBot, centerChar) {
  const tex = makeCanvasTex(1024, 1024, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = ctx.createRadialGradient(cx, cy, 40, cx, cy, w / 2);
    grd.addColorStop(0, '#c8953d');
    grd.addColorStop(0.58, '#e3b55c');
    grd.addColorStop(0.88, '#c79338');
    grd.addColorStop(1, '#8d621c');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    // Engraved concentric rings
    ctx.strokeStyle = '#533509';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, cy, 448, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 315, 0, Math.PI * 2); ctx.stroke();

    // Bolts around hub
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#472c07';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 190, cy + Math.sin(a) * 190, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Curved engraved Vietnamese rim text
    const drawArcText = (str, r, startAngle, stepAngle) => {
      ctx.save();
      ctx.fillStyle = '#2b1804';
      ctx.font = '800 62px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const total = (str.length - 1) * stepAngle;
      for (let i = 0; i < str.length; i++) {
        const a = startAngle - total / 2 + i * stepAngle;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(str[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();
    };

    if (textTop) drawArcText(textTop, 382, -Math.PI / 2, 0.145);
    if (textBot) drawArcText(textBot, 382, Math.PI / 2, 0.145);

    if (centerChar) {
      ctx.fillStyle = '#3a2205';
      ctx.font = '800 260px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(centerChar, cx, cy + 12);
    }
  });

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.04, 64),
    [
      new THREE.MeshStandardMaterial({ color: 0xb68432, metalness: 0.9, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ map: tex, metalness: 0.84, roughness: 0.28 }),
      new THREE.MeshStandardMaterial({ map: tex, metalness: 0.84, roughness: 0.28 }),
    ]
  );
  disc.rotation.x = Math.PI / 2;
  return disc;
}

function buildGearsVault(mats) {
  const root = new THREE.Group();
  root.position.set(0, -4.6, 0.2);

  // Dark vault housing under the museum gallery floor
  const back = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 0.4), mats.wall);
  back.position.set(0, 0, -1.3);
  root.add(back);

  // Center main gear (M)
  const gCenter = new THREE.Group();
  gCenter.add(createExtrudedGear(1.65, 0.28, 28, 0.28, mats.brass));
  const cDisc = makeEngravedGearDisc(1.46, 'CHUỖI CUNG ỨNG', 'TỰ CHỦ 100%', 'M');
  cDisc.position.z = 0.16;
  gCenter.add(cDisc);
  root.add(gCenter);

  // Left meshing gear
  const gLeft = new THREE.Group();
  gLeft.position.set(-2.98, 0.32, 0);
  gLeft.add(createExtrudedGear(1.42, 0.24, 24, 0.26, mats.gold));
  const lDisc = makeEngravedGearDisc(1.24, 'QUY MÔ LỚN', '45.000 QUÁN', '');
  lDisc.position.z = 0.15;
  gLeft.add(lDisc);
  root.add(gLeft);

  // Right meshing gear
  const gRight = new THREE.Group();
  gRight.position.set(2.98, -0.25, 0);
  gRight.add(createExtrudedGear(1.42, 0.24, 24, 0.26, mats.gold));
  const rDisc = makeEngravedGearDisc(1.24, 'GIÁ VỐN RẺ', 'LÃI 10.000 TỶ', '');
  rDisc.position.z = 0.15;
  gRight.add(rDisc);
  root.add(gRight);

  // Overhead tungsten pendant lamp illuminating the brass teeth
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), mats.warmGlow);
  bulb.position.set(0, 2.05, 0.6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 24, 1, true), mats.brassDark);
  shade.position.set(0, 2.22, 0.6);
  root.add(bulb, shade);

  const spot = new THREE.SpotLight(0xffcb80, 62, 16, Math.PI / 3.2, 0.65, 1.2);
  spot.position.set(1.2, -2.0, 4.2);
  spot.target.position.set(0, -4.6, 0.2);

  return {
    root,
    spot,
    spotTarget: spot.target,
    update(t) {
      gCenter.rotation.z = t * 0.42;
      gLeft.rotation.z = -t * 0.42 * (28 / 24) + 0.12;
      gRight.rotation.z = -t * 0.42 * (28 / 24) + 0.2;
    },
  };
}

// =========================================================================
// EXHIBIT 7: Museum Glass Display Cloche (Shot 7)
// =========================================================================
function buildClocheExhibit(mats) {
  const root = new THREE.Group();
  root.position.set(-1.6, 0, 4.2);
  root.add(createPedestal(mats, 2.2, 2.2, false));

  // Stepped ebony & brass display base
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.46, 0.22, 48), mats.charcoal);
  base1.position.y = 0.18;
  base1.receiveShadow = true;
  root.add(base1);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.04, 16, 64), mats.gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.30;
  root.add(rim);

  // Plush crimson velvet cushion
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 1.22), mats.velvet);
  pillow.position.y = 0.42;
  pillow.scale.set(1, 0.82, 1);
  pillow.castShadow = true;
  root.add(pillow);
  for (const [sx, sz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), mats.gold);
    tassel.position.set(sx, 0.38, sz);
    root.add(tassel);
  }

  // Hero golden factory + supply crate sculpture resting on velvet cushion!
  const heroObj = new THREE.Group();
  heroObj.position.y = 0.56;
  const factoryBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.72), mats.gold);
  factoryBase.position.y = 0.26;
  factoryBase.castShadow = true;
  heroObj.add(factoryBase);

  // Sawtooth factory roof ridges
  for (let i = -1; i <= 1; i++) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 4), mats.brass);
    ridge.rotation.y = Math.PI / 4;
    ridge.position.set(i * 0.28, 0.66, 0);
    heroObj.add(ridge);
  }
  // Chimney stacks
  for (const x of [-0.32, 0.32]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.45, 16), mats.gold);
    stack.position.set(x, 0.78, -0.18);
    heroObj.add(stack);
  }
  // Glowing golden 'M' emblem on front of factory
  const mBadgeTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c42d23';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffdf8c';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 148px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', w / 2, h / 2 + 10);
  });
  const mBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42),
    new THREE.MeshStandardMaterial({ map: mBadgeTex, emissive: 0x3b0c06, roughness: 0.25 })
  );
  mBadge.position.set(0, 0.28, 0.365);
  heroObj.add(mBadge);
  root.add(heroObj);

  // Crystal Glass Cloche Dome (descends smoothly in Shot 7!)
  const domeGroup = new THREE.Group();
  const domeCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 1.45, 48, 1, true), mats.glass);
  domeCyl.position.y = 1.02;
  const domeTop = new THREE.Mesh(new THREE.SphereGeometry(1.16, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mats.glass);
  domeTop.position.y = 1.74;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 20), mats.charcoal);
  knob.position.y = 2.98;
  const glassRim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.025, 12, 64), mats.brass);
  glassRim.rotation.x = Math.PI / 2;
  glassRim.position.y = 0.31;

  // Red silk cord + hanging brass price tag reading "98%"
  const cordPts = [
    new THREE.Vector3(0, 2.92, 0),
    new THREE.Vector3(0.68, 2.75, 0.35),
    new THREE.Vector3(1.18, 2.25, 0.55),
    new THREE.Vector3(1.22, 1.62, 0.58),
  ];
  const cordCurve = new THREE.CatmullRomCurve3(cordPts);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 24, 0.024, 8, false), mats.redBrand);

  const tagTex = makeCanvasTex(320, 192, (ctx, w, h) => {
    ctx.fillStyle = '#c8953b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6c4911';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#241404';
    ctx.font = '800 84px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('98%', w / 2, h / 2 - 14);
    ctx.font = '700 28px "Be Vietnam Pro", sans-serif';
    ctx.fillText('NGUYÊN LIỆU', w / 2, h / 2 + 54);
  });
  const tag = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.38, 0.04),
    [mats.gold, mats.gold, mats.gold, mats.gold, new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.28, metalness: 0.72 }), mats.brass]
  );
  tag.position.set(1.22, 1.42, 0.58);
  tag.rotation.y = -0.35;

  domeGroup.add(domeCyl, domeTop, knob, glassRim, cord, tag);
  root.add(domeGroup);

  // Inner warm uplight inside dome
  const innerLight = new THREE.PointLight(0xffc978, 6.5, 5.5, 1.8);
  innerLight.position.set(-1.6, 1.2, 4.2);

  const spot = new THREE.SpotLight(0xffe0ad, 52, 16, Math.PI / 4.2, 0.75, 1.3);
  spot.position.set(-1.0, 7.2, 8.2);
  spot.target.position.set(-1.6, 1.1, 4.2);
  spot.castShadow = true;

  return {
    root,
    spot,
    spotTarget: spot.target,
    innerLight,
    update(localT) {
      // Smoothly lower cloche onto cushion between 0.0s and 0.72s
      const drop = easeOutCubic(localT / 0.72);
      domeGroup.position.y = lerp(3.4, 0.0, drop);
      heroObj.rotation.y = Math.sin(localT * 0.7) * 0.16;
      tag.rotation.z = Math.sin(localT * 3.2) * 0.06 * (1 - drop * 0.5);
    },
  };
}

// =========================================================================
// MAIN GALLERY & CINEMATOGRAPHER
// =========================================================================
async function init() {
  await document.fonts.ready;

  const tlRes = await fetch('/build/timeline.json');
  const timeline = await tlRes.json();

  const glCanvas = document.getElementById('gl');
  const hudCanvas = document.getElementById('hud');
  const fxFlash = document.getElementById('fx-flash');
  const hctx = hudCanvas.getContext('2d');

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x100b08);
  scene.fog = new THREE.FogExp2(0x100b08, 0.022);
  scene.environment = buildWarmStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 120);
  const mats = createMaterials();

  // Warm ambient base + rim hemisphere
  const hemi = new THREE.HemisphereLight(0xffdfb0, 0x1b120c, 0.52);
  scene.add(hemi);

  // Dark museum gallery floor + fluted dark back walls
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Back gallery walls with vertical brass pilasters
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 18, 0.5), mats.wall);
  backWall.position.set(0, 6.8, -9.5);
  scene.add(backWall);
  for (let x = -14; x <= 14; x += 4) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.12, 18, 0.6), mats.brassDark);
    pil.position.set(x, 6.8, -9.3);
    scene.add(pil);
  }

  // Subtle floating warm dust motes in the museum spotlights
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    motePos[i * 3] = ((i * 73.1) % 24) - 12;
    motePos[i * 3 + 1] = ((i * 29.7) % 10) - 1.5;
    motePos[i * 3 + 2] = ((i * 51.3) % 18) - 8;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xffd79b, size: 0.055, transparent: true, opacity: 0.42 })
  );
  scene.add(motes);

  // Build all 6 unified 3D exhibits + sub-table gear vault
  const ex1 = buildStorefrontExhibit(mats);
  const ex2 = buildIntroMonument(mats);
  const ex3 = buildSplitFlapExhibit(mats);
  const ex4 = buildCoinSplitExhibit(mats);
  const ex5 = buildStampExhibit(mats);
  const ex6 = buildGearsVault(mats);
  const ex7 = buildClocheExhibit(mats);

  for (const ex of [ex1, ex2, ex3, ex4, ex5, ex6, ex7]) {
    scene.add(ex.root);
    scene.add(ex.spot);
    scene.add(ex.spotTarget);
  }
  scene.add(ex7.innerLight);

  // -----------------------------------------------------------------------
  // 2D Editorial HUD + Karaoke Pill Subtitles (Exact @chiendatinhtrai style)
  // -----------------------------------------------------------------------
  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawHUD(t, shot, localT, shotDur) {
    hctx.clearRect(0, 0, W, H);

    // 1. Minimal Floating Typography ONLY on Opening Hook Counter (#1) and Closing CTA (#8)
    //    (Shots #2-#7 are 100% pure 3D cinematography — diegetic 3D props carry all numbers & text!)
    if (shot && (shot.key === 'hook' || shot.key === 'outro')) {
      const fadeIn = smoothstep(0.08, 0.38, localT);
      const fadeOut = shot.key === 'outro' ? 1 : 1 - smoothstep(shotDur - 0.35, shotDur - 0.05, localT);
      const alpha = fadeIn * fadeOut;
      const slideY = (1 - easeOutCubic(clamp(localT / 0.36, 0, 1))) * 12;

      if (alpha > 0.01) {
        hctx.save();
        hctx.globalAlpha = alpha;
        const x = 48;
        const y = 132 + slideY;

        if (shot.key === 'hook') {
          hctx.font = '700 16px "Be Vietnam Pro", sans-serif';
          hctx.fillStyle = 'rgba(232,190,122,0.88)';
          hctx.fillText('CỬA HÀNG TOÀN CẦU', x, y);

          const cnt = Math.round(lerp(36200, 45000, easeOutCubic(clamp((localT - 0.15) / 1.35, 0, 1))));
          const headline = cnt.toLocaleString('de-DE') + (localT > 1.48 ? '+' : '');
          hctx.shadowColor = 'rgba(0,0,0,0.6)';
          hctx.shadowBlur = 14;
          hctx.font = '800 58px "Be Vietnam Pro", sans-serif';
          hctx.fillStyle = '#fffbf4';
          hctx.fillText(headline, x, y + 58);
        } else {
          // Closing CTA matching M Village ending reveal
          hctx.font = '700 15px "Be Vietnam Pro", sans-serif';
          hctx.fillStyle = 'rgba(232,190,122,0.85)';
          hctx.fillText('GỬI CHO ĐỨA BẠN', x, y);

          hctx.shadowColor = 'rgba(0,0,0,0.65)';
          hctx.shadowBlur = 12;
          hctx.font = '700 32px "Be Vietnam Pro", sans-serif';
          hctx.fillStyle = '#fffbf4';
          hctx.fillText('hay uống Mixue', x, y + 40);
          hctx.fillText('xem bí mật kem 10.000đ', x, y + 78);
        }
        hctx.restore();
      }
    }

    // 2. Compact Understated Karaoke Subtitles (matching @chiendatinhtrai scale)
    const activeLine = timeline.captions.find(c => t >= c.start - 0.04 && t <= c.end);
    if (activeLine) {
      const words = activeLine.words;
      hctx.save();
      hctx.font = '800 22px "Be Vietnam Pro", sans-serif';
      hctx.textBaseline = 'middle';

      const padX = 8;
      const gap = 8;
      const metrics = words.map(w => ({
        ...w,
        tw: hctx.measureText(w.word).width,
      }));
      const totalW = metrics.reduce((acc, m) => acc + m.tw + padX * 2, 0) + gap * (metrics.length - 1);
      const maxW = W - 96;
      const scale = totalW > maxW ? maxW / totalW : 1.0;

      hctx.translate(W / 2, 1105);
      hctx.scale(scale, scale);

      let cx = -totalW / 2;
      for (const m of metrics) {
        const bw = m.tw + padX * 2;
        const bh = 36;
        const isActive = t >= m.start && t < m.end;
        const isPast = t >= m.end;

        if (isActive) {
          const p = clamp((t - m.start) / 0.09, 0, 1);
          const pop = 1 + (1 - p) * 0.06;
          hctx.save();
          hctx.translate(cx + bw / 2, 0);
          hctx.scale(pop, pop);

          let bg = '#ffffff';
          let fg = '#14100d';
          if (m.emphasis === 'gold') {
            bg = '#eab85a';
            fg = '#171007';
          } else if (m.emphasis === 'red') {
            bg = '#de4538';
            fg = '#ffffff';
          }

          hctx.shadowColor = 'rgba(0,0,0,0.42)';
          hctx.shadowBlur = 10;
          hctx.fillStyle = bg;
          drawRoundedRect(hctx, -bw / 2, -bh / 2, bw, bh, 7);
          hctx.fill();

          hctx.shadowBlur = 0;
          hctx.fillStyle = fg;
          hctx.textAlign = 'center';
          hctx.fillText(m.word, 0, 1);
          hctx.restore();
        } else {
          hctx.shadowColor = 'rgba(0,0,0,0.88)';
          hctx.shadowBlur = 8;
          hctx.shadowOffsetY = 2;
          if (m.emphasis === 'gold') {
            hctx.fillStyle = isPast ? 'rgba(240,196,105,0.92)' : 'rgba(240,196,105,0.72)';
          } else if (m.emphasis === 'red') {
            hctx.fillStyle = isPast ? 'rgba(240,108,96,0.95)' : 'rgba(240,108,96,0.75)';
          } else {
            hctx.fillStyle = isPast ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.68)';
          }
          hctx.textAlign = 'center';
          hctx.fillText(m.word, cx + bw / 2, 1);
        }
        cx += bw + gap;
      }
      hctx.restore();
    }
  }

  // -----------------------------------------------------------------------
  // SHOT CAMERA CHOREOGRAPHY
  // -----------------------------------------------------------------------
  const lookTarget = new THREE.Vector3();

  // Track split-flap dirty state so we don't upload 1120x420 CanvasTexture on non-splitflap frames
  let splitFlapDirty = true;
  const exhibits = [
    { key: 'hook', ex: ex1 },
    { key: 'intro', ex: ex2 },
    { key: 'splitflap', ex: ex3 },
    { key: 'coins', ex: ex4 },
    { key: 'stamp', ex: ex5 },
    { key: 'gears', ex: ex6 },
    { key: 'cloche', ex: ex7 },
  ];

  // Lower shadow map to 512px (fast on CPU SwiftShader, crisp on close-up spotlights)
  for (const { ex } of exhibits) {
    if (ex.spot.shadow) ex.spot.shadow.mapSize.set(512, 512);
  }

  function renderAtFrame(frameIdx) {
    const t = frameIdx / timeline.fps;
    const shot = timeline.shots.find(s => t >= s.start && t < s.end) || timeline.shots[timeline.shots.length - 1];
    const localT = Math.max(0, t - shot.start);
    const shotDur = Math.max(0.1, shot.end - shot.start);
    const p = clamp(localT / shotDur, 0, 1);

    // Subtle floating dust drift
    motes.rotation.y = t * 0.03;
    motes.position.y = Math.sin(t * 0.4) * 0.15;

    // Only cast shadows from the active exhibit's spotlight (massive 6x render speedup!)
    const isOutro = shot.key === 'outro';
    for (const { key, ex } of exhibits) {
      const active = key === shot.key;
      ex.spot.castShadow = active && key !== 'gears';
      ex.spot.visible = active || isOutro;
    }
    ex7.innerLight.visible = shot.key === 'cloche' || isOutro;

    // Update only the active shot's props
    if (shot.key === 'hook') ex1.update(t);
    if (shot.key === 'intro' || isOutro) ex2.update(t);
    if (shot.key === 'splitflap') {
      ex3.update(localT);
      splitFlapDirty = true;
    } else if (splitFlapDirty) {
      ex3.update(5.0);
      splitFlapDirty = false;
    }
    if (shot.key === 'coins') ex4.update(localT);
    const stampImpact = shot.key === 'stamp' ? ex5.update(localT, shotDur) : 0;
    if (shot.key === 'gears') ex6.update(t);
    if (shot.key === 'cloche') ex7.update(localT);
    else if (isOutro) ex7.update(5.0);

    // Keep Shot 7 cloche backdrop pure dark museum velvet while showing all exhibits in gallery reveal
    ex2.root.visible = shot.key !== 'cloche';

    // Camera choreography per shot
    let shakeX = 0, shakeY = 0;
    let flashOpacity = 0;

    switch (shot.key) {
      case 'hook': {
        // Fast opening whip-pan sweep revealing full 3-story Mixue flagship + rooftop sign & Snowman
        const sweep = easeOutCubic(clamp(localT / 0.95, 0, 1));
        const push = easeInOutCubic(p);
        camera.fov = 40;
        camera.position.set(
          lerp(-12.4, -7.1, sweep) + lerp(0, 0.3, push),
          lerp(3.1, 2.35, sweep) + lerp(0, -0.15, push),
          lerp(11.4, 10.6, sweep) + lerp(0, -1.2, push)
        );
        lookTarget.set(-7.2, 1.75, 0.25);
        flashOpacity = (1 - sweep) * 0.22;
        break;
      }
      case 'intro': {
        // Hero Mixue turntable framed cleanly with both ice-cream cone and bubble-tea cup visible
        const k = easeInOutCubic(p);
        camera.fov = 38;
        camera.position.set(lerp(-3.8, -2.1, k), lerp(2.4, 1.9, k), lerp(3.4, 2.2, k));
        lookTarget.set(-2.8, 1.0, -3.6);
        break;
      }
      case 'splitflap': {
        // Unobstructed full brushed-brass Solari airport split-flap board (camera cleanly in front of Ex5!)
        const k = easeOutCubic(p);
        camera.fov = 52;
        camera.position.set(lerp(2.9, 3.2, k), lerp(2.15, 1.96, k), lerp(3.55, 2.55, k));
        lookTarget.set(3.2, 1.95, -3.8);
        break;
      }
      case 'coins': {
        // Wide-to-medium framing showing BOTH trays ('BAN KEM 2%' vs 'NGUYEN LIEU 98%') + falling coins!
        const k = easeInOutCubic(p);
        camera.fov = 44;
        camera.position.set(lerp(7.45, 7.6, k), lerp(4.8, 3.5, k), lerp(10.0, 8.8, k));
        lookTarget.set(7.5, lerp(1.45, 0.95, k), lerp(0.1, 0.55, k));
        break;
      }
      case 'stamp': {
        // Full twin brass columns, giant hydraulic 'M' stamp, and raw->MIXUE crates on conveyor!
        const k = easeInOutCubic(p);
        camera.fov = 40;
        shakeX = Math.sin(localT * 65) * stampImpact * 0.09;
        shakeY = Math.cos(localT * 80) * stampImpact * 0.11;
        flashOpacity = stampImpact * 0.25;
        camera.position.set(lerp(4.0, 5.1, k) + shakeX, lerp(3.1, 2.55, k) + shakeY, lerp(14.0, 12.6, k));
        lookTarget.set(4.6, 1.75, 4.8);
        break;
      }
      case 'gears': {
        // Dramatic sub-table view of all 3 interlocking machined brass gears with clear top title space
        const k = easeInOutCubic(p);
        camera.fov = 40;
        camera.position.set(lerp(-1.3, 1.1, k), lerp(-3.8, -4.45, k), lerp(10.2, 8.6, k));
        lookTarget.set(lerp(-0.35, 0.3, k), -4.45, 0.2);
        break;
      }
      case 'cloche': {
        // Hero glass cloche dropping onto crimson velvet pillow, pure dark museum backdrop
        const k = easeOutCubic(p);
        camera.fov = 36;
        camera.position.set(lerp(0.2, -0.5, k), lerp(3.2, 2.35, k), lerp(11.0, 9.6, k));
        lookTarget.set(-1.6, 1.45, 4.2);
        if (localT > 0.65 && localT < 0.95) {
          flashOpacity = (1 - Math.abs(localT - 0.72) / 0.23) * 0.2;
        }
        break;
      }
      case 'outro':
      default: {
        // Iconic grand upward crane pull-out revealing ALL 6 illuminated museum pedestals!
        const k = easeInOutCubic(p);
        camera.fov = lerp(38, 46, k);
        camera.position.set(lerp(-0.4, 0.2, k), lerp(4.2, 16.8, k), lerp(11.5, 22.8, k));
        lookTarget.set(0.3, lerp(1.1, 0.2, k), lerp(2.8, 0.4, k));
        break;
      }
    }

    camera.updateProjectionMatrix();
    camera.lookAt(lookTarget);

    fxFlash.style.opacity = flashOpacity.toFixed(3);
    renderer.render(scene, camera);
    drawHUD(t, shot, localT, shotDur);
  }

  window.__TIMELINE__ = timeline;
  window.__renderFrame = renderAtFrame;
  renderAtFrame(0);
  window.__READY__ = true;
}

init();

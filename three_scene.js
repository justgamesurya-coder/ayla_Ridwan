/**
 * ============================================================================
 * THREE.JS 3D SCENE — TANAMAN & RONCE MELATI ADAT SUNDA TERTIUP ANGIN
 * ============================================================================
 * Menggerakkan dua kanvas WebGL secara harmonis dengan satu mesin angin:
 * 1. #canvas3d          : Sulur ronce melati & dedaunan tepi layar penuh
 * 2. #interludeCanvas3d : Rumpun bunga peony, melati & pakis bergoyang di taman
 *                         pemisah antara bagian Lokasi dan Konfirmasi Kehadiran
 * ============================================================================
 */

(function () {
  'use strict';

  if (typeof THREE === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const FOV_DEG = 45;
  const contexts = [];
  let mouseX = 0, mouseY = 0;
  let targetX = 0, targetY = 0;
  let windowHalfX = window.innerWidth / 2;
  let windowHalfY = window.innerHeight / 2;

  /* --------------------------------------------------------------------------
     PAINTERLY WATERCOLOR TEXTURES (TANAMAN, SULUR MELATI, PAKIS & BUNGA)
     -------------------------------------------------------------------------- */
  function createVineTexture(mirror = false) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');

    if (mirror) {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }

    const strands = [
      { x0: 62, sway: 18, len: 430, blooms: 7 },
      { x0: 128, sway: -16, len: 360, blooms: 6 },
      { x0: 192, sway: 14, len: 290, blooms: 5 }
    ];

    strands.forEach((st, si) => {
      ctx.beginPath();
      ctx.moveTo(st.x0, 0);
      ctx.bezierCurveTo(
        st.x0 + st.sway, st.len * 0.35,
        st.x0 - st.sway, st.len * 0.68,
        st.x0 + st.sway * 0.5, st.len
      );
      ctx.strokeStyle = si === 1 ? 'rgba(112, 134, 96, 0.72)' : 'rgba(96, 118, 82, 0.76)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();

      const steps = st.blooms * 2;
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 1);
        const px = st.x0 + Math.sin(t * Math.PI * 2 + si) * (st.sway * 0.7);
        const py = t * st.len;
        const side = i % 2 === 0 ? 1 : -1;

        drawWatercolorLeaf(ctx, px, py, side * (0.45 + (i % 3) * 0.14), 16 + (i % 3) * 4, 7.5);
        if (i % 2 === 1) {
          drawJasmineCluster(ctx, px + side * 8, py + 6, 7 + (i % 2) * 2, si === 2 && i % 3 === 0);
        }
      }
    });

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createFernPlantTexture(variant = 0, richPink = false) {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 384;
    const ctx = c.getContext('2d');

    const rootX = 192;
    const rootY = 384;
    const stems = variant === 0
      ? [
          { dx: -118, dy: -265, ctrlX: -48, ctrlY: -175, shade: 'rgba(104, 128, 89, 0.88)' },
          { dx: -52, dy: -328, ctrlX: -22, ctrlY: -210, shade: 'rgba(122, 145, 102, 0.85)' },
          { dx: 18, dy: -348, ctrlX: 8, ctrlY: -225, shade: 'rgba(93, 117, 78, 0.88)' },
          { dx: 88, dy: -292, ctrlX: 44, ctrlY: -185, shade: 'rgba(130, 151, 108, 0.82)' },
          { dx: 132, dy: -220, ctrlX: 68, ctrlY: -135, shade: 'rgba(112, 134, 94, 0.8)' }
        ]
      : [
          { dx: -128, dy: -230, ctrlX: -62, ctrlY: -145, shade: 'rgba(98, 121, 84, 0.86)' },
          { dx: -64, dy: -310, ctrlX: -32, ctrlY: -195, shade: 'rgba(125, 147, 104, 0.84)' },
          { dx: 8, dy: -335, ctrlX: -8, ctrlY: -215, shade: 'rgba(110, 134, 92, 0.86)' },
          { dx: 78, dy: -285, ctrlX: 38, ctrlY: -180, shade: 'rgba(132, 152, 110, 0.82)' }
        ];

    stems.forEach((s, idx) => {
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.quadraticCurveTo(rootX + s.ctrlX, rootY + s.ctrlY, rootX + s.dx, rootY + s.dy);
      ctx.strokeStyle = s.shade;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      const count = 11;
      for (let i = 2; i <= count; i++) {
        const t = i / (count + 1);
        const omt = 1 - t;
        const bx = omt * omt * rootX + 2 * omt * t * (rootX + s.ctrlX) + t * t * (rootX + s.dx);
        const by = omt * omt * rootY + 2 * omt * t * (rootY + s.ctrlY) + t * t * (rootY + s.dy);
        const tangentAngle = Math.atan2(s.dy, s.dx);
        const leafSize = (1 - t * 0.45) * 32;

        drawWatercolorLeaf(ctx, bx, by, tangentAngle - 0.65, leafSize, leafSize * 0.34, s.shade);
        drawWatercolorLeaf(ctx, bx, by, tangentAngle + 0.65, leafSize, leafSize * 0.34, s.shade);
      }

      if (idx % 2 === 1) {
        drawJasmineCluster(ctx, rootX + s.dx * 0.86, rootY + s.dy * 0.86, richPink ? 13 : 11, richPink);
      }
    });

    if (richPink) {
      drawWatercolorPeony(ctx, rootX - 66, rootY - 72, 38, '#d4708f', '#f4b8cb');
      drawWatercolorPeony(ctx, rootX + 52, rootY - 58, 34, '#c75b7c', '#f0a8be');
      drawWatercolorPeony(ctx, rootX - 6, rootY - 115, 30, '#e390aa', '#fae1e8');
      drawJasmineCluster(ctx, rootX + 22, rootY - 148, 14, false);
    } else {
      drawWatercolorPeony(ctx, rootX - 58, rootY - 46, 34, '#e6b4be', '#f7dce1');
      drawWatercolorPeony(ctx, rootX + 48, rootY - 38, 30, '#eabec6', '#fbe8ec');
      drawJasmineCluster(ctx, rootX - 6, rootY - 64, 13, false);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function drawWatercolorLeaf(ctx, x, y, angle, len, width, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, color || 'rgba(102, 126, 86, 0.86)');
    grad.addColorStop(1, 'rgba(156, 176, 132, 0.66)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -width, len, 0);
    ctx.quadraticCurveTo(len * 0.5, width, 0, 0);
    ctx.fill();

    ctx.strokeStyle = 'rgba(72, 92, 58, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(len * 0.82, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawJasmineCluster(ctx, cx, cy, r, blush = false) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let p = 0; p < 5; p++) {
      const a = (p * Math.PI * 2) / 5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = blush ? 'rgba(244, 198, 208, 0.92)' : 'rgba(255, 253, 246, 0.95)';
      ctx.strokeStyle = 'rgba(168, 138, 86, 0.28)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(r * 0.55, 0, r * 0.52, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(214, 172, 92, 0.94)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWatercolorPeony(ctx, cx, cy, radius, outerHex, innerHex) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let ring = 0; ring < 2; ring++) {
      const petalsN = ring === 0 ? 7 : 5;
      const rr = ring === 0 ? radius : radius * 0.62;
      ctx.fillStyle = ring === 0 ? outerHex : innerHex;
      ctx.strokeStyle = 'rgba(148, 82, 98, 0.3)';
      ctx.lineWidth = 1;
      for (let i = 0; i < petalsN; i++) {
        const ang = (i * Math.PI * 2) / petalsN + ring * 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rr * 0.42, Math.sin(ang) * rr * 0.42, rr * 0.46, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(222, 178, 92, 0.94)';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* --------------------------------------------------------------------------
     SHARED WIND & BOTANICAL BUILDERS
     -------------------------------------------------------------------------- */
  function createFlexiblePlant(scene, list, texture, width, height, anchorTop, phaseOffset, bendStrength, layoutSlot) {
    const geo = new THREE.PlaneGeometry(width, height, 8, 14);
    const pos = geo.attributes.position;
    const basePositions = new Float32Array(pos.array.length);
    basePositions.set(pos.array);

    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = {
      width,
      height,
      anchorTop,
      phase: phaseOffset,
      bendStrength,
      basePositions,
      layoutSlot
    };

    list.push(mesh);
    scene.add(mesh);
    return mesh;
  }

  function createWindPetals(scene, list, count, camZ, widthFn, heightFn) {
    const petalColors = [0xffffff, 0xfffaf0, 0xf7ecd9, 0xf4dde2];
    const petalMaterials = petalColors.map((c) => new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    }));

    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(0.2, 0.26, 0.34, 0.64, 0, 0.96);
    petalShape.bezierCurveTo(-0.34, 0.64, -0.2, 0.26, 0, 0);

    const petalGeo = new THREE.ShapeGeometry(petalShape);
    petalGeo.center();

    function bounds() {
      const vH = 2 * Math.tan((FOV_DEG * Math.PI) / 360) * camZ;
      const vW = vH * (widthFn() / Math.max(1, heightFn()));
      return { w: vW, halfH: vH / 2 };
    }

    function reset(mesh, initial = false) {
      const b = bounds();
      mesh.position.x = (Math.random() - 0.5) * Math.max(10, b.w);
      mesh.position.y = initial ? (Math.random() - 0.5) * b.halfH * 2 : b.halfH + 0.8 + Math.random() * 2;
      mesh.position.z = -1.5 + Math.random() * 4;
      mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      mesh.userData = {
        speedY: 0.008 + Math.random() * 0.011,
        driftBias: (Math.random() - 0.3) * 0.006,
        rotSpeedX: (Math.random() - 0.5) * 0.014,
        rotSpeedY: (Math.random() - 0.5) * 0.014,
        rotSpeedZ: (Math.random() - 0.5) * 0.012,
        swayOffset: Math.random() * 6.28,
        resetFn: reset
      };
    }

    for (let i = 0; i < count; i++) {
      const mat = petalMaterials[Math.floor(Math.random() * petalMaterials.length)];
      const mesh = new THREE.Mesh(petalGeo, mat);
      const scale = 0.14 + Math.random() * 0.14;
      mesh.scale.set(scale, scale, scale);
      reset(mesh, true);
      list.push(mesh);
      scene.add(mesh);
    }
  }

  function getWindDisplacement(time, worldX, progress, phase, strength) {
    const baseBreeze = Math.sin(time * 0.9 + phase) * 0.42;
    const passingGust = Math.pow((Math.sin(time * 0.42 + worldX * 0.12) + 1) * 0.5, 2) * 0.65;
    const tipRipple = Math.sin(time * 2.2 + progress * 3.1 + phase) * 0.12;
    return (baseBreeze + passingGust + tipRipple) * strength * Math.pow(progress, 1.55);
  }

  function updatePlantsAndPetals(plants, petals, time, halfH, gustX) {
    for (let i = 0; i < plants.length; i++) {
      const plant = plants[i];
      if (!plant.visible) continue;

      const { height, anchorTop, phase, bendStrength, basePositions } = plant.userData;
      const posAttr = plant.geometry.attributes.position;
      const arr = posAttr.array;
      const halfHMesh = height / 2;

      for (let v = 0; v < arr.length; v += 3) {
        const bx = basePositions[v];
        const by = basePositions[v + 1];
        const bz = basePositions[v + 2];

        const progress = anchorTop ? (halfHMesh - by) / height : (by + halfHMesh) / height;
        const clampedP = Math.max(0, Math.min(1, progress));

        const bendX = getWindDisplacement(time, plant.position.x, clampedP, phase, bendStrength);
        const bendZ = Math.cos(time * 1.15 + clampedP * 2.4 + phase) * 0.25 * clampedP * bendStrength;
        const arcDrop = Math.abs(bendX) * 0.08 * clampedP;

        arr[v] = bx + bendX;
        arr[v + 1] = anchorTop ? by + arcDrop : by - arcDrop;
        arr[v + 2] = bz + bendZ;
      }
      posAttr.needsUpdate = true;
    }

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const ud = p.userData;
      p.position.y -= ud.speedY;
      p.position.x += ud.driftBias + gustX + Math.sin(time + ud.swayOffset) * 0.01;
      p.rotation.x += ud.rotSpeedX;
      p.rotation.y += ud.rotSpeedY;
      p.rotation.z += ud.rotSpeedZ;
      if (p.position.y < -halfH - 1.5) ud.resetFn(p);
    }
  }

  /* --------------------------------------------------------------------------
     KONTEKS 1: KANVAS UTAMA (#canvas3d) — LAYAR PENUH
     -------------------------------------------------------------------------- */
  function setupMainScene() {
    const canvas = document.getElementById('canvas3d');
    if (!canvas) return;

    const camZ = 20;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV_DEG, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 1000);
    camera.position.z = camZ;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      return;
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const plants = [];
    const petals = [];
    const texVineL = createVineTexture(false);
    const texVineR = createVineTexture(true);
    const texFernA = createFernPlantTexture(0, false);
    const texFernB = createFernPlantTexture(1, false);

    createFlexiblePlant(scene, plants, texVineL, 4.4, 8.6, true, 0.2, 0.92, 'top-left');
    createFlexiblePlant(scene, plants, texVineR, 4.4, 8.6, true, 1.9, 0.92, 'top-right');
    createFlexiblePlant(scene, plants, texFernA, 7.6, 7.6, false, 0.6, 1.05, 'bottom-left');
    createFlexiblePlant(scene, plants, texFernB, 6.2, 6.2, false, 2.3, 1.15, 'bottom-left-inner');
    createFlexiblePlant(scene, plants, texFernB, 7.6, 7.6, false, 1.3, 1.05, 'bottom-right');
    createFlexiblePlant(scene, plants, texFernA, 6.2, 6.2, false, 3.1, 1.15, 'bottom-right-inner');

    createWindPetals(scene, petals, 16, camZ, () => window.innerWidth, () => window.innerHeight);

    function layout() {
      const vH = 2 * Math.tan((FOV_DEG * Math.PI) / 360) * camZ;
      const w = vH * (window.innerWidth / Math.max(1, window.innerHeight));
      const halfW = w / 2;
      const halfH = vH / 2;
      const isNarrow = window.innerWidth < 720;
      const edgeScale = isNarrow ? Math.max(0.46, w / 11.8) : Math.min(1.18, Math.max(0.85, w / 24));

      plants.forEach((p) => {
        const { height, layoutSlot } = p.userData;
        p.scale.set(edgeScale, edgeScale, 1);
        const scaledH = height * edgeScale;
        switch (layoutSlot) {
          case 'top-left':
            p.position.set(-halfW + (isNarrow ? 0.45 : 2.15), halfH - scaledH / 2 + (isNarrow ? 0.55 : 0.15), 0.4);
            break;
          case 'top-right':
            p.position.set(halfW - (isNarrow ? 0.45 : 2.15), halfH - scaledH / 2 + (isNarrow ? 0.55 : 0.15), 0.4);
            break;
          case 'bottom-left':
            p.position.set(-halfW + (isNarrow ? 0.35 : 2.4), -halfH + scaledH / 2 - (isNarrow ? 0.95 : 0.25), 0.6);
            break;
          case 'bottom-left-inner':
            p.position.set(-halfW + 4.75, -halfH + scaledH / 2 - 0.35, 0.2);
            p.visible = !isNarrow;
            break;
          case 'bottom-right':
            p.position.set(halfW - (isNarrow ? 0.35 : 2.4), -halfH + scaledH / 2 - (isNarrow ? 0.95 : 0.25), 0.6);
            break;
          case 'bottom-right-inner':
            p.position.set(halfW - 4.75, -halfH + scaledH / 2 - 0.35, 0.2);
            p.visible = !isNarrow;
            break;
        }
      });
    }

    const btnOpen = document.getElementById('btnOpenInvitation');
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        for (let i = 0; i < petals.length; i++) {
          petals[i].position.set((Math.random() - 0.5) * 3, 0.5, 4);
          const angle = Math.random() * Math.PI * 2;
          petals[i].userData.driftBias = Math.cos(angle) * (0.06 + Math.random() * 0.1);
        }
      });
    }

    layout();
    contexts.push({
      scene,
      camera,
      renderer,
      plants,
      petals,
      camZ,
      resize: () => {
        camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        layout();
      },
      getHalfH: () => Math.tan((FOV_DEG * Math.PI) / 360) * camZ,
      applyCameraParallax: true
    });
  }

  /* --------------------------------------------------------------------------
     KONTEKS 2: KANVAS TAMAN INTERLUDE (#interludeCanvas3d) — ANTARA LOKASI & RSVP
     -------------------------------------------------------------------------- */
  function setupInterludeScene() {
    const canvas = document.getElementById('interludeCanvas3d');
    const wrap = document.getElementById('scenicInterlude');
    if (!canvas || !wrap) return;

    const camZ = 14;
    const wPx = () => Math.max(280, wrap.clientWidth || 520);
    const hPx = () => Math.max(200, wrap.clientHeight || 250);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV_DEG, wPx() / hPx(), 0.1, 100);
    camera.position.z = camZ;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      return;
    }
    renderer.setSize(wPx(), hPx());
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const plants = [];
    const petals = [];
    const texVineL = createVineTexture(false);
    const texVineR = createVineTexture(true);
    const texBushPinkL = createFernPlantTexture(0, true);
    const texBushPinkR = createFernPlantTexture(1, true);
    const texFernSide = createFernPlantTexture(0, false);

    // Rumpun bunga peony-melati & pakis di kiri dan kanan taman mengapit air mancur
    createFlexiblePlant(scene, plants, texBushPinkL, 6.2, 6.6, false, 0.3, 1.15, 'i-left-main');
    createFlexiblePlant(scene, plants, texFernSide, 5.2, 5.6, false, 1.8, 1.22, 'i-left-back');
    createFlexiblePlant(scene, plants, texBushPinkR, 6.2, 6.6, false, 1.0, 1.15, 'i-right-main');
    createFlexiblePlant(scene, plants, texFernSide, 5.2, 5.6, false, 2.5, 1.22, 'i-right-back');
    createFlexiblePlant(scene, plants, texVineL, 3.2, 4.4, true, 0.7, 0.85, 'i-top-left');
    createFlexiblePlant(scene, plants, texVineR, 3.2, 4.4, true, 2.1, 0.85, 'i-top-right');

    createWindPetals(scene, petals, 10, camZ, wPx, hPx);

    function layout() {
      const vH = 2 * Math.tan((FOV_DEG * Math.PI) / 360) * camZ;
      const vW = vH * (wPx() / hPx());
      const halfW = vW / 2;
      const halfH = vH / 2;
      const sc = Math.min(1.08, Math.max(0.76, vW / 18));

      plants.forEach((p) => {
        const { height, layoutSlot } = p.userData;
        p.scale.set(sc, sc, 1);
        const sH = height * sc;
        switch (layoutSlot) {
          case 'i-left-main':
            p.position.set(-halfW + 1.4, -halfH + sH / 2 - 0.55, 0.6);
            break;
          case 'i-left-back':
            p.position.set(-halfW + 3.4, -halfH + sH / 2 - 0.85, 0.1);
            break;
          case 'i-right-main':
            p.position.set(halfW - 1.4, -halfH + sH / 2 - 0.55, 0.6);
            break;
          case 'i-right-back':
            p.position.set(halfW - 3.4, -halfH + sH / 2 - 0.85, 0.1);
            break;
          case 'i-top-left':
            p.position.set(-halfW + 0.9, halfH - sH / 2 + 0.35, 0.3);
            break;
          case 'i-top-right':
            p.position.set(halfW - 0.9, halfH - sH / 2 + 0.35, 0.3);
            break;
        }
      });
    }

    layout();
    contexts.push({
      scene,
      camera,
      renderer,
      plants,
      petals,
      camZ,
      resize: () => {
        camera.aspect = wPx() / hPx();
        camera.updateProjectionMatrix();
        renderer.setSize(wPx(), hPx());
        layout();
      },
      getHalfH: () => Math.tan((FOV_DEG * Math.PI) / 360) * camZ,
      applyCameraParallax: false
    });
  }

  function initAll() {
    setupMainScene();
    setupInterludeScene();

    if (!contexts.length) return;

    window.addEventListener('resize', () => {
      windowHalfX = window.innerWidth / 2;
      windowHalfY = window.innerHeight / 2;
      contexts.forEach((c) => c.resize());
    });

    document.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX - windowHalfX) * 0.0005;
      mouseY = (e.clientY - windowHalfY) * 0.0005;
    });

    document.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        mouseX = (e.touches[0].clientX - windowHalfX) * 0.0007;
        mouseY = (e.touches[0].clientY - windowHalfY) * 0.0007;
      }
    }, { passive: true });

    function loop() {
      requestAnimationFrame(loop);
      const time = performance.now() * 0.001;
      const gustX = (Math.sin(time * 0.42) + 0.5) * 0.012;

      targetX += (mouseX - targetX) * 0.04;
      targetY += (mouseY - targetY) * 0.04;

      for (let i = 0; i < contexts.length; i++) {
        const ctx = contexts[i];
        if (ctx.applyCameraParallax) {
          ctx.camera.position.x = targetX * 2.2;
          ctx.camera.position.y = -targetY * 1.6;
          ctx.camera.lookAt(0, 0, 0);
        }
        updatePlantsAndPetals(ctx.plants, ctx.petals, time, ctx.getHalfH(), gustX);
        ctx.renderer.render(ctx.scene, ctx.camera);
      }
    }

    loop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();

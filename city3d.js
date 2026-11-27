import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CITY_PLOTS, getTypeMeta } from './data.js';

const TIME_MODES = {
  day: {
    name: 'Jour',
    icon: '☀️',
    sky: 0xcce8fa,
    fog: 0xdbeefe,
    ambientColor: 0xffffff,
    ambientIntensity: 0.45,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x64748b,
    hemiIntensity: 0.72,
    sunColor: 0xfff8eb,
    sunIntensity: 1.75,
    sunPos: [30, 42, 24],
    fillColor: 0x93c5fd,
    fillIntensity: 0.4,
    lampsOn: false,
    interiorEmissive: 0.25,
    skylineWindowEmissive: 0.05,
    exposure: 1.04,
  },
  sunset: {
    name: 'Crépuscule',
    icon: '🌇',
    sky: 0xe98a62,
    fog: 0xf4a982,
    ambientColor: 0xffedd5,
    ambientIntensity: 0.32,
    hemiSky: 0xfdba74,
    hemiGround: 0x312e81,
    hemiIntensity: 0.58,
    sunColor: 0xfb923c,
    sunIntensity: 1.65,
    sunPos: [-36, 15, 26],
    fillColor: 0x818cf8,
    fillIntensity: 0.35,
    lampsOn: true,
    interiorEmissive: 0.75,
    skylineWindowEmissive: 0.45,
    exposure: 0.98,
  },
  night: {
    name: 'Nuit',
    icon: '🌙',
    sky: 0x0b1224,
    fog: 0x111c36,
    ambientColor: 0x334155,
    ambientIntensity: 0.28,
    hemiSky: 0x1e3a8a,
    hemiGround: 0x090d1a,
    hemiIntensity: 0.42,
    sunColor: 0x93c5fd,
    sunIntensity: 0.65,
    sunPos: [-22, 34, -20],
    fillColor: 0x38bdf8,
    fillIntensity: 0.22,
    lampsOn: true,
    interiorEmissive: 1.05,
    skylineWindowEmissive: 0.78,
    exposure: 0.95,
  },
};

// =========================================================================
// PROCEDURAL CANVAS TEXTURES
// =========================================================================

function makeStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dcd9d2';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle paving tiles
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.18)';
  ctx.lineWidth = 2;
  const step = 32;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  // Subtle grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(100,100,95,0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParquetTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7d3b7';
  ctx.fillRect(0, 0, 256, 256);
  const plankH = 24;
  for (let y = 0; y < 256; y += plankH) {
    ctx.fillStyle = y % 48 === 0 ? 'rgba(180,130,80,0.12)' : 'rgba(255,245,230,0.15)';
    ctx.fillRect(0, y, 256, plankH - 1);
    ctx.strokeStyle = 'rgba(130, 90, 50, 0.18)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkylineWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 248; y += 18) {
    for (let x = 8; x < 120; x += 18) {
      ctx.fillStyle = Math.random() > 0.28 ? '#e2e8f0' : '#64748b';
      ctx.fillRect(x, y, 11, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================================
// ARCHITECTURAL SHAPE HELPERS (Non-boxy rounded & stadium geometry)
// =========================================================================

function createRoundedRectShape(w, d, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  const rad = Math.min(r, hw - 0.05, hd - 0.05);
  s.moveTo(-hw + rad, -hd);
  s.lineTo(hw - rad, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + rad);
  s.lineTo(hw, hd - rad);
  s.quadraticCurveTo(hw, hd, hw - rad, hd);
  s.lineTo(-hw + rad, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - rad);
  s.lineTo(-hw, -hd + rad);
  s.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
  return s;
}

function createExtrudedSlab(w, d, r, height, bevel = 0.05) {
  const shape = createRoundedRectShape(w, d, r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}

function createCurvedWallSegment(w, d, r, height, thickness, sideFilter) {
  // Build thin curved wall panels along the perimeter of a rounded rect (or stadium)
  // sideFilter: 'back' (z <= 0 or x <= 0) vs 'front' (z > 0 and x > 0) for smooth cutaway
  const shape = createRoundedRectShape(w, d, r);
  const pts = shape.getPoints(40);
  const group = new THREE.Group();

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    // Note: after rotateX(-PI/2), shape (x, y) maps to world (x, -y) in Z
    const ax = a.x;
    const az = -a.y;
    const bx = b.x;
    const bz = -b.y;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;

    const isFrontOrRight = mz > 0.05 || mx > 0.05;
    if (sideFilter === 'front' && !isFrontOrRight) continue;
    if (sideFilter === 'back' && isFrontOrRight) continue;

    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.01) continue;
    const angle = Math.atan2(bz - az, bx - ax);

    const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 0.03, height, thickness));
    seg.position.set(mx, height / 2, mz);
    seg.rotation.y = -angle;
    group.add(seg);
  }
  return group;
}

export class City3D {
  constructor(container, labelsLayer, callbacks = {}) {
    this.container = container;
    this.labelsLayer = labelsLayer;
    this.onBuildingClick = callbacks.onBuildingClick || (() => {});
    this.onEmptyPlotClick = callbacks.onEmptyPlotClick || (() => {});
    this.onEmptyPlotHover = callbacks.onEmptyPlotHover || (() => {});
    this.onBackgroundClick = callbacks.onBackgroundClick || (() => {});

    this.timeMode = 'day';
    this.globalCutaway = false;
    this.selectedBuildingId = null;
    this.openInteriorIds = new Set();

    this.buildingEntries = new Map();
    this.emptyPlotMeshes = new Map();
    this.labelElements = new Map();

    this.cars = [];
    this.pedestrians = [];
    this.clouds = [];
    this.fountainDrops = [];
    this.lampBulbs = [];
    this.lampLights = [];
    this.trafficLights = [];
    this.skylineMats = [];
    this.animatedProps = [];
    this.flyingMails = [];

    this.cameraGoal = null;
    this.targetGoal = null;
    this.selectionRing = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clock = new THREE.Clock();

    // Shared procedural textures
    this.stoneTex = makeStoneTexture();
    this.asphaltTex = makeAsphaltTexture();
    this.parquetTex = makeParquetTexture();
    this.skylineWinTex = makeSkylineWindowTexture();

    this._initScene();
    this._buildEnvironment();
    this._buildRoads();
    this._buildCentralPark();
    this._buildTrafficLights();
    this._buildStreetLamps();
    this._buildSurroundingCity();
    this._buildTreesAndGreenery();
    this._buildClouds();
    this._spawnVehicles();
    this._spawnPedestrians();
    this._createSelectionRing();
    this._bindEvents();
    this.setTimeMode('day');
    this._animate();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcce8fa);
    this.scene.fog = new THREE.FogExp2(0xdbeefe, 0.0088);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 260);
    this.camera.position.set(34, 27, 36);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.container.appendChild(this.renderer.domElement);

    // Realistic environment reflections for glass, metal & cars!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.07;
    this.controls.minDistance = 8.5;
    this.controls.maxDistance = 78;
    this.controls.target.set(0, 1.5, 0);

    // Lighting rig: Hemisphere + Warm Key Sun + Cool Rim/Fill
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x64748b, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8eb, 1.75);
    this.sunLight.position.set(30, 42, 24);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 120;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x93c5fd, 0.4);
    this.fillLight.position.set(-28, 22, -24);
    this.scene.add(this.fillLight);
  }

  _buildEnvironment() {
    // Expansive urban ground plane fading into horizon fog
    const farGround = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.95 })
    );
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.y = -0.06;
    farGround.receiveShadow = true;
    this.scene.add(farGround);

    // Lush district green base
    const grass = new THREE.Mesh(
      new THREE.BoxGeometry(52, 0.14, 52),
      new THREE.MeshStandardMaterial({ color: 0x6ba347, roughness: 0.92 })
    );
    grass.position.y = -0.05;
    grass.receiveShadow = true;
    this.scene.add(grass);

    // Rounded stone sidewalk pads for each of the 8 building blocks
    const padTex = this.stoneTex.clone();
    padTex.needsUpdate = true;
    padTex.repeat.set(3, 3);
    const padMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.82 });
    const padGeo = createExtrudedSlab(8.7, 8.7, 0.95, 0.16, 0.04);

    for (const plot of CITY_PLOTS) {
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(plot.x, 0, plot.z);
      pad.receiveShadow = true;
      this.scene.add(pad);
    }
  }

  _buildRoads() {
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.asphaltTex,
      roughness: 0.85,
      metalness: 0.05,
    });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
    const roadY = 0.025;
    const roadW = 3.8;
    const coords = [-19.5, -6.5, 6.5, 19.5];
    const roadLen = 43.2;

    // Horizontal avenues
    for (const z of coords) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(roadLen, 0.05, roadW), roadMat);
      mesh.position.set(0, roadY, z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      for (let x = -17.4; x <= 17.4; x += 2.6) {
        if (coords.some((c) => Math.abs(x - c) < 2.3)) continue;
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.015, 0.11), lineMat);
        dash.position.set(x, roadY + 0.032, z);
        this.scene.add(dash);
      }
    }

    // Vertical avenues
    for (const x of coords) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.05, roadLen), roadMat);
      mesh.position.set(x, roadY + 0.002, 0);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      for (let z = -17.4; z <= 17.4; z += 2.6) {
        if (coords.some((c) => Math.abs(z - c) < 2.3)) continue;
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 1.15), lineMat);
        dash.position.set(x, roadY + 0.034, z);
        this.scene.add(dash);
      }
    }

    // Crosswalks around the 4 central intersections
    const inner = [-6.5, 6.5];
    for (const ix of inner) {
      for (const iz of inner) {
        for (let s = -1.1; s <= 1.1; s += 0.55) {
          const st1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.85), lineMat);
          st1.position.set(ix + s, roadY + 0.036, iz + 2.35);
          this.scene.add(st1);

          const st2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.85), lineMat);
          st2.position.set(ix + s, roadY + 0.036, iz - 2.35);
          this.scene.add(st2);

          const st3 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.015, 0.26), lineMat);
          st3.position.set(ix + 2.35, roadY + 0.036, iz + s);
          this.scene.add(st3);

          const st4 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.015, 0.26), lineMat);
          st4.position.set(ix - 2.35, roadY + 0.036, iz + s);
          this.scene.add(st4);
        }
      }
    }
  }

  _buildCentralPark() {
    // Rounded stone plaza at (0, 0)
    const plazaTex = this.stoneTex.clone();
    plazaTex.needsUpdate = true;
    plazaTex.repeat.set(3, 3);
    const plaza = new THREE.Mesh(
      createExtrudedSlab(8.6, 8.6, 1.3, 0.16, 0.04),
      new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.8 })
    );
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // 4 rounded organic lawn islands
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x5c943e, roughness: 0.9 });
    const lawnGeo = createExtrudedSlab(2.75, 2.75, 0.75, 0.12, 0.03);
    const flowerColors = [0xf43f5e, 0xfbbf24, 0xa855f7, 0xfb7185];
    const offsets = [
      [-2.4, -2.4],
      [2.4, -2.4],
      [-2.4, 2.4],
      [2.4, 2.4],
    ];

    offsets.forEach(([ox, oz], idx) => {
      const lawn = new THREE.Mesh(lawnGeo, lawnMat);
      lawn.position.set(ox, 0.14, oz);
      lawn.receiveShadow = true;
      this.scene.add(lawn);
      this._createOrganicTree(ox, 0.24, oz, 0.86);

      // Small flower clusters
      const flowerMat = new THREE.MeshStandardMaterial({ color: flowerColors[idx], roughness: 0.7 });
      for (let f = 0; f < 4; f++) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), flowerMat);
        fl.position.set(ox + Math.cos(f * 1.6) * 0.85, 0.3, oz + Math.sin(f * 1.6) * 0.85);
        this.scene.add(fl);
      }
    });

    // Tiered circular stone fountain
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.78, 0.42, 32), stoneMat);
    basin.position.set(0, 0.34, 0);
    basin.castShadow = true;
    basin.receiveShadow = true;
    this.scene.add(basin);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 0.36, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.08,
        metalness: 0.1,
        transmission: 0.3,
        transparent: true,
        opacity: 0.88,
      })
    );
    water.position.set(0, 0.42, 0);
    this.scene.add(water);

    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.25, 0.3, 24), stoneMat);
    tier1.position.set(0, 0.82, 0);
    tier1.castShadow = true;
    this.scene.add(tier1);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.05, 16), stoneMat);
    spire.position.set(0, 0.85, 0);
    this.scene.add(spire);

    // Fountain water droplets
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
    });
    const dropGeo = new THREE.SphereGeometry(0.075, 7, 7);
    for (let i = 0; i < 20; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      drop.userData = {
        angle: (i / 20) * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        speed: 1.55 + Math.random() * 0.55,
        radius: 0.5 + Math.random() * 0.65,
      };
      this.scene.add(drop);
      this.fountainDrops.push(drop);
    }

    // Modern curved-slat wooden park benches
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const benchCoords = [
      [0, -2.6, 0],
      [0, 2.6, 0],
      [-2.6, 0, Math.PI / 2],
      [2.6, 0, Math.PI / 2],
    ];
    for (const [bx, bz, rot] of benchCoords) {
      const bGroup = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.42), woodMat);
      seat.position.y = 0.28;
      seat.castShadow = true;
      bGroup.add(seat);
      for (const lx of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.36), legMat);
        leg.position.set(lx, 0.14, 0);
        bGroup.add(leg);
      }
      bGroup.position.set(bx, 0.14, bz);
      bGroup.rotation.y = rot;
      this.scene.add(bGroup);
    }
  }

  _createOrganicTree(x, y, z, scale = 1) {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 1.05 * scale, 9),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 })
    );
    trunk.position.y = 0.52 * scale;
    trunk.castShadow = true;
    group.add(trunk);

    const greens = [0x2d6a4f, 0x40916c, 0x52b788, 0x3a7d44];
    const baseColor = greens[Math.floor(Math.abs(x * 7 + z * 13)) % greens.length];
    const foliageMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.85 });

    // Multi-sphere organic canopy
    const puffs = [
      [0, 1.38, 0, 0.72],
      [0.36, 1.25, 0.2, 0.52],
      [-0.35, 1.3, -0.18, 0.54],
      [0.08, 1.76, -0.05, 0.48],
    ];
    for (const [px, py, pz, r] of puffs) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 10, 10), foliageMat);
      leaf.position.set(px * scale, py * scale, pz * scale);
      leaf.castShadow = true;
      group.add(leaf);
    }

    group.position.set(x, y, z);
    this.scene.add(group);
    return group;
  }

  _buildTrafficLights() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const corners = [
      [-4.45, -4.45, 0],
      [4.45, -4.45, Math.PI / 2],
      [4.45, 4.45, Math.PI],
      [-4.45, 4.45, -Math.PI / 2],
    ];

    corners.forEach(([x, z, rot], idx) => {
      const group = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.35, 8), poleMat);
      pole.position.y = 1.18;
      group.add(pole);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), housingMat);
      box.position.y = 2.35;
      group.add(box);

      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.0 });

      const redBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), redMat);
      redBulb.position.set(0, 2.5, 0.11);
      group.add(redBulb);

      const greenBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), greenMat);
      greenBulb.position.set(0, 2.2, 0.11);
      group.add(greenBulb);

      group.position.set(x, 0.12, z);
      group.rotation.y = rot;
      this.scene.add(group);
      this.trafficLights.push({ redMat, greenMat, offset: idx % 2 === 0 ? 0 : Math.PI });
    });
  }

  _buildStreetLamps() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.35 });
    const lampPositions = [
      [-8.7, -8.7, Math.PI / 4],
      [8.7, -8.7, (3 * Math.PI) / 4],
      [8.7, 8.7, (-3 * Math.PI) / 4],
      [-8.7, 8.7, -Math.PI / 4],
      [-17.4, -8.7, 0],
      [17.4, -8.7, Math.PI],
      [-17.4, 8.7, 0],
      [17.4, 8.7, Math.PI],
    ];

    for (const [lx, lz, rot] of lampPositions) {
      const group = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 2.8, 10), poleMat);
      pole.position.y = 1.4;
      pole.castShadow = true;
      group.add(pole);

      // Sleek curved arm
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.07), poleMat);
      arm.position.set(0.24, 2.78, 0);
      group.add(arm);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.12,
      });
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bulbMat);
      lens.scale.set(1.2, 0.55, 0.9);
      lens.position.set(0.46, 2.72, 0);
      group.add(lens);
      this.lampBulbs.push(bulbMat);

      group.position.set(lx, 0.12, lz);
      group.rotation.y = rot;
      this.scene.add(group);
    }

    const glowPoints = [
      [-5, 3.4, -5],
      [5, 3.4, 5],
      [-13, 3.8, 13],
      [13, 3.8, -13],
    ];
    for (const [x, y, z] of glowPoints) {
      const pl = new THREE.PointLight(0xfbbf24, 0, 20, 1.5);
      pl.position.set(x, y, z);
      this.scene.add(pl);
      this.lampLights.push(pl);
    }
  }

  // Surrounding urban skyline so the CRM district sits in a living city!
  _buildSurroundingCity() {
    const skylineSpecs = [
      // North skyline
      [-32, -32, 8, 12, 7, true],
      [-20, -33, 9, 16, 7, false],
      [-8, -34, 7, 10, 7, true],
      [4, -33, 8, 18, 8, false],
      [17, -33, 9, 13, 7, true],
      [31, -32, 8, 15, 8, false],
      // South skyline
      [-31, 33, 8, 9, 7, false],
      [-16, 34, 9, 11, 7, true],
      [0, 35, 8, 8, 7, false],
      [16, 34, 9, 12, 7, true],
      [31, 33, 8, 10, 8, false],
      // West skyline
      [-33, -18, 7, 14, 8, true],
      [-34, -5, 8, 11, 8, false],
      [-33, 9, 7, 16, 8, true],
      [-33, 21, 8, 10, 7, false],
      // East skyline
      [33, -18, 7, 13, 8, false],
      [34, -4, 8, 17, 8, true],
      [33, 10, 7, 12, 8, false],
      [33, 22, 8, 9, 7, true],
    ];

    const palette = [0xdbe3ee, 0xcbd5e1, 0xe2e8f0, 0xd1dce8];

    skylineSpecs.forEach(([x, z, w, h, d, rounded], i) => {
      const tex = this.skylineWinTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 5)));

      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        map: tex,
        emissive: 0xfde68a,
        emissiveMap: tex,
        emissiveIntensity: 0.05,
        roughness: 0.72,
        metalness: 0.1,
      });
      this.skylineMats.push(mat);

      const geo = rounded
        ? createExtrudedSlab(w, d, Math.min(w, d) * 0.28, h, 0.15)
        : createExtrudedSlab(w, d, 0.5, h, 0.1);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, -0.05, z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    });
  }

  _buildTreesAndGreenery() {
    const borderPositions = [
      [-23.5, -22.5], [-14.5, -23.5], [-4.5, -23.5], [4.5, -23.5], [14.5, -23.5], [23.5, -22.5],
      [-23.5, 22.5], [-14.5, 23.5], [-4.5, 23.5], [4.5, 23.5], [14.5, 23.5], [23.5, 22.5],
      [-23.5, -12], [-23.5, -1], [-23.5, 11],
      [23.5, -12], [23.5, -1], [23.5, 11],
    ];
    for (const [tx, tz] of borderPositions) {
      this._createOrganicTree(tx, 0.02, tz, 0.85 + ((Math.abs(tx + tz) % 3) * 0.14));
    }
  }

  _buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      transparent: true,
      opacity: 0.78,
    });
    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.1 + (p % 2) * 0.45, 12, 10), cloudMat);
        mesh.position.set((p - 1.5) * 1.05, (p % 2) * 0.25, (p % 2) * 0.2);
        mesh.scale.set(1.25, 0.55, 0.9);
        group.add(mesh);
      }
      group.position.set(-34 + i * 13, 18 + (i % 3) * 2.5, -24 + (i % 4) * 14);
      group.userData = { speed: 0.4 + (i % 3) * 0.2 };
      this.scene.add(group);
      this.clouds.push(group);
    }
  }

  // Sculpted, aerodynamic vehicles (EV sedans, vans, city shuttle)
  _createVehicleMesh(colorHex, kind = 'sedan') {
    const car = new THREE.Group();
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.24,
      metalness: 0.25,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 0.8,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.25 });

    const isBus = kind === 'bus';
    const isVan = kind === 'van';
    const len = isBus ? 3.1 : isVan ? 2.1 : 1.85;
    const width = isBus ? 1.08 : 0.96;
    const bodyH = isBus ? 0.92 : isVan ? 0.54 : 0.4;

    // Rounded sculpted chassis
    const chassis = new THREE.Mesh(createExtrudedSlab(width, len, 0.26, bodyH, 0.08), paintMat);
    chassis.position.y = 0.14;
    chassis.castShadow = true;
    car.add(chassis);

    if (isBus) {
      // Panoramic tinted bus windows
      const winBand = new THREE.Mesh(createExtrudedSlab(width + 0.02, len - 0.35, 0.2, 0.34, 0.02), glassMat);
      winBand.position.y = 0.62;
      car.add(winBand);
    } else {
      // Sleek tapered cabin
      const cabLen = isVan ? 1.45 : 1.02;
      const cab = new THREE.Mesh(createExtrudedSlab(width - 0.14, cabLen, 0.22, 0.36, 0.07), glassMat);
      cab.position.set(0, bodyH + 0.09, isVan ? -0.14 : -0.08);
      cab.castShadow = true;
      car.add(cab);

      const roofCap = new THREE.Mesh(createExtrudedSlab(width - 0.2, cabLen - 0.18, 0.18, 0.08, 0.03), paintMat);
      roofCap.position.set(0, bodyH + 0.42, isVan ? -0.14 : -0.08);
      car.add(roofCap);
    }

    // Wheels with metallic rims
    const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.155, 10);
    rimGeo.rotateZ(Math.PI / 2);

    const zOff = len * 0.31;
    const xOff = width * 0.48;
    for (const [wx, wz] of [
      [-xOff, zOff],
      [xOff, zOff],
      [-xOff, -zOff],
      [xOff, -zOff],
    ]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.18, wz);
      car.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, 0.18, wz);
      car.add(r);
    }

    // Headlights & Taillights
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 1.0,
    });
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.9,
    });

    for (const sx of [-width * 0.32, width * 0.32]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.06), headMat);
      hl.position.set(sx, 0.34, len / 2 + 0.01);
      car.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), tailMat);
      tl.position.set(sx, 0.34, -len / 2 - 0.01);
      car.add(tl);
    }

    return car;
  }

  _spawnVehicles() {
    const colors = [
      0xe11d48, 0x2563eb, 0xf59e0b, 0x059669, 0x7c3aed,
      0x0284c7, 0xf97316, 0xf8fafc, 0x14b8a6, 0x475569,
    ];

    const loops = [
      [
        new THREE.Vector3(-20.3, 0.06, -20.3),
        new THREE.Vector3(20.3, 0.06, -20.3),
        new THREE.Vector3(20.3, 0.06, 20.3),
        new THREE.Vector3(-20.3, 0.06, 20.3),
      ],
      [
        new THREE.Vector3(-18.7, 0.06, -18.7),
        new THREE.Vector3(-18.7, 0.06, 18.7),
        new THREE.Vector3(18.7, 0.06, 18.7),
        new THREE.Vector3(18.7, 0.06, -18.7),
      ],
      [
        new THREE.Vector3(-7.3, 0.06, -7.3),
        new THREE.Vector3(7.3, 0.06, -7.3),
        new THREE.Vector3(7.3, 0.06, 7.3),
        new THREE.Vector3(-7.3, 0.06, 7.3),
      ],
      [
        new THREE.Vector3(-5.7, 0.06, -5.7),
        new THREE.Vector3(-5.7, 0.06, 5.7),
        new THREE.Vector3(5.7, 0.06, 5.7),
        new THREE.Vector3(5.7, 0.06, -5.7),
      ],
    ];

    const distribution = [
      { loopIdx: 0, count: 4, speed: 0.042 },
      { loopIdx: 1, count: 3, speed: 0.038 },
      { loopIdx: 2, count: 3, speed: 0.068 },
      { loopIdx: 3, count: 2, speed: 0.064 },
    ];

    let idx = 0;
    for (const cfg of distribution) {
      const pts = loops[cfg.loopIdx];
      for (let i = 0; i < cfg.count; i++) {
        const kind = idx === 0 ? 'bus' : idx % 4 === 0 ? 'van' : 'sedan';
        const color = kind === 'bus' ? 0x0ea5e9 : colors[idx % colors.length];
        const mesh = this._createVehicleMesh(color, kind);
        idx++;
        this.scene.add(mesh);
        this.cars.push({
          mesh,
          points: pts,
          t: i / cfg.count,
          speed: cfg.speed,
        });
      }
    }
  }

  _spawnPedestrians() {
    const shirtColors = [0xf43f5e, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0x06b6d4, 0xf97316, 0xec4899];
    const paths = [
      [
        new THREE.Vector3(-3.85, 0.16, -3.85),
        new THREE.Vector3(3.85, 0.16, -3.85),
        new THREE.Vector3(3.85, 0.16, 3.85),
        new THREE.Vector3(-3.85, 0.16, 3.85),
      ],
      [
        new THREE.Vector3(3.6, 0.16, -3.6),
        new THREE.Vector3(-3.6, 0.16, -3.6),
        new THREE.Vector3(-3.6, 0.16, 3.6),
        new THREE.Vector3(3.6, 0.16, 3.6),
      ],
    ];

    for (let i = 0; i < 8; i++) {
      const person = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.11, 0.24, 6, 8),
        new THREE.MeshStandardMaterial({ color: shirtColors[i % shirtColors.length], roughness: 0.7 })
      );
      torso.position.y = 0.26;
      torso.castShadow = true;
      person.add(torso);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6 })
      );
      head.position.y = 0.56;
      head.castShadow = true;
      person.add(head);

      this.scene.add(person);
      this.pedestrians.push({
        mesh: person,
        points: paths[i % paths.length],
        t: (i * 0.13) % 1,
        speed: 0.024 + (i % 3) * 0.005,
        phase: i * 1.3,
      });
    }
  }

  _sampleLoop(points, t) {
    const n = points.length;
    const scaled = (((t % 1) + 1) % 1) * n;
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const a = points[idx];
    const b = points[(idx + 1) % n];
    const pos = new THREE.Vector3().lerpVectors(a, b, frac);
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    return { pos, dir };
  }

  _createSelectionRing() {
    const ringGeo = new THREE.RingGeometry(3.55, 3.85, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.selectionRing = new THREE.Mesh(ringGeo, ringMat);
    this.selectionRing.position.y = 0.22;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);
  }

  // =========================================================================
  // REALISTIC, NON-BOXY ARCHITECTURAL BUILDINGS
  // =========================================================================

  syncBuildings(buildings) {
    for (const entry of this.buildingEntries.values()) {
      this.scene.remove(entry.group);
    }
    this.buildingEntries.clear();

    for (const el of this.labelElements.values()) {
      el.remove();
    }
    this.labelElements.clear();

    for (const mesh of this.emptyPlotMeshes.values()) {
      this.scene.remove(mesh);
    }
    this.emptyPlotMeshes.clear();

    this.animatedProps = [];
    const occupiedPlots = new Set();

    for (const b of buildings) {
      const plot = CITY_PLOTS.find((p) => p.id === b.plotId);
      if (!plot) continue;
      occupiedPlots.add(plot.id);

      const entry = this._createBuildingObject(b, plot);
      this.scene.add(entry.group);
      this.buildingEntries.set(b.id, entry);

      const meta = getTypeMeta(b);
      const label = document.createElement('div');
      label.className = 'building-label';
      if (b.id === this.selectedBuildingId) label.classList.add('selected');
      label.innerHTML = `
        <span class="dot" style="background:${b.color};color:${b.color}"></span>
        <span>${meta.icon} ${this._escapeHtml(b.name)}</span>
        <span class="count-pill">${b.items.length} ${meta.unit}</span>
      `;
      label.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onBuildingClick(b.id);
      });
      this.labelsLayer.appendChild(label);
      this.labelElements.set(b.id, label);
    }

    for (const plot of CITY_PLOTS) {
      if (occupiedPlots.has(plot.id)) continue;
      const padGroup = this._createEmptyPlotMarker(plot);
      this.scene.add(padGroup);
      this.emptyPlotMeshes.set(plot.id, padGroup);
    }

    this._updateSelectionRing();
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  _createEmptyPlotMarker(plot) {
    const group = new THREE.Group();
    group.position.set(plot.x, 0.17, plot.z);
    group.userData = { emptyPlotId: plot.id };

    const zone = new THREE.Mesh(
      createExtrudedSlab(6.4, 6.4, 1.0, 0.05, 0.01),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        roughness: 0.7,
      })
    );
    zone.userData = { emptyPlotId: plot.id };
    group.add(zone);

    // Rounded dashed ring indicator
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.32, 32),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.userData = { emptyPlotId: plot.id };
    group.add(ring);

    const plusMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.45,
    });
    const plus1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.24), plusMat);
    plus1.position.y = 0.07;
    plus1.userData = { emptyPlotId: plot.id };
    group.add(plus1);

    const plus2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.1), plusMat);
    plus2.position.y = 0.07;
    plus2.userData = { emptyPlotId: plot.id };
    group.add(plus2);

    return group;
  }

  _createBuildingObject(data, plot) {
    const group = new THREE.Group();
    group.position.set(plot.x, 0.16, plot.z);

    const floors = Math.max(1, Math.min(4, Number(data.floors) || 2));
    const floorH = 2.35;
    const totalH = floors * floorH;
    const type = data.type || 'custom';

    const accentColor = new THREE.Color(data.color || '#3b82f6');
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: accentColor,
      roughness: 0.36,
      metalness: 0.18,
      clearcoat: 0.25,
    });
    const whiteArchMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65, metalness: 0.05 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.28 });
    const warmWoodMat = new THREE.MeshStandardMaterial({ color: 0xb47240, roughness: 0.72 });

    // Cutaway-controlled materials (front/right curved walls fade smoothly!)
    const cutawayGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const cutawayBandMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.4,
      metalness: 0.2,
      transparent: true,
      opacity: 0.96,
    });
    const backGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.12,
      metalness: 0.12,
      clearcoat: 0.7,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });

    const interiorLightMats = [];
    const cutawayMeshes = [];

    // Architectural shape parameters per CRM type (no bricks!)
    const getFloorShape = (f) => {
      if (type === 'clients') {
        // Curved prestige corporate tower (large rounded corners, slight taper at top)
        const s = 1 - f * 0.03;
        return { w: 6.0 * s, d: 6.0 * s, r: 1.85 * s, offsetX: 0, offsetZ: 0 };
      }
      if (type === 'prospection') {
        // Stepped terraced modern hub (recesses on upper floors to form open balconies)
        const step = f * 0.58;
        return { w: 6.4 - step, d: 6.0 - step * 0.75, r: 0.95, offsetX: -step * 0.22, offsetZ: -step * 0.18 };
      }
      if (type === 'email') {
        // Streamlined capsule / stadium pavilion (fully semi-circular ends!)
        return { w: 6.5, d: 4.9, r: 2.42, offsetX: 0, offsetZ: 0 };
      }
      // Custom: Organic modular bio-architectural loft with subtle cantilevered shift
      const shift = f % 2 === 0 ? 0 : 0.35;
      return { w: 5.9, d: 5.6, r: 1.35, offsetX: shift, offsetZ: -shift * 0.5 };
    };

    // Sculpted foundation plinth matching ground floor shape
    const baseCfg = getFloorShape(0);
    const plinth = new THREE.Mesh(
      createExtrudedSlab(baseCfg.w + 0.65, baseCfg.d + 0.65, baseCfg.r + 0.25, 0.26, 0.06),
      whiteArchMat
    );
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Build each floor with rounded slabs, curved curtain walls, mullions & balconies
    for (let f = 0; f < floors; f++) {
      const yBase = 0.26 + f * floorH;
      const cfg = getFloorShape(f);

      // Exterior cantilevered floor slab / balcony ledge
      const slabMat = new THREE.MeshStandardMaterial({
        map: type === 'clients' || type === 'custom' ? this.parquetTex : null,
        color: type === 'clients' || type === 'custom' ? 0xfef3c7 : 0xf1f5f9,
        roughness: 0.75,
      });
      const slab = new THREE.Mesh(
        createExtrudedSlab(cfg.w + 0.28, cfg.d + 0.28, cfg.r + 0.1, 0.16, 0.04),
        f === 0 ? slabMat : whiteArchMat
      );
      slab.position.set(cfg.offsetX, yBase, cfg.offsetZ);
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);

      // Interior warm floor surface
      const innerFloor = new THREE.Mesh(
        createExtrudedSlab(cfg.w - 0.15, cfg.d - 0.15, Math.max(0.4, cfg.r - 0.1), 0.04, 0),
        slabMat
      );
      innerFloor.position.set(cfg.offsetX, yBase + 0.14, cfg.offsetZ);
      innerFloor.receiveShadow = true;
      group.add(innerFloor);

      // Ceiling warm architectural light ring
      const lightMat = new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfef08a,
        emissiveIntensity: TIME_MODES[this.timeMode].interiorEmissive,
      });
      interiorLightMats.push(lightMat);
      const lightRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.055, 8, 28), lightMat);
      lightRing.rotation.x = Math.PI / 2;
      lightRing.position.set(cfg.offsetX, yBase + floorH - 0.12, cfg.offsetZ);
      group.add(lightRing);

      // Curved Back/Left Architectural Curtain Wall (stays visible in Cutaway!)
      const backGlass = createCurvedWallSegment(cfg.w, cfg.d, cfg.r, floorH - 0.5, 0.08, 'back');
      backGlass.traverse((m) => {
        if (m.isMesh) m.material = backGlassMat;
      });
      backGlass.position.set(cfg.offsetX, yBase + 0.48, cfg.offsetZ);
      group.add(backGlass);

      const backSpandrel = createCurvedWallSegment(cfg.w + 0.06, cfg.d + 0.06, cfg.r + 0.02, 0.38, 0.16, 'back');
      backSpandrel.traverse((m) => {
        if (m.isMesh) {
          m.material = accentMat;
          m.castShadow = true;
        }
      });
      backSpandrel.position.set(cfg.offsetX, yBase + 0.14, cfg.offsetZ);
      group.add(backSpandrel);

      // Curved Front/Right Curtain Wall (smoothly fades out in Cutaway!)
      const frontGlass = createCurvedWallSegment(cfg.w, cfg.d, cfg.r, floorH - 0.5, 0.08, 'front');
      frontGlass.traverse((m) => {
        if (m.isMesh) {
          m.material = cutawayGlassMat;
          cutawayMeshes.push(m);
        }
      });
      frontGlass.position.set(cfg.offsetX, yBase + 0.48, cfg.offsetZ);
      group.add(frontGlass);

      const frontSpandrel = createCurvedWallSegment(cfg.w + 0.06, cfg.d + 0.06, cfg.r + 0.02, 0.36, 0.16, 'front');
      frontSpandrel.traverse((m) => {
        if (m.isMesh) {
          m.material = cutawayBandMat;
          cutawayMeshes.push(m);
        }
      });
      frontSpandrel.position.set(cfg.offsetX, yBase + 0.14, cfg.offsetZ);
      group.add(frontSpandrel);

      // Vertical architectural pillars / fins along the back/left curve for realism
      const finCount = type === 'email' ? 6 : 5;
      const finMat = type === 'custom' ? warmWoodMat : type === 'clients' ? metalMat : accentMat;
      for (let k = 0; k < finCount; k++) {
        const angle = Math.PI * 0.55 + (k / (finCount - 1)) * Math.PI * 0.9;
        const fx = cfg.offsetX + Math.cos(angle) * (cfg.w * 0.48);
        const fz = cfg.offsetZ + Math.sin(angle) * (cfg.d * 0.48);
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, floorH, 8), finMat);
        fin.position.set(fx, yBase + floorH / 2, fz);
        fin.castShadow = true;
        group.add(fin);
      }

      // Type-specific exterior architectural detailing per floor
      if (type === 'email') {
        // Glowing vertical fiber-optic accent strips on the rounded capsule ends
        const stripMat = new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: 0.75,
        });
        const stripL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, floorH - 0.3, 8), stripMat);
        stripL.position.set(-cfg.w / 2 - 0.04, yBase + floorH / 2, 0);
        group.add(stripL);
      } else if (type === 'custom') {
        // Hanging terrace planter box with lush greenery on the side
        const planter = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 1.8), warmWoodMat);
        planter.position.set(cfg.offsetX - cfg.w / 2 - 0.18, yBase + 0.24, cfg.offsetZ);
        group.add(planter);
        const bush = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.16, 1.35, 6, 8),
          new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 })
        );
        bush.rotation.x = Math.PI / 2;
        bush.position.set(cfg.offsetX - cfg.w / 2 - 0.18, yBase + 0.42, cfg.offsetZ);
        group.add(bush);
      }

      // Populate detailed interior furniture for this floor
      this._populateFloorInterior(group, type, yBase + 0.18, f, accentColor, cfg.offsetX, cfg.offsetZ);
    }

    // Curved Glass Entrance Canopy on Ground Floor (+Z)
    const canopy = new THREE.Mesh(
      createExtrudedSlab(2.6, 1.15, 0.5, 0.1, 0.02),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.1 })
    );
    canopy.position.set(baseCfg.offsetX, 1.82, baseCfg.offsetZ + baseCfg.d / 2 + 0.38);
    group.add(canopy);
    cutawayMeshes.push(canopy);

    // Roof Group (lifts smoothly when cutaway is active!)
    const topCfg = getFloorShape(floors - 1);
    const roofGroup = new THREE.Group();
    const roofBaseY = 0.26 + totalH;
    roofGroup.position.set(topCfg.offsetX, roofBaseY, topCfg.offsetZ);

    const roofSlab = new THREE.Mesh(
      createExtrudedSlab(topCfg.w + 0.36, topCfg.d + 0.36, topCfg.r + 0.12, 0.24, 0.05),
      whiteArchMat
    );
    roofSlab.castShadow = true;
    roofSlab.receiveShadow = true;
    roofGroup.add(roofSlab);

    const roofParapet = new THREE.Mesh(
      createExtrudedSlab(topCfg.w + 0.18, topCfg.d + 0.18, topCfg.r + 0.08, 0.16, 0.03),
      accentMat
    );
    roofParapet.position.y = 0.2;
    roofGroup.add(roofParapet);

    this._addRooftopFeature(roofGroup, type, accentMat, metalMat, warmWoodMat, topCfg);
    group.add(roofGroup);

    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.buildingId = data.id;
      }
    });

    return {
      data,
      plot,
      group,
      roofGroup,
      roofBaseY,
      totalH,
      cutawayGlassMat,
      cutawayBandMat,
      cutawayMeshes,
      interiorLightMats,
      cutawayProgress: 0,
    };
  }

  _populateFloorInterior(group, type, y, floorIdx, accentColor, ox, oz) {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a5b2c, roughness: 0.65 });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
    });
    const rugMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.92 });

    // Circular / oval modern rug
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.025, 24), rugMat);
    rug.position.set(ox, y + 0.015, oz + 0.15);
    group.add(rug);

    if (type === 'clients') {
      if (floorIdx === 0) {
        // Curved reception counter
        const counter = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.15, 0.68, 20, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
          woodMat
        );
        counter.position.set(ox, y + 0.34, oz - 0.9);
        group.add(counter);

        // Rounded lounge armchairs
        const sofaMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.8 });
        const sofa = new THREE.Mesh(createExtrudedSlab(1.75, 0.65, 0.25, 0.42, 0.06), sofaMat);
        sofa.position.set(ox - 0.85, y, oz + 1.15);
        group.add(sofa);

        const table = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.28, 16), deskMat);
        table.position.set(ox + 0.85, y + 0.14, oz + 1.15);
        group.add(table);

        this._addMiniWorker(group, ox, y, oz - 1.1, 0x3b82f6);
      } else {
        // Oval executive conference table
        const conf = new THREE.Mesh(createExtrudedSlab(2.3, 1.15, 0.52, 0.56, 0.04), woodMat);
        conf.position.set(ox, y, oz);
        group.add(conf);

        for (const cx of [-0.75, 0, 0.75]) {
          const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.46, 10), chairMat);
          c1.position.set(ox + cx, y + 0.23, oz - 0.85);
          group.add(c1);
          const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.46, 10), chairMat);
          c2.position.set(ox + cx, y + 0.23, oz + 0.85);
          group.add(c2);
        }
        this._addMiniWorker(group, ox - 0.75, y, oz - 0.88, 0x60a5fa);
        this._addMiniWorker(group, ox + 0.75, y, oz + 0.88, 0xf43f5e);
      }
    } else if (type === 'prospection') {
      // Glowing strategy wall Kanban
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.05, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      board.position.set(ox, y + 1.15, oz - 1.6);
      group.add(board);

      const cardColors = [0xf59e0b, 0x3b82f6, 0x10b981];
      for (let col = 0; col < 3; col++) {
        for (let row = 0; row < 2; row++) {
          const card = new THREE.Mesh(
            new THREE.BoxGeometry(0.58, 0.26, 0.05),
            new THREE.MeshStandardMaterial({
              color: cardColors[col],
              emissive: cardColors[col],
              emissiveIntensity: 0.45,
            })
          );
          card.position.set(ox - 0.8 + col * 0.8, y + 1.32 - row * 0.36, oz - 1.54);
          group.add(card);
        }
      }

      for (const dx of [-0.95, 0.95]) {
        const desk = new THREE.Mesh(createExtrudedSlab(1.25, 0.68, 0.2, 0.52, 0.03), deskMat);
        desk.position.set(ox + dx, y, oz + 0.45);
        group.add(desk);

        const mon = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.05), screenMat);
        mon.position.set(ox + dx, y + 0.72, oz + 0.28);
        group.add(mon);

        this._addMiniWorker(group, ox + dx, y, oz + 0.95, 0xf59e0b);
      }
    } else if (type === 'email') {
      // Sleek curved server & routing racks
      const rackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.35 });
      for (let r = -1; r <= 1; r++) {
        const rack = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 1.45, 14), rackMat);
        rack.position.set(ox + r * 1.15, y + 0.72, oz - 1.2);
        group.add(rack);

        const ledMat = new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x10b981,
          emissiveIntensity: 1.0,
        });
        const led = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.035, 8, 18), ledMat);
        led.rotation.x = Math.PI / 2;
        led.position.set(ox + r * 1.15, y + 1.2, oz - 1.2);
        group.add(led);
        this.animatedProps.push({ kind: 'led', mat: ledMat, phase: r * 2.1 + floorIdx });
      }

      // Circular mission-control desk
      const hubDesk = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.52, 20), deskMat);
      hubDesk.position.set(ox, y + 0.26, oz + 0.55);
      group.add(hubDesk);

      const bigScreen = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.46, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.75 })
      );
      bigScreen.position.set(ox, y + 0.78, oz + 0.35);
      group.add(bigScreen);

      this._addMiniWorker(group, ox, y, oz + 1.2, 0x10b981);
    } else {
      // Creative modular loft
      const shelf = new THREE.Mesh(createExtrudedSlab(2.3, 0.42, 0.12, 1.3, 0.02), woodMat);
      shelf.position.set(ox, y, oz - 1.55);
      group.add(shelf);

      for (const dx of [-0.95, 0.95]) {
        const tbl = new THREE.Mesh(createExtrudedSlab(1.25, 0.78, 0.24, 0.54, 0.03), deskMat);
        tbl.position.set(ox + dx, y, oz + 0.45);
        group.add(tbl);
      }
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.05), screenMat);
      mon.position.set(ox - 0.95, y + 0.74, oz + 0.25);
      group.add(mon);

      this._addMiniWorker(group, ox - 0.95, y, oz + 1.0, 0x8b5cf6);
      this._addMiniWorker(group, ox + 0.95, y, oz + 1.0, 0xec4899);
    }

    // Potted indoor ficus
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.8 })
    );
    pot.position.set(ox - 1.75, y + 0.14, oz - 1.15);
    group.add(pot);

    const plant = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 })
    );
    plant.position.set(ox - 1.75, y + 0.48, oz - 1.15);
    group.add(plant);
  }

  _addMiniWorker(group, x, y, z, shirtColor) {
    const worker = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.13, 0.24, 6, 8),
      new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 })
    );
    body.position.y = 0.28;
    worker.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 })
    );
    head.position.y = 0.62;
    worker.add(head);

    worker.position.set(x, y, z);
    group.add(worker);
    this.animatedProps.push({
      kind: 'worker',
      mesh: worker,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
    });
  }

  _addRooftopFeature(roofGroup, type, accentMat, metalMat, warmWoodMat, topCfg) {
    const glassDomeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.68,
    });

    if (type === 'clients') {
      // Prestige glass sky-lounge dome
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        glassDomeMat
      );
      dome.position.set(0, 0.34, 0);
      roofGroup.add(dome);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.08, 10, 32), metalMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.36, 0);
      roofGroup.add(ring);
    } else if (type === 'prospection') {
      // Sleek observatory spire & rotating radar dish
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 0.55, 16), metalMat);
      pedestal.position.set(0, 0.6, 0);
      roofGroup.add(pedestal);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.0, 10), metalMat);
      mast.position.set(0, 1.2, 0);
      roofGroup.add(mast);

      const dishPivot = new THREE.Group();
      dishPivot.position.set(0, 1.65, 0);
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(0.72, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
        accentMat
      );
      dish.rotation.x = Math.PI * 0.68;
      dishPivot.add(dish);
      roofGroup.add(dishPivot);
      this.animatedProps.push({ kind: 'spin', mesh: dishPivot, speed: 1.35 });
    } else if (type === 'email') {
      // Aerodynamic comms mast + pulsing signal ring
      const baseDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        metalMat
      );
      baseDome.position.set(0, 0.34, 0);
      roofGroup.add(baseDome);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.8, 10), metalMat);
      mast.position.set(0, 1.55, 0);
      roofGroup.add(mast);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.0,
      });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), beaconMat);
      beacon.position.set(0, 2.48, 0);
      roofGroup.add(beacon);
      this.animatedProps.push({ kind: 'led', mat: beaconMat, phase: 0 });
    } else {
      // Vaulted curved glass skylight (verrière en berceau) + rooftop garden
      const vault = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 2.9, 20, 1, false, 0, Math.PI),
        glassDomeMat
      );
      vault.rotation.z = Math.PI / 2;
      vault.rotation.y = Math.PI / 2;
      vault.position.set(0, 0.36, 0);
      roofGroup.add(vault);

      const bushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
      for (const ox of [-1.7, 1.7]) {
        const planter = new THREE.Mesh(createExtrudedSlab(0.75, 2.6, 0.25, 0.28, 0.02), warmWoodMat);
        planter.position.set(ox, 0.34, 0);
        roofGroup.add(planter);

        const bush = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.9, 6, 10), bushMat);
        bush.rotation.x = Math.PI / 2;
        bush.position.set(ox, 0.68, 0);
        roofGroup.add(bush);
      }
    }
  }

  triggerMailBurst(sourceBuildingId) {
    const src = this.buildingEntries.get(sourceBuildingId);
    if (!src) return;

    const startPos = new THREE.Vector3(src.plot.x, src.roofBaseY + 1.8, src.plot.z);
    const targets = [];
    for (const [id, entry] of this.buildingEntries.entries()) {
      if (id !== sourceBuildingId) {
        targets.push(new THREE.Vector3(entry.plot.x, entry.roofBaseY + 0.9, entry.plot.z));
      }
    }
    if (targets.length === 0) targets.push(new THREE.Vector3(0, 2.5, 0));

    const envMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x34d399,
      emissiveIntensity: 0.95,
    });

    for (let i = 0; i < Math.max(4, targets.length * 2); i++) {
      const target = targets[i % targets.length];
      const mail = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.4), envMat);
      mail.position.copy(startPos);
      this.scene.add(mail);
      this.flyingMails.push({
        mesh: mail,
        start: startPos.clone(),
        end: target.clone(),
        t: -(i * 0.14),
        arcHeight: 6.5 + Math.random() * 4,
      });
    }
  }

  // =========================================================================
  // INTERACTION, CUTAWAY, CAMERA & TIME MODES
  // =========================================================================

  _updateSelectionRing() {
    if (!this.selectionRing) return;
    const entry = this.selectedBuildingId ? this.buildingEntries.get(this.selectedBuildingId) : null;
    if (entry) {
      this.selectionRing.position.set(entry.plot.x, 0.22, entry.plot.z);
      this.selectionRing.material.color.set(entry.data.color || '#60a5fa');
      this.selectionRing.visible = true;
    } else {
      this.selectionRing.visible = false;
    }
  }

  setSelectedBuilding(id) {
    this.selectedBuildingId = id;
    for (const [bId, el] of this.labelElements.entries()) {
      el.classList.toggle('selected', bId === id);
    }
    this._updateSelectionRing();
  }

  setGlobalCutaway(enabled) {
    this.globalCutaway = enabled;
  }

  toggleBuildingInterior(id) {
    if (this.openInteriorIds.has(id)) {
      this.openInteriorIds.delete(id);
      return false;
    }
    this.openInteriorIds.add(id);
    return true;
  }

  isBuildingInteriorOpen(id) {
    return this.globalCutaway || this.openInteriorIds.has(id);
  }

  focusBuilding(id) {
    const entry = this.buildingEntries.get(id);
    if (!entry) return;
    const { x, z } = entry.plot;
    const midY = entry.totalH * 0.52;
    this.targetGoal = new THREE.Vector3(x, midY, z);
    this.cameraGoal = new THREE.Vector3(x + 12.2, midY + 8.8, z + 13.0);
  }

  resetCamera() {
    this.targetGoal = new THREE.Vector3(0, 1.5, 0);
    this.cameraGoal = new THREE.Vector3(34, 27, 36);
  }

  setTimeMode(mode) {
    if (!TIME_MODES[mode]) return;
    this.timeMode = mode;
    const cfg = TIME_MODES[mode];

    this.scene.background.setHex(cfg.sky);
    this.scene.fog.color.setHex(cfg.fog);
    this.renderer.toneMappingExposure = cfg.exposure;

    this.ambientLight.color.setHex(cfg.ambientColor);
    this.ambientLight.intensity = cfg.ambientIntensity;
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.sunLight.color.setHex(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunLight.position.set(...cfg.sunPos);
    this.fillLight.color.setHex(cfg.fillColor);
    this.fillLight.intensity = cfg.fillIntensity;

    for (const mat of this.lampBulbs) {
      mat.emissiveIntensity = cfg.lampsOn ? 1.5 : 0.12;
    }
    for (const pl of this.lampLights) {
      pl.intensity = cfg.lampsOn ? 2.6 : 0;
    }
    for (const mat of this.skylineMats) {
      mat.emissiveIntensity = cfg.skylineWindowEmissive;
    }
    for (const entry of this.buildingEntries.values()) {
      for (const m of entry.interiorLightMats) {
        m.emissiveIntensity = cfg.interiorEmissive;
      }
    }
    return cfg;
  }

  cycleTimeMode() {
    const order = ['day', 'sunset', 'night'];
    const next = order[(order.indexOf(this.timeMode) + 1) % order.length];
    return this.setTimeMode(next);
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    const dom = this.renderer.domElement;

    this.controls.addEventListener('start', () => {
      this.cameraGoal = null;
      this.targetGoal = null;
    });

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return;

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const buildingGroups = Array.from(this.buildingEntries.values()).map((entry) => entry.group);
      const bHits = this.raycaster.intersectObjects(buildingGroups, true);
      if (bHits.length > 0) {
        const bId = bHits[0].object.userData.buildingId;
        if (bId) {
          this.onBuildingClick(bId);
          return;
        }
      }

      const plotGroups = Array.from(this.emptyPlotMeshes.values());
      const pHits = this.raycaster.intersectObjects(plotGroups, true);
      if (pHits.length > 0) {
        const plotId = pHits[0].object.userData.emptyPlotId;
        if (plotId) {
          this.onEmptyPlotClick(plotId);
          return;
        }
      }

      this.onBackgroundClick();
    });

    dom.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const buildingGroups = Array.from(this.buildingEntries.values()).map((entry) => entry.group);
      const bHits = this.raycaster.intersectObjects(buildingGroups, true);
      if (bHits.length > 0) {
        dom.style.cursor = 'pointer';
        this.onEmptyPlotHover(null, e.clientX, e.clientY);
        return;
      }

      const plotGroups = Array.from(this.emptyPlotMeshes.values());
      const pHits = this.raycaster.intersectObjects(plotGroups, true);
      if (pHits.length > 0) {
        dom.style.cursor = 'pointer';
        this.onEmptyPlotHover(pHits[0].object.userData.emptyPlotId, e.clientX, e.clientY);
        return;
      }

      dom.style.cursor = 'grab';
      this.onEmptyPlotHover(null, e.clientX, e.clientY);
    });
  }

  // =========================================================================
  // ANIMATION LOOP
  // =========================================================================

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.cameraGoal && this.targetGoal) {
      this.camera.position.lerp(this.cameraGoal, 0.075);
      this.controls.target.lerp(this.targetGoal, 0.075);
      if (this.camera.position.distanceTo(this.cameraGoal) < 0.15) {
        this.cameraGoal = null;
        this.targetGoal = null;
      }
    }

    this.controls.update();

    // Subtle pulse on selection ring
    if (this.selectionRing && this.selectionRing.visible) {
      const s = 1 + Math.sin(elapsed * 3.2) * 0.035;
      this.selectionRing.scale.set(s, s, 1);
    }

    // Animate traffic lights
    for (const tl of this.trafficLights) {
      const greenOn = Math.sin(elapsed * 0.55 + tl.offset) >= 0;
      tl.greenMat.emissiveIntensity = greenOn ? 1.2 : 0.08;
      tl.redMat.emissiveIntensity = greenOn ? 0.08 : 1.2;
    }

    // Animate vehicles
    for (const car of this.cars) {
      car.t = (car.t + car.speed * dt) % 1;
      const { pos, dir } = this._sampleLoop(car.points, car.t);
      car.mesh.position.copy(pos);
      const targetAngle = Math.atan2(dir.x, dir.z);
      let diff = targetAngle - car.mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      car.mesh.rotation.y += diff * Math.min(1, dt * 10);
    }

    // Animate pedestrians
    for (const ped of this.pedestrians) {
      ped.t = (ped.t + ped.speed * dt) % 1;
      const { pos, dir } = this._sampleLoop(ped.points, ped.t);
      ped.mesh.position.set(pos.x, pos.y + Math.abs(Math.sin(elapsed * 7 + ped.phase)) * 0.055, pos.z);
      ped.mesh.rotation.y = Math.atan2(dir.x, dir.z);
    }

    // Animate clouds
    for (const cloud of this.clouds) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 40) cloud.position.x = -40;
    }

    // Animate fountain droplets
    for (const drop of this.fountainDrops) {
      const d = drop.userData;
      const cycle = (elapsed * d.speed + d.phase) % 1;
      const r = cycle * d.radius;
      const h = 1.32 + Math.sin(cycle * Math.PI) * 1.15 - cycle * 0.85;
      drop.position.set(Math.cos(d.angle) * r, h, Math.sin(d.angle) * r);
    }

    // Animate building props
    for (const prop of this.animatedProps) {
      if (prop.kind === 'spin') {
        prop.mesh.rotation.y += prop.speed * dt;
      } else if (prop.kind === 'led') {
        prop.mat.emissiveIntensity = 0.35 + 0.8 * (0.5 + 0.5 * Math.sin(elapsed * 4.5 + prop.phase));
      } else if (prop.kind === 'worker') {
        prop.mesh.position.y = prop.baseY + Math.sin(elapsed * 3.0 + prop.phase) * 0.028;
        prop.mesh.rotation.y = Math.sin(elapsed * 1.1 + prop.phase) * 0.32;
      }
    }

    // Animate building Cutaway transitions
    for (const [id, entry] of this.buildingEntries.entries()) {
      const wantOpen = this.globalCutaway || this.openInteriorIds.has(id);
      const target = wantOpen ? 1 : 0;
      entry.cutawayProgress += (target - entry.cutawayProgress) * Math.min(1, dt * 7);
      const p = entry.cutawayProgress;

      entry.roofGroup.position.y = entry.roofBaseY + p * 2.6;
      entry.roofGroup.visible = p < 0.88;
      entry.roofGroup.scale.setScalar(1 - p * 0.12);

      entry.cutawayGlassMat.opacity = 0.38 * (1 - p * 0.94);
      entry.cutawayBandMat.opacity = 0.96 * (1 - p * 0.94);
      const showFront = p < 0.92;
      for (const m of entry.cutawayMeshes) {
        m.visible = showFront;
      }
    }

    // Animate flying mail envelopes
    for (let i = this.flyingMails.length - 1; i >= 0; i--) {
      const m = this.flyingMails[i];
      m.t += dt * 0.72;
      if (m.t < 0) {
        m.mesh.visible = false;
        continue;
      }
      m.mesh.visible = true;
      if (m.t >= 1) {
        this.scene.remove(m.mesh);
        this.flyingMails.splice(i, 1);
        continue;
      }
      const pos = new THREE.Vector3().lerpVectors(m.start, m.end, m.t);
      pos.y += Math.sin(m.t * Math.PI) * m.arcHeight;
      m.mesh.position.copy(pos);
      m.mesh.rotation.y += dt * 5;
      m.mesh.rotation.z = Math.sin(m.t * Math.PI) * 0.45;
    }

    this._updateLabels();
    this.renderer.render(this.scene, this.camera);
  }

  _updateLabels() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const temp = new THREE.Vector3();

    for (const [id, entry] of this.buildingEntries.entries()) {
      const el = this.labelElements.get(id);
      if (!el) continue;

      temp.set(entry.plot.x, entry.roofBaseY + 2.15, entry.plot.z);
      temp.project(this.camera);

      if (temp.z > 1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      } else {
        const x = (temp.x * 0.5 + 0.5) * w;
        const y = (-temp.y * 0.5 + 0.5) * h;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    }
  }
}

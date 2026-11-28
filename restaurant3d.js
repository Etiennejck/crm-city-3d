import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RESTAURANT_AREAS, getZoneMeta } from './data.js';

const TIME_MODES = {
  day: {
    name: 'Jour',
    icon: '☀️',
    sky: 0xcce8fa,
    fog: 0xdbeefe,
    ambientColor: 0xffffff,
    ambientIntensity: 0.5,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x64748b,
    hemiIntensity: 0.75,
    sunColor: 0xfff8eb,
    sunIntensity: 1.75,
    sunPos: [28, 42, 28],
    fillColor: 0x93c5fd,
    fillIntensity: 0.42,
    warmLights: 0.25,
    guinguetteIntensity: 0.35,
    pointLightIntensity: 0.2,
    exposure: 1.05,
  },
  sunset: {
    name: 'Crépuscule',
    icon: '🌇',
    sky: 0xe98a62,
    fog: 0xf4a982,
    ambientColor: 0xffedd5,
    ambientIntensity: 0.35,
    hemiSky: 0xfdba74,
    hemiGround: 0x312e81,
    hemiIntensity: 0.58,
    sunColor: 0xfb923c,
    sunIntensity: 1.55,
    sunPos: [-36, 14, 24],
    fillColor: 0x818cf8,
    fillIntensity: 0.32,
    warmLights: 1.1,
    guinguetteIntensity: 1.45,
    pointLightIntensity: 2.2,
    exposure: 0.98,
  },
  night: {
    name: 'Nuit',
    icon: '🌙',
    sky: 0x0b1224,
    fog: 0x111c36,
    ambientColor: 0x334155,
    ambientIntensity: 0.32,
    hemiSky: 0x1e3a8a,
    hemiGround: 0x090d1a,
    hemiIntensity: 0.42,
    sunColor: 0x93c5fd,
    sunIntensity: 0.55,
    sunPos: [-22, 34, -20],
    fillColor: 0x38bdf8,
    fillIntensity: 0.2,
    warmLights: 1.6,
    guinguetteIntensity: 1.9,
    pointLightIntensity: 3.4,
    exposure: 0.96,
  },
};

// =========================================================================
// PROCEDURAL TEXTURES
// =========================================================================

function makeParquetTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(0, 0, 256, 256);
  const plankH = 24;
  for (let y = 0; y < 256; y += plankH) {
    ctx.fillStyle = y % 48 === 0 ? 'rgba(130, 82, 38, 0.16)' : 'rgba(255, 240, 220, 0.12)';
    ctx.fillRect(0, y, 256, plankH - 1);
    ctx.strokeStyle = 'rgba(95, 58, 28, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeKitchenTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 256);
  const step = 32;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 2;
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
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDeckTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a87548';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(80, 48, 22, 0.14)' : 'rgba(255, 235, 210, 0.08)';
    ctx.fillRect(0, y, 256, 14);
    ctx.fillStyle = 'rgba(55, 32, 15, 0.35)';
    ctx.fillRect(0, y + 14, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}

export class Restaurant3D {
  constructor(container, labelsLayer, callbacks = {}) {
    this.container = container;
    this.labelsLayer = labelsLayer;
    this.onZoneClick = callbacks.onZoneClick || (() => {});
    this.onEmptyAreaClick = callbacks.onEmptyAreaClick || (() => {});
    this.onEmptyAreaHover = callbacks.onEmptyAreaHover || (() => {});
    this.onBackgroundClick = callbacks.onBackgroundClick || (() => {});

    this.timeMode = 'day';
    // Default to Roof OPEN so the client immediately sees inside the restaurant!
    this.roofOpen = true;
    this.roofProgress = 1;
    this.selectedZoneId = null;

    this.zoneEntries = new Map(); // zoneId -> { data, area, group, hitMesh }
    this.emptyAreaMeshes = new Map(); // areaId -> group
    this.labelElements = new Map(); // zoneId -> HTMLElement

    this.roofGroup = null;
    this.frontGlassMeshes = [];
    this.selectionOutline = null;

    this.warmEmissiveMats = [];
    this.guinguetteMats = [];
    this.warmPointLights = [];
    this.animatedChars = [];
    this.passingCars = [];
    this.clouds = [];

    this.cameraGoal = null;
    this.targetGoal = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clock = new THREE.Clock();

    this.parquetTex = makeParquetTexture();
    this.tileTex = makeKitchenTileTexture();
    this.deckTex = makeDeckTexture();
    this.asphaltTex = makeAsphaltTexture();

    this._initScene();
    this._buildGroundsAndStreet();
    this._buildRestaurantShell();
    this._buildClouds();
    this._spawnPassingTraffic();
    this._createSelectionOutline();
    this._bindEvents();
    this.setTimeMode('day');
    this._animate();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcce8fa);
    this.scene.fog = new THREE.FogExp2(0xdbeefe, 0.0085);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 240);
    this.camera.position.set(22, 23, 29);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 68;
    this.controls.target.set(0, 1.0, 0);

    // Lighting
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x64748b, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8eb, 1.75);
    this.sunLight.position.set(28, 42, 28);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 120;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x93c5fd, 0.42);
    this.fillLight.position.set(-28, 20, -24);
    this.scene.add(this.fillLight);
  }

  _buildGroundsAndStreet() {
    // Horizon lawn
    const farGround = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({ color: 0x7db356, roughness: 0.95 })
    );
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.y = -0.06;
    farGround.receiveShadow = true;
    this.scene.add(farGround);

    // Restaurant estate landscaped plot
    const estate = new THREE.Mesh(
      createExtrudedSlab(44, 42, 2.2, 0.12, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x6ba347, roughness: 0.92 })
    );
    estate.position.set(0, -0.05, -0.5);
    estate.receiveShadow = true;
    this.scene.add(estate);

    // Front avenue road (z = +21.8)
    const roadMat = new THREE.MeshStandardMaterial({ map: this.asphaltTex, roughness: 0.85 });
    const road = new THREE.Mesh(new THREE.BoxGeometry(110, 0.06, 5.2), roadMat);
    road.position.set(0, 0.02, 21.8);
    road.receiveShadow = true;
    this.scene.add(road);

    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let x = -48; x <= 48; x += 3.2) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 0.12), dashMat);
      dash.position.set(x, 0.06, 21.8);
      this.scene.add(dash);
    }

    // Sidewalk along front street
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(110, 0.1, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
    );
    sidewalk.position.set(0, 0.04, 18.8);
    sidewalk.receiveShadow = true;
    this.scene.add(sidewalk);

    // Stone entrance path from parking to restaurant front door
    const path = new THREE.Mesh(
      createExtrudedSlab(3.4, 3.2, 0.4, 0.12, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 })
    );
    path.position.set(-1.0, 0.04, 8.8);
    path.receiveShadow = true;
    this.scene.add(path);

    // Decorative hedges & trees framing the property
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.9 });
    const backHedge = new THREE.Mesh(createExtrudedSlab(24.5, 0.9, 0.4, 1.15, 0.08), hedgeMat);
    backHedge.position.set(0, 0.06, -17.4);
    backHedge.castShadow = true;
    this.scene.add(backHedge);

    const treeCoords = [
      [-15.5, -15.5], [15.5, -15.5], [-16.5, -9.5], [16.5, -9.5],
      [-15.5, 14.5], [15.5, 14.5], [-21, 17.5], [21, 17.5],
      [-8, -19.5], [8, -19.5],
    ];
    for (const [tx, tz] of treeCoords) {
      this._createOrganicTree(tx, 0.05, tz, 0.95 + ((Math.abs(tx + tz) % 3) * 0.15));
    }

    // Warm interior + terrace point lights (boosted at sunset/night)
    const lightCoords = [
      [-4, 3.6, 3.2, 0xffd28a], // Salle
      [9, 3.4, 3.2, 0xfbbf24],  // Bar
      [-7.5, 3.6, -3.5, 0xf8fafc], // Cuisine
      [0, 3.2, -12.2, 0xfdba74], // Terrasse
    ];
    for (const [lx, ly, lz, col] of lightCoords) {
      const pl = new THREE.PointLight(col, 0.2, 18, 1.5);
      pl.position.set(lx, ly, lz);
      this.scene.add(pl);
      this.warmPointLights.push(pl);
    }
  }

  _createOrganicTree(x, y, z, scale = 1) {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12 * scale, 0.2 * scale, 1.15 * scale, 9),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 })
    );
    trunk.position.y = 0.56 * scale;
    trunk.castShadow = true;
    group.add(trunk);

    const greens = [0x2d6a4f, 0x40916c, 0x52b788, 0x3a7d44];
    const mat = new THREE.MeshStandardMaterial({
      color: greens[Math.floor(Math.abs(x * 7 + z * 11)) % greens.length],
      roughness: 0.85,
    });
    for (const [px, py, pz, r] of [
      [0, 1.48, 0, 0.78],
      [0.38, 1.32, 0.2, 0.55],
      [-0.36, 1.36, -0.18, 0.56],
      [0.06, 1.88, -0.04, 0.5],
    ]) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 10, 10), mat);
      leaf.position.set(px * scale, py * scale, pz * scale);
      leaf.castShadow = true;
      group.add(leaf);
    }
    group.position.set(x, y, z);
    this.scene.add(group);
  }

  _buildRestaurantShell() {
    // Main architectural building foundation (25.6 x 14.4 with rounded corners)
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.72 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.75 });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x92562d, roughness: 0.68 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });

    const foundation = new THREE.Mesh(createExtrudedSlab(25.8, 14.6, 1.1, 0.24, 0.05), stoneMat);
    foundation.position.set(0, 0, 0.1);
    foundation.receiveShadow = true;
    foundation.castShadow = true;
    this.scene.add(foundation);

    const wallH = 3.5;

    // Exterior perimeter walls (Back wall with wide glass sliding doors to rear terrace!)
    // Back-left solid wall (behind kitchen/patisserie/plonge/cold room/reserve)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(25.0, wallH, 0.24), wallMat);
    backWall.position.set(0, 0.24 + wallH / 2, -7.05);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Side walls (Left & Right) with warm timber cladding bands
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 14.0), wallMat);
    leftWall.position.set(-12.6, 0.24 + wallH / 2, 0.1);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 14.0), wallMat);
    rightWall.position.set(12.6, 0.24 + wallH / 2, 0.1);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    this.scene.add(rightWall);

    // Front panoramic glass wall (+Z) with dark steel mullions — fades slightly when roof is open for crystal-clear view
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(24.6, wallH - 0.3, 0.1), glassMat);
    frontGlass.position.set(0, 0.24 + (wallH - 0.3) / 2, 7.2);
    this.scene.add(frontGlass);
    this.frontGlassMeshes.push(frontGlass);

    // Architectural wooden front pillars & entrance awning
    for (const px of [-12.4, -7.5, -2.8, 0.8, 5.4, 9.2, 12.4]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, wallH, 12), timberMat);
      pillar.position.set(px, 0.24 + wallH / 2, 7.2);
      pillar.castShadow = true;
      this.scene.add(pillar);
    }

    // Front entrance canopy
    const awning = new THREE.Mesh(createExtrudedSlab(4.2, 1.6, 0.5, 0.16, 0.03), darkMetalMat);
    awning.position.set(-1.0, 2.75, 7.9);
    awning.castShadow = true;
    this.scene.add(awning);

    // Internal partition wall separating Front-of-House (Salle + Bar) from Back-of-House (Cuisine/Pâtisserie/Plonge/Chambre froide/Réserve)
    // Left segment with pass-through window (passe-plat)
    const divLow = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.05, 0.2), wallMat);
    divLow.position.set(-7.5, 0.24 + 0.52, -0.45);
    this.scene.add(divLow);

    // Right segment separating Bar from Plonge/Chambre Froide/Réserve
    const divRight = new THREE.Mesh(new THREE.BoxGeometry(13.0, 2.9, 0.2), wallMat);
    divRight.position.set(5.8, 0.24 + 1.45, -0.45);
    divRight.castShadow = true;
    this.scene.add(divRight);

    // Low glass/half-walls between Cuisine, Pâtisserie, Plonge, Chambre Froide, Réserve
    const subWallsX = [-3.6, 1.0, 5.5, 9.05];
    for (const sx of subWallsX) {
      const h = sx >= 5.5 ? 2.8 : 1.75; // Full insulated height for Chambre Froide & Réserve
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 6.4), wallMat);
      wMesh.position.set(sx, 0.24 + h / 2, -3.75);
      wMesh.castShadow = true;
      this.scene.add(wMesh);
    }

    // Modern Overhanging Roof (lifts smoothly away in Interior View!)
    this.roofGroup = new THREE.Group();
    const roofBaseY = 0.24 + wallH;
    this.roofGroup.position.y = roofBaseY;

    const mainRoof = new THREE.Mesh(createExtrudedSlab(27.4, 16.0, 1.3, 0.34, 0.08), darkMetalMat);
    mainRoof.position.set(0, 0, 0.1);
    mainRoof.castShadow = true;
    this.roofGroup.add(mainRoof);

    const woodSoffit = new THREE.Mesh(createExtrudedSlab(26.8, 15.4, 1.1, 0.12, 0.02), timberMat);
    woodSoffit.position.set(0, -0.08, 0.1);
    this.roofGroup.add(woodSoffit);

    // Vaulted skylight over the dining room
    const skylight = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.8, 9.5, 20, 1, false, 0, Math.PI),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65, roughness: 0.1 })
    );
    skylight.rotation.z = Math.PI / 2;
    skylight.position.set(-3.2, 0.34, 3.0);
    this.roofGroup.add(skylight);

    // Kitchen exhaust chimney on roof
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.1, 16), darkMetalMat);
    chimney.position.set(-7.5, 0.85, -3.6);
    this.roofGroup.add(chimney);

    // Glowing front restaurant fascia sign
    const signBoard = new THREE.Mesh(createExtrudedSlab(7.2, 0.3, 0.12, 0.85, 0.03), timberMat);
    signBoard.position.set(-1.0, 0.38, 7.7);
    this.roofGroup.add(signBoard);

    this.scene.add(this.roofGroup);
    this.roofBaseY = roofBaseY;
  }

  // =========================================================================
  // SYNC ZONES & FURNISH EACH AREA IN 3D
  // =========================================================================

  syncZones(zones) {
    for (const entry of this.zoneEntries.values()) {
      this.scene.remove(entry.group);
    }
    this.zoneEntries.clear();

    for (const el of this.labelElements.values()) {
      el.remove();
    }
    this.labelElements.clear();

    for (const mesh of this.emptyAreaMeshes.values()) {
      this.scene.remove(mesh);
    }
    this.emptyAreaMeshes.clear();

    this.animatedChars = [];
    this.warmEmissiveMats = [];
    this.guinguetteMats = [];

    const occupiedAreas = new Set();

    for (const z of zones) {
      const area = RESTAURANT_AREAS.find((a) => a.id === z.areaId);
      if (!area) continue;
      occupiedAreas.add(area.id);

      const entry = this._buildZoneContents(z, area);
      this.scene.add(entry.group);
      this.zoneEntries.set(z.id, entry);

      // Floating HTML label
      const meta = getZoneMeta(z);
      const label = document.createElement('div');
      label.className = 'building-label';
      if (z.id === this.selectedZoneId) label.classList.add('selected');
      label.innerHTML = `
        <span class="dot" style="background:${z.color};color:${z.color}"></span>
        <span>${meta.icon} ${this._escapeHtml(z.name)}</span>
        <span class="count-pill">${z.items.length}</span>
      `;
      label.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onZoneClick(z.id);
      });
      this.labelsLayer.appendChild(label);
      this.labelElements.set(z.id, label);
    }

    // Clickable empty areas (optional annex plots or any deleted zone)
    for (const area of RESTAURANT_AREAS) {
      if (occupiedAreas.has(area.id)) continue;
      const marker = this._createEmptyAreaMarker(area);
      this.scene.add(marker);
      this.emptyAreaMeshes.set(area.id, marker);
    }

    this._updateSelectionOutline();
    this.setTimeMode(this.timeMode);
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  _createEmptyAreaMarker(area) {
    const group = new THREE.Group();
    const y = area.indoor ? 0.28 : 0.14;
    group.position.set(area.x, y, area.z);

    const pad = new THREE.Mesh(
      createExtrudedSlab(Math.min(area.w - 0.5, 5.5), Math.min(area.d - 0.5, 5.5), 0.7, 0.06, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 })
    );
    pad.userData = { emptyAreaId: area.id };
    group.add(pad);

    const plusMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.5,
    });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.24), plusMat);
    p1.position.y = 0.07;
    p1.userData = { emptyAreaId: area.id };
    group.add(p1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.1), plusMat);
    p2.position.y = 0.07;
    p2.userData = { emptyAreaId: area.id };
    group.add(p2);

    return group;
  }

  _buildZoneContents(zone, area) {
    const group = new THREE.Group();
    const yFloor = area.indoor ? 0.25 : 0.08;

    // Invisible/subtle floor hit-zone for easy clicking anywhere in the zone
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(area.w - 0.1, 0.08, area.d - 0.1),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(area.x, yFloor + 0.05, area.z);
    group.add(hitMesh);

    switch (zone.type) {
      case 'salle':
        this._furnishSalle(group, area, yFloor, zone.color);
        break;
      case 'bar':
        this._furnishBar(group, area, yFloor, zone.color);
        break;
      case 'cuisine':
        this._furnishCuisine(group, area, yFloor);
        break;
      case 'patisserie':
        this._furnishPatisserie(group, area, yFloor);
        break;
      case 'plonge':
        this._furnishPlonge(group, area, yFloor);
        break;
      case 'chambre_froide':
        this._furnishChambreFroide(group, area, yFloor);
        break;
      case 'reserve':
        this._furnishReserve(group, area, yFloor);
        break;
      case 'terrasse':
        this._furnishTerrasse(group, area, yFloor, zone.color);
        break;
      case 'parking':
        this._furnishParking(group, area, yFloor);
        break;
      default:
        this._furnishCustomModule(group, area, yFloor, zone.color);
        break;
    }

    // Tag all meshes for click raycasting
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.zoneId = zone.id;
      }
    });

    return { data: zone, area, group, labelY: area.indoor ? 4.2 : 3.2 };
  }

  // ---- 1. SALLE DE RESTAURANT (Tables, chaises, banquettes, déco) ----
  _furnishSalle(group, area, y, accentHex) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(area.w, 0.04, area.d),
      new THREE.MeshStandardMaterial({ map: this.parquetTex, roughness: 0.72 })
    );
    floor.position.set(area.x, y, area.z);
    floor.receiveShadow = true;
    group.add(floor);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.65 });
    const chairMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex || '#d97706'), roughness: 0.75 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
    });
    this.warmEmissiveMats.push(candleMat);

    // Cozy tufted banquette along left wall
    const banquette = new THREE.Mesh(createExtrudedSlab(0.85, 5.4, 0.2, 0.75, 0.05), chairMat);
    banquette.position.set(area.x - area.w / 2 + 0.6, y + 0.02, area.z);
    banquette.castShadow = true;
    group.add(banquette);

    // 6 dressed dining tables (2 rows of 3)
    const tableOffsets = [
      [-6.0, -1.5], [-1.8, -1.5], [2.8, -1.5],
      [-6.0, 1.9], [-1.8, 1.9], [2.8, 1.9],
    ];

    tableOffsets.forEach(([ox, oz], idx) => {
      const tx = area.x + ox;
      const tz = area.z + oz;
      const isRound = idx % 2 === 1;

      // Table top + pedestal
      const top = isRound
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.08, 20), woodMat)
        : new THREE.Mesh(createExtrudedSlab(1.55, 1.05, 0.2, 0.08, 0.02), woodMat);
      top.position.set(tx, y + 0.76, tz);
      top.castShadow = true;
      group.add(top);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 0.74, 12), legMat);
      ped.position.set(tx, y + 0.37, tz);
      group.add(ped);

      // Glowing centerpiece candle lamp
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 10), candleMat);
      candle.position.set(tx, y + 0.9, tz);
      group.add(candle);

      // Plates & Chairs around each table
      const chairPos = [
        [0, -0.82, 0],
        [0, 0.82, Math.PI],
        [-0.92, 0, Math.PI / 2],
        [0.92, 0, -Math.PI / 2],
      ];
      chairPos.forEach(([cx, cz, rot], cIdx) => {
        if (ox < -5 && cx < -0.5) return; // banquette side
        const ch = new THREE.Group();
        const seat = new THREE.Mesh(createExtrudedSlab(0.42, 0.42, 0.1, 0.08, 0.02), chairMat);
        seat.position.y = 0.44;
        ch.add(seat);
        const back = new THREE.Mesh(createExtrudedSlab(0.42, 0.08, 0.03, 0.44, 0.02), chairMat);
        back.position.set(0, 0.48, -0.18);
        ch.add(back);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 0.44, 8), legMat);
        leg.position.y = 0.22;
        ch.add(leg);
        ch.position.set(tx + cx, y, tz + cz);
        ch.rotation.y = rot;
        group.add(ch);

        // White plate on table
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.03, 12), plateMat);
        plate.position.set(tx + cx * 0.52, y + 0.82, tz + cz * 0.52);
        group.add(plate);

        // Seated diners on a few chairs
        if ((idx + cIdx) % 3 === 0) {
          this._addCharacter(group, tx + cx * 0.95, y + 0.25, tz + cz * 0.95, [0x3b82f6, 0xec4899, 0x10b981, 0xf59e0b][(idx + cIdx) % 4], false);
        }
      });
    });

    // Decorative wooden claustra & potted plants
    const plantPotMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.78 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 });
    for (const [px, pz] of [[-8.0, 2.8], [5.8, -2.7], [5.8, 2.8]]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12), plantPotMat);
      pot.position.set(area.x + px, y + 0.25, area.z + pz);
      group.add(pot);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), leafMat);
      bush.position.set(area.x + px, y + 0.82, area.z + pz);
      group.add(bush);
    }

    // Animated waiter walking in the dining room
    this._addCharacter(group, area.x + 0.6, y, area.z + 0.2, 0x0f172a, false);
  }

  // ---- 2. LE BAR (Comptoir arrondi, tabourets, bouteilles, machine café, déco) ----
  _furnishBar(group, area, y, accentHex) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(area.w, 0.04, area.d),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
    );
    floor.position.set(area.x, y, area.z);
    floor.receiveShadow = true;
    group.add(floor);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.6 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.08 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.25 });
    const stoolMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex || '#8b5cf6'), roughness: 0.7 });

    // Rounded front bar counter (L-shape feel)
    const counterBase = new THREE.Mesh(createExtrudedSlab(1.1, 4.8, 0.45, 1.05, 0.04), woodMat);
    counterBase.position.set(area.x - 1.2, y, area.z + 0.2);
    counterBase.castShadow = true;
    group.add(counterBase);

    const counterTop = new THREE.Mesh(createExtrudedSlab(1.35, 5.0, 0.5, 0.1, 0.03), marbleMat);
    counterTop.position.set(area.x - 1.2, y + 1.05, area.z + 0.2);
    counterTop.castShadow = true;
    group.add(counterTop);

    // Beer tap tower + Espresso machine on counter
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 10), brassMat);
    tap.position.set(area.x - 1.15, y + 1.38, area.z - 0.8);
    group.add(tap);

    const espresso = new THREE.Mesh(
      createExtrudedSlab(0.55, 0.75, 0.1, 0.48, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.75, roughness: 0.22 })
    );
    espresso.position.set(area.x - 1.15, y + 1.14, area.z + 1.3);
    group.add(espresso);

    // 5 high bar stools
    for (let i = 0; i < 5; i++) {
      const sz = area.z - 1.6 + i * 0.9;
      const sx = area.x - 2.25;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.2, 0.76, 10), brassMat);
      leg.position.set(sx, y + 0.38, sz);
      group.add(leg);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 14), stoolMat);
      seat.position.set(sx, y + 0.8, sz);
      group.add(seat);
    }

    // Back-bar backlit bottle display along right wall
    const backCabinet = new THREE.Mesh(createExtrudedSlab(0.75, 5.2, 0.15, 2.35, 0.03), woodMat);
    backCabinet.position.set(area.x + 2.45, y, area.z + 0.1);
    backCabinet.castShadow = true;
    group.add(backCabinet);

    const ledBackMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
    });
    this.warmEmissiveMats.push(ledBackMat);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 4.6), ledBackMat);
    ledStrip.position.set(area.x + 2.08, y + 1.65, area.z + 0.1);
    group.add(ledStrip);

    // Colorful bottles on shelves
    const bottleColors = [0x10b981, 0xf59e0b, 0xef4444, 0x38bdf8, 0xa855f7, 0xd97706];
    for (let row = 0; row < 2; row++) {
      for (let b = 0; b < 9; b++) {
        const bMat = new THREE.MeshPhysicalMaterial({
          color: bottleColors[(b + row * 2) % bottleColors.length],
          roughness: 0.15,
          clearcoat: 0.9,
        });
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.28, 8), bMat);
        bottle.position.set(area.x + 2.0, y + 1.28 + row * 0.55, area.z - 1.9 + b * 0.48);
        group.add(bottle);
      }
    }

    // Bartender behind the counter
    this._addCharacter(group, area.x + 0.55, y, area.z + 0.2, 0x1e293b, false);
  }

  // ---- 3. CUISINE (Fourneau + Hotte, Table de travail, Coin Plats Froids) ----
  _furnishCuisine(group, area, y) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(area.w, 0.04, area.d),
      new THREE.MeshStandardMaterial({ map: this.tileTex, roughness: 0.65 })
    );
    floor.position.set(area.x, y, area.z);
    floor.receiveShadow = true;
    group.add(floor);

    const inoxMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.78, roughness: 0.25 });
    const darkInoxMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.82, roughness: 0.22 });

    // A) FOURNEAU CENTRAL (Piano de cuisson)
    const stove = new THREE.Mesh(createExtrudedSlab(3.2, 1.5, 0.15, 0.92, 0.03), inoxMat);
    stove.position.set(area.x + 0.8, y, area.z - 0.8);
    stove.castShadow = true;
    group.add(stove);

    // 6 glowing gas burners + copper pots
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xef4444,
      emissiveIntensity: 0.95,
    });
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const bx = area.x - 0.2 + c * 1.0;
        const bz = area.z - 1.15 + r * 0.7;
        const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 14), darkInoxMat);
        burner.position.set(bx, y + 0.94, bz);
        group.add(burner);

        const glow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 14), flameMat);
        glow.rotation.x = Math.PI / 2;
        glow.position.set(bx, y + 0.96, bz);
        group.add(glow);

        if ((r + c) % 2 === 0) {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.26, 14), copperMat);
          pot.position.set(bx, y + 1.09, bz);
          group.add(pot);
        }
      }
    }

    // Large Stainless Extractor Hood (Hotte aspirante) suspended over stove
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.9, 0.7, 4), inoxMat);
    hood.rotation.y = Math.PI / 4;
    hood.scale.set(1.35, 1, 0.75);
    hood.position.set(area.x + 0.8, y + 2.7, area.z - 0.8);
    group.add(hood);

    // B) TABLE DE TRAVAIL & PASSE-PLAT (front of kitchen facing dining room)
    const workTable = new THREE.Mesh(createExtrudedSlab(4.4, 1.0, 0.12, 0.9, 0.02), inoxMat);
    workTable.position.set(area.x + 0.8, y, area.z + 2.1);
    workTable.castShadow = true;
    group.add(workTable);

    // Cutting board & ready plates on work table
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.05, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.8 })
    );
    board.position.set(area.x - 0.5, y + 0.93, area.z + 2.1);
    group.add(board);

    const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    for (let p = 0; p < 3; p++) {
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.04, 12), plateMat);
      pl.position.set(area.x + 1.0 + p * 0.55, y + 0.93, area.z + 2.1);
      group.add(pl);
    }

    // C) COIN PLATS FROIDS (Garde-manger along left wall)
    const coldCounter = new THREE.Mesh(createExtrudedSlab(1.25, 4.6, 0.12, 0.92, 0.02), inoxMat);
    coldCounter.position.set(area.x - 3.3, y, area.z - 0.2);
    coldCounter.castShadow = true;
    group.add(coldCounter);

    // Colorful chilled gastro trays (salads, tomatoes, cold starters)
    const trayColors = [0x22c55e, 0xef4444, 0xfacc15, 0xfb923c, 0x4ade80, 0xf43f5e];
    trayColors.forEach((col, i) => {
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.12, 0.52),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
      );
      tray.position.set(area.x - 3.3, y + 0.94, area.z - 1.9 + i * 0.66);
      group.add(tray);
    });

    // Glass sneeze guard over cold prep station
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.45, 4.2),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, roughness: 0.1 })
    );
    guard.position.set(area.x - 2.75, y + 1.18, area.z - 0.2);
    group.add(guard);

    // 2 animated chefs with white toques
    this._addCharacter(group, area.x + 0.8, y, area.z + 0.6, 0xffffff, true);
    this._addCharacter(group, area.x - 2.1, y, area.z - 0.3, 0xffffff, true);
  }

  // ---- 4. COIN PÂTISSERIE (Marbre, batteur, four pâtissier, desserts) ----
  _furnishPatisserie(group, area, y) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(area.w, 0.04, area.d),
      new THREE.MeshStandardMaterial({ map: this.tileTex, roughness: 0.65 })
    );
    floor.position.set(area.x, y, area.z);
    floor.receiveShadow = true;
    group.add(floor);

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 });
    const inoxMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.72, roughness: 0.25 });

    // White marble pastry island
    const table = new THREE.Mesh(createExtrudedSlab(2.8, 1.35, 0.18, 0.92, 0.03), marbleMat);
    table.position.set(area.x, y, area.z + 0.7);
    table.castShadow = true;
    group.add(table);

    // Stand mixer (batteur pro)
    const mixer = new THREE.Mesh(
      createExtrudedSlab(0.42, 0.35, 0.12, 0.48, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 })
    );
    mixer.position.set(area.x - 0.85, y + 0.92, area.z + 0.7);
    group.add(mixer);

    // Colorful tarts & cakes on pastry marble
    const cakeColors = [0xfef08a, 0xf472b6, 0x92400e, 0xfb7185];
    cakeColors.forEach((col, i) => {
      const cake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.19, 0.14, 14),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
      );
      cake.position.set(area.x - 0.1 + i * 0.42, y + 0.99, area.z + 0.7);
      group.add(cake);
    });

    // Pastry oven along back wall with warm glowing window
    const oven = new THREE.Mesh(createExtrudedSlab(2.2, 1.1, 0.12, 1.85, 0.03), inoxMat);
    oven.position.set(area.x, y, area.z - 2.15);
    oven.castShadow = true;
    group.add(oven);

    const ovenGlow = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
    });
    const ovenWin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.06), ovenGlow);
    ovenWin.position.set(area.x, y + 1.25, area.z - 1.58);
    group.add(ovenWin);

    // Pastry chef
    this._addCharacter(group, area.x, y, area.z - 0.55, 0xffffff, true);
  }

  // ---- 5. LA PLONGE (Double bac inox, douchette, lave-vaisselle capot, assiettes) ----
  _furnishPlonge(group, area, y) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(area.w, 0.04, area.d),
      new THREE.MeshStandardMaterial({ map: this.tileTex, roughness: 0.65 })
    );
    floor.position.set(area.x, y, area.z);
    floor.receiveShadow = true;
    group.add(floor);

    const inoxMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.22 });
    const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, roughness: 0.1 });

    // Double stainless sink along back wall
    const sinkUnit = new THREE.Mesh(createExtrudedSlab(2.1, 1.05, 0.1, 0.9, 0.02), inoxMat);
    sinkUnit.position.set(area.x - 0.85, y, area.z - 2.1);
    sinkUnit.castShadow = true;
    group.add(sinkUnit);

    for (const ox of [-1.3, -0.4]) {
      const basin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.65), waterMat);
      basin.position.set(area.x + ox, y + 0.91, area.z - 2.1);
      group.add(basin);
    }

    // Gooseneck sprayer faucet
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.72, 8), inoxMat);
    faucet.position.set(area.x - 0.85, y + 1.26, area.z - 2.5);
    group.add(faucet);

    // Commercial hood dishwasher (lave-vaisselle à capot)
    const washer = new THREE.Mesh(createExtrudedSlab(1.25, 1.15, 0.14, 1.75, 0.03), inoxMat);
    washer.position.set(area.x + 1.15, y, area.z - 2.1);
    washer.castShadow = true;
    group.add(washer);

    const statusLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 1.2 })
    );
    statusLed.position.set(area.x + 1.15, y + 1.45, area.z - 1.5);
    group.add(statusLed);

    // Dish drying rack & stacks of crisp white plates
    const rack = new THREE.Mesh(createExtrudedSlab(2.4, 0.85, 0.1, 0.85, 0.02), inoxMat);
    rack.position.set(area.x, y, area.z + 1.2);
    group.add(rack);

    const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    for (let s = 0; s < 4; s++) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.32, 14), plateMat);
      stack.position.set(area.x - 0.75 + s * 0.5, y + 1.02, area.z + 1.2);
      group.add(stack);
    }
  }

  // ---- 6. CHAMBRE FROIDE (Panneaux isothermes, porte inox, rayonnages frais) ----
  _furnishChambreFroide(group, area, y) {
    // Cool icy floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(area.w - 0.2, 0.05, area.d - 0.2),
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.5 })
    );
    floor.position.set(area.x, y, area.z);
    floor.receiveShadow = true;
    group.add(floor);

    const inoxMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 });

    // Heavy insulated stainless door on the front side
    const door = new THREE.Mesh(createExtrudedSlab(1.35, 0.24, 0.08, 2.25, 0.02), inoxMat);
    door.position.set(area.x, y, area.z + 2.85);
    group.add(door);

    const tempDisplay = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.18, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.1 })
    );
    tempDisplay.position.set(area.x + 0.95, y + 1.9, area.z + 2.95);
    group.add(tempDisplay);

    // Interior cold shelving with fresh produce crates
    const crateColors = [0x22c55e, 0xf97316, 0x38bdf8, 0xfacc15];
    for (let side of [-0.95, 0.95]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 4.4), inoxMat);
      shelf.position.set(area.x + side, y + 0.92, area.z - 0.4);
      group.add(shelf);

      for (let c = 0; c < 4; c++) {
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.35, 0.75),
          new THREE.MeshStandardMaterial({ color: crateColors[c % crateColors.length], roughness: 0.7 })
        );
        crate.position.set(area.x + side, y + 2.02, area.z - 1.9 + c * 1.0);
        group.add(crate);
      }
    }
  }

  // ---- 7. RÉSERVE BOISSONS (Fûts, casiers bouteilles, cave à vins) ----
  _furnishReserve(group, area, y) {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(area.w - 0.2, 0.05, area.d - 0.2),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
    );
    floor.position.set(area.x, y, area.z);
    floor.receiveShadow = true;
    group.add(floor);

    const kegMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.25 });
    const woodRackMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

    // Beer kegs (fûts inox)
    for (let k = 0; k < 4; k++) {
      const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.78, 16), kegMat);
      keg.position.set(area.x - 0.75 + (k % 2) * 0.75, y + 0.39, area.z + 1.2 - Math.floor(k / 2) * 0.85);
      keg.castShadow = true;
      group.add(keg);
    }

    // Wine & beverage shelves along right wall
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 4.8), woodRackMat);
    rack.position.set(area.x + 0.95, y + 1.05, area.z - 0.3);
    group.add(rack);

    // Stacked beverage crates
    const crateColors = [0x7c3aed, 0x059669, 0xd97706, 0x2563eb];
    for (let i = 0; i < 4; i++) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.42, 0.75),
        new THREE.MeshStandardMaterial({ color: crateColors[i], roughness: 0.75 })
      );
      crate.position.set(area.x - 0.65, y + 0.21 + (i % 2) * 0.44, area.z - 1.4 - Math.floor(i / 2) * 0.9);
      group.add(crate);
    }
  }

  // ---- 8. TERRASSE ARRIÈRE (Deck bois, tables, parasols, guirlandes guinguette) ----
  _furnishTerrasse(group, area, y, accentHex) {
    // Raised warm timber deck
    const deck = new THREE.Mesh(
      createExtrudedSlab(area.w, area.d, 0.85, 0.2, 0.04),
      new THREE.MeshStandardMaterial({ map: this.deckTex, roughness: 0.78 })
    );
    deck.position.set(area.x, y, area.z);
    deck.receiveShadow = true;
    deck.castShadow = true;
    group.add(deck);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const parasolMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75, side: THREE.DoubleSide });
    const accentChairMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex || '#10b981'), roughness: 0.7 });

    // 6 outdoor terrace tables + parasols + chairs
    const spots = [
      [-7.5, -1.2], [-2.5, -1.2], [2.5, -1.2], [7.5, -1.2],
      [-5.0, 2.0], [5.0, 2.0],
    ];
    spots.forEach(([ox, oz], idx) => {
      const tx = area.x + ox;
      const tz = area.z + oz;

      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16), woodMat);
      tbl.position.set(tx, y + 0.92, tz);
      tbl.castShadow = true;
      group.add(tbl);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.45, 8), woodMat);
      pole.position.set(tx, y + 1.4, tz);
      group.add(pole);

      if (idx < 4) {
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.48, 8), parasolMat);
        canopy.position.set(tx, y + 2.65, tz);
        canopy.castShadow = true;
        group.add(canopy);
      }

      for (const [cx, cz] of [[-0.95, 0], [0.95, 0], [0, 0.95]]) {
        const ch = new THREE.Mesh(createExtrudedSlab(0.38, 0.38, 0.1, 0.45, 0.02), accentChairMat);
        ch.position.set(tx + cx, y + 0.2, tz + cz);
        group.add(ch);
      }
    });

    // Wooden pergola posts + warm Guinguette string light bulbs!
    const postCoords = [
      [-10.2, -3.3], [0, -3.3], [10.2, -3.3],
      [-10.2, 3.3], [10.2, 3.3],
    ];
    for (const [px, pz] of postCoords) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.0, 8), woodMat);
      post.position.set(area.x + px, y + 1.65, area.z + pz);
      post.castShadow = true;
      group.add(post);
    }

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.4,
    });
    this.guinguetteMats.push(bulbMat);
    for (let i = 0; i <= 16; i++) {
      const frac = i / 16;
      const bx = area.x - 10.2 + frac * 20.4;
      const sag = Math.sin(frac * Math.PI * 2) * -0.18;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bulbMat);
      bulb.position.set(bx, y + 3.05 + sag, area.z - 3.3);
      group.add(bulb);
    }
  }

  // ---- 9. PARKING (Places marquées, PMR, voitures garées) ----
  _furnishParking(group, area, y) {
    const lot = new THREE.Mesh(
      createExtrudedSlab(area.w, area.d, 0.9, 0.08, 0.02),
      new THREE.MeshStandardMaterial({ map: this.asphaltTex, roughness: 0.85 })
    );
    lot.position.set(area.x, y, area.z);
    lot.receiveShadow = true;
    group.add(lot);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const stopMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });

    // 8 parking bays along the north edge of the lot
    for (let i = 0; i <= 8; i++) {
      const lx = area.x - 10.4 + i * 2.6;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 4.2), lineMat);
      stripe.position.set(lx, y + 0.09, area.z - 1.5);
      group.add(stripe);

      if (i < 8) {
        const stop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.18), stopMat);
        stop.position.set(lx + 1.3, y + 0.12, area.z - 3.3);
        group.add(stop);
      }
    }

    // Blue PMR bay highlight on slot 3 (closest to entrance)
    const pmrPad = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 3.9),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.32 })
    );
    pmrPad.rotation.x = -Math.PI / 2;
    pmrPad.position.set(area.x - 10.4 + 3 * 2.6 + 1.3, y + 0.095, area.z - 1.5);
    group.add(pmrPad);

    // 4 sculpted parked cars
    const parkedSpecs = [
      { slot: 0, color: 0x2563eb },
      { slot: 1, color: 0xe11d48 },
      { slot: 5, color: 0x059669 },
      { slot: 7, color: 0xf59e0b },
    ];
    for (const spec of parkedSpecs) {
      const car = this._createCarMesh(spec.color);
      car.position.set(area.x - 10.4 + spec.slot * 2.6 + 1.3, y + 0.08, area.z - 1.4);
      car.rotation.y = Math.PI;
      group.add(car);
    }
  }

  // ---- 10. ZONE PERSONNALISABLE / ANNEXE MODULAIRE ----
  _furnishCustomModule(group, area, y, accentHex) {
    const base = new THREE.Mesh(
      createExtrudedSlab(area.w - 0.6, area.d - 0.6, 0.8, 0.18, 0.04),
      new THREE.MeshStandardMaterial({ map: this.deckTex, roughness: 0.78 })
    );
    base.position.set(area.x, y, area.z);
    base.receiveShadow = true;
    group.add(base);

    const accentMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex || '#f59e0b'), roughness: 0.45 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
    });

    // Sleek modular glass pavilion
    const frame = new THREE.Mesh(createExtrudedSlab(area.w - 1.4, area.d - 1.4, 0.6, 2.2, 0.05), glassMat);
    frame.position.set(area.x, y + 0.18, area.z);
    group.add(frame);

    const cap = new THREE.Mesh(createExtrudedSlab(area.w - 1.1, area.d - 1.1, 0.65, 0.24, 0.04), accentMat);
    cap.position.set(area.x, y + 2.38, area.z);
    cap.castShadow = true;
    group.add(cap);
  }

  _addCharacter(group, x, y, z, shirtColor, hasChefHat = false) {
    const char = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 0.34, 6, 8),
      new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 })
    );
    body.position.y = 0.34;
    body.castShadow = true;
    char.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 })
    );
    head.position.y = 0.72;
    char.add(head);

    if (hasChefHat) {
      const toque = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.11, 0.24, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })
      );
      toque.position.y = 0.94;
      char.add(toque);
    }

    char.position.set(x, y, z);
    group.add(char);
    this.animatedChars.push({ mesh: char, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  _createCarMesh(colorHex) {
    const car = new THREE.Group();
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.24,
      metalness: 0.25,
      clearcoat: 0.65,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.12, clearcoat: 0.8 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    const chassis = new THREE.Mesh(createExtrudedSlab(1.15, 2.25, 0.3, 0.48, 0.08), paintMat);
    chassis.position.y = 0.16;
    chassis.castShadow = true;
    car.add(chassis);

    const cab = new THREE.Mesh(createExtrudedSlab(0.98, 1.25, 0.24, 0.42, 0.07), glassMat);
    cab.position.set(0, 0.58, -0.1);
    car.add(cab);

    const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.16, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.56, 0.68], [0.56, 0.68], [-0.56, -0.68], [0.56, -0.68]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.2, wz);
      car.add(w);
    }

    const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.9 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.85 });
    for (const sx of [-0.36, 0.36]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), headMat);
      hl.position.set(sx, 0.4, 1.13);
      car.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.06), tailMat);
      tl.position.set(sx, 0.4, -1.13);
      car.add(tl);
    }
    return car;
  }

  _spawnPassingTraffic() {
    const colors = [0x0ea5e9, 0xf97316, 0x8b5cf6, 0x10b981, 0xf8fafc, 0xef4444];
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const car = this._createCarMesh(colors[i]);
      car.position.set(-40 + i * 15, 0.06, dir > 0 ? 22.8 : 20.8);
      car.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(car);
      this.passingCars.push({ mesh: car, dir, speed: 6.5 + (i % 3) * 1.6 });
    }
  }

  _buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.78 });
    for (let i = 0; i < 5; i++) {
      const group = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.15 + (p % 2) * 0.45, 12, 10), cloudMat);
        mesh.position.set((p - 1.5) * 1.1, (p % 2) * 0.25, (p % 2) * 0.2);
        mesh.scale.set(1.25, 0.55, 0.9);
        group.add(mesh);
      }
      group.position.set(-34 + i * 16, 18 + (i % 3) * 2.2, -22 + (i % 3) * 16);
      group.userData = { speed: 0.42 + (i % 3) * 0.18 };
      this.scene.add(group);
      this.clouds.push(group);
    }
  }

  _createSelectionOutline() {
    const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.12, 1));
    const mat = new THREE.LineBasicMaterial({ color: 0x60a5fa });
    this.selectionOutline = new THREE.LineSegments(geo, mat);
    this.selectionOutline.visible = false;
    this.scene.add(this.selectionOutline);
  }

  _updateSelectionOutline() {
    if (!this.selectionOutline) return;
    const entry = this.selectedZoneId ? this.zoneEntries.get(this.selectedZoneId) : null;
    if (entry) {
      const a = entry.area;
      this.selectionOutline.scale.set(a.w, 1, a.d);
      this.selectionOutline.position.set(a.x, a.indoor ? 0.34 : 0.28, a.z);
      this.selectionOutline.material.color.set(entry.data.color || '#60a5fa');
      this.selectionOutline.visible = true;
    } else {
      this.selectionOutline.visible = false;
    }
  }

  // =========================================================================
  // INTERACTION, ROOF TOGGLE, CAMERA & LIGHTING
  // =========================================================================

  setSelectedZone(id) {
    this.selectedZoneId = id;
    for (const [zId, el] of this.labelElements.entries()) {
      el.classList.toggle('selected', zId === id);
    }
    this._updateSelectionOutline();
  }

  setRoofOpen(open) {
    this.roofOpen = open;
  }

  focusZone(id) {
    const entry = this.zoneEntries.get(id);
    if (!entry) return;
    const { x, z, w, d } = entry.area;
    const dist = Math.max(10.5, Math.max(w, d) * 0.85);
    this.targetGoal = new THREE.Vector3(x, 0.8, z);
    this.cameraGoal = new THREE.Vector3(x + dist * 0.55, dist * 0.78, z + dist * 0.72);
  }

  resetCamera() {
    this.targetGoal = new THREE.Vector3(0, 1.0, 0);
    this.cameraGoal = new THREE.Vector3(22, 23, 29);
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

    for (const m of this.warmEmissiveMats) m.emissiveIntensity = cfg.warmLights;
    for (const m of this.guinguetteMats) m.emissiveIntensity = cfg.guinguetteIntensity;
    for (const pl of this.warmPointLights) pl.intensity = cfg.pointLightIntensity;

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

      const zoneGroups = Array.from(this.zoneEntries.values()).map((entry) => entry.group);
      const zHits = this.raycaster.intersectObjects(zoneGroups, true);
      if (zHits.length > 0) {
        const zId = zHits[0].object.userData.zoneId;
        if (zId) {
          this.onZoneClick(zId);
          return;
        }
      }

      const emptyGroups = Array.from(this.emptyAreaMeshes.values());
      const eHits = this.raycaster.intersectObjects(emptyGroups, true);
      if (eHits.length > 0) {
        const areaId = eHits[0].object.userData.emptyAreaId;
        if (areaId) {
          this.onEmptyAreaClick(areaId);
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

      const zoneGroups = Array.from(this.zoneEntries.values()).map((entry) => entry.group);
      if (this.raycaster.intersectObjects(zoneGroups, true).length > 0) {
        dom.style.cursor = 'pointer';
        this.onEmptyAreaHover(null, e.clientX, e.clientY);
        return;
      }

      const emptyGroups = Array.from(this.emptyAreaMeshes.values());
      const eHits = this.raycaster.intersectObjects(emptyGroups, true);
      if (eHits.length > 0) {
        dom.style.cursor = 'pointer';
        this.onEmptyAreaHover(eHits[0].object.userData.emptyAreaId, e.clientX, e.clientY);
        return;
      }

      dom.style.cursor = 'grab';
      this.onEmptyAreaHover(null, e.clientX, e.clientY);
    });
  }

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

    // Smooth roof open / close transition
    const targetRoof = this.roofOpen ? 1 : 0;
    this.roofProgress += (targetRoof - this.roofProgress) * Math.min(1, dt * 6.5);
    if (this.roofGroup) {
      this.roofGroup.position.y = this.roofBaseY + this.roofProgress * 5.2;
      this.roofGroup.visible = this.roofProgress < 0.88;
    }

    // Animate chefs, bartender, waiter & diners
    for (const ch of this.animatedChars) {
      ch.mesh.position.y = ch.baseY + Math.sin(elapsed * 3.0 + ch.phase) * 0.03;
      ch.mesh.rotation.y = Math.sin(elapsed * 1.1 + ch.phase) * 0.35;
    }

    // Animate passing cars on the front street
    for (const c of this.passingCars) {
      c.mesh.position.x += c.dir * c.speed * dt;
      if (c.dir > 0 && c.mesh.position.x > 48) c.mesh.position.x = -48;
      if (c.dir < 0 && c.mesh.position.x < -48) c.mesh.position.x = 48;
    }

    // Animate clouds
    for (const cloud of this.clouds) {
      cloud.position.x += cloud.userData.speed * dt;
      if (cloud.position.x > 40) cloud.position.x = -40;
    }

    this._updateLabels();
    this.renderer.render(this.scene, this.camera);
  }

  _updateLabels() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const temp = new THREE.Vector3();

    for (const [id, entry] of this.zoneEntries.entries()) {
      const el = this.labelElements.get(id);
      if (!el) continue;

      temp.set(entry.area.x, entry.labelY, entry.area.z);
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

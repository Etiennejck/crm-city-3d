import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RESTAURANT_AREAS, getZoneMeta } from './data.js';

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

function makeSubtleGridTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d1317';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.045)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 256; i += 64) {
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
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Restaurant3D {
  constructor(container, labelsLayer, callbacks = {}) {
    this.container = container;
    this.labelsLayer = labelsLayer;
    this.onZoneClick = callbacks.onZoneClick || (() => {});
    this.onEmptyAreaClick = callbacks.onEmptyAreaClick || (() => {});
    this.onEmptyAreaHover = callbacks.onEmptyAreaHover || (() => {});
    this.onBackgroundClick = callbacks.onBackgroundClick || (() => {});

    this.roofOpen = true;
    this.roofProgress = 1;
    this.selectedZoneId = null;

    this.zoneEntries = new Map();
    this.emptyAreaMeshes = new Map();
    this.labelElements = new Map();

    this.roofGroup = null;
    this.animatedChars = [];
    this.flowPulses = [];
    this.passingCars = [];
    this.nexusRing = null;

    this.cameraGoal = null;
    this.targetGoal = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.clock = new THREE.Clock();

    // Shared Voltis Digital-Twin Materials
    this.matObsidian = new THREE.MeshStandardMaterial({
      color: 0x131b20,
      roughness: 0.45,
      metalness: 0.35,
    });
    this.matDarkSlate = new THREE.MeshStandardMaterial({
      color: 0x1a242b,
      roughness: 0.55,
      metalness: 0.25,
    });
    this.matSatinWhite = new THREE.MeshStandardMaterial({
      color: 0xe8eef2,
      roughness: 0.35,
      metalness: 0.12,
    });
    this.matSilver = new THREE.MeshStandardMaterial({
      color: 0xb8c5cf,
      roughness: 0.25,
      metalness: 0.65,
    });
    this.matFrostedGlass = new THREE.MeshPhysicalMaterial({
      color: 0x99f6e4,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    this.matNeonMint = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.4,
    });
    this.matNeonCyan = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.35,
    });
    this.matNeonAmber = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
    });

    this._initScene();
    this._buildStudioFloorAndFlows();
    this._buildGlassRoof();
    this._spawnBoulevardCars();
    this._bindEvents();
    this._animate();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1014);
    this.scene.fog = new THREE.FogExp2(0x0b1014, 0.0115);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    // Crisp isometric-feel perspective FOV
    this.camera = new THREE.PerspectiveCamera(33, w / h, 0.5, 220);
    this.camera.position.set(27, 25, 31);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 76;
    this.controls.target.set(1.5, 0.8, 0.5);

    // Moody studio lighting + soft mint rim light
    this.scene.add(new THREE.AmbientLight(0xdbeafe, 0.45));
    this.scene.add(new THREE.HemisphereLight(0x99f6e4, 0x0a0f12, 0.55));

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.55);
    keyLight.position.set(22, 36, 24);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 110;
    const d = 32;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    this.scene.add(keyLight);

    // Signature mint/cyan studio bounce light
    const mintRim = new THREE.PointLight(0x2dd4bf, 18, 42, 1.5);
    mintRim.position.set(-2, 6, 4);
    this.scene.add(mintRim);

    const cyanFill = new THREE.DirectionalLight(0x38bdf8, 0.5);
    cyanFill.position.set(-26, 18, -20);
    this.scene.add(cyanFill);
  }

  _buildStudioFloorAndFlows() {
    // Matte obsidian architectural floor with subtle grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        map: makeSubtleGridTexture(),
        roughness: 0.72,
        metalness: 0.18,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Front subtle dark boulevard lane for passing vehicles
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x0f171c, roughness: 0.8 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.015, 20.6);
    this.scene.add(road);

    const roadEdgeMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.25 });
    for (const rz of [18.45, 22.75]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(140, 0.06), roadEdgeMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.02, rz);
      this.scene.add(line);
    }

    // Glowing Central Service Nexus Core (like the glowing emblem in Voltis!)
    const nexusGroup = new THREE.Group();
    nexusGroup.position.set(1.8, 0.06, -0.6);
    const nexusBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.28, 32), this.matObsidian);
    nexusBase.position.y = 0.14;
    nexusGroup.add(nexusBase);

    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 12, 36), this.matNeonMint);
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = 0.3;
    nexusGroup.add(ringOuter);

    const coreDisc = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.08, 12, 28),
      this.matNeonMint
    );
    coreDisc.position.y = 0.95;
    nexusGroup.add(coreDisc);
    this.nexusRing = coreDisc;
    this.scene.add(nexusGroup);

    // Glowing PCB-style circuit flow paths connecting all restaurant spaces!
    const tracks = [
      // Cuisine -> Nexus -> Salle
      [[-7.2, -4.6], [-7.2, -0.6], [1.8, -0.6], [-4.2, -0.6], [-4.2, 3.4]],
      // Pâtisserie -> Nexus -> Salle
      [[0.4, -4.6], [0.4, -0.6], [1.8, -0.6]],
      // Cuisine -> Plonge
      [[-7.2, -4.6], [0.4, -4.6], [6.2, -4.6]],
      // Chambre froide -> Cuisine (rear cold supply line)
      [[12.0, -4.6], [12.0, -8.5], [-7.2, -8.5], [-7.2, -4.6]],
      // Réserve -> Bar
      [[15.2, 3.4], [7.8, 3.4]],
      // Bar -> Nexus
      [[7.8, 3.4], [7.8, -0.6], [1.8, -0.6]],
      // Salle -> Terrasse Arrière
      [[-4.2, 3.4], [-12.5, 3.4], [-12.5, -13.2], [-1.5, -13.2]],
      // Parking -> Salle
      [[1.5, 13.4], [1.5, 8.6], [-4.2, 8.6], [-4.2, 3.4]],
      // Parking -> Bar
      [[1.5, 13.4], [1.5, 8.6], [7.8, 8.6], [7.8, 3.4]],
    ];

    const trackMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.42,
    });
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0x99f6e4 });

    for (const pts of tracks) {
      const vecs = pts.map(([x, z]) => new THREE.Vector3(x, 0.04, z));
      for (let i = 0; i < vecs.length - 1; i++) {
        const a = vecs[i];
        const b = vecs[i + 1];
        const dist = a.distanceTo(b);
        if (dist < 0.05) continue;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(dist, 0.025, 0.08), trackMat);
        bar.position.lerpVectors(a, b, 0.5);
        bar.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        this.scene.add(bar);
      }

      // Animated neon pulse traveling along this track
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), pulseMat);
      this.scene.add(pulse);
      this.flowPulses.push({
        mesh: pulse,
        points: vecs,
        t: Math.random(),
        speed: 0.16 + Math.random() * 0.08,
      });
    }
  }

  _buildGlassRoof() {
    // Translucent dark-framed architectural glass canopy covering the indoor zones when "Toiture" is active
    this.roofGroup = new THREE.Group();
    this.roofBaseY = 3.6;
    this.roofGroup.position.set(2.8, this.roofBaseY, -0.5);

    const glassCanopy = new THREE.Mesh(
      createExtrudedSlab(29.8, 16.5, 1.2, 0.18, 0.03),
      new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        roughness: 0.15,
        metalness: 0.25,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.55,
      })
    );
    this.roofGroup.add(glassCanopy);

    const neonTrim = new THREE.Mesh(
      createExtrudedSlab(30.1, 16.8, 1.25, 0.08, 0.01),
      this.matNeonMint
    );
    neonTrim.position.y = -0.05;
    this.roofGroup.add(neonTrim);

    this.scene.add(this.roofGroup);
  }

  // =========================================================================
  // SYNC ZONES & BUILD ELEVATED OBSIDIAN PLINTHS + WHITE MINIATURES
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
    const occupiedAreas = new Set();

    for (const z of zones) {
      const area = RESTAURANT_AREAS.find((a) => a.id === z.areaId);
      if (!area) continue;
      occupiedAreas.add(area.id);

      const entry = this._buildZonePlinth(z, area);
      this.scene.add(entry.group);
      this.zoneEntries.set(z.id, entry);

      // Voltis-style floating telemetry card!
      const meta = getZoneMeta(z);
      const card = document.createElement('div');
      card.className = 'zone-telemetry-card';
      if (z.id === this.selectedZoneId) card.classList.add('selected');
      const firstItem = z.items[0];
      card.innerHTML = `
        <div class="zt-head">
          <div class="zt-title-wrap">
            <span class="zt-dot" style="background:${z.color};color:${z.color}"></span>
            <span>${this._escapeHtml(z.name)}</span>
          </div>
          <span class="zt-pill">${this._escapeHtml(meta.statusPill || 'ACTIF')}</span>
        </div>
        <div class="zt-meta">
          <span>${this._escapeHtml(firstItem ? firstItem.title.slice(0, 18) : meta.label)}</span>
          <strong>${z.items.length} ${meta.unit}</strong>
        </div>
      `;
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onZoneClick(z.id);
      });
      this.labelsLayer.appendChild(card);
      this.labelElements.set(z.id, card);
    }

    // Empty clickable obsidian pads for adding custom spaces
    for (const area of RESTAURANT_AREAS) {
      if (occupiedAreas.has(area.id)) continue;
      const marker = this._createEmptyAreaMarker(area);
      this.scene.add(marker);
      this.emptyAreaMeshes.set(area.id, marker);
    }

    this._updateSelectionGlow();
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
    group.position.set(area.x, 0.04, area.z);

    const pad = new THREE.Mesh(
      createExtrudedSlab(area.w, area.d, 0.65, 0.24, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x11181c, roughness: 0.6, transparent: true, opacity: 0.72 })
    );
    pad.userData = { emptyAreaId: area.id };
    group.add(pad);

    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.22), this.matNeonMint);
    p1.position.y = 0.28;
    p1.userData = { emptyAreaId: area.id };
    group.add(p1);

    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 1.3), this.matNeonMint);
    p2.position.y = 0.28;
    p2.userData = { emptyAreaId: area.id };
    group.add(p2);

    return group;
  }

  _buildZonePlinth(zone, area) {
    const group = new THREE.Group();
    const plinthH = 0.42;
    const yTop = plinthH;

    // 1. Matte-black beveled obsidian platform
    const plinth = new THREE.Mesh(
      createExtrudedSlab(area.w, area.d, 0.65, plinthH, 0.06),
      this.matObsidian
    );
    plinth.position.set(area.x, 0, area.z);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // 2. Signature Neon Underglow Rim (brightens when selected!)
    const rimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(zone.color || '#2dd4bf'),
      emissive: new THREE.Color(zone.color || '#2dd4bf'),
      emissiveIntensity: 0.95,
    });
    const rim = new THREE.Mesh(
      createExtrudedSlab(area.w + 0.16, area.d + 0.16, 0.72, 0.08, 0.01),
      rimMat
    );
    rim.position.set(area.x, 0.04, area.z);
    group.add(rim);

    // 3. Subtle matte top deck inset
    const topDeck = new THREE.Mesh(
      createExtrudedSlab(area.w - 0.35, area.d - 0.35, 0.5, 0.04, 0.01),
      this.matDarkSlate
    );
    topDeck.position.set(area.x, yTop, area.z);
    topDeck.receiveShadow = true;
    group.add(topDeck);

    // 4. Sculpted satin-white / silver architectural miniature interior
    switch (zone.type) {
      case 'salle':
        this._buildSalleModel(group, area, yTop + 0.04);
        break;
      case 'bar':
        this._buildBarModel(group, area, yTop + 0.04);
        break;
      case 'cuisine':
        this._buildCuisineModel(group, area, yTop + 0.04);
        break;
      case 'patisserie':
        this._buildPatisserieModel(group, area, yTop + 0.04);
        break;
      case 'plonge':
        this._buildPlongeModel(group, area, yTop + 0.04);
        break;
      case 'chambre_froide':
        this._buildChambreFroideModel(group, area, yTop + 0.04);
        break;
      case 'reserve':
        this._buildReserveModel(group, area, yTop + 0.04);
        break;
      case 'terrasse':
        this._buildTerrasseModel(group, area, yTop + 0.04);
        break;
      case 'parking':
        this._buildParkingModel(group, area, yTop + 0.04);
        break;
      default:
        this._buildCustomModel(group, area, yTop + 0.04);
        break;
    }

    group.traverse((obj) => {
      if (obj.isMesh) obj.userData.zoneId = zone.id;
    });

    return { data: zone, area, group, rimMat, labelY: 3.1 };
  }

  // ---- 1. SALLE DE RESTAURANT (Satin-white tables, chairs, banquette, glowing lamps) ----
  _buildSalleModel(group, area, y) {
    // Back translucent glass divider wall
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(area.w - 1.2, 1.5, 0.08), this.matFrostedGlass);
    backGlass.position.set(area.x, y + 0.75, area.z - area.d / 2 + 0.35);
    group.add(backGlass);

    // Sleek sculpted banquette on left side
    const banq = new THREE.Mesh(createExtrudedSlab(0.85, 5.2, 0.2, 0.65, 0.04), this.matSatinWhite);
    banq.position.set(area.x - area.w / 2 + 0.9, y, area.z);
    banq.castShadow = true;
    group.add(banq);

    // 6 crisp satin-white dressed tables + minimalist chairs + glowing mint centerpiece
    const offsets = [
      [-3.8, -1.5], [0.2, -1.5], [4.2, -1.5],
      [-3.8, 1.7], [0.2, 1.7], [4.2, 1.7],
    ];
    offsets.forEach(([ox, oz], idx) => {
      const tx = area.x + ox;
      const tz = area.z + oz;
      const top = idx % 2 === 1
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.08, 20), this.matSatinWhite)
        : new THREE.Mesh(createExtrudedSlab(1.45, 0.98, 0.2, 0.08, 0.02), this.matSatinWhite);
      top.position.set(tx, y + 0.72, tz);
      top.castShadow = true;
      group.add(top);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.24, 0.7, 12), this.matSilver);
      ped.position.set(tx, y + 0.35, tz);
      group.add(ped);

      // Glowing mint centerpiece lamp
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 10), this.matNeonMint);
      lamp.position.set(tx, y + 0.86, tz);
      group.add(lamp);

      for (const [cx, cz] of [[0, -0.78], [0, 0.78], [-0.88, 0], [0.88, 0]]) {
        const ch = new THREE.Mesh(createExtrudedSlab(0.36, 0.36, 0.09, 0.46, 0.02), this.matSilver);
        ch.position.set(tx + cx, y, tz + cz);
        group.add(ch);
      }
    });

    // Minimalist white architectural planters
    for (const [px, pz] of [[-5.8, 2.7], [5.8, 2.7]]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.45, 12), this.matSatinWhite);
      pot.position.set(area.x + px, y + 0.22, area.z + pz);
      group.add(pot);
      const plant = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), this.matNeonMint);
      plant.position.set(area.x + px, y + 0.72, area.z + pz);
      group.add(plant);
    }

    this._addMiniFigure(group, area.x + 2.0, y, area.z + 0.1, true);
  }

  // ---- 2. LE BAR (Curved white counter, mint LED strip, stools, backlit bottles) ----
  _buildBarModel(group, area, y) {
    const counter = new THREE.Mesh(createExtrudedSlab(1.15, 4.8, 0.45, 1.02, 0.04), this.matSatinWhite);
    counter.position.set(area.x - 1.1, y, area.z);
    counter.castShadow = true;
    group.add(counter);

    // Glowing cyan under-bar strip
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.2), this.matNeonCyan);
    ledBar.position.set(area.x - 1.7, y + 0.18, area.z);
    group.add(ledBar);

    // Espresso unit + beer taps
    const espresso = new THREE.Mesh(createExtrudedSlab(0.55, 0.75, 0.1, 0.46, 0.02), this.matSilver);
    espresso.position.set(area.x - 1.1, y + 1.04, area.z + 1.2);
    group.add(espresso);

    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.48, 10), this.matNeonCyan);
    tap.position.set(area.x - 1.1, y + 1.28, area.z - 0.9);
    group.add(tap);

    // 5 stools
    for (let i = 0; i < 5; i++) {
      const sz = area.z - 1.65 + i * 0.82;
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.76, 12), this.matSilver);
      stool.position.set(area.x - 2.25, y + 0.38, sz);
      group.add(stool);
    }

    // Back-bar illuminated bottle wall
    const shelf = new THREE.Mesh(createExtrudedSlab(0.7, 5.0, 0.14, 2.15, 0.03), this.matSatinWhite);
    shelf.position.set(area.x + 2.25, y, area.z);
    shelf.castShadow = true;
    group.add(shelf);

    const backGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 4.4), this.matNeonCyan);
    backGlow.position.set(area.x + 1.88, y + 1.45, area.z);
    group.add(backGlow);

    this._addMiniFigure(group, area.x + 0.55, y, area.z, false);
  }

  // ---- 3. CUISINE (Fourneau + Hotte, Table de travail, Coin Plats Froids) ----
  _buildCuisineModel(group, area, y) {
    // Fourneau central (Piano de cuisson)
    const stove = new THREE.Mesh(createExtrudedSlab(3.1, 1.45, 0.15, 0.9, 0.03), this.matSatinWhite);
    stove.position.set(area.x + 0.8, y, area.z - 0.8);
    stove.castShadow = true;
    group.add(stove);

    // 6 glowing induction / amber heat rings
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 16), this.matNeonAmber);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(area.x - 0.15 + c * 0.95, y + 0.92, area.z - 1.12 + r * 0.65);
        group.add(ring);
      }
    }

    // Hovering stainless extractor hood
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.75, 0.62, 4), this.matSilver);
    hood.rotation.y = Math.PI / 4;
    hood.scale.set(1.3, 1, 0.72);
    hood.position.set(area.x + 0.8, y + 2.35, area.z - 0.8);
    group.add(hood);

    // Table de travail & Passe-plat
    const workTable = new THREE.Mesh(createExtrudedSlab(4.2, 0.95, 0.12, 0.88, 0.02), this.matSilver);
    workTable.position.set(area.x + 0.8, y, area.z + 1.9);
    workTable.castShadow = true;
    group.add(workTable);

    // Coin Plats Froids (Garde-manger along left side with glowing cyan cold trays)
    const coldCounter = new THREE.Mesh(createExtrudedSlab(1.2, 4.4, 0.14, 0.9, 0.02), this.matSatinWhite);
    coldCounter.position.set(area.x - 3.1, y, area.z - 0.1);
    coldCounter.castShadow = true;
    group.add(coldCounter);

    for (let i = 0; i < 5; i++) {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.55), this.matNeonCyan);
      tray.position.set(area.x - 3.1, y + 0.92, area.z - 1.7 + i * 0.8);
      group.add(tray);
    }

    this._addMiniFigure(group, area.x + 0.8, y, area.z + 0.6, true);
  }

  // ---- 4. COIN PÂTISSERIE (Marbre, batteur, four vitré) ----
  _buildPatisserieModel(group, area, y) {
    const island = new THREE.Mesh(createExtrudedSlab(2.7, 1.3, 0.2, 0.9, 0.03), this.matSatinWhite);
    island.position.set(area.x, y, area.z + 0.75);
    island.castShadow = true;
    group.add(island);

    const mixer = new THREE.Mesh(createExtrudedSlab(0.42, 0.35, 0.12, 0.48, 0.02), this.matNeonMint);
    mixer.position.set(area.x - 0.8, y + 0.9, area.z + 0.75);
    group.add(mixer);

    const oven = new THREE.Mesh(createExtrudedSlab(2.2, 1.1, 0.14, 1.85, 0.03), this.matSilver);
    oven.position.set(area.x, y, area.z - 1.9);
    oven.castShadow = true;
    group.add(oven);

    const ovenWin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.52, 0.08), this.matNeonAmber);
    ovenWin.position.set(area.x, y + 1.22, area.z - 1.34);
    group.add(ovenWin);

    this._addMiniFigure(group, area.x, y, area.z - 0.4, true);
  }

  // ---- 5. LA PLONGE (Double bac, lave-vaisselle capot, piles d'assiettes) ----
  _buildPlongeModel(group, area, y) {
    const sink = new THREE.Mesh(createExtrudedSlab(2.0, 1.0, 0.12, 0.88, 0.02), this.matSilver);
    sink.position.set(area.x - 0.8, y, area.z - 1.85);
    sink.castShadow = true;
    group.add(sink);

    for (const ox of [-1.25, -0.35]) {
      const water = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.62), this.matNeonCyan);
      water.position.set(area.x + ox, y + 0.9, area.z - 1.85);
      group.add(water);
    }

    const washer = new THREE.Mesh(createExtrudedSlab(1.25, 1.1, 0.14, 1.75, 0.03), this.matSatinWhite);
    washer.position.set(area.x + 1.1, y, area.z - 1.85);
    washer.castShadow = true;
    group.add(washer);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 18), this.matNeonCyan);
    ring.position.set(area.x + 1.1, y + 1.2, area.z - 1.28);
    group.add(ring);

    const rack = new THREE.Mesh(createExtrudedSlab(2.5, 0.85, 0.12, 0.85, 0.02), this.matSilver);
    rack.position.set(area.x, y, area.z + 1.15);
    group.add(rack);

    for (let s = 0; s < 4; s++) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.34, 14), this.matSatinWhite);
      stack.position.set(area.x - 0.78 + s * 0.52, y + 1.02, area.z + 1.15);
      group.add(stack);
    }
  }

  // ---- 6. CHAMBRE FROIDE (Module isotherme blanc + LED givrée + rayonnages) ----
  _buildChambreFroideModel(group, area, y) {
    // Open-top insulated enclosure so you can see the shelving inside!
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(area.w - 0.8, 1.9, 0.16), this.matSatinWhite);
    backWall.position.set(area.x, y + 0.95, area.z - 2.4);
    group.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 4.8), this.matSatinWhite);
    leftWall.position.set(area.x - 1.8, y + 0.95, area.z);
    group.add(leftWall);

    // Glowing ice-blue cold strip
    const frostStrip = new THREE.Mesh(new THREE.BoxGeometry(area.w - 1.0, 0.09, 0.09), this.matNeonCyan);
    frostStrip.position.set(area.x, y + 1.88, area.z - 2.3);
    group.add(frostStrip);

    // Interior shelving & chilled crates
    for (const sx of [-0.95, 0.95]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.45, 3.6), this.matSilver);
      shelf.position.set(area.x + sx, y + 0.72, area.z - 0.2);
      group.add(shelf);
      for (let c = 0; c < 3; c++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.75), this.matSatinWhite);
        crate.position.set(area.x + sx, y + 1.62, area.z - 1.25 + c * 1.05);
        group.add(crate);
      }
    }
  }

  // ---- 7. RÉSERVE BOISSONS (Fûts inox + casiers + cave) ----
  _buildReserveModel(group, area, y) {
    // Neat geometric grid of metallic beer kegs (like the battery array in Voltis!)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.85, 16), this.matSilver);
        keg.position.set(area.x - 1.05 + c * 0.9, y + 0.42, area.z - 1.6 + r * 1.05);
        keg.castShadow = true;
        group.add(keg);
      }
    }

    // Tall bottle storage monoliths on right side
    for (let b = 0; b < 3; b++) {
      const rack = new THREE.Mesh(createExtrudedSlab(1.15, 1.45, 0.14, 1.85, 0.03), this.matSatinWhite);
      rack.position.set(area.x + 1.15, y, area.z - 1.8 + b * 1.8);
      rack.castShadow = true;
      group.add(rack);
    }

    const statusStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 4.8), this.matNeonMint);
    statusStrip.position.set(area.x + 0.52, y + 1.88, area.z);
    group.add(statusStrip);
  }

  // ---- 8. TERRASSE ARRIÈRE (Minimalist white tables, sculpted parasols, glowing guinguette) ----
  _buildTerrasseModel(group, area, y) {
    const spots = [
      [-6.5, -1.0], [-2.2, -1.0], [2.2, -1.0], [6.5, -1.0],
      [-4.2, 1.7], [4.2, 1.7],
    ];
    spots.forEach(([ox, oz], idx) => {
      const tx = area.x + ox;
      const tz = area.z + oz;

      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 18), this.matSatinWhite);
      tbl.position.set(tx, y + 0.72, tz);
      group.add(tbl);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8), this.matSilver);
      pole.position.set(tx, y + 1.1, tz);
      group.add(pole);

      if (idx < 4) {
        const parasol = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.42, 8), this.matSatinWhite);
        parasol.position.set(tx, y + 2.25, tz);
        parasol.castShadow = true;
        group.add(parasol);
      }

      for (const [cx, cz] of [[-0.85, 0], [0.85, 0]]) {
        const ch = new THREE.Mesh(createExtrudedSlab(0.36, 0.36, 0.08, 0.42, 0.02), this.matSilver);
        ch.position.set(tx + cx, y, tz + cz);
        group.add(ch);
      }
    });

    // Pergola posts + glowing mint guinguette bulbs along rear edge
    for (const px of [-8.8, 0, 8.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.6, 8), this.matSilver);
      post.position.set(area.x + px, y + 1.3, area.z - 2.9);
      group.add(post);
    }
    for (let i = 0; i <= 14; i++) {
      const bx = area.x - 8.8 + (i / 14) * 17.6;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), this.matNeonMint);
      bulb.position.set(bx, y + 2.55, area.z - 2.9);
      group.add(bulb);
    }
  }

  // ---- 9. PARKING (Glowing cyan bays, PMR pad, sculpted satin-white cars) ----
  _buildParkingModel(group, area, y) {
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    for (let i = 0; i <= 8; i++) {
      const lx = area.x - 9.6 + i * 2.4;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 3.8), lineMat);
      stripe.position.set(lx, y + 0.02, area.z - 1.2);
      group.add(stripe);
    }

    // PMR glowing bay
    const pmr = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 3.6),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22 })
    );
    pmr.rotation.x = -Math.PI / 2;
    pmr.position.set(area.x - 9.6 + 3 * 2.4 + 1.2, y + 0.025, area.z - 1.2);
    group.add(pmr);

    // 4 sleek satin-white digital-twin vehicles
    for (const slot of [0, 1, 5, 7]) {
      const car = this._createTwinCar();
      car.position.set(area.x - 9.6 + slot * 2.4 + 1.2, y + 0.04, area.z - 1.15);
      car.rotation.y = Math.PI;
      group.add(car);
    }
  }

  // ---- 10. CUSTOM MODULAR ANNEX ----
  _buildCustomModel(group, area, y) {
    const pav = new THREE.Mesh(createExtrudedSlab(area.w - 1.4, area.d - 1.4, 0.6, 2.0, 0.05), this.matFrostedGlass);
    pav.position.set(area.x, y, area.z);
    group.add(pav);

    const cap = new THREE.Mesh(createExtrudedSlab(area.w - 1.1, area.d - 1.1, 0.65, 0.2, 0.03), this.matSatinWhite);
    cap.position.set(area.x, y + 2.02, area.z);
    group.add(cap);
  }

  _addMiniFigure(group, x, y, z, hasChefHat = false) {
    const fig = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 6, 8), this.matSatinWhite);
    body.position.y = 0.32;
    fig.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), this.matNeonMint);
    head.position.y = 0.7;
    fig.add(head);
    if (hasChefHat) {
      const toque = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 10), this.matSatinWhite);
      toque.position.y = 0.9;
      fig.add(toque);
    }
    fig.position.set(x, y, z);
    group.add(fig);
    this.animatedChars.push({ mesh: fig, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  _createTwinCar() {
    const car = new THREE.Group();
    const chassis = new THREE.Mesh(createExtrudedSlab(1.08, 2.1, 0.28, 0.44, 0.07), this.matSatinWhite);
    chassis.position.y = 0.14;
    chassis.castShadow = true;
    car.add(chassis);

    const cab = new THREE.Mesh(createExtrudedSlab(0.9, 1.15, 0.22, 0.38, 0.06), this.matObsidian);
    cab.position.set(0, 0.54, -0.08);
    car.add(cab);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.05), this.matNeonMint);
    head.position.set(0, 0.36, 1.06);
    car.add(head);
    return car;
  }

  _spawnBoulevardCars() {
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const car = this._createTwinCar();
      car.position.set(-42 + i * 20, 0.04, dir > 0 ? 21.5 : 19.7);
      car.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(car);
      this.passingCars.push({ mesh: car, dir, speed: 7.0 + (i % 3) * 1.5 });
    }
  }

  // =========================================================================
  // INTERACTION & CAMERA
  // =========================================================================

  _updateSelectionGlow() {
    for (const [id, entry] of this.zoneEntries.entries()) {
      const isSel = id === this.selectedZoneId;
      entry.rimMat.emissiveIntensity = isSel ? 2.4 : 0.75;
    }
  }

  setSelectedZone(id) {
    this.selectedZoneId = id;
    for (const [zId, el] of this.labelElements.entries()) {
      el.classList.toggle('selected', zId === id);
    }
    this._updateSelectionGlow();
  }

  setRoofOpen(open) {
    this.roofOpen = open;
  }

  focusZone(id) {
    const entry = this.zoneEntries.get(id);
    if (!entry) return;
    const { x, z, w, d } = entry.area;
    const dist = Math.max(13, Math.max(w, d) * 1.05);
    this.targetGoal = new THREE.Vector3(x, 0.8, z);
    this.cameraGoal = new THREE.Vector3(x + dist * 0.65, dist * 0.75, z + dist * 0.75);
  }

  resetCamera() {
    this.targetGoal = new THREE.Vector3(1.5, 0.8, 0.5);
    this.cameraGoal = new THREE.Vector3(27, 25, 31);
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

  _samplePolyline(points, t) {
    const segs = points.length - 1;
    const scaled = (((t % 1) + 1) % 1) * segs;
    const idx = Math.min(segs - 1, Math.floor(scaled));
    const frac = scaled - idx;
    return new THREE.Vector3().lerpVectors(points[idx], points[idx + 1], frac);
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

    // Smooth glass roof toggle
    const targetRoof = this.roofOpen ? 1 : 0;
    this.roofProgress += (targetRoof - this.roofProgress) * Math.min(1, dt * 6.5);
    if (this.roofGroup) {
      this.roofGroup.position.y = this.roofBaseY + this.roofProgress * 5.0;
      this.roofGroup.visible = this.roofProgress < 0.88;
    }

    // Rotate central glowing nexus ring
    if (this.nexusRing) {
      this.nexusRing.rotation.y = elapsed * 0.9;
    }

    // Animate neon energy pulses along floor circuit lines
    for (const p of this.flowPulses) {
      p.t = (p.t + p.speed * dt) % 1;
      p.mesh.position.copy(this._samplePolyline(p.points, p.t));
    }

    // Subtle character animation
    for (const ch of this.animatedChars) {
      ch.mesh.position.y = ch.baseY + Math.sin(elapsed * 3.0 + ch.phase) * 0.025;
      ch.mesh.rotation.y = Math.sin(elapsed * 1.1 + ch.phase) * 0.3;
    }

    // Passing boulevard cars
    for (const c of this.passingCars) {
      c.mesh.position.x += c.dir * c.speed * dt;
      if (c.dir > 0 && c.mesh.position.x > 52) c.mesh.position.x = -52;
      if (c.dir < 0 && c.mesh.position.x < -52) c.mesh.position.x = 52;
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

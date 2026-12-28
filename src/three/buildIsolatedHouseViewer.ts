import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createCedarWoodPBR,
  createClapboardSidingPBR,
  createLeafClusterTexture,
  createPhotovoltaicPBR,
  createRealisticGrassPBR,
  createRealisticPaverPBR,
  createShingleRoofPBR,
  createStoneMasonryPBR,
} from './proceduralTextures';

export type IsolatedViewAngle = 'iso' | 'solar' | 'porch' | 'meter' | 'rear';
export type TwinLightMood = 'golden' | 'night';

export interface IsolatedHouseStyle {
  sidingHex: string;
  doorHex: string;
  shutterHex: string;
  roofTone: 'slate' | 'cedar';
  meterSide: 1 | -1;
  meterLocalZ: number;
}

export const HOUSE_STYLES: Record<string, IsolatedHouseStyle> = {
  'house-1': {
    sidingHex: '#eae0cf',
    doorHex: '#3f6956',
    shutterHex: '#2f4550',
    roofTone: 'slate',
    meterSide: 1,
    meterLocalZ: -2.2,
  },
  'house-2': {
    sidingHex: '#d3ded1',
    doorHex: '#8d4c31',
    shutterHex: '#2e473f',
    roofTone: 'cedar',
    meterSide: -1,
    meterLocalZ: -2.2,
  },
  'house-3': {
    sidingHex: '#cfdce5',
    doorHex: '#1b3b64',
    shutterHex: '#23364f',
    roofTone: 'slate',
    meterSide: 1,
    meterLocalZ: 2.2,
  },
  'house-4': {
    sidingHex: '#e9dcc5',
    doorHex: '#a34d38',
    shutterHex: '#423832',
    roofTone: 'cedar',
    meterSide: -1,
    meterLocalZ: 2.2,
  },
};

export interface IsolatedHouseController {
  setViewAngle: (angle: IsolatedViewAngle) => void;
  setLightingMode: (mode: TwinLightMood) => void;
  setSimulatedHour: (hour: number) => void;
  dispose: () => void;
}

/**
 * Exact 1:1 Craftsman Solar Cottage studio turntable — matches every architectural
 * and yard detail of the clicked house in the main Area 1 3D Digital Twin.
 */
export function buildIsolatedHouseViewer(
  container: HTMLElement,
  houseId: string,
  initialHour: number,
  reducedMotion: boolean
): IsolatedHouseController {
  const style = HOUSE_STYLES[houseId] ?? HOUSE_STYLES['house-1'];
  const width = container.clientWidth || 460;
  const height = container.clientHeight || 255;

  const viewAngles: Record<
    IsolatedViewAngle,
    { pos: [number, number, number]; target: [number, number, number] }
  > = {
    iso: { pos: [11.6, 8.2, 13.0], target: [0, 2.5, 0.5] },
    solar: { pos: [6.4, 10.8, 8.8], target: [0, 4.6, 1.0] },
    porch: { pos: [1.6, 3.4, 12.2], target: [0, 2.1, 3.2] },
    meter: {
      pos: [style.meterSide * 10.6, 3.5, style.meterLocalZ + 2.2],
      target: [style.meterSide * 4.4, 1.6, style.meterLocalZ],
    },
    rear: { pos: [-11.2, 7.8, -11.8], target: [0, 2.6, 0] },
  };

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.2, 120);
  camera.position.set(...viewAngles.iso.pos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 8.5;
  controls.maxDistance = 26;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minPolarAngle = 0.18;
  controls.target.set(...viewAngles.iso.target);
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.65;
  controls.update();

  // Studio Lighting (switches cleanly between Golden Hour & Night Twin!)
  const hemi = new THREE.HemisphereLight('#ffe0b8', '#2a3d24', 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#ffd08a', 2.5);
  keyLight.position.set(14, 16, 14);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.camera.left = -11;
  keyLight.shadow.camera.right = 11;
  keyLight.shadow.camera.top = 11;
  keyLight.shadow.camera.bottom = -11;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.03;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#53f2b8', 0.5);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  const porchPointLight = new THREE.PointLight('#ffd275', 0.6, 10, 1.8);
  porchPointLight.position.set(0, 2.5, 4.3);
  scene.add(porchPointLight);

  // Track textures for disposal
  const textures: THREE.Texture[] = [];
  const track = <T extends { map: THREE.Texture; bumpMap?: THREE.Texture }>(p: T): T => {
    textures.push(p.map);
    if (p.bumpMap) textures.push(p.bumpMap);
    return p;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const sidingPBR = track(createClapboardSidingPBR(style.sidingHex));
  const roofPBR = track(
    createShingleRoofPBR(style.roofTone === 'slate' ? [56, 62, 72] : [82, 68, 58])
  );
  const stonePBR = track(createStoneMasonryPBR(2.5, 1.8));
  const cedarPBR = track(createCedarWoodPBR(2, 2));
  const paverPBR = track(createRealisticPaverPBR(3, 3));
  const grassPBR = track(createRealisticGrassPBR());
  grassPBR.map.repeat.set(3, 3);
  grassPBR.bumpMap.repeat.set(3, 3);
  const solarPBR = track(createPhotovoltaicPBR());
  const hedgeLeafTex = trackTex(createLeafClusterTexture(['#4a7d41', '#356130', '#234520'], 666));

  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#f3f1eb', roughness: 0.52 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#e2dcd0', roughness: 0.72 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#bab5ab', roughness: 0.85 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#20262d', roughness: 0.38, metalness: 0.82 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#b8c3ce', roughness: 0.32, metalness: 0.86 });
  const meterGrayMat = new THREE.MeshStandardMaterial({ color: '#8f9aa6', roughness: 0.42, metalness: 0.58 });
  const conduitDarkMat = new THREE.MeshStandardMaterial({ color: '#343c46', roughness: 0.45, metalness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#cfa349', roughness: 0.26, metalness: 0.9 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#3f2e22', roughness: 0.96 });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stonePBR.map,
    bumpMap: stonePBR.bumpMap,
    bumpScale: 0.1,
    roughness: 0.88,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    map: cedarPBR.map,
    bumpMap: cedarPBR.bumpMap,
    bumpScale: 0.05,
    roughness: 0.72,
  });
  const sidingMat = new THREE.MeshStandardMaterial({
    map: sidingPBR.map,
    bumpMap: sidingPBR.bumpMap,
    bumpScale: 0.06,
    roughness: 0.72,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofPBR.map,
    bumpMap: roofPBR.bumpMap,
    bumpScale: 0.09,
    roughness: 0.85,
  });
  const paverMat = new THREE.MeshStandardMaterial({
    map: paverPBR.map,
    bumpMap: paverPBR.bumpMap,
    bumpScale: 0.05,
    roughness: 0.82,
  });
  const solarMat = new THREE.MeshPhysicalMaterial({
    map: solarPBR.map,
    bumpMap: solarPBR.bumpMap,
    bumpScale: 0.015,
    roughness: 0.14,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const roomBackMat = new THREE.MeshStandardMaterial({
    color: '#2c2924',
    emissive: '#ffca78',
    emissiveIntensity: 0.55,
    roughness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1b354d',
    roughness: 0.06,
    metalness: 0.1,
    transmission: 0.48,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
  });
  const coachGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff5d4',
    emissive: '#ffcf64',
    emissiveIntensity: 0.8,
  });
  const shutterMat = new THREE.MeshStandardMaterial({ color: style.shutterHex, roughness: 0.68 });
  const doorMat = new THREE.MeshStandardMaterial({ color: style.doorHex, roughness: 0.52 });

  const createFoliageClump = (radius: number, cardCount: number, flowerColor?: string) => {
    const clump = new THREE.Group();
    const cardMat = new THREE.MeshStandardMaterial({
      map: hedgeLeafTex,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.84,
    });
    const cardGeo = new THREE.PlaneGeometry(radius * 1.45, radius * 1.45);
    for (let i = 0; i < cardCount; i++) {
      const card = new THREE.Mesh(cardGeo, cardMat);
      const a = (i / cardCount) * Math.PI * 2;
      const tilt = ((i % 3) - 1) * 0.42;
      card.position.set(
        Math.cos(a) * radius * 0.26,
        radius * (0.42 + (i % 3) * 0.14),
        Math.sin(a) * radius * 0.26
      );
      card.rotation.set(tilt, a + i * 0.7, (i % 2 === 0 ? 1 : -1) * 0.25);
      card.castShadow = true;
      clump.add(card);
    }
    if (flowerColor) {
      const flwMat = new THREE.MeshStandardMaterial({ color: flowerColor, roughness: 0.72 });
      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), flwMat);
        fl.position.set(
          Math.cos(a) * radius * 0.46,
          radius * (0.68 + (f % 3) * 0.12),
          Math.sin(a) * radius * 0.46
        );
        clump.add(fl);
      }
    }
    return clump;
  };

  const houseRoot = new THREE.Group();

  // Architectural Showcase Plinth (Lush Lawn Pad framed by Stone Edging — matches digital twin yard!)
  const plinthEdge = new THREE.Mesh(
    new THREE.BoxGeometry(13.2, 0.36, 12.6),
    new THREE.MeshStandardMaterial({ color: '#142642', roughness: 0.78 })
  );
  plinthEdge.position.set(0, -0.18, 1.0);
  plinthEdge.receiveShadow = true;
  houseRoot.add(plinthEdge);

  const lawnTop = new THREE.Mesh(
    new THREE.BoxGeometry(12.8, 0.08, 12.2),
    new THREE.MeshStandardMaterial({
      map: grassPBR.map,
      bumpMap: grassPBR.bumpMap,
      bumpScale: 0.06,
      roughness: 0.92,
    })
  );
  lawnTop.position.set(0, 0.02, 1.0);
  lawnTop.receiveShadow = true;
  houseRoot.add(lawnTop);

  // Exact Cottage Proportions from buildNeighborhoodTwin.ts (W=8.8, D=7.0, H=3.6, roofH=2.65)
  const W = 8.8;
  const D = 7.0;
  const H = 3.6;
  const roofH = 2.65;

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(W + 0.34, 0.62, D + 0.34), stoneMat);
  foundation.position.y = 0.31;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  houseRoot.add(foundation);

  const waterTable = new THREE.Mesh(new THREE.BoxGeometry(W + 0.42, 0.09, D + 0.42), limestoneMat);
  waterTable.position.y = 0.64;
  houseRoot.add(waterTable);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), sidingMat);
  walls.position.y = 0.66 + H / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  houseRoot.add(walls);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.24, H + 0.06, 0.24), whiteTrimMat);
      corner.position.set(sx * (W / 2 - 0.02), 0.66 + H / 2, sz * (D / 2 - 0.02));
      houseRoot.add(corner);
    }
  }
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(W + 0.24, 0.22, D + 0.24), whiteTrimMat);
  frieze.position.y = 0.66 + H - 0.04;
  houseRoot.add(frieze);

  // Gable Triangles
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-D / 2, 0);
  gableShape.lineTo(0, roofH - 0.1);
  gableShape.lineTo(D / 2, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: W - 0.06, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  const gableMesh = new THREE.Mesh(gableGeo, sidingMat);
  gableMesh.position.set(-(W - 0.06) / 2, 0.66 + H, 0);
  gableMesh.castShadow = true;
  houseRoot.add(gableMesh);

  // Dimensional Shingle Roof Slopes + Gutters + Ridge Cap
  const overhang = 0.78;
  const halfD = D / 2 + overhang;
  const slopeLen = Math.hypot(halfD, roofH) + 0.2;
  const slopeAngle = Math.atan2(roofH, halfD);

  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + overhang * 2, 0.22, slopeLen), roofMat);
    slab.position.set(0, 0.66 + H + roofH / 2 + 0.06, side * (halfD / 2));
    slab.rotation.x = side * slopeAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    houseRoot.add(slab);

    const gutter = new THREE.Mesh(new THREE.BoxGeometry(W + overhang * 2 + 0.08, 0.14, 0.14), whiteTrimMat);
    gutter.position.set(0, 0.66 + H - 0.34, side * (halfD + 0.02));
    houseRoot.add(gutter);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(W + overhang * 2 + 0.08, 0.22, 0.28), roofMat);
  ridge.position.set(0, 0.66 + H + roofH + 0.12, 0);
  houseRoot.add(ridge);

  // Ashlar Stone Chimney + Cap + Terracotta Flue
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.8, 1.05), stoneMat);
  chimney.position.set(W / 2 - 1.4, 0.66 + H + 1.65, -1.25);
  chimney.castShadow = true;
  houseRoot.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.22), limestoneMat);
  chimneyCap.position.set(W / 2 - 1.4, 0.66 + H + 3.08, -1.25);
  houseRoot.add(chimneyCap);
  const flue = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.32, 12),
    new THREE.MeshStandardMaterial({ color: '#9c523b', roughness: 0.85 })
  );
  flue.position.set(W / 2 - 1.4, 0.66 + H + 3.28, -1.25);
  houseRoot.add(flue);

  // Dual Monocrystalline Solar Arrays + Rails
  const pvW = 3.25;
  const pvH = 1.75;
  for (const sx of [-1.95, 1.95]) {
    const pv = new THREE.Group();
    const zOff = 1.82;
    const yOff = 0.66 + H + roofH - zOff * Math.tan(slopeAngle) + 0.25;
    pv.position.set(sx, yOff, zOff);
    pv.rotation.x = slopeAngle;
    for (const rz of [-0.55, 0.55]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(pvW + 0.2, 0.06, 0.06), steelMat);
      rail.position.set(0, -0.05, rz);
      pv.add(rail);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(pvW + 0.14, 0.07, pvH + 0.14), steelMat);
    frame.castShadow = true;
    pv.add(frame);
    const cells = new THREE.Mesh(new THREE.BoxGeometry(pvW, 0.08, pvH), solarMat);
    cells.position.y = 0.015;
    pv.add(cells);
    houseRoot.add(pv);
  }

  // Craftsman Covered Front Porch + Steps + Columns + Railings + Chairs + Welcome Mat
  const porchW = 5.6;
  const porchD = 2.25;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(porchW, 0.36, porchD), cedarMat);
  deck.position.set(0, 0.42, D / 2 + porchD / 2);
  deck.castShadow = true;
  deck.receiveShadow = true;
  houseRoot.add(deck);

  const porchSkirt = new THREE.Mesh(new THREE.BoxGeometry(porchW - 0.1, 0.26, porchD - 0.1), stoneMat);
  porchSkirt.position.set(0, 0.13, D / 2 + porchD / 2);
  houseRoot.add(porchSkirt);

  for (let st = 0; st < 2; st++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.42), cedarMat);
    tread.position.set(0, 0.32 - st * 0.16, D / 2 + porchD + 0.22 + st * 0.36);
    tread.receiveShadow = true;
    houseRoot.add(tread);
  }

  const pRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.65, 0.18, porchD + 0.55), roofMat);
  pRoof.position.set(0, 3.32, D / 2 + porchD / 2 + 0.1);
  pRoof.rotation.x = 0.16;
  pRoof.castShadow = true;
  houseRoot.add(pRoof);
  const porchBeam = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.15, 0.24, 0.24), whiteTrimMat);
  porchBeam.position.set(0, 3.04, D / 2 + porchD - 0.16);
  houseRoot.add(porchBeam);

  for (const cx of [-porchW / 2 + 0.28, -1.08, 1.08, porchW / 2 - 0.28]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.42), stoneMat);
    pier.position.set(cx, 0.86, D / 2 + porchD - 0.18);
    pier.castShadow = true;
    houseRoot.add(pier);
    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), limestoneMat);
    pierCap.position.set(cx, 1.35, D / 2 + porchD - 0.18);
    houseRoot.add(pierCap);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.64, 4), whiteTrimMat);
    col.rotation.y = Math.PI / 4;
    col.position.set(cx, 2.2, D / 2 + porchD - 0.18);
    col.castShadow = true;
    houseRoot.add(col);
  }

  // Porch Railings & Balusters
  for (const side of [-1, 1]) {
    const rx = side * ((porchW / 2 - 0.28 + 1.08) / 2);
    const span = porchW / 2 - 0.28 - 1.08;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.08, 0.1), whiteTrimMat);
    topRail.position.set(rx, 1.32, D / 2 + porchD - 0.18);
    houseRoot.add(topRail);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.07, 0.09), whiteTrimMat);
    botRail.position.set(rx, 0.72, D / 2 + porchD - 0.18);
    houseRoot.add(botRail);
    for (let b = -2; b <= 2; b++) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.045), whiteTrimMat);
      bal.position.set(rx + b * (span / 6), 1.02, D / 2 + porchD - 0.18);
      houseRoot.add(bal);
    }
  }

  // Porch Welcome Mat & Slatted Cedar Chairs
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.03, 0.56),
    new THREE.MeshStandardMaterial({ color: '#7a5838', roughness: 0.96 })
  );
  welcomeMat.position.set(0, 0.61, D / 2 + 0.72);
  houseRoot.add(welcomeMat);

  for (const side of [-1, 1]) {
    const pChair = new THREE.Group();
    pChair.position.set(side * 1.95, 0.6, D / 2 + 1.15);
    pChair.rotation.y = side * -0.25;
    const pSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.58), cedarMat);
    pSeat.position.y = 0.42;
    pChair.add(pSeat);
    const pBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.07), cedarMat);
    pBack.position.set(0, 0.72, -0.26);
    pBack.rotation.x = -0.14;
    pChair.add(pBack);
    for (const lx of [-0.26, 0.26]) {
      for (const lz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), cedarMat);
        leg.position.set(lx, 0.21, lz);
        pChair.add(leg);
      }
    }
    houseRoot.add(pChair);
  }

  // Front Door + Transom Glass + Brass Knob + Coach Lanterns
  const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.48, 0.16), whiteTrimMat);
  dFrame.position.set(0, 1.84, D / 2 + 0.04);
  houseRoot.add(dFrame);
  const dPanel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.28, 0.18), doorMat);
  dPanel.position.set(0, 1.76, D / 2 + 0.06);
  houseRoot.add(dPanel);
  const dGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.55), glassMat);
  dGlass.position.set(0, 2.38, D / 2 + 0.16);
  houseRoot.add(dGlass);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), brassMat);
  knob.position.set(0.38, 1.68, D / 2 + 0.18);
  houseRoot.add(knob);

  for (const side of [-1, 1]) {
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), coachGlowMat);
    lantern.position.set(side * 0.92, 2.45, D / 2 + 0.15);
    houseRoot.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 4), darkIronMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(side * 0.92, 2.63, D / 2 + 0.15);
    houseRoot.add(cap);
  }

  // Windows with Sills, Interior Backing, Clearcoat Glass & Shutters
  const addWin = (wx: number, wy: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.54, 0.12), whiteTrimMat));
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 0.22), whiteTrimMat);
    sill.position.set(0, -0.78, 0.06);
    wg.add(sill);
    const interior = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.3), roomBackMat);
    interior.position.z = 0.055;
    wg.add(interior);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.3), glassMat);
    g.position.z = 0.078;
    wg.add(g);
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.055, 0.16), whiteTrimMat));
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.32, 0.16), whiteTrimMat));
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.5, 0.07), shutterMat);
      sh.position.set(s * 0.91, 0, 0.03);
      wg.add(sh);
    }
    houseRoot.add(wg);
  };
  addWin(-2.85, 2.38, D / 2 + 0.02, 0);
  addWin(2.85, 2.38, D / 2 + 0.02, 0);
  addWin(-W / 2 - 0.02, 2.38, -1.35, -Math.PI / 2);
  addWin(-W / 2 - 0.02, 2.38, 1.35, -Math.PI / 2);
  addWin(W / 2 + 0.02, 2.38, -1.35, Math.PI / 2);
  addWin(W / 2 + 0.02, 2.38, 1.35, Math.PI / 2);
  addWin(-2.4, 2.38, -D / 2 - 0.02, Math.PI);
  addWin(2.4, 2.38, -D / 2 - 0.02, Math.PI);

  // Blooming Wooden Window Flower Boxes under front windows
  for (const fx of [-2.85, 2.85]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.28), cedarMat);
    box.position.set(fx, 1.48, D / 2 + 0.22);
    box.castShadow = true;
    houseRoot.add(box);
    const blooms = createFoliageClump(0.34, 4, fx < 0 ? '#e06c64' : '#ebb434');
    blooms.position.set(fx, 1.54, D / 2 + 0.24);
    houseRoot.add(blooms);
  }

  // Downspouts & Cedar Rain Barrel
  for (const side of [-1, 1]) {
    const ds = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, H + 0.3, 8), whiteTrimMat);
    ds.position.set(side * (W / 2 + 0.08), 0.66 + H / 2 - 0.15, D / 2 + 0.08);
    houseRoot.add(ds);
  }
  const rainBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.29, 0.88, 14), cedarMat);
  rainBarrel.position.set(-W / 2 - 0.34, 0.44, D / 2 + 0.08);
  rainBarrel.castShadow = true;
  houseRoot.add(rainBarrel);

  // Exact Smart Meter Box + Glowing Dial + Riser + Ground Junction Box + Rooftop Solar Conduit + HVAC Condenser
  const mX = style.meterSide * (W / 2);
  const mZ = style.meterLocalZ;
  const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.42), meterGrayMat);
  meterBox.position.set(mX + style.meterSide * 0.11, 1.44, mZ);
  meterBox.castShadow = true;
  houseRoot.add(meterBox);

  const dialBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), darkIronMat);
  dialBezel.rotation.z = Math.PI / 2;
  dialBezel.position.set(mX + style.meterSide * 0.24, 1.48, mZ);
  houseRoot.add(dialBezel);
  const dialGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.09, 16),
    new THREE.MeshStandardMaterial({
      color: '#a8e8e6',
      emissive: '#53f2b8',
      emissiveIntensity: 0.75,
      roughness: 0.15,
    })
  );
  dialGlass.rotation.z = Math.PI / 2;
  dialGlass.position.set(mX + style.meterSide * 0.25, 1.48, mZ);
  houseRoot.add(dialGlass);

  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.24, 10), conduitDarkMat);
  riser.position.set(mX + style.meterSide * 0.12, 0.62, mZ);
  houseRoot.add(riser);

  const jBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.42), meterGrayMat);
  jBox.position.set(mX + style.meterSide * 0.26, 0.13, mZ);
  houseRoot.add(jBox);

  const roofConduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(style.meterSide * 3.45, 0.66 + H + 1.05, 1.82),
    new THREE.Vector3(mX + style.meterSide * 0.14, 0.66 + H + 0.1, 1.82),
    new THREE.Vector3(mX + style.meterSide * 0.12, 0.66 + H - 0.18, mZ),
    new THREE.Vector3(mX + style.meterSide * 0.12, 1.72, mZ),
  ]);
  houseRoot.add(
    new THREE.Mesh(new THREE.TubeGeometry(roofConduitCurve, 24, 0.032, 8, false), conduitDarkMat)
  );

  // Outdoor HVAC Condenser beside the meter
  const hvacPad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.95), curbMat);
  hvacPad.position.set(mX + style.meterSide * 0.65, 0.05, mZ - style.meterSide * 1.35);
  houseRoot.add(hvacPad);
  const hvacUnit = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.82, 0.78), meterGrayMat);
  hvacUnit.position.set(mX + style.meterSide * 0.65, 0.51, mZ - style.meterSide * 1.35);
  hvacUnit.castShadow = true;
  houseRoot.add(hvacUnit);
  const hvacGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), darkIronMat);
  hvacGrille.position.set(mX + style.meterSide * 0.65, 0.93, mZ - style.meterSide * 1.35);
  houseRoot.add(hvacGrille);

  // Front Stone Walkway + Mulched Foundation Flower Beds + Leafy Shrubs
  const walk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.4), paverMat);
  walk.position.set(0, 0.07, D / 2 + porchD + 0.7);
  walk.receiveShadow = true;
  houseRoot.add(walk);

  for (const side of [-1, 1]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.4), mulchMat);
    bed.position.set(side * 2.75, 0.09, D / 2 + 0.8);
    houseRoot.add(bed);
    const border = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.18, 1.54), stoneMat);
    border.position.set(side * 2.75, 0.06, D / 2 + 0.8);
    houseRoot.add(border);
    const shrub = createFoliageClump(0.68, 6, side < 0 ? '#f5e8cc' : '#e06c64');
    shrub.position.set(side * 2.75, 0.14, D / 2 + 0.8);
    houseRoot.add(shrub);
  }

  scene.add(houseRoot);

  // Continuous 24-hour Morning -> Midday -> Golden Hour -> Night lighting on the isolated house
  const applySimulatedHour = (hourFloat: number) => {
    const h = ((hourFloat % 24) + 24) % 24;
    const dayProgress = (h - 6.0) / 13.5;
    const isDay = dayProgress > -0.06 && dayProgress < 1.06;
    const clampedDay = Math.max(0, Math.min(1, dayProgress));
    const elevDeg = isDay ? Math.sin(clampedDay * Math.PI) * 56 - 2 : -10;
    const azimDeg = 148 - clampedDay * 265;

    const nightFactor = elevDeg >= 10 ? 0 : elevDeg <= -4 ? 1 : (10 - elevDeg) / 14;
    const goldenFactor =
      elevDeg > -2 && elevDeg < 22 ? Math.sin(((elevDeg + 2) / 24) * Math.PI) : 0;

    if (nightFactor < 0.85) {
      const phi = THREE.MathUtils.degToRad(90 - Math.max(8, elevDeg));
      const theta = THREE.MathUtils.degToRad(azimDeg);
      keyLight.position.setFromSphericalCoords(22, phi, theta);
    } else {
      keyLight.position.set(10, 18, -12);
    }

    const dayKey = new THREE.Color('#fff7e6').lerp(new THREE.Color('#ffd08a'), goldenFactor);
    keyLight.color.copy(dayKey).lerp(new THREE.Color('#78b4e6'), nightFactor);
    keyLight.intensity = THREE.MathUtils.lerp(2.7, 0.95, nightFactor);

    const dayHemi = new THREE.Color('#cfe8ff').lerp(new THREE.Color('#ffe0b8'), goldenFactor);
    hemi.color.copy(dayHemi).lerp(new THREE.Color('#2d90a7'), nightFactor);
    hemi.groundColor.set('#2d4726').lerp(new THREE.Color('#08193d'), nightFactor);
    hemi.intensity = THREE.MathUtils.lerp(0.92, 0.75, nightFactor);

    rimLight.color.set('#53f2b8');
    rimLight.intensity = THREE.MathUtils.lerp(0.38, 0.75, nightFactor);

    const lampLevel = Math.min(1, goldenFactor * 0.45 + nightFactor * 1.0);
    roomBackMat.emissiveIntensity = 0.08 + lampLevel * 1.82;
    coachGlowMat.emissiveIntensity = 0.12 + lampLevel * 2.28;
    porchPointLight.intensity = 0.1 + lampLevel * 3.7;
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.98, 1.14, nightFactor);
  };

  const applyLightingMode = (mode: TwinLightMood) => {
    applySimulatedHour(mode === 'golden' ? 17.5 : 21.5);
  };
  applySimulatedHour(initialHour);

  interface OrbitTransition {
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    startSph: THREE.Spherical;
    endSph: THREE.Spherical;
    deltaTheta: number;
    arcBoost: number;
    startTime: number;
    duration: number;
  }

  let orbitAnim: OrbitTransition | null = null;
  const tempSph = new THREE.Spherical();
  const tempOffset = new THREE.Vector3();

  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const stopOrbitAnim = () => {
    if (!orbitAnim) return;
    orbitAnim = null;
    controls.enableDamping = true;
    controls.update();
  };

  const onStart = () => {
    stopOrbitAnim();
    controls.autoRotate = false;
  };
  controls.addEventListener('start', onStart);

  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth || 460;
    const h = container.clientHeight || 255;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let animId = 0;
  const animate = (now: number) => {
    animId = requestAnimationFrame(animate);
    if (document.hidden) return;

    if (orbitAnim) {
      const elapsed = now - orbitAnim.startTime;
      const rawT = Math.min(1, elapsed / orbitAnim.duration);
      const t = easeInOutCubic(rawT);

      // Smoothly interpolate lookAt target
      controls.target.lerpVectors(orbitAnim.startTarget, orbitAnim.endTarget, t);

      // Smoothly sweep camera along a spherical orbital arc around the house
      const radialArc = Math.sin(rawT * Math.PI) * orbitAnim.arcBoost;
      tempSph.radius = THREE.MathUtils.lerp(orbitAnim.startSph.radius, orbitAnim.endSph.radius, t) + radialArc;
      tempSph.phi = THREE.MathUtils.lerp(orbitAnim.startSph.phi, orbitAnim.endSph.phi, t);
      tempSph.theta = orbitAnim.startSph.theta + orbitAnim.deltaTheta * t;
      tempSph.makeSafe();

      tempOffset.setFromSpherical(tempSph);
      camera.position.copy(controls.target).add(tempOffset);
      camera.lookAt(controls.target);

      if (rawT >= 1) {
        stopOrbitAnim();
      }
    } else {
      controls.update();
    }

    renderer.render(scene, camera);
  };
  animId = requestAnimationFrame(animate);

  return {
    setViewAngle: (angle) => {
      const cfg = viewAngles[angle];
      const endPos = new THREE.Vector3(...cfg.pos);
      const endTarget = new THREE.Vector3(...cfg.target);

      if (reducedMotion) {
        stopOrbitAnim();
        camera.position.copy(endPos);
        controls.target.copy(endTarget);
        controls.update();
        return;
      }

      controls.autoRotate = false;
      controls.enableDamping = false;

      const startTarget = controls.target.clone();
      const startSph = new THREE.Spherical().setFromVector3(
        camera.position.clone().sub(startTarget)
      );
      const endSph = new THREE.Spherical().setFromVector3(endPos.clone().sub(endTarget));

      // Shortest signed horizontal orbital sweep so 3D Model <-> Rear View glides around the cottage
      let deltaTheta = endSph.theta - startSph.theta;
      while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
      while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;

      const absAngle = Math.abs(deltaTheta);
      const duration = Math.min(1150, Math.max(580, 520 + absAngle * 200));
      const arcBoost = absAngle > 1.4 ? Math.min(1.6, (absAngle - 1.4) * 0.9) : 0;

      orbitAnim = {
        startTarget,
        endTarget,
        startSph,
        endSph,
        deltaTheta,
        arcBoost,
        startTime: performance.now(),
        duration,
      };
    },
    setLightingMode: applyLightingMode,
    setSimulatedHour: applySimulatedHour,
    dispose: () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onStart);
      controls.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

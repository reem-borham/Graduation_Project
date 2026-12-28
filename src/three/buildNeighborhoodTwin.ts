import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  createBatteryScreenTexture,
  createBoxwoodHedgePBR,
  createCedarWoodPBR,
  createClapboardSidingPBR,
  createCloudWispTexture,
  createContactShadowTexture,
  createGrassTuftTexture,
  createHazardPlacardTexture,
  createLeafClusterTexture,
  createPhotovoltaicPBR,
  createRealisticAsphaltPBR,
  createRealisticBarkPBR,
  createRealisticGrassPBR,
  createRealisticPaverPBR,
  createRichLeafSprayTexture,
  createShingleRoofPBR,
  createStoneMasonryPBR,
} from './proceduralTextures';

export type TimeOfDay = 'morning' | 'golden' | 'night';

export type CameraPresetId =
  | 'overview'
  | 'courtyard'
  | 'homes'
  | 'utility'
  | 'parking'
  | 'gazebo';

export interface TwinAssetInfo {
  id: string;
  name: string;
  category:
    | 'Residential Solar'
    | 'Energy Storage'
    | 'Microgrid Hub'
    | 'EV Mobility'
    | 'Community Space';
  status: 'Optimal' | 'Charging' | 'Generating' | 'Standby' | 'Active';
  summary: string;
  metrics: { label: string; value: string }[];
  focusPosition: [number, number, number];
  cameraOffset: [number, number, number];
}

export interface NeighborhoodTwinController {
  setTimeOfDay: (mode: TimeOfDay) => void;
  setSimulatedHour: (hour: number) => void;
  setShowFlows: (visible: boolean) => void;
  setAutoOrbit: (enabled: boolean) => void;
  focusPreset: (preset: CameraPresetId) => void;
  focusAsset: (assetId: string) => void;
  clearSelection: () => void;
  registerPinElement: (assetId: string, el: HTMLElement | null) => void;
  getAssets: () => TwinAssetInfo[];
  dispose: () => void;
}

interface BuildOptions {
  container: HTMLElement;
  initialTimeOfDay: TimeOfDay;
  initialShowFlows: boolean;
  initialAutoOrbit: boolean;
  reducedMotion: boolean;
  onSelectAsset?: (asset: TwinAssetInfo | null) => void;
  onHoverAsset?: (asset: TwinAssetInfo | null, screenPos: { x: number; y: number } | null) => void;
  onUserInteract?: () => void;
}

interface CameraTarget {
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [-33, 24, 29], target: [2, 1.5, -18] },
  courtyard: { pos: [-10.5, 7.2, 3.8], target: [0, 1.5, -10.5] },
  homes: { pos: [-29, 12.5, 11.5], target: [-6, 3.2, -16] },
  utility: { pos: [37, 11, -12.5], target: [23.8, 1.6, -27.5] },
  parking: { pos: [-28, 10.5, -11.5], target: [-15, 1.1, -26.5] },
  gazebo: { pos: [16.5, 6.8, -12.8], target: [7.5, 1.7, -22.8] },
};

const NEIGHBORHOOD_ASSETS: TwinAssetInfo[] = [
  {
    id: 'house-1',
    name: 'Maple Cottage',
    category: 'Residential Solar',
    status: 'Generating',
    summary:
      'South-facing dual monocrystalline rooftop array supplying Craftsman cottage load and exporting surplus clean energy to the neighborhood bus.',
    metrics: [
      { label: 'Solar Array', value: '4.8 kW' },
      { label: 'Home Demand', value: '2.1 kW' },
      { label: 'Net Export', value: '+2.7 kW' },
      { label: 'Self-Sufficiency', value: '94%' },
    ],
    focusPosition: [-15.6, 2.6, -7.6],
    cameraOffset: [-10.5, 8.2, 12.5],
  },
  {
    id: 'house-2',
    name: 'Cedar Haven',
    category: 'Residential Solar',
    status: 'Generating',
    summary:
      'High-efficiency rooftop photovoltaic system with smart HVAC pre-cooling and automated load balancing.',
    metrics: [
      { label: 'Solar Array', value: '5.4 kW' },
      { label: 'Home Demand', value: '2.6 kW' },
      { label: 'Net Export', value: '+2.8 kW' },
      { label: 'Roof Yield Today', value: '28.4 kWh' },
    ],
    focusPosition: [16.3, 2.6, -7.6],
    cameraOffset: [10.5, 8.2, 12.5],
  },
  {
    id: 'house-3',
    name: 'Harbor House',
    category: 'Residential Solar',
    status: 'Generating',
    summary:
      'Upper Avenue residence paired with smart heat-pump thermal storage and bi-directional net metering.',
    metrics: [
      { label: 'Solar Array', value: '4.6 kW' },
      { label: 'Home Demand', value: '1.9 kW' },
      { label: 'Net Export', value: '+2.7 kW' },
      { label: 'Thermal Reserve', value: '82%' },
    ],
    focusPosition: [-0.5, 2.6, -49.2],
    cameraOffset: [-10, 8.5, 13.5],
  },
  {
    id: 'house-4',
    name: 'Sunstone Villa',
    category: 'Residential Solar',
    status: 'Generating',
    summary:
      'Corner solar residence with maximum south roof aperture feeding directly into the eastern microgrid feeder.',
    metrics: [
      { label: 'Solar Array', value: '5.8 kW' },
      { label: 'Home Demand', value: '3.0 kW' },
      { label: 'Net Export', value: '+2.8 kW' },
      { label: 'Inverter Eff.', value: '98.2%' },
    ],
    focusPosition: [20.0, 2.6, -49.2],
    cameraOffset: [11.5, 8.5, 13.5],
  },
  {
    id: 'battery-yard',
    name: 'Community Battery Bank',
    category: 'Energy Storage',
    status: 'Charging',
    summary:
      'Dual liquid-cooled LFP battery enclosures storing midday neighborhood solar surplus for silent evening peak shaving.',
    metrics: [
      { label: 'State of Charge', value: '84%' },
      { label: 'Charge Rate', value: '+7.4 kW' },
      { label: 'Usable Capacity', value: '240 kWh' },
      { label: 'Cell Temp', value: '26.4 °C' },
    ],
    focusPosition: [23.8, 1.5, -29.2],
    cameraOffset: [12.5, 7.8, 11.5],
  },
  {
    id: 'switchgear-hub',
    name: 'Microgrid Switchgear & Gen',
    category: 'Microgrid Hub',
    status: 'Optimal',
    summary:
      'Automated islanding switchgear, combiner bus, and acoustic backup generator ensuring 99.98% neighborhood resilience.',
    metrics: [
      { label: 'Bus Voltage', value: '400 V AC' },
      { label: 'Frequency', value: '50.00 Hz' },
      { label: 'Island Ready', value: 'Armed' },
      { label: 'Backup Gen', value: 'Standby' },
    ],
    focusPosition: [23.8, 1.4, -25.4],
    cameraOffset: [12.5, 7.5, 11.5],
  },
  {
    id: 'ev-plaza',
    name: 'Smart EV Charging Plaza',
    category: 'EV Mobility',
    status: 'Charging',
    summary:
      'Three dual-port smart Level-2 chargers dynamically modulated by real-time rooftop solar surplus.',
    metrics: [
      { label: 'Active Sessions', value: '2 / 6 ports' },
      { label: 'EV Load', value: '6.2 kW' },
      { label: 'Solar Share', value: '100% Clean' },
      { label: 'V2G Ready', value: 'Enabled' },
    ],
    focusPosition: [-15.0, 1.0, -26.8],
    cameraOffset: [-12.5, 8.2, 12.5],
  },
  {
    id: 'courtyard-fountain',
    name: 'Central Courtyard & Fountain',
    category: 'Community Space',
    status: 'Active',
    summary:
      'Pedestrian-first travertine limestone plaza with tiered water feature, cedar benches, flowering stone planters, and warm LED bollards.',
    metrics: [
      { label: 'Pump Draw', value: '0.35 kW' },
      { label: 'Ambient Temp', value: '22.8 °C' },
      { label: 'Bollard Lighting', value: 'Auto Dusk' },
      { label: 'Microclimate', value: '-1.6 °C Cool' },
    ],
    focusPosition: [0, 1.3, -10.5],
    cameraOffset: [-8.5, 6.2, 10.5],
  },
  {
    id: 'garden-gazebo',
    name: 'Sunlit Garden Gazebo',
    category: 'Community Space',
    status: 'Active',
    summary:
      'Shaded hexagonal Craftsman pavilion surrounded by lavender, marigold, and coral planters with warm twilight lighting.',
    metrics: [
      { label: 'Lighting Load', value: '0.08 kW' },
      { label: 'Canopy Shade', value: 'High' },
      { label: 'Occupancy', value: 'Open' },
      { label: 'Air Quality', value: 'AQI 14' },
    ],
    focusPosition: [7.5, 1.6, -22.8],
    cameraOffset: [8.8, 6.0, 9.8],
  },
];

export function buildNeighborhoodTwin(options: BuildOptions): NeighborhoodTwinController {
  const {
    container,
    initialTimeOfDay,
    initialShowFlows,
    initialAutoOrbit,
    reducedMotion,
    onSelectAsset,
    onHoverAsset,
    onUserInteract,
  } = options;

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.3, 420);
  camera.position.set(...CAMERA_PRESETS.overview.pos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  // Enable shadows BEFORE setting castShadow / receiveShadow on lights & meshes
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.maxPolarAngle = Math.PI / 2 - 0.045;
  controls.minPolarAngle = 0.14;
  controls.minDistance = 7;
  controls.maxDistance = 92;
  controls.target.set(...CAMERA_PRESETS.overview.target);
  controls.autoRotate = initialAutoOrbit && !reducedMotion;
  controls.autoRotateSpeed = 0.38;
  controls.update();

  // --- Physical Atmospheric Sky + PMREM IBL Environment Reflections ---
  const sky = new Sky();
  sky.scale.setScalar(360);
  scene.add(sky);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let envRenderTarget: THREE.WebGLRenderTarget | null = null;
  const sunVec = new THREE.Vector3();

  // Night starfield (visible only in Night Twin mode)
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(450 * 3);
  for (let i = 0; i < 450; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 240;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#e8f7ff',
    size: 1.35,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // --- Lighting Rig (Selective shadow casting: key directional sun light only) ---
  const hemiLight = new THREE.HemisphereLight('#d9eeff', '#4b5e43', 0.65);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffe4ba', 2.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 8;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.camera.left = -48;
  sunLight.shadow.camera.right = 48;
  sunLight.shadow.camera.top = 48;
  sunLight.shadow.camera.bottom = -48;
  sunLight.shadow.bias = -0.0003;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);

  const bounceLight = new THREE.DirectionalLight('#9ec7e8', 0.35);
  bounceLight.position.set(35, 16, -32);
  scene.add(bounceLight);

  // Track dynamic materials & point lights for Time-of-Day transitions
  const windowRoomMaterials: THREE.MeshStandardMaterial[] = [];
  const lampGlowMaterials: THREE.MeshStandardMaterial[] = [];
  const nightPointLights: THREE.PointLight[] = [];
  const carHeadlightMaterials: THREE.MeshStandardMaterial[] = [];

  // Track textures for clean disposal
  const disposableTextures: THREE.Texture[] = [];
  const trackPBR = <T extends { map: THREE.Texture; bumpMap?: THREE.Texture }>(p: T): T => {
    disposableTextures.push(p.map);
    if (p.bumpMap) disposableTextures.push(p.bumpMap);
    return p;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  // --- High-Resolution Procedural PBR Textures ---
  const grassPBR = trackPBR(createRealisticGrassPBR());
  const boxwoodPBR = trackPBR(createBoxwoodHedgePBR());
  const grassTuftTex = trackTex(createGrassTuftTexture());
  const roadAsphaltPBR = trackPBR(createRealisticAsphaltPBR(22, 1.5));
  const lotAsphaltPBR = trackPBR(createRealisticAsphaltPBR(4, 3));
  const paverPBR = trackPBR(createRealisticPaverPBR(5, 5));
  const walkPaverPBR = trackPBR(createRealisticPaverPBR(1.2, 12));
  const stonePBR = trackPBR(createStoneMasonryPBR(2.5, 1.8));
  const cedarPBR = trackPBR(createCedarWoodPBR(2, 2));
  const solarPBR = trackPBR(createPhotovoltaicPBR());
  const slateRoofPBR = trackPBR(createShingleRoofPBR([56, 62, 72]));
  const cedarRoofPBR = trackPBR(createShingleRoofPBR([82, 68, 58]));
  const barkPBR = trackPBR(createRealisticBarkPBR());
  const contactShadowTex = trackTex(createContactShadowTexture());
  const cloudWispTex = trackTex(createCloudWispTexture());
  const hazardTex = trackTex(createHazardPlacardTexture());
  const battScreenTex1 = trackTex(createBatteryScreenTexture('BESS-01', 86));
  const battScreenTex2 = trackTex(createBatteryScreenTexture('BESS-02', 82));

  const leafTextures = {
    oak: trackTex(createRichLeafSprayTexture(['#6b964c', '#4c7838', '#335927', '#203d19'], 111, false)),
    cherry: trackTex(createRichLeafSprayTexture(['#fce0ea', '#f3bbd0', '#df93ae', '#be708d'], 222, false)),
    maple: trackTex(createRichLeafSprayTexture(['#f0a846', '#d87e2b', '#b5591e', '#863b14'], 333, false)),
    olive: trackTex(createRichLeafSprayTexture(['#9bb084', '#7a9165', '#5b714b', '#415435'], 444, false)),
    pine: trackTex(createRichLeafSprayTexture(['#3f6e49', '#2d5738', '#1f4128', '#142c1a'], 555, true)),
    hedge: trackTex(createLeafClusterTexture(['#4a7d41', '#356130', '#234520'], 666)),
  };

  // Contact shadow helper (grounds objects realistically onto terrain/asphalt)
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const addContactShadow = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    w: number,
    d: number,
    y = 0.03
  ) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), contactShadowMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y, z);
    parent.add(plane);
  };

  // Clickable asset registry
  const selectableMeshes: THREE.Object3D[] = [];
  const registerAssetGroup = (assetId: string, group: THREE.Object3D) => {
    group.userData.assetId = assetId;
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.assetId = assetId;
        selectableMeshes.push(child);
      }
    });
  };

  // --- Seamless Sculpted Valley Terrain (Flat Neighborhood + Soft Rolling Countryside Edges) ---
  // Keep neighborhood plateau & road corridors completely flat (y=0), then gently roll into low hills
  const terrainGeo = new THREE.PlaneGeometry(520, 520, 128, 128);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colArr = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  const smoothstep = (e0: number, e1: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i) - 18;
    posAttr.setZ(i, z);

    // Distance outside the central rectangular neighborhood plateau
    const dx = Math.max(0, Math.abs(x) - 46);
    const dz = Math.max(0, Math.abs(z + 18) - 52);
    const edgeDist = Math.hypot(dx, dz);

    // Keep both east-west road corridors completely level so streets extend cleanly into mist
    const nearFrontRoad = 1 - smoothstep(7.5, 19.0, Math.abs(z - 7.5));
    const nearUpperRoad = 1 - smoothstep(7.5, 19.0, Math.abs(z + 36.5));
    const roadMask = 1 - Math.max(nearFrontRoad, nearUpperRoad);

    const riseMask = smoothstep(4, 95, edgeDist) * roadMask;
    const h =
      riseMask *
      (4.2 +
        Math.sin(x * 0.024 + 0.6) * Math.cos(z * 0.021 - 0.4) * 3.8 +
        Math.sin(x * 0.052 - z * 0.044) * 1.6 +
        Math.cos(x * 0.015 + z * 0.018) * 2.4);

    posAttr.setY(i, Math.max(0, h));

    // Rich natural meadow contrast: vibrant emerald in town -> deep olive-sage on distant hills
    const hillBlend = Math.min(1, h / 10);
    tmpColor.setRGB(
      0.86 - hillBlend * 0.14,
      0.94 - hillBlend * 0.12,
      0.82 - hillBlend * 0.1
    );
    colArr[i * 3] = tmpColor.r;
    colArr[i * 3 + 1] = tmpColor.g;
    colArr[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  terrainGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: grassPBR.map,
    bumpMap: grassPBR.bumpMap,
    bumpScale: 0.08,
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  });
  const ground = new THREE.Mesh(terrainGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // --- 3D Tactile Lawn Grass Tufts (InstancedMesh for lush realistic meadow depth at 60 FPS) ---
  const tuftMat = new THREE.MeshStandardMaterial({
    map: grassTuftTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0,
  });
  // Crossed 2-plane grass tuft geometry so blades read from every camera angle
  const tuftGeo = new THREE.PlaneGeometry(0.55, 0.32);
  tuftGeo.translate(0, 0.14, 0);
  const tuftPositions: [number, number, number, number][] = [];
  let gSeed = 20261;
  const gRnd = () => {
    gSeed = (gSeed * 16807) % 2147483647;
    return (gSeed - 1) / 2147483646;
  };
  const isClearGrass = (x: number, z: number) => {
    // Exclude roads + sidewalks
    if (Math.abs(z - 7.5) < 6.4 || Math.abs(z + 36.5) < 6.4) return false;
    // Exclude central promenade & courtyard plaza
    if (Math.abs(x) < 2.2 && z > -33 && z < 3) return false;
    if (Math.hypot(x, z + 10.5) < 6.4) return false;
    // Exclude gazebo patio
    if (Math.hypot(x - 7.5, z + 22.8) < 4.2) return false;
    // Exclude parking lot
    if (x > -25.6 && x < -4.5 && z > -34.2 && z < -19.2) return false;
    // Exclude utility pad
    if (x > 18.6 && x < 29.8 && z > -33.2 && z < -22.0) return false;
    // Exclude the 4 cottage footprints
    if (x > -20.8 && x < -10.4 && z > -12.0 && z < -1.0) return false;
    if (x > 11.1 && x < 21.5 && z > -12.0 && z < -1.0) return false;
    if (x > -5.7 && x < 4.7 && z > -53.6 && z < -42.5) return false;
    if (x > 14.8 && x < 25.2 && z > -53.6 && z < -42.5) return false;
    return true;
  };
  for (let i = 0; i < 1800 && tuftPositions.length < 760; i++) {
    const x = -38 + gRnd() * 78;
    const z = -60 + gRnd() * 78;
    if (!isClearGrass(x, z)) continue;
    tuftPositions.push([x, z, gRnd() * Math.PI, 0.72 + gRnd() * 0.65]);
  }
  const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftPositions.length * 2);
  const dummy = new THREE.Object3D();
  let tIdx = 0;
  for (const [tx, tz, rot, sc] of tuftPositions) {
    for (const cross of [0, Math.PI / 2]) {
      dummy.position.set(tx, 0.0, tz);
      dummy.rotation.set(0, rot + cross, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(tIdx++, dummy.matrix);
    }
  }
  tuftInst.instanceMatrix.needsUpdate = true;
  scene.add(tuftInst);

  // --- Shared Realistic Architectural Materials ---
  const roadAsphaltMat = new THREE.MeshStandardMaterial({
    map: roadAsphaltPBR.map,
    bumpMap: roadAsphaltPBR.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.04,
  });
  const lotAsphaltMat = new THREE.MeshStandardMaterial({
    map: lotAsphaltPBR.map,
    bumpMap: lotAsphaltPBR.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.04,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: '#cbc6bc',
    bumpMap: paverPBR.bumpMap,
    bumpScale: 0.015,
    roughness: 0.88,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: '#bab5ab',
    roughness: 0.85,
  });
  const paverMat = new THREE.MeshStandardMaterial({
    map: paverPBR.map,
    bumpMap: paverPBR.bumpMap,
    bumpScale: 0.05,
    roughness: 0.82,
  });
  const walkPaverMat = new THREE.MeshStandardMaterial({
    map: walkPaverPBR.map,
    bumpMap: walkPaverPBR.bumpMap,
    bumpScale: 0.045,
    roughness: 0.82,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stonePBR.map,
    bumpMap: stonePBR.bumpMap,
    bumpScale: 0.1,
    roughness: 0.88,
  });
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: '#e2dcd0',
    bumpMap: stonePBR.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    map: cedarPBR.map,
    bumpMap: cedarPBR.bumpMap,
    bumpScale: 0.05,
    roughness: 0.72,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: '#f3f1eb',
    roughness: 0.52,
    metalness: 0.02,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: '#20262d',
    roughness: 0.38,
    metalness: 0.82,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: '#b8c3ce',
    roughness: 0.32,
    metalness: 0.86,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#cfa349',
    roughness: 0.26,
    metalness: 0.9,
  });
  const mulchMat = new THREE.MeshStandardMaterial({
    color: '#3f2e22',
    bumpMap: grassPBR.bumpMap,
    bumpScale: 0.09,
    roughness: 0.96,
  });
  const yellowPaintMat = new THREE.MeshStandardMaterial({
    color: '#e5b942',
    roughness: 0.72,
  });
  const whitePaintMat = new THREE.MeshStandardMaterial({
    color: '#eceee9',
    roughness: 0.74,
  });

  // Physical reflective clearcoat solar panel material!
  const solarMat = new THREE.MeshPhysicalMaterial({
    map: solarPBR.map,
    bumpMap: solarPBR.bumpMap,
    bumpScale: 0.015,
    roughness: 0.14,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.95,
  });

  // Physical sky-reflecting clearcoat window glass
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#1b354d',
    roughness: 0.06,
    metalness: 0.1,
    transmission: 0.52,
    transparent: true,
    opacity: 0.78,
    ior: 1.5,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  // --- Parallel Tree-Lined Streets extending seamlessly into distance (Front z = 7.5, Upper z = -36.5) ---
  const seamMat = new THREE.MeshStandardMaterial({ color: '#8f8a80', roughness: 0.95 });
  const buildStreet = (zCenter: number) => {
    const roadLen = 360;
    const road = new THREE.Mesh(new THREE.BoxGeometry(roadLen, 0.08, 6.6), roadAsphaltMat);
    road.position.set(2.5, 0.02, zCenter);
    road.receiveShadow = true;
    scene.add(road);

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(roadLen, 0.17, 0.34), curbMat);
      curb.position.set(2.5, 0.085, zCenter + side * 3.42);
      curb.receiveShadow = true;
      scene.add(curb);

      const walk = new THREE.Mesh(new THREE.BoxGeometry(roadLen, 0.1, 2.25), sidewalkMat);
      walk.position.set(2.5, 0.055, zCenter + side * 4.7);
      walk.receiveShadow = true;
      scene.add(walk);

      // Realistic sidewalk concrete expansion seams (like Concrete_Seam in area1.blend)
      for (let sx = -76; sx <= 80; sx += 3.2) {
        const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 2.22), seamMat);
        seam.rotation.x = -Math.PI / 2;
        seam.position.set(sx, 0.108, zCenter + side * 4.7);
        scene.add(seam);
      }
    }

    // Center dashed lane markings extending cleanly down the avenue
    for (let x = -148; x <= 152; x += 5.8) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.15), yellowPaintMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.066, zCenter);
      scene.add(dash);
    }

    // Crisp crosswalk at central promenade (x = 0)
    for (let dz = -2.2; dz <= 2.2; dz += 0.74) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.36), whitePaintMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(0, 0.068, zCenter + dz);
      scene.add(bar);
    }
  };

  buildStreet(7.5);
  buildStreet(-36.5);

  // --- Central Courtyard Promenade, Classical Sculpted Fountain & Planters ---
  const promenade = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.09, 35.6), walkPaverMat);
  promenade.position.set(0, 0.045, -14.8);
  promenade.receiveShadow = true;
  scene.add(promenade);

  const gazeboPath = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.09, 2.2), paverMat);
  gazeboPath.position.set(3.8, 0.045, -22.8);
  gazeboPath.receiveShadow = true;
  scene.add(gazeboPath);

  const courtyardGroup = new THREE.Group();
  courtyardGroup.position.set(0, 0, -10.5);

  const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(5.65, 5.82, 0.12, 48), paverMat);
  plazaDisc.position.y = 0.06;
  plazaDisc.receiveShadow = true;
  courtyardGroup.add(plazaDisc);

  const plazaCoping = new THREE.Mesh(new THREE.TorusGeometry(5.72, 0.13, 12, 56), limestoneMat);
  plazaCoping.rotation.x = Math.PI / 2;
  plazaCoping.position.y = 0.11;
  courtyardGroup.add(plazaCoping);

  // Classical Turned Limestone Fountain using LatheGeometry!
  const basinProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(2.35, 0.0),
    new THREE.Vector2(2.32, 0.18),
    new THREE.Vector2(2.18, 0.28),
    new THREE.Vector2(2.22, 0.62),
    new THREE.Vector2(2.34, 0.72),
    new THREE.Vector2(2.02, 0.72),
    new THREE.Vector2(1.94, 0.24),
    new THREE.Vector2(0.0, 0.24),
  ];
  const basinMesh = new THREE.Mesh(new THREE.LatheGeometry(basinProfile, 40), limestoneMat);
  basinMesh.position.y = 0.12;
  basinMesh.castShadow = true;
  basinMesh.receiveShadow = true;
  courtyardGroup.add(basinMesh);

  const tierProfile = [
    new THREE.Vector2(0.0, 0.2),
    new THREE.Vector2(0.54, 0.2),
    new THREE.Vector2(0.42, 0.55),
    new THREE.Vector2(0.32, 1.08),
    new THREE.Vector2(0.48, 1.32),
    new THREE.Vector2(1.12, 1.54),
    new THREE.Vector2(1.16, 1.66),
    new THREE.Vector2(1.02, 1.68),
    new THREE.Vector2(0.32, 1.52),
    new THREE.Vector2(0.24, 1.98),
    new THREE.Vector2(0.58, 2.2),
    new THREE.Vector2(0.6, 2.28),
    new THREE.Vector2(0.18, 2.22),
    new THREE.Vector2(0.12, 2.52),
    new THREE.Vector2(0.0, 2.58),
  ];
  const tierMesh = new THREE.Mesh(new THREE.LatheGeometry(tierProfile, 32), limestoneMat);
  tierMesh.position.y = 0.12;
  tierMesh.castShadow = true;
  tierMesh.receiveShadow = true;
  courtyardGroup.add(tierMesh);

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 0.22, 14), brassMat);
  nozzle.position.y = 2.75;
  courtyardGroup.add(nozzle);

  // Reflective physical water pool
  const waterPoolMat = new THREE.MeshPhysicalMaterial({
    color: '#226f7d',
    roughness: 0.06,
    metalness: 0.08,
    transmission: 0.48,
    transparent: true,
    opacity: 0.86,
    ior: 1.33,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: '#103e52',
    emissiveIntensity: 0.12,
  });
  const waterPool = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 1.94, 0.08, 36), waterPoolMat);
  waterPool.position.y = 0.68;
  courtyardGroup.add(waterPool);

  // Sparkling animated water spray droplets (fine misty pearls)
  const dropletMat = new THREE.MeshPhysicalMaterial({
    color: '#eefcff',
    roughness: 0.05,
    transmission: 0.6,
    transparent: true,
    opacity: 0.78,
    emissive: '#8fe6e8',
    emissiveIntensity: 0.18,
  });
  const droplets: { mesh: THREE.Mesh; angle: number; phase: number; radius: number; peak: number }[] = [];
  for (let i = 0; i < 36; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 7), dropletMat);
    courtyardGroup.add(drop);
    const tierIdx = i % 2;
    droplets.push({
      mesh: drop,
      angle: ((i % 12) / 12) * Math.PI * 2 + tierIdx * 0.25,
      phase: (i / 36) * Math.PI * 2,
      radius: tierIdx === 0 ? 1.42 : 0.85,
      peak: tierIdx === 0 ? 0.85 : 0.55,
    });
  }

  const rippleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.4, 32),
    new THREE.MeshBasicMaterial({
      color: '#e8fdff',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    })
  );
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.y = 0.73;
  courtyardGroup.add(rippleRing);

  const fountainLight = new THREE.PointLight('#6ce8df', 0, 11, 1.8);
  fountainLight.position.set(0, 1.45, 0);
  courtyardGroup.add(fountainLight);
  nightPointLights.push(fountainLight);

  // Detailed slatted Cedar & Cast-Iron Courtyard Benches
  const createBench = (x: number, z: number, rotY: number) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0.1, z);
    bench.rotation.y = rotY;
    addContactShadow(bench, 0, 0, 2.2, 1.0, 0.02);

    // Slatted seat (3 planks)
    for (let s = -1; s <= 1; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.055, 0.14), cedarMat);
      slat.position.set(0, 0.45, s * 0.17);
      slat.castShadow = true;
      bench.add(slat);
    }
    // Slatted backrest (2 planks)
    for (const h of [0.68, 0.86]) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.13, 0.05), cedarMat);
      back.position.set(0, h, -0.25);
      back.rotation.x = -0.16;
      back.castShadow = true;
      bench.add(back);
    }
    // Cast-iron legs + armrests
    for (const lx of [-0.78, 0.78]) {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), darkIronMat);
      legF.position.set(lx, 0.23, 0.2);
      bench.add(legF);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.06), darkIronMat);
      legB.position.set(lx, 0.44, -0.22);
      bench.add(legB);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.48), darkIronMat);
      arm.position.set(lx, 0.62, 0.0);
      bench.add(arm);
    }
    return bench;
  };

  courtyardGroup.add(createBench(3.75, 0, -Math.PI / 2));
  courtyardGroup.add(createBench(-3.75, 0, Math.PI / 2));

  // Helper: Organic Leafy Shrub / Flower Clump built from alpha leaf cards (NO plastic spheres!)
  const createFoliageClump = (
    leafTex: THREE.Texture,
    radius: number,
    cardCount: number,
    flowerColor?: string
  ) => {
    const clump = new THREE.Group();
    const cardMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.84,
      metalness: 0,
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
      for (let f = 0; f < 7; f++) {
        const a = (f / 7) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), flwMat);
        fl.position.set(
          Math.cos(a) * radius * 0.48,
          radius * (0.68 + (f % 3) * 0.12),
          Math.sin(a) * radius * 0.48
        );
        clump.add(fl);
      }
    }
    return clump;
  };

  // 4 Carved Limestone Flower Planters around the courtyard
  const flowerColors = ['#e06c64', '#ebb434', '#9274d9', '#f5e8cc'];
  for (const [px, pz, ci] of [
    [-2.75, -2.75, 0],
    [2.75, -2.75, 1],
    [-2.75, 2.75, 2],
    [2.75, 2.75, 3],
  ] as [number, number, number][]) {
    const planter = new THREE.Group();
    planter.position.set(px, 0.11, pz);
    const urnProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.46, 0.12),
      new THREE.Vector2(0.56, 0.48),
      new THREE.Vector2(0.62, 0.56),
      new THREE.Vector2(0.5, 0.56),
      new THREE.Vector2(0.46, 0.44),
      new THREE.Vector2(0.0, 0.44),
    ];
    const urn = new THREE.Mesh(new THREE.LatheGeometry(urnProfile, 20), limestoneMat);
    urn.castShadow = true;
    planter.add(urn);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 16), mulchMat);
    soil.position.y = 0.46;
    planter.add(soil);
    const shrub = createFoliageClump(leafTextures.hedge, 0.55, 6, flowerColors[ci]);
    shrub.position.y = 0.36;
    planter.add(shrub);
    courtyardGroup.add(planter);
  }

  scene.add(courtyardGroup);
  registerAssetGroup('courtyard-fountain', courtyardGroup);

  // Architectural Bollard Path Lights along the promenade
  for (const [bx, bz] of [
    [-1.85, -3.5],
    [1.85, -5.8],
    [-1.85, -15.5],
    [1.85, -18.8],
    [-1.85, -24.5],
    [1.85, -28.5],
  ]) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0, bz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.76, 12), darkIronMat);
    post.position.y = 0.38;
    post.castShadow = true;
    bGroup.add(post);
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fff6d8',
      emissive: '#ffcf66',
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    lampGlowMaterials.push(glowMat);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12), glowMat);
    lens.position.y = 0.74;
    bGroup.add(lens);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.09, 12), darkIronMat);
    cap.position.y = 0.86;
    bGroup.add(cap);
    scene.add(bGroup);
  }

  // --- Detailed Craftsman Hexagonal Garden Gazebo (x = 7.5, z = -22.8) ---
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(7.5, 0, -22.8);

  const gazeboBase = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.5, 0.24, 6), stoneMat);
  gazeboBase.position.y = 0.12;
  gazeboBase.receiveShadow = true;
  gazeboGroup.add(gazeboBase);

  const gazeboFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.22, 0.06, 6), cedarMat);
  gazeboFloor.position.y = 0.26;
  gazeboFloor.receiveShadow = true;
  gazeboGroup.add(gazeboFloor);

  const gazeboRoofMat = new THREE.MeshStandardMaterial({
    map: cedarRoofPBR.map,
    bumpMap: cedarRoofPBR.bumpMap,
    bumpScale: 0.08,
    roughness: 0.84,
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * 2.68;
    const pz = Math.sin(a) * 2.68;
    // Stone column pier + tapered white Craftsman post
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.36), stoneMat);
    pier.position.set(px, 0.62, pz);
    pier.castShadow = true;
    gazeboGroup.add(pier);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 1.95, 12), whiteTrimMat);
    col.position.set(px, 1.92, pz);
    col.castShadow = true;
    gazeboGroup.add(col);

    // Railings on 5 of the 6 sides (leaving western entrance open)
    if (i !== 2) {
      const nextA = ((i + 1) / 6) * Math.PI * 2;
      const nx = Math.cos(nextA) * 2.68;
      const nz = Math.sin(nextA) * 2.68;
      const midX = (px + nx) / 2;
      const midZ = (pz + nz) / 2;
      const span = Math.hypot(nx - px, nz - pz);
      const railY = Math.atan2(nx - px, nz - pz);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, span - 0.3), whiteTrimMat);
      rail.position.set(midX, 1.05, midZ);
      rail.rotation.y = railY;
      gazeboGroup.add(rail);
    }
  }

  const gazeboFascia = new THREE.Mesh(new THREE.CylinderGeometry(3.02, 3.02, 0.24, 6), whiteTrimMat);
  gazeboFascia.position.y = 2.94;
  gazeboGroup.add(gazeboFascia);

  const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(3.55, 1.55, 6), gazeboRoofMat);
  gazeboRoof.position.y = 3.82;
  gazeboRoof.castShadow = true;
  gazeboGroup.add(gazeboRoof);

  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.35, 6), whiteTrimMat);
  cupola.position.y = 4.55;
  gazeboGroup.add(cupola);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.42, 6), brassMat);
  finial.position.y = 4.92;
  gazeboGroup.add(finial);

  // Bistro table & 4 cushioned chairs
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 20), cedarMat);
  tableTop.position.y = 0.96;
  gazeboGroup.add(tableTop);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 0.68, 12), darkIronMat);
  tableLeg.position.y = 0.62;
  gazeboGroup.add(tableLeg);

  const cushionMat = new THREE.MeshStandardMaterial({ color: '#3b7f87', roughness: 0.88 });
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const chair = new THREE.Group();
    chair.position.set(Math.cos(a) * 1.4, 0.28, Math.sin(a) * 1.4);
    chair.rotation.y = -a - Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.54), cedarMat);
    seat.position.y = 0.42;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.07), cedarMat);
    back.position.set(0, 0.66, -0.24);
    chair.add(back);
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), cushionMat);
    cush.position.y = 0.49;
    chair.add(cush);
    for (const lx of [-0.22, 0.22]) {
      for (const lz of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), darkIronMat);
        leg.position.set(lx, 0.21, lz);
        chair.add(leg);
      }
    }
    gazeboGroup.add(chair);
  }

  // Hanging lantern
  const gazeboLampMat = new THREE.MeshStandardMaterial({
    color: '#fff6d8',
    emissive: '#ffcf66',
    emissiveIntensity: 0.55,
  });
  lampGlowMaterials.push(gazeboLampMat);
  const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 8), gazeboLampMat);
  lanternBody.position.y = 2.55;
  gazeboGroup.add(lanternBody);
  const gazeboLight = new THREE.PointLight('#ffcf75', 0, 12, 1.8);
  gazeboLight.position.set(0, 2.35, 0);
  gazeboGroup.add(gazeboLight);
  nightPointLights.push(gazeboLight);

  scene.add(gazeboGroup);
  registerAssetGroup('garden-gazebo', gazeboGroup);
  scene.add(createBench(11.8, -19.6, -0.45));

  // --- 4 Photorealistic Craftsman Solar Cottages ---
  interface CottageSpec {
    id: string;
    x: number;
    z: number;
    sidingHex: string;
    doorHex: string;
    shutterHex: string;
    roofPBR: typeof slateRoofPBR;
    /** Which wall (+1 east, -1 west) holds the meter box & feeder connection (matches area1.glb) */
    meterSide: 1 | -1;
    meterLocalZ: number;
  }

  const COTTAGES: CottageSpec[] = [
    {
      id: 'house-1',
      x: -15.6,
      z: -7.6,
      sidingHex: '#eae0cf',
      doorHex: '#3f6956',
      shutterHex: '#2f4550',
      roofPBR: slateRoofPBR,
      meterSide: 1,
      meterLocalZ: -2.2,
    },
    {
      id: 'house-2',
      x: 16.3,
      z: -7.6,
      sidingHex: '#d3ded1',
      doorHex: '#8d4c31',
      shutterHex: '#2e473f',
      roofPBR: cedarRoofPBR,
      meterSide: -1,
      meterLocalZ: -2.2,
    },
    {
      id: 'house-3',
      x: -0.5,
      z: -49.2,
      sidingHex: '#cfdce5',
      doorHex: '#1b3b64',
      shutterHex: '#23364f',
      roofPBR: slateRoofPBR,
      meterSide: 1,
      meterLocalZ: 2.2,
    },
    {
      id: 'house-4',
      x: 20.0,
      z: -49.2,
      sidingHex: '#e9dcc5',
      doorHex: '#a34d38',
      shutterHex: '#423832',
      roofPBR: cedarRoofPBR,
      meterSide: -1,
      meterLocalZ: 2.2,
    },
  ];

  const buildCraftsmanCottage = (spec: CottageSpec) => {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);

    const W = 8.8;
    const D = 7.0;
    const H = 3.6;
    const roofH = 2.65;

    // Grounded contact shadow under house footprint
    addContactShadow(group, 0, 0.5, W + 2.6, D + 4.0, 0.025);

    // Ashlar stone foundation with concrete water-table ledge
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(W + 0.34, 0.62, D + 0.34), stoneMat);
    foundation.position.y = 0.31;
    foundation.castShadow = true;
    foundation.receiveShadow = true;
    group.add(foundation);

    const waterTable = new THREE.Mesh(new THREE.BoxGeometry(W + 0.42, 0.09, D + 0.42), limestoneMat);
    waterTable.position.y = 0.64;
    group.add(waterTable);

    // Clapboard horizontal wood siding walls
    const sidingPBR = trackPBR(createClapboardSidingPBR(spec.sidingHex));
    const sidingMat = new THREE.MeshStandardMaterial({
      map: sidingPBR.map,
      bumpMap: sidingPBR.bumpMap,
      bumpScale: 0.06,
      roughness: 0.72,
    });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), sidingMat);
    walls.position.y = 0.66 + H / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    group.add(walls);

    // Corner white pilasters & horizontal frieze board under eaves
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.24, H + 0.06, 0.24), whiteTrimMat);
        corner.position.set(sx * (W / 2 - 0.02), 0.66 + H / 2, sz * (D / 2 - 0.02));
        group.add(corner);
      }
    }
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(W + 0.24, 0.22, D + 0.24), whiteTrimMat);
    frieze.position.y = 0.66 + H - 0.04;
    group.add(frieze);

    // Gable end triangles
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-D / 2, 0);
    gableShape.lineTo(0, roofH - 0.1);
    gableShape.lineTo(D / 2, 0);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: W - 0.06, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);
    const gableWall = new THREE.Mesh(gableGeo, sidingMat);
    gableWall.position.set(-(W - 0.06) / 2, 0.66 + H, 0);
    gableWall.castShadow = true;
    group.add(gableWall);

    // Dimensional Shingled Pitched Roof with wide Craftsman eaves & white fascia/gutters
    const overhang = 0.78;
    const halfD = D / 2 + overhang;
    const slopeLen = Math.hypot(halfD, roofH) + 0.2;
    const slopeAngle = Math.atan2(roofH, halfD);
    const roofMat = new THREE.MeshStandardMaterial({
      map: spec.roofPBR.map,
      bumpMap: spec.roofPBR.bumpMap,
      bumpScale: 0.09,
      roughness: 0.85,
    });

    for (const side of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W + overhang * 2, 0.22, slopeLen), roofMat);
      slab.position.set(0, 0.66 + H + roofH / 2 + 0.06, side * (halfD / 2));
      slab.rotation.x = side * slopeAngle;
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);

      // White gutter along eave edge
      const gutter = new THREE.Mesh(new THREE.BoxGeometry(W + overhang * 2 + 0.08, 0.14, 0.14), whiteTrimMat);
      gutter.position.set(0, 0.66 + H - 0.34, side * (halfD + 0.02));
      group.add(gutter);
    }

    // Ridge cap
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(W + overhang * 2 + 0.08, 0.22, 0.28), roofMat);
    ridge.position.set(0, 0.66 + H + roofH + 0.12, 0);
    group.add(ridge);

    // Stacked Ashlar Stone Chimney with cap & terracotta flue pipe
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.8, 1.05), stoneMat);
    chimney.position.set(W / 2 - 1.4, 0.66 + H + 1.65, -1.25);
    chimney.castShadow = true;
    group.add(chimney);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.22), limestoneMat);
    chimneyCap.position.set(W / 2 - 1.4, 0.66 + H + 3.08, -1.25);
    group.add(chimneyCap);
    const flue = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: '#9c523b', roughness: 0.85 })
    );
    flue.position.set(W / 2 - 1.4, 0.66 + H + 3.28, -1.25);
    group.add(flue);

    // Craftsman Covered Front Porch (stone piers, tapered columns, wooden railings, steps)
    const porchW = 5.6;
    const porchD = 2.25;
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(porchW, 0.36, porchD), cedarMat);
    porchDeck.position.set(0, 0.42, D / 2 + porchD / 2);
    porchDeck.castShadow = true;
    porchDeck.receiveShadow = true;
    group.add(porchDeck);

    const porchSkirt = new THREE.Mesh(new THREE.BoxGeometry(porchW - 0.1, 0.26, porchD - 0.1), stoneMat);
    porchSkirt.position.set(0, 0.13, D / 2 + porchD / 2);
    group.add(porchSkirt);

    // Porch Steps (2 treads)
    for (let st = 0; st < 2; st++) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.42), cedarMat);
      tread.position.set(0, 0.32 - st * 0.16, D / 2 + porchD + 0.22 + st * 0.36);
      tread.receiveShadow = true;
      group.add(tread);
    }

    // Porch Roof + White Fascia
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.65, 0.18, porchD + 0.55), roofMat);
    porchRoof.position.set(0, 3.32, D / 2 + porchD / 2 + 0.1);
    porchRoof.rotation.x = 0.16;
    porchRoof.castShadow = true;
    group.add(porchRoof);
    const porchBeam = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.15, 0.24, 0.24), whiteTrimMat);
    porchBeam.position.set(0, 3.04, D / 2 + porchD - 0.16);
    group.add(porchBeam);

    // 4 Craftsman Tapered Columns on Stone Piers
    const colXs = [-porchW / 2 + 0.28, -1.08, 1.08, porchW / 2 - 0.28];
    for (const cx of colXs) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.42), stoneMat);
      pier.position.set(cx, 0.86, D / 2 + porchD - 0.18);
      pier.castShadow = true;
      group.add(pier);
      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), limestoneMat);
      pierCap.position.set(cx, 1.35, D / 2 + porchD - 0.18);
      group.add(pierCap);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.64, 4), whiteTrimMat);
      post.rotation.y = Math.PI / 4;
      post.position.set(cx, 2.2, D / 2 + porchD - 0.18);
      post.castShadow = true;
      group.add(post);
    }

    // Porch side railings between outer and inner columns
    for (const side of [-1, 1]) {
      const rx = side * ((porchW / 2 - 0.28 + 1.08) / 2);
      const span = porchW / 2 - 0.28 - 1.08;
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.08, 0.1), whiteTrimMat);
      topRail.position.set(rx, 1.32, D / 2 + porchD - 0.18);
      group.add(topRail);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.07, 0.09), whiteTrimMat);
      botRail.position.set(rx, 0.72, D / 2 + porchD - 0.18);
      group.add(botRail);
      for (let b = -2; b <= 2; b++) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.045), whiteTrimMat);
        bal.position.set(rx + b * (span / 6), 1.02, D / 2 + porchD - 0.18);
        group.add(bal);
      }
    }

    // Paneled Craftsman Front Door + Transom Window + Brass Handle + Coach Lanterns
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.48, 0.16), whiteTrimMat);
    doorFrame.position.set(0, 1.84, D / 2 + 0.04);
    group.add(doorFrame);
    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.28, 0.18),
      new THREE.MeshStandardMaterial({ color: spec.doorHex, roughness: 0.52 })
    );
    doorPanel.position.set(0, 1.76, D / 2 + 0.06);
    group.add(doorPanel);
    const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.55), windowGlassMat);
    doorGlass.position.set(0, 2.38, D / 2 + 0.16);
    group.add(doorGlass);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), brassMat);
    doorKnob.position.set(0.38, 1.68, D / 2 + 0.18);
    group.add(doorKnob);

    // Pair of warm coach lanterns flanking front door
    for (const side of [-1, 1]) {
      const coachGlow = new THREE.MeshStandardMaterial({
        color: '#fff5d4',
        emissive: '#ffcf64',
        emissiveIntensity: 0.45,
      });
      lampGlowMaterials.push(coachGlow);
      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), coachGlow);
      glassBox.position.set(side * 0.92, 2.45, D / 2 + 0.15);
      group.add(glassBox);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 4), darkIronMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(side * 0.92, 2.63, D / 2 + 0.15);
      group.add(cap);
    }

    // Recessed Physical Clearcoat Windows with Interior Room Backing & Shutters
    const roomBackMat = new THREE.MeshStandardMaterial({
      color: '#2c2924',
      emissive: '#ffca78',
      emissiveIntensity: 0.08,
      roughness: 0.9,
    });
    windowRoomMaterials.push(roomBackMat);
    const shutterMat = new THREE.MeshStandardMaterial({ color: spec.shutterHex, roughness: 0.68 });

    const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      // Outer trim casing & projecting windowsill
      const casing = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.54, 0.12), whiteTrimMat);
      wg.add(casing);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 0.22), whiteTrimMat);
      sill.position.set(0, -0.78, 0.06);
      wg.add(sill);
      // Interior warm room backing behind reflective glass
      const interior = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.3), roomBackMat);
      interior.position.z = 0.055;
      wg.add(interior);
      // Reflective physical sky glass
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.3), windowGlassMat);
      glass.position.z = 0.078;
      wg.add(glass);
      // Crisp window muntins
      wg.add(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.055, 0.16), whiteTrimMat));
      wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.32, 0.16), whiteTrimMat));
      // Louvered Shutters
      for (const s of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.5, 0.07), shutterMat);
        sh.position.set(s * 0.91, 0, 0.03);
        wg.add(sh);
      }
      group.add(wg);
    };

    addWindow(-2.85, 2.38, D / 2 + 0.02, 0);
    addWindow(2.85, 2.38, D / 2 + 0.02, 0);
    addWindow(-W / 2 - 0.02, 2.38, -1.35, -Math.PI / 2);
    addWindow(-W / 2 - 0.02, 2.38, 1.35, -Math.PI / 2);
    addWindow(W / 2 + 0.02, 2.38, -1.35, Math.PI / 2);
    addWindow(W / 2 + 0.02, 2.38, 1.35, Math.PI / 2);
    addWindow(-2.4, 2.38, -D / 2 - 0.02, Math.PI);
    addWindow(2.4, 2.38, -D / 2 - 0.02, Math.PI);

    // Dual Monocrystalline Photovoltaic Solar Arrays on South Slope
    const pvW = 3.25;
    const pvH = 1.75;
    for (const sx of [-1.95, 1.95]) {
      const panel = new THREE.Group();
      const zOff = 1.82;
      const yOff = 0.66 + H + roofH - zOff * Math.tan(slopeAngle) + 0.25;
      panel.position.set(sx, yOff, zOff);
      panel.rotation.x = slopeAngle;

      // Aluminum mounting rail standoffs
      for (const rz of [-0.55, 0.55]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(pvW + 0.2, 0.06, 0.06), brushedSteelMat);
        rail.position.set(0, -0.05, rz);
        panel.add(rail);
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(pvW + 0.14, 0.07, pvH + 0.14), brushedSteelMat);
      frame.castShadow = true;
      panel.add(frame);

      const cells = new THREE.Mesh(new THREE.BoxGeometry(pvW, 0.08, pvH), solarMat);
      cells.position.y = 0.015;
      panel.add(cells);

      group.add(panel);
    }

    // Smart Utility Meter Box, Glass Meter Dial, Vertical Riser & Ground Junction Box (matches area1.glb!)
    const mX = spec.meterSide * (W / 2);
    const mZ = spec.meterLocalZ;
    const meterGrayMat = new THREE.MeshStandardMaterial({
      color: '#8f9aa6',
      roughness: 0.42,
      metalness: 0.58,
    });
    const conduitDarkMat = new THREE.MeshStandardMaterial({
      color: '#343c46',
      roughness: 0.45,
      metalness: 0.72,
    });

    // Wall-mounted Smart Meter Enclosure
    const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.42), meterGrayMat);
    meterBox.position.set(mX + spec.meterSide * 0.11, 1.44, mZ);
    meterBox.castShadow = true;
    group.add(meterBox);

    // Clear protruding Glass Meter Dial + digital ring
    const dialBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), darkIronMat);
    dialBezel.rotation.z = Math.PI / 2;
    dialBezel.position.set(mX + spec.meterSide * 0.24, 1.48, mZ);
    group.add(dialBezel);
    const dialGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.09, 16),
      new THREE.MeshStandardMaterial({
        color: '#a8e8e6',
        emissive: '#3fbfc0',
        emissiveIntensity: 0.45,
        roughness: 0.15,
      })
    );
    dialGlass.rotation.z = Math.PI / 2;
    dialGlass.position.set(mX + spec.meterSide * 0.25, 1.48, mZ);
    group.add(dialGlass);

    // Galvanized Vertical Meter Riser descending into Ground Junction Box
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.24, 10), conduitDarkMat);
    riser.position.set(mX + spec.meterSide * 0.12, 0.62, mZ);
    group.add(riser);

    const jBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.42), meterGrayMat);
    jBox.position.set(mX + spec.meterSide * 0.26, 0.13, mZ);
    jBox.castShadow = true;
    group.add(jBox);

    // Rooftop Solar DC Conduit running cleanly from roof solar array down the wall into the Smart Meter!
    const roofConduitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(spec.meterSide * 3.45, 0.66 + H + 1.05, 1.82),
      new THREE.Vector3(mX + spec.meterSide * 0.14, 0.66 + H + 0.1, 1.82),
      new THREE.Vector3(mX + spec.meterSide * 0.12, 0.66 + H - 0.18, mZ),
      new THREE.Vector3(mX + spec.meterSide * 0.12, 1.72, mZ),
    ]);
    const roofConduitMesh = new THREE.Mesh(
      new THREE.TubeGeometry(roofConduitCurve, 24, 0.032, 8, false),
      conduitDarkMat
    );
    group.add(roofConduitMesh);

    // Outdoor Quiet Heat-Pump / HVAC Condenser Unit on concrete pad beside the meter
    const hvacPad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.95), curbMat);
    hvacPad.position.set(mX + spec.meterSide * 0.65, 0.05, mZ - spec.meterSide * 1.35);
    group.add(hvacPad);
    const hvacUnit = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.82, 0.78), meterGrayMat);
    hvacUnit.position.set(mX + spec.meterSide * 0.65, 0.51, mZ - spec.meterSide * 1.35);
    hvacUnit.castShadow = true;
    group.add(hvacUnit);
    const hvacGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), darkIronMat);
    hvacGrille.position.set(mX + spec.meterSide * 0.65, 0.93, mZ - spec.meterSide * 1.35);
    group.add(hvacGrille);

    // White Roof Downspouts at Front Corners + Cedar Rain Barrel
    for (const side of [-1, 1]) {
      const ds = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, H + 0.3, 8), whiteTrimMat);
      ds.position.set(side * (W / 2 + 0.08), 0.66 + H / 2 - 0.15, D / 2 + 0.08);
      group.add(ds);
    }
    const rainBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.29, 0.88, 14), cedarMat);
    rainBarrel.position.set(-W / 2 - 0.34, 0.44, D / 2 + 0.08);
    rainBarrel.castShadow = true;
    group.add(rainBarrel);
    for (const ry of [0.22, 0.66]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.018, 6, 16), darkIronMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(-W / 2 - 0.34, ry, D / 2 + 0.08);
      group.add(hoop);
    }

    // Wooden Window Flower Boxes bursting with blossoms under both front windows!
    for (const fx of [-2.85, 2.85]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.28), cedarMat);
      box.position.set(fx, 1.48, D / 2 + 0.22);
      box.castShadow = true;
      group.add(box);
      const blooms = createFoliageClump(
        leafTextures.hedge,
        0.34,
        4,
        fx < 0 ? '#e06c64' : '#ebb434'
      );
      blooms.position.set(fx, 1.54, D / 2 + 0.24);
      group.add(blooms);
    }

    // Cozy Front Porch Details: Welcome Mat, Slatted Porch Chairs & Potted Fern
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.03, 0.56),
      new THREE.MeshStandardMaterial({ color: '#7a5838', roughness: 0.96 })
    );
    mat.position.set(0, 0.61, D / 2 + 0.72);
    group.add(mat);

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
      group.add(pChair);
    }

    // Front Stone Walkway + Concrete Expansion Seams + Curbside Mailbox + Flanking Entry Shrubs
    const walkLen = spec.z > -20 ? 5.2 : 3.9;
    const walkStartZ = D / 2 + porchD + 0.55;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, walkLen), paverMat);
    walk.position.set(0, 0.04, walkStartZ + walkLen / 2);
    walk.receiveShadow = true;
    group.add(walk);

    // Flanking blooming shrubs at the walkway entrance (matches Cottage_Shrub_1..4_L/R in area1.glb!)
    for (const side of [-1, 1]) {
      const entryShrub = createFoliageClump(
        leafTextures.hedge,
        0.64,
        6,
        side < 0 ? '#9274d9' : '#f5e8cc'
      );
      entryShrub.position.set(side * 1.45, 0.06, walkStartZ + walkLen - 0.6);
      group.add(entryShrub);
    }

    // Wooden Curbside Mailbox beside walkway entrance
    const mbGroup = new THREE.Group();
    mbGroup.position.set(1.38, 0, walkStartZ + walkLen - 0.15);
    const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.1), cedarMat);
    mbPost.position.y = 0.575;
    mbPost.castShadow = true;
    mbGroup.add(mbPost);
    const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.48), darkIronMat);
    mbBox.position.set(0, 1.22, 0.06);
    mbGroup.add(mbBox);
    const mbFlag = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.16, 0.06),
      new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.5 })
    );
    mbFlag.position.set(0.14, 1.28, 0.12);
    mbGroup.add(mbFlag);
    group.add(mbGroup);

    // Side yard stepping-stone path leading to the smart meter & backyard
    for (let st = 0; st < 5; st++) {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 8), limestoneMat);
      stone.position.set(
        spec.meterSide * (W / 2 + 1.05),
        0.03,
        D / 2 + 0.5 - st * 1.25
      );
      stone.receiveShadow = true;
      group.add(stone);
    }

    // Mulched Foundation Flower Beds + Leafy Hydrangea Shrubs
    for (const side of [-1, 1]) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.4), mulchMat);
      bed.position.set(side * 2.75, 0.07, D / 2 + 0.8);
      bed.receiveShadow = true;
      group.add(bed);
      const border = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.18, 1.54), stoneMat);
      border.position.set(side * 2.75, 0.04, D / 2 + 0.8);
      group.add(border);

      const shrub = createFoliageClump(
        leafTextures.hedge,
        0.72,
        7,
        side < 0 ? '#f5e8cc' : '#e06c64'
      );
      shrub.position.set(side * 2.75, 0.12, D / 2 + 0.8);
      group.add(shrub);
    }

    scene.add(group);
    registerAssetGroup(spec.id, group);
  };

  COTTAGES.forEach(buildCraftsmanCottage);

  // --- Sculpted Realistic Modern Electric Sedan/Crossover Builder ---
  const createRealisticEV = (paintHex: string) => {
    const car = new THREE.Group();
    addContactShadow(car, 0, 0, 2.55, 4.95, 0.04);

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: paintHex,
      roughness: 0.14,
      metalness: 0.65,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
    });
    const trimBlackMat = new THREE.MeshStandardMaterial({
      color: '#181c22',
      roughness: 0.62,
      metalness: 0.2,
    });
    const carGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#0b1826',
      roughness: 0.04,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.88 });
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#d4dce4',
      roughness: 0.22,
      metalness: 0.92,
    });
    const rotorMat = new THREE.MeshStandardMaterial({
      color: '#5a636e',
      roughness: 0.35,
      metalness: 0.85,
    });

    // 1. Wide sculpted lower body beltline (beveled)
    const lowerProfile = new THREE.Shape();
    lowerProfile.moveTo(-2.14, 0.32);
    lowerProfile.lineTo(-2.12, 0.72);
    lowerProfile.quadraticCurveTo(-2.0, 0.98, -1.52, 1.02);
    lowerProfile.lineTo(1.26, 0.98);
    lowerProfile.quadraticCurveTo(1.94, 0.92, 2.18, 0.64);
    lowerProfile.lineTo(2.16, 0.32);
    lowerProfile.closePath();

    const lowerGeo = new THREE.ExtrudeGeometry(lowerProfile, {
      depth: 1.7,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.08,
      bevelSegments: 4,
    });
    lowerGeo.translate(0, 0, -0.85);
    lowerGeo.rotateY(-Math.PI / 2);
    const lowerMesh = new THREE.Mesh(lowerGeo, paintMat);
    lowerMesh.castShadow = true;
    lowerMesh.receiveShadow = true;
    car.add(lowerMesh);

    // 2. Narrower Tapered Cabin Greenhouse (tumblehome makes it look like a real car, not a brick!)
    const cabinProfile = new THREE.Shape();
    cabinProfile.moveTo(-1.42, 0.96);
    cabinProfile.quadraticCurveTo(-1.05, 1.44, -0.58, 1.48);
    cabinProfile.lineTo(0.46, 1.47);
    cabinProfile.quadraticCurveTo(0.88, 1.38, 1.24, 0.95);
    cabinProfile.closePath();

    const cabinGeo = new THREE.ExtrudeGeometry(cabinProfile, {
      depth: 1.34,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    cabinGeo.translate(0, 0, -0.67);
    cabinGeo.rotateY(-Math.PI / 2);
    const cabinGlass = new THREE.Mesh(cabinGeo, carGlassMat);
    cabinGlass.castShadow = true;
    car.add(cabinGlass);

    // Painted roof cap over panoramic glass
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 1.15), paintMat);
    roofCap.position.set(0, 1.5, -0.1);
    car.add(roofCap);

    // Matte black lower rocker skirts, front splitter & rear diffuser
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 4.26), trimBlackMat);
    rocker.position.set(0, 0.27, 0.02);
    car.add(rocker);

    const frontIntake = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.18, 0.08), trimBlackMat);
    frontIntake.position.set(0, 0.44, 2.24);
    car.add(frontIntake);

    // Side Wing Mirrors on stalks
    for (const side of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), trimBlackMat);
      stalk.position.set(side * 0.86, 1.04, 0.72);
      car.add(stalk);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.13), paintMat);
      mirror.position.set(side * 0.98, 1.07, 0.7);
      car.add(mirror);
      // Flush chrome door handles
      for (const hz of [-0.3, 0.42]) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.18), rimMat);
        handle.position.set(side * 0.94, 0.86, hz);
        car.add(handle);
      }
    }

    // Crisp Front & Rear License Plates
    const plateMat = new THREE.MeshStandardMaterial({ color: '#f2f5f7', roughness: 0.4 });
    const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.02), plateMat);
    fPlate.position.set(0, 0.5, 2.27);
    car.add(fPlate);
    const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.02), plateMat);
    rPlate.position.set(0, 0.54, -2.23);
    car.add(rPlate);

    // Dual Projector LED Headlights + Signature DRL Bar + Wraparound 3D Red Taillights
    const drlMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e8f9ff',
      emissiveIntensity: 0.85,
    });
    carHeadlightMaterials.push(drlMat);
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.08), drlMat);
      hl.position.set(side * 0.62, 0.68, 2.21);
      hl.rotation.y = side * -0.15;
      car.add(hl);
    }
    const drlStrip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.035, 0.06), drlMat);
    drlStrip.position.set(0, 0.73, 2.22);
    car.add(drlStrip);

    const tailMat = new THREE.MeshStandardMaterial({
      color: '#ff362e',
      emissive: '#ff241c',
      emissiveIntensity: 0.9,
    });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 0.08), tailMat);
    tail.position.set(0, 0.84, -2.19);
    car.add(tail);

    // 4 Realistic Sculpted Tires + 5-Spoke Concave Alloy Rims + Brake Rotors
    for (const wx of [-0.9, 0.9]) {
      for (const wz of [-1.32, 1.36]) {
        const wheelGroup = new THREE.Group();
        wheelGroup.position.set(wx, 0.35, wz);

        // Dark wheel-well recess backing
        const well = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.28, 16), trimBlackMat);
        well.rotation.z = Math.PI / 2;
        well.position.x = wx > 0 ? -0.06 : 0.06;
        wheelGroup.add(well);

        // Tire tread & rounded sidewall torus
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 22), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wheelGroup.add(tire);

        // Alloy rim outer barrel & disc brake rotor
        const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 20), rimMat);
        rimRing.rotation.y = Math.PI / 2;
        rimRing.position.x = wx > 0 ? 0.11 : -0.11;
        wheelGroup.add(rimRing);

        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.22, 16), rotorMat);
        rotor.rotation.z = Math.PI / 2;
        wheelGroup.add(rotor);

        // 5 Metallic Alloy Spokes + Center Hub
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.255, 10), rimMat);
        hub.rotation.z = Math.PI / 2;
        wheelGroup.add(hub);
        for (let sp = 0; sp < 5; sp++) {
          const sa = (sp / 5) * Math.PI * 2;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.38, 0.045), rimMat);
          spoke.position.x = wx > 0 ? 0.115 : -0.115;
          spoke.rotation.x = sa;
          wheelGroup.add(spoke);
        }

        car.add(wheelGroup);
      }
    }

    return car;
  };

  // --- Community EV Parking & Smart Charging Plaza (x = -15, z = -26.8) ---
  const parkingGroup = new THREE.Group();
  parkingGroup.position.set(-15, 0, -26.8);

  const lotAsphalt = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.08, 13.6), lotAsphaltMat);
  lotAsphalt.position.y = 0.025;
  lotAsphalt.receiveShadow = true;
  parkingGroup.add(lotAsphalt);

  for (const [w, d, px, pz] of [
    [19.6, 0.36, 0, 6.95],
    [0.36, 14.0, -9.65, 0],
    [0.36, 14.0, 9.65, 0],
  ]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), curbMat);
    c.position.set(px, 0.09, pz);
    c.receiveShadow = true;
    parkingGroup.add(c);
  }

  for (let bx = -7.5; bx <= 7.5; bx += 2.5) {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 4.5), whitePaintMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(bx, 0.072, -3.5);
    parkingGroup.add(ln);
    const ls = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 4.5), whitePaintMat);
    ls.rotation.x = -Math.PI / 2;
    ls.position.set(bx, 0.072, 4.0);
    parkingGroup.add(ls);
  }

  // 3 Architectural Dual-Port EV Chargers with Status Halo & Wheel Stops
  const chargerLedMat = new THREE.MeshStandardMaterial({
    color: '#53f2b8',
    emissive: '#53f2b8',
    emissiveIntensity: 1.4,
  });
  for (const cx of [-5.0, 0.0, 5.0]) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0.08, 6.25);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.45), curbMat);
    plinth.position.y = 0.08;
    ch.add(plinth);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.62, 0.26), darkIronMat);
    pillar.position.y = 0.92;
    pillar.castShadow = true;
    ch.add(pillar);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.38, 0.28), brushedSteelMat);
    face.position.y = 0.94;
    ch.add(face);
    const halo = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.29), chargerLedMat);
    halo.position.y = 1.66;
    ch.add(halo);
    parkingGroup.add(ch);
  }

  const ev1 = createRealisticEV('#edf2f7');
  ev1.position.set(-6.25, 0.06, 3.85);
  parkingGroup.add(ev1);

  const ev2 = createRealisticEV('#1e5478');
  ev2.position.set(-1.25, 0.06, 3.85);
  parkingGroup.add(ev2);

  const ev3 = createRealisticEV('#546864');
  ev3.position.set(3.75, 0.06, -3.55);
  ev3.rotation.y = Math.PI;
  parkingGroup.add(ev3);

  scene.add(parkingGroup);
  registerAssetGroup('ev-plaza', parkingGroup);

  // Smooth gliding EV cruising down Front Avenue
  const cruisingCar = createRealisticEV('#dce9ef');
  cruisingCar.rotation.y = Math.PI / 2;
  cruisingCar.position.set(-42, 0.06, 5.9);
  scene.add(cruisingCar);

  // --- Hedged Microgrid Energy Compound (Living Textured Privet Hedges + BESS + Switchgear) ---
  const utilityPad = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.16, 9.4), sidewalkMat);
  utilityPad.position.set(24.0, 0.08, -27.4);
  utilityPad.receiveShadow = true;
  scene.add(utilityPad);

  // --- Manicured English Boxwood Hedges (Realistic dense textured foliage, zero awkward spikes!) ---
  const hedgeFoliageMat = new THREE.MeshStandardMaterial({
    map: boxwoodPBR.map,
    bumpMap: boxwoodPBR.bumpMap,
    bumpScale: 0.16,
    roughness: 0.88,
    metalness: 0.0,
  });
  const hedgeTopMat = new THREE.MeshStandardMaterial({
    map: boxwoodPBR.map,
    bumpMap: boxwoodPBR.bumpMap,
    bumpScale: 0.14,
    color: '#c8dec0', // Subtle sunlit top foliage sheen
    roughness: 0.84,
    metalness: 0.0,
  });
  const addLivingHedge = (x: number, z: number, w: number, d: number, height = 1.48) => {
    const hg = new THREE.Group();
    hg.position.set(x, 0, z);
    // Clean concrete garden edging curb at base (matches reference screenshots!)
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.1, d + 0.14), curbMat);
    curb.position.y = 0.05;
    curb.receiveShadow = true;
    hg.add(curb);
    // Main manicured boxwood body with rich leaf-bumped texture on all sides
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, height - 0.12, d), [
      hedgeFoliageMat,
      hedgeFoliageMat,
      hedgeTopMat,
      hedgeFoliageMat,
      hedgeFoliageMat,
      hedgeFoliageMat,
    ]);
    body.position.y = 0.08 + (height - 0.12) / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    hg.add(body);
    // Softly inset beveled crown strip so hedge top catches natural highlights instead of sharp razor edges
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.2, w - 0.1), 0.09, Math.max(0.2, d - 0.1)),
      hedgeTopMat
    );
    crown.position.y = height - 0.01;
    crown.castShadow = true;
    hg.add(crown);
    scene.add(hg);
  };
  // Utility compound privacy hedges
  addLivingHedge(19.0, -27.4, 0.85, 9.5, 1.45);
  addLivingHedge(29.0, -27.4, 0.85, 9.5, 1.45);
  addLivingHedge(21.2, -22.4, 4.4, 0.85, 1.45);
  addLivingHedge(27.3, -22.4, 3.2, 0.85, 1.45);

  // Property-line trimmed hedges around every cottage & parking lot (exact area1.glb layout!)
  addLivingHedge(-23.5, -8.2, 0.72, 16.2, 0.92); // Hedge_Front_Side_0
  addLivingHedge(-7.8, -8.2, 0.72, 16.2, 0.92);  // Hedge_Front_Side_1
  addLivingHedge(8.2, -8.2, 0.72, 16.2, 0.92);   // Hedge_Front_Side_2
  addLivingHedge(24.5, -8.2, 0.72, 16.2, 0.92);  // Hedge_Front_Side_3
  addLivingHedge(-15.65, -18.0, 15.8, 0.72, 0.92); // Hedge_Front_Back_L
  addLivingHedge(16.35, -18.0, 16.4, 0.72, 0.92);  // Hedge_Front_Back_R
  addLivingHedge(-14.9, -19.2, 19.6, 0.72, 0.92);  // Hedge_Park_South
  addLivingHedge(-25.2, -26.2, 0.72, 14.2, 0.92);  // Hedge_Park_West
  addLivingHedge(-10.5, -50.1, 0.72, 16.0, 0.92);  // Hedge_Upper_Side_0
  addLivingHedge(9.75, -50.1, 0.72, 16.0, 0.92);   // Hedge_Upper_Side_1
  addLivingHedge(30.5, -50.1, 0.72, 16.0, 0.92);   // Hedge_Upper_Side_3
  addLivingHedge(10.0, -58.0, 41.2, 0.72, 0.92);   // Hedge_Upper_Back

  // 3 Sculpted Tiered Boxwood Topiaries along Parking South Border (Topiary_0..2 in area1.glb)
  for (const tx of [-20.0, -14.2, -8.8]) {
    const topiary = new THREE.Group();
    topiary.position.set(tx, 0, -19.2);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.44, 14), limestoneMat);
    pot.position.y = 0.22;
    pot.castShadow = true;
    topiary.add(pot);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 8), cedarMat);
    stem.position.y = 0.95;
    topiary.add(stem);
    const tier1 = createFoliageClump(leafTextures.hedge, 0.56, 6);
    tier1.position.y = 0.65;
    topiary.add(tier1);
    const tier2 = createFoliageClump(leafTextures.hedge, 0.4, 5);
    tier2.position.y = 1.28;
    topiary.add(tier2);
    scene.add(topiary);
  }

  // Ornamental Garden Bushes lining front lawn, parking edge & gazebo (Bush_0..14 in area1.glb)
  const bushCoords: [number, number, string | undefined][] = [
    [-22.5, 1.2, '#e06c64'],
    [-9.0, 1.2, '#f5e8cc'],
    [-6.5, 1.2, '#9274d9'],
    [6.5, 1.2, '#9274d9'],
    [9.5, 1.2, '#ebb434'],
    [22.5, 1.2, '#e06c64'],
    [-18.2, -19.3, undefined],
    [-12.5, -19.3, '#f5e8cc'],
    [-6.2, -19.3, undefined],
    [11.5, -21.0, '#ebb434'],
    [12.5, -24.5, '#e06c64'],
  ];
  for (const [bx, bz, flw] of bushCoords) {
    const b = createFoliageClump(leafTextures.hedge, 0.68, 6, flw);
    b.position.set(bx, 0.04, bz);
    scene.add(b);
  }

  // --- Dual BESS Battery Cabinets (Exact visual match to area1.blend screenshots!) ---
  const batteryGroup = new THREE.Group();
  const coolingFans: THREE.Object3D[] = [];
  const battShellMat = new THREE.MeshPhysicalMaterial({
    color: '#dce2e8',
    roughness: 0.34,
    metalness: 0.25,
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
  });
  const battSlateMat = new THREE.MeshStandardMaterial({
    color: '#464e59',
    roughness: 0.45,
    metalness: 0.55,
  });
  const battMintTrimMat = new THREE.MeshStandardMaterial({
    color: '#4ec9a3',
    roughness: 0.38,
    metalness: 0.2,
  });
  const battLedGlowMat = new THREE.MeshStandardMaterial({
    color: '#98ffd8',
    emissive: '#53f2b8',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const battLcdGlowMat = new THREE.MeshStandardMaterial({
    color: '#98e2f8',
    emissive: '#3fbfc0',
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45 });
  const battScreens = [
    new THREE.MeshStandardMaterial({
      map: battScreenTex1,
      emissiveMap: battScreenTex1,
      emissive: '#ffffff',
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
    new THREE.MeshStandardMaterial({
      map: battScreenTex2,
      emissiveMap: battScreenTex2,
      emissive: '#ffffff',
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  ];

  // Cleanly spaced at x = 21.8 & x = 25.8 with Combiner between at 23.8 and East Cable Trench open at 27.6..28.1
  [21.8, 25.8].forEach((bx, idx) => {
    const unit = new THREE.Group();
    unit.position.set(bx, 0.16, -29.6);
    addContactShadow(unit, 0, 0, 2.8, 2.0, 0.02);

    // Dark recessed steel base plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, 1.54), battSlateMat);
    plinth.position.y = 0.12;
    unit.add(plinth);

    // Main light-grey steel enclosure
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.16, 2.34, 1.44), battShellMat);
    chassis.position.y = 1.41;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    unit.add(chassis);

    // Signature Mint/Turquoise wrap-around accent bands (top & bottom, matching screenshots!)
    const topBand = new THREE.Mesh(new THREE.BoxGeometry(2.19, 0.11, 1.47), battMintTrimMat);
    topBand.position.y = 2.41;
    unit.add(topBand);
    const botBand = new THREE.Mesh(new THREE.BoxGeometry(2.19, 0.08, 1.47), battMintTrimMat);
    botBand.position.y = 0.28;
    unit.add(botBand);

    // Dark Slate overhanging roof cap + 4 corner lifting lugs
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 1.58), battSlateMat);
    roofCap.position.y = 2.66;
    roofCap.castShadow = true;
    unit.add(roofCap);
    for (const lx of [-1.04, 1.04]) {
      for (const lz of [-0.68, 0.68]) {
        const lug = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.09), brushedSteelMat);
        lug.position.set(lx, 2.78, lz);
        unit.add(lug);
      }
    }

    // Two Large Circular Roof Cooling Fan Rings with spinning fan blades recessed inside
    for (const fx of [-0.54, 0.54]) {
      const outerRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.44, 0.16, 24),
        battSlateMat
      );
      outerRing.position.set(fx, 2.8, 0);
      unit.add(outerRing);
      const innerRim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.18, 24),
        new THREE.MeshStandardMaterial({ color: '#7a8490', roughness: 0.45, metalness: 0.5 })
      );
      innerRim.position.set(fx, 2.81, 0);
      unit.add(innerRim);
      const fanHub = new THREE.Group();
      fanHub.position.set(fx, 2.91, 0);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.07), darkIronMat);
        blade.rotation.y = (b / 4) * Math.PI * 2;
        blade.position.set(Math.cos((b / 4) * Math.PI * 2) * 0.14, 0, Math.sin((b / 4) * Math.PI * 2) * 0.14);
        fanHub.add(blade);
      }
      unit.add(fanHub);
      coolingFans.push(fanHub);
    }

    // Left & Right Side Wall Large Dark Slate Louvered Cooling Grilles (Image 1!)
    for (const side of [-1, 1]) {
      const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.92), battSlateMat);
      grilleFrame.position.set(side * 1.09, 1.38, 0);
      unit.add(grilleFrame);
      for (let s = 0; s < 10; s++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.8), darkIronMat);
        slat.position.set(side * 1.1, 0.82 + s * 0.12, 0);
        unit.add(slat);
      }
    }

    // Dual Recessed Framed Doors on BOTH Front (+Z) & Back (-Z) Faces with handles & bottom vents!
    for (const faceZ of [-1, 1]) {
      for (const dx of [-0.5, 0.5]) {
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.88, 0.04), battSlateMat);
        doorFrame.position.set(dx, 1.32, faceZ * 0.72);
        unit.add(doorFrame);
        const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.82, 0.05), battShellMat);
        doorPanel.position.set(dx, 1.32, faceZ * 0.725);
        unit.add(doorPanel);
        // Stainless pull handle near center seam
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.06), brushedSteelMat);
        handle.position.set(dx > 0 ? dx - 0.34 : dx + 0.34, 1.3, faceZ * 0.76);
        unit.add(handle);
        // Bottom ventilation louver slits on each door
        for (let v = 0; v < 5; v++) {
          const slit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.024, 0.02), battSlateMat);
          slit.position.set(dx, 0.52 + v * 0.075, faceZ * 0.755);
          unit.add(slit);
        }
      }
    }

    // FRONT (+Z) TELEMETRY INSTRUMENTATION (exact Image 2 layout!):
    // 1. 6-Segment Glowing Green SoC LED Bar spanning across upper front
    const ledBezel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.05), darkIronMat);
    ledBezel.position.set(0, 1.98, 0.745);
    unit.add(ledBezel);
    for (let seg = 0; seg < 6; seg++) {
      const segMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.06), battLedGlowMat);
      segMesh.position.set(-0.45 + seg * 0.18, 1.98, 0.752);
      unit.add(segMesh);
    }

    // 2. Left Door Glowing Green Battery Icon Gauge
    const iconBezel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.04), darkIronMat);
    iconBezel.position.set(-0.5, 1.56, 0.745);
    unit.add(iconBezel);
    const iconFill = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.16), battLedGlowMat);
    iconFill.position.set(-0.5, 1.56, 0.768);
    unit.add(iconFill);

    // 3. Right Door Glowing Blue LCD Display + Yellow Caution Sticker
    const lcdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.04), darkIronMat);
    lcdBezel.position.set(0.5, 1.56, 0.745);
    unit.add(lcdBezel);
    const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), battScreens[idx]);
    lcdScreen.position.set(0.5, 1.56, 0.768);
    unit.add(lcdScreen);
    const placard = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), hazardMat);
    placard.position.set(0.5, 1.24, 0.758);
    unit.add(placard);

    batteryGroup.add(unit);
  });

  // Dark Charcoal Combiner Cabinet between BESS-01 & BESS-02 + Cross-Roof DC Pipe (Images 1 & 2!)
  const combiner = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.62, 0.76), battSlateMat);
  combiner.position.set(23.8, 0.97, -29.6);
  combiner.castShadow = true;
  batteryGroup.add(combiner);
  const combHood = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.1, 0.86), darkIronMat);
  combHood.position.set(23.8, 1.82, -29.6);
  combHood.rotation.x = 0.08;
  batteryGroup.add(combHood);
  const combScreen = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.04), battLcdGlowMat);
  combScreen.position.set(23.8, 1.38, -29.21);
  batteryGroup.add(combScreen);
  const combPlacard = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), hazardMat);
  combPlacard.position.set(23.8, 1.12, -29.21);
  batteryGroup.add(combPlacard);

  // Overhead Steel DC Busbar linking the roofs of BESS-01 and BESS-02 directly (Image 1!)
  const dcBusTop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.1, 12), battSlateMat);
  dcBusTop.rotation.z = Math.PI / 2;
  dcBusTop.position.set(23.8, 2.94, -29.6);
  batteryGroup.add(dcBusTop);
  for (const bx of [21.75, 25.85]) {
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), battSlateMat);
    elbow.position.set(bx, 2.84, -29.6);
    batteryGroup.add(elbow);
  }

  scene.add(batteryGroup);
  registerAssetGroup('battery-yard', batteryGroup);

  // --- Caterpillar-Yellow Industrial Backup Generator + Dark Slate Switchgear + Utility Grid ---
  const switchgearGroup = new THREE.Group();
  const genYellowMat = new THREE.MeshPhysicalMaterial({
    color: '#d4a634',
    roughness: 0.36,
    metalness: 0.22,
    clearcoat: 0.25,
  });
  const genSkid = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.22, 1.48), darkIronMat);
  genSkid.position.set(21.8, 0.27, -25.4);
  switchgearGroup.add(genSkid);

  const genEnclosure = new THREE.Mesh(new THREE.BoxGeometry(2.74, 1.46, 1.38), genYellowMat);
  genEnclosure.position.set(21.8, 1.11, -25.4);
  genEnclosure.castShadow = true;
  genEnclosure.receiveShadow = true;
  switchgearGroup.add(genEnclosure);

  // Dark Slate overhanging sloped roof cap + Silver Horizontal Cylindrical Muffler Drum on top! (Images 1 & 2!)
  const genRoof = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.16, 1.52), battSlateMat);
  genRoof.position.set(21.8, 1.92, -25.4);
  genRoof.castShadow = true;
  switchgearGroup.add(genRoof);

  const mufflerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 1.15, 20),
    brushedSteelMat
  );
  mufflerDrum.rotation.z = Math.PI / 2;
  mufflerDrum.position.set(21.8, 2.22, -25.4);
  mufflerDrum.castShadow = true;
  switchgearGroup.add(mufflerDrum);
  for (const mx of [21.42, 22.18]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), darkIronMat);
    bracket.position.set(mx, 2.04, -25.4);
    switchgearGroup.add(bracket);
  }

  // 3 Recessed Access Door Panels on Front (+Z) & Back (-Z) of the Yellow Generator
  for (const faceZ of [-1, 1]) {
    for (let p = -1; p <= 1; p++) {
      const px = 21.8 + p * 0.84;
      const border = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.16, 0.03), darkIronMat);
      border.position.set(px, 1.1, -25.4 + faceZ * 0.69);
      switchgearGroup.add(border);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.71, 1.11, 0.04), genYellowMat);
      panel.position.set(px, 1.1, -25.4 + faceZ * 0.695);
      switchgearGroup.add(panel);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.05), brushedSteelMat);
      h.position.set(px + 0.26, 1.1, -25.4 + faceZ * 0.72);
      switchgearGroup.add(h);
    }
  }

  // Generator Front-Right Control Panel: Glowing Green LCD Screen + Bright Red E-Stop Button! (Image 2!)
  const genCtrlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.06), darkIronMat);
  genCtrlBezel.position.set(22.64, 1.24, -24.69);
  switchgearGroup.add(genCtrlBezel);
  const genCtrlScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), battLedGlowMat);
  genCtrlScreen.position.set(22.62, 1.3, -24.655);
  switchgearGroup.add(genCtrlScreen);
  const eStop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14),
    new THREE.MeshStandardMaterial({ color: '#e63932', emissive: '#a81c16', emissiveIntensity: 0.4, roughness: 0.3 })
  );
  eStop.rotation.x = Math.PI / 2;
  eStop.position.set(22.74, 1.12, -24.66);
  switchgearGroup.add(eStop);

  // Side Radiator Cooling Louvers on West end of Generator
  for (let gl = 0; gl < 6; gl++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.96), darkIronMat);
    fin.position.set(20.42, 0.64 + gl * 0.15, -25.4);
    switchgearGroup.add(fin);
  }

  // Main Dark Slate-Grey Outdoor Microgrid Switchgear Cabinet (Images 1 & 2!)
  const swCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.98, 0.96), battSlateMat);
  swCabinet.position.set(25.25, 1.15, -25.4);
  swCabinet.castShadow = true;
  switchgearGroup.add(swCabinet);
  const swHood = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 1.12), darkIronMat);
  swHood.position.set(25.25, 2.18, -25.38);
  swHood.rotation.x = 0.09;
  switchgearGroup.add(swHood);
  const swHazard = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), hazardMat);
  swHazard.position.set(25.25, 1.86, -24.91);
  switchgearGroup.add(swHazard);

  // 4 Square Dark Breaker Bays with Glowing Bright Green Indicator LEDs (3 top + 1 bottom-left, Image 2!)
  const breakerPositions: [number, number][] = [
    [24.9, 1.44],
    [25.25, 1.44],
    [25.6, 1.44],
    [24.9, 1.02],
  ];
  for (const [bx, by] of breakerPositions) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.05), darkIronMat);
    bay.position.set(bx, by, -24.9);
    switchgearGroup.add(bay);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.06), battLedGlowMat);
    led.position.set(bx, by + 0.03, -24.89);
    switchgearGroup.add(led);
  }

  // Real 250 kVA Pad-Mount Neighborhood Grid Distribution Transformer placed cleanly beside Grid Pole outside east hedge!
  const txGroup = new THREE.Group();
  txGroup.position.set(30.6, 0.12, -29.6);
  const txGreenMat = new THREE.MeshStandardMaterial({
    color: '#254a36',
    roughness: 0.45,
    metalness: 0.42,
  });
  const txPad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 1.8), curbMat);
  txPad.position.y = 0.0;
  txGroup.add(txPad);
  const txBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.48, 1.3), txGreenMat);
  txBody.position.y = 0.82;
  txBody.castShadow = true;
  txGroup.add(txBody);
  for (let f = -3; f <= 3; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.15, 0.04), txGreenMat);
    fin.position.set(0, 0.82, f * 0.16);
    txGroup.add(fin);
  }
  const txHazard = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), hazardMat);
  txHazard.position.set(0, 1.05, 0.66);
  txGroup.add(txHazard);
  switchgearGroup.add(txGroup);

  // Real 3-Phase Utility Distribution Grid Poles + Ceramic Insulators + Sagging Catenary Overhead Lines!
  const poleWoodMat = new THREE.MeshStandardMaterial({
    map: barkPBR.map,
    bumpMap: barkPBR.bumpMap,
    bumpScale: 0.06,
    color: '#6b5542',
    roughness: 0.9,
  });
  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: '#d8e3eb',
    roughness: 0.15,
    clearcoat: 1.0,
  });
  const gridPoleXs = [31.0, 54.0, 77.0];
  const poleZ = -32.2;
  const wireZOffsets = [-1.1, 0.0, 1.1];

  for (const px of gridPoleXs) {
    const pole = new THREE.Group();
    pole.position.set(px, 0, poleZ);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 9.6, 12), poleWoodMat);
    mast.position.y = 4.8;
    mast.castShadow = true;
    pole.add(mast);
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 2.8), poleWoodMat);
    crossArm.position.y = 8.9;
    crossArm.castShadow = true;
    pole.add(crossArm);
    for (const wz of wireZOffsets) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.26, 10), ceramicMat);
      ins.position.set(0, 9.12, wz);
      pole.add(ins);
    }
    if (px === 31.0) {
      const riserPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 8.8, 10), brushedSteelMat);
      riserPipe.position.set(-0.22, 4.4, 0);
      pole.add(riserPipe);
      const pothead = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.95, 14), brushedSteelMat);
      pothead.position.set(-0.46, 7.6, 0);
      pole.add(pothead);
    }
    switchgearGroup.add(pole);
  }

  const overheadWireMat = new THREE.MeshStandardMaterial({
    color: '#1f262e',
    roughness: 0.45,
    metalness: 0.7,
  });
  for (let p = 0; p < gridPoleXs.length - 1; p++) {
    const x0 = gridPoleXs[p];
    const x1 = gridPoleXs[p + 1];
    for (const wz of wireZOffsets) {
      const catenaryPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        const wx = x0 + (x1 - x0) * u;
        const sag = Math.sin(u * Math.PI) * 0.95;
        catenaryPts.push(new THREE.Vector3(wx, 9.22 - sag, poleZ + wz));
      }
      const wireCurve = new THREE.CatmullRomCurve3(catenaryPts);
      const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 24, 0.028, 6, false), overheadWireMat);
      switchgearGroup.add(wireMesh);
    }
  }

  // Safety Yellow Bollards with Dark Slate Top Caps framing the compound (Images 1 & 2!)
  for (const [sx, sz] of [
    [19.9, -23.9],
    [19.9, -25.4],
    [19.9, -26.8],
    [22.9, -23.9],
    [26.8, -23.9],
    [26.8, -26.8],
    [26.8, -31.1],
    [19.9, -31.1],
  ]) {
    const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.96, 12), yellowPaintMat);
    sb.position.set(sx, 0.64, sz);
    sb.castShadow = true;
    switchgearGroup.add(sb);
    const sCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 12), battSlateMat);
    sCap.position.set(sx, 1.14, sz);
    switchgearGroup.add(sCap);
  }
  scene.add(switchgearGroup);
  registerAssetGroup('switchgear-hub', switchgearGroup);

  // --- Photorealistic Organic Branching Trees (Furrowed Bark + Curved Canopy-AO Botanical Foliage!) ---
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkPBR.map,
    bumpMap: barkPBR.bumpMap,
    bumpScale: 0.14,
    roughness: 0.94,
  });

  type TreeKind = 'oak' | 'cherry' | 'maple' | 'olive' | 'pine';
  // Dual-layer canopy AO: slightly darker rich inner shade material + bright sunlit outer foliage material
  const createLeafMaterialPair = (tex: THREE.Texture) => ({
    outer: new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.8,
      metalness: 0,
    }),
    inner: new THREE.MeshStandardMaterial({
      map: tex,
      color: '#a8b5a2', // Deeper self-shadowed canopy core for true 3D volumetric depth!
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0,
    }),
  });

  const leafMatPairs: Record<TreeKind, { outer: THREE.MeshStandardMaterial; inner: THREE.MeshStandardMaterial }> = {
    oak: createLeafMaterialPair(leafTextures.oak),
    cherry: createLeafMaterialPair(leafTextures.cherry),
    maple: createLeafMaterialPair(leafTextures.maple),
    olive: createLeafMaterialPair(leafTextures.olive),
    pine: createLeafMaterialPair(leafTextures.pine),
  };

  // Gently curved domed botanical leaf-spray geometry (eliminates flat cardboard plane edges!)
  const curvedSprayGeo = new THREE.PlaneGeometry(2.7, 2.7, 3, 3);
  const spPos = curvedSprayGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < spPos.count; i++) {
    const sx = spPos.getX(i);
    const sy = spPos.getY(i);
    spPos.setZ(i, -(sx * sx + sy * sy) * 0.14);
  }
  curvedSprayGeo.computeVertexNormals();

  const createRealisticTree = (x: number, z: number, kind: TreeKind, scale = 1, seed = 1) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);

    addContactShadow(tree, 0, 0, 5.8, 5.8, 0.03);
    const { outer, inner } = leafMatPairs[kind];

    if (kind === 'pine') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.3, 6.2, 10), barkMat);
      trunk.position.y = 3.1;
      trunk.castShadow = true;
      tree.add(trunk);

      const tiers = [
        { y: 2.0, r: 1.75, cards: 9 },
        { y: 3.1, r: 1.48, cards: 8 },
        { y: 4.15, r: 1.18, cards: 7 },
        { y: 5.1, r: 0.85, cards: 6 },
        { y: 5.9, r: 0.5, cards: 4 },
      ];
      for (const tier of tiers) {
        for (let c = 0; c < tier.cards; c++) {
          const a = (c / tier.cards) * Math.PI * 2 + tier.y * 1.4 + seed;
          const card = new THREE.Mesh(curvedSprayGeo, c % 3 === 0 ? inner : outer);
          const sc = tier.r * 0.72;
          card.scale.set(sc, sc * 0.78, sc);
          card.position.set(Math.cos(a) * tier.r * 0.45, tier.y, Math.sin(a) * tier.r * 0.45);
          card.rotation.set(0.58, a, 0.15);
          card.castShadow = true;
          tree.add(card);
        }
      }
    } else {
      // Sculpted slightly curved organic trunk + flaring surface roots!
      const leanX = ((seed % 5) - 2) * 0.08;
      const leanZ = (((seed * 3) % 5) - 2) * 0.08;
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(leanX * 0.5, 1.35, leanZ * 0.5),
        new THREE.Vector3(leanX, 2.75, leanZ),
      ]);
      const trunkMesh = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 8, 0.24, 9, false), barkMat);
      trunkMesh.castShadow = true;
      tree.add(trunkMesh);

      // Root flare buttresses gripping the earth
      for (let r = 0; r < 4; r++) {
        const ra = (r / 4) * Math.PI * 2 + seed;
        const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 0.85, 6), barkMat);
        root.position.set(Math.cos(ra) * 0.24, 0.26, Math.sin(ra) * 0.24);
        root.rotation.set(Math.sin(ra) * 0.55, 0, -Math.cos(ra) * 0.55);
        tree.add(root);
      }

      // 5 Primary Forked Limbs + Secondary Sub-branches
      const crownCenters: { pos: THREE.Vector3; radius: number; isCore: boolean }[] = [
        { pos: new THREE.Vector3(leanX, 4.45, leanZ), radius: 1.25, isCore: false },
        { pos: new THREE.Vector3(leanX, 3.6, leanZ), radius: 1.0, isCore: true },
      ];

      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2 + seed * 0.65;
        const spread = 1.25 + (b % 2) * 0.45;
        const topY = 3.55 + (b % 3) * 0.45;
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(leanX, 2.35 + (b % 2) * 0.25, leanZ),
          new THREE.Vector3(leanX + Math.cos(a) * spread * 0.58, 3.05 + (b % 2) * 0.22, leanZ + Math.sin(a) * spread * 0.58),
          new THREE.Vector3(leanX + Math.cos(a) * spread, topY, leanZ + Math.sin(a) * spread),
        ]);
        const bMesh = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.11, 7, false), barkMat);
        bMesh.castShadow = true;
        tree.add(bMesh);

        crownCenters.push({
          pos: new THREE.Vector3(leanX + Math.cos(a) * spread, topY + 0.15, leanZ + Math.sin(a) * spread),
          radius: 1.05,
          isCore: false,
        });
      }

      // Dense overlapping curved botanical leaf sprays with inner AO shadow + sunlit outer crown
      crownCenters.forEach((c, ci) => {
        const count = c.isCore ? 5 : 4;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + ci * 1.15 + seed;
          const spray = new THREE.Mesh(curvedSprayGeo, c.isCore || k === 0 ? inner : outer);
          const sc = c.radius * (0.85 + (k % 2) * 0.22);
          spray.scale.setScalar(sc);
          spray.position.set(
            c.pos.x + Math.cos(a) * 0.44,
            c.pos.y + (k % 2 === 0 ? 0.28 : -0.22),
            c.pos.z + Math.sin(a) * 0.44
          );
          spray.rotation.set(((k % 3) - 1) * 0.55, a, ((ci + k) % 2 === 0 ? 1 : -1) * 0.38);
          spray.castShadow = true;
          tree.add(spray);
        }
      });
    }

    scene.add(tree);
  };

  const TREE_PLACEMENTS: [number, number, TreeKind, number][] = [
    [-7.6, -2.0, 'cherry', 1.05],
    [7.6, -2.0, 'cherry', 1.0],
    [-8.2, -16.8, 'oak', 1.18],
    [13.0, -16.2, 'maple', 1.08],
    [4.6, -29.2, 'cherry', 0.96],
    [13.6, -27.5, 'olive', 1.02],
    [-25.5, -4.0, 'oak', 1.25],
    [-24.2, -13.5, 'maple', 1.1],
    [26.0, -4.5, 'oak', 1.2],
    [25.2, -14.2, 'olive', 1.05],
    [-27.5, -24.5, 'pine', 1.2],
    [-27.8, -30.2, 'oak', 1.12],
    [32.0, -24.5, 'pine', 1.25],
    [32.5, -31.0, 'pine', 1.15],
    [-11.5, -46.5, 'cherry', 1.15],
    [-15.5, -52.0, 'oak', 1.25],
    [9.6, -47.2, 'maple', 1.12],
    [10.2, -55.5, 'pine', 1.22],
    [30.5, -47.0, 'oak', 1.22],
    [28.5, -56.5, 'cherry', 1.06],
    [-2.5, -59.5, 'pine', 1.28],
    [18.5, -60.5, 'oak', 1.18],
    [-22.0, 15.8, 'oak', 1.18],
    [-9.5, 16.2, 'maple', 1.02],
    [6.5, 15.8, 'cherry', 1.08],
    [21.0, 16.0, 'olive', 1.12],
    [34.0, 15.5, 'pine', 1.22],
    [-34.0, 15.5, 'pine', 1.18],
  ];
  TREE_PLACEMENTS.forEach(([tx, tz, kind, sc], idx) =>
    createRealisticTree(tx, tz, kind, sc, idx + 3)
  );

  // --- Scenic Woodland Perimeter Ring & White Countryside Estate Fence (Seamless Edges!) ---
  const woodlandKinds: TreeKind[] = ['pine', 'oak', 'maple', 'pine', 'olive'];
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2 + 0.08;
    const radX = 52 + (i % 4) * 10;
    const radZ = 54 + (i % 3) * 11;
    const wx = Math.cos(angle) * radX;
    const wz = Math.sin(angle) * radZ - 18;
    // Never place trees on the east-west road corridors!
    if (Math.abs(wz - 7.5) < 8.5 || Math.abs(wz + 36.5) < 8.5) continue;
    createRealisticTree(wx, wz, woodlandKinds[i % woodlandKinds.length], 1.15 + (i % 3) * 0.22, i + 41);
  }

  // White Post-and-Rail Estate Fencing framing the outer north & south grass borders
  const addFenceRun = (xStart: number, xEnd: number, z: number) => {
    const span = xEnd - xStart;
    const posts = Math.floor(span / 4.2);
    for (let p = 0; p <= posts; p++) {
      const px = xStart + (p / posts) * span;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.08, 0.12), whiteTrimMat);
      post.position.set(px, 0.54, z);
      scene.add(post);
    }
    for (const ry of [0.42, 0.84]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.08, 0.05), whiteTrimMat);
      rail.position.set((xStart + xEnd) / 2, ry, z);
      scene.add(rail);
    }
  };
  addFenceRun(-44, -3.5, 14.2);
  addFenceRun(3.5, 46, 14.2);
  addFenceRun(-42, 46, -61.5);

  // --- Vintage Cast-Iron Street Lamps ---
  const streetLampPositions: [number, number][] = [
    [-22, 3.1],
    [-8, 3.1],
    [8, 3.1],
    [22, 3.1],
    [-15, 12.1],
    [15, 12.1],
    [-22, -32.2],
    [-6, -32.2],
    [10, -32.2],
    [24, -32.2],
    [-10, -41.0],
    [11, -41.0],
  ];
  streetLampPositions.forEach(([lx, lz], idx) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.55, 10), darkIronMat);
    base.position.y = 0.275;
    lamp.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.8, 10), darkIronMat);
    pole.position.y = 2.4;
    pole.castShadow = true;
    lamp.add(pole);

    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fff6d8',
      emissive: '#ffcf66',
      emissiveIntensity: 0.3,
      roughness: 0.15,
    });
    lampGlowMaterials.push(glowMat);
    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.42, 6), glowMat);
    globe.position.y = 4.46;
    lamp.add(globe);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 6), darkIronMat);
    cap.position.y = 4.76;
    lamp.add(cap);

    if (idx % 2 === 0) {
      const pt = new THREE.PointLight('#ffd275', 0, 17, 1.7);
      pt.position.set(0, 4.2, 0);
      lamp.add(pt);
      nightPointLights.push(pt);
    }
    scene.add(lamp);
  });

  // --- Soft Painterly High-Altitude Cloud Wisps (Zero blocky polygon clouds!) ---
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudWispTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const clouds: { mesh: THREE.Mesh; speed: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const cMesh = new THREE.Mesh(new THREE.PlaneGeometry(46 + (i % 3) * 14, 22), cloudMat);
    cMesh.rotation.x = Math.PI / 2;
    cMesh.position.set(-110 + i * 30, 56 + (i % 3) * 7, -85 + (i % 4) * 44);
    scene.add(cMesh);
    clouds.push({ mesh: cMesh, speed: 0.6 + (i % 3) * 0.22 });
  }

  // --- Physical Blender-Style Warm Copper-Orange Armored Electrical Feeders, Handholes & Live Energy Flow Pulses ---
  const armoredCableMat = new THREE.MeshStandardMaterial({
    color: '#d99148', // Warm copper-amber armored conduit (exact match to area1.blend screenshots!)
    roughness: 0.36,
    metalness: 0.55,
  });
  const handholeLidMat = new THREE.MeshStandardMaterial({
    color: '#3c4550',
    roughness: 0.55,
    metalness: 0.65,
  });

  // 10 Cast-Iron Utility Handhole Access Boxes where armored feeders dip cleanly under walks, streets & hedges!
  const handholeCoords: [number, number][] = [
    [1.85, -18.75],  // Handhole_Walk_E (central promenade crossing)
    [-1.85, -18.75], // Handhole_Walk_W
    [11.64, -18.55], // Hedge_Front_Back_R sleeve entry
    [-10.94, -18.75], // Hedge_Front_Back_L sleeve entry
    [-15.0, -18.95], // EV parking south hedge sleeve entry
    [27.65, -32.7],  // Handhole_S_house3 (east cable trench clear of Battery 2!)
    [27.65, -42.4],  // Handhole_N_house3
    [28.15, -32.7],  // Handhole_S_house4
    [28.15, -42.4],  // Handhole_N_house4
    [29.8, -28.4],   // Grid Transformer -> Switchgear underground vault
  ];
  for (const [hx, hz] of handholeCoords) {
    const hhFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.66), curbMat);
    hhFrame.position.set(hx, 0.04, hz);
    hhFrame.receiveShadow = true;
    scene.add(hhFrame);
    const hhLid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), handholeLidMat);
    hhLid.position.set(hx, 0.045, hz);
    scene.add(hhLid);
  }

  // Toggleable Live Energy Flow Overlay Group (pulses glide right along the physical armored conduits!)
  const flowGroup = new THREE.Group();
  flowGroup.visible = initialShowFlows;
  scene.add(flowGroup);

  interface EnergyPulse {
    mesh: THREE.Mesh;
    curve: THREE.CurvePath<THREE.Vector3>;
    offset: number;
    speed: number;
  }
  const energyPulses: EnergyPulse[] = [];

  /** Builds a crisp engineered physical armored conduit with 90° bends + optional flow pulses */
  const addEngineeredFeeder = (
    waypoints: [number, number, number][],
    cableRadius: number,
    pulseColor: string,
    speed: number,
    pulseCount = 4
  ) => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 0; i < waypoints.length - 1; i++) {
      path.add(
        new THREE.LineCurve3(
          new THREE.Vector3(...waypoints[i]),
          new THREE.Vector3(...waypoints[i + 1])
        )
      );
    }

    const physicalTube = new THREE.Mesh(
      new THREE.TubeGeometry(path, Math.max(24, waypoints.length * 10), cableRadius, 8, false),
      armoredCableMat
    );
    physicalTube.castShadow = true;
    scene.add(physicalTube);

    const glowTube = new THREE.Mesh(
      new THREE.TubeGeometry(path, Math.max(24, waypoints.length * 10), cableRadius + 0.014, 8, false),
      new THREE.MeshBasicMaterial({
        color: pulseColor,
        transparent: true,
        opacity: 0.34,
      })
    );
    flowGroup.add(glowTube);

    const orbMat = new THREE.MeshBasicMaterial({ color: pulseColor });
    for (let k = 0; k < pulseCount; k++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), orbMat);
      flowGroup.add(orb);
      energyPulses.push({ mesh: orb, curve: path, offset: k / pulseCount, speed });
    }
  };

  // 1. Utility Grid Tie-In: Utility Pole Riser (30.8, -32.2) -> Pad-Mount Transformer (30.6, -29.6) -> under East Hedge -> Switchgear (25.25, -25.4)
  addEngineeredFeeder(
    [
      [30.78, 0.2, -32.2],
      [30.78, -0.14, -32.2],
      [30.6, -0.14, -30.5],
      [30.6, 0.25, -30.1],
    ],
    0.06,
    '#3fbfc0',
    0.3,
    3
  );
  addEngineeredFeeder(
    [
      [29.8, 0.28, -29.2],
      [29.8, -0.16, -28.4],
      [28.3, -0.16, -28.4],
      [27.3, 0.2, -27.0],
      [25.65, 0.2, -27.0],
      [25.65, 0.2, -25.88],
      [25.65, 0.52, -25.88],
    ],
    0.058,
    '#3fbfc0',
    0.26,
    3
  );

  // 2. Generator -> Switchgear & Battery_1/2 -> Switchgear (warm copper armored conduits, matching Image 2!)
  addEngineeredFeeder(
    [
      [23.18, 0.48, -25.15],
      [24.5, 0.48, -25.15],
    ],
    0.055,
    '#ffe14d',
    0.34,
    2
  );
  addEngineeredFeeder(
    [
      [23.18, 0.48, -25.65],
      [24.5, 0.48, -25.65],
    ],
    0.055,
    '#ffe14d',
    0.34,
    2
  );
  addEngineeredFeeder(
    [
      [21.8, 0.56, -28.9],
      [21.8, 0.2, -27.55],
      [25.0, 0.2, -27.55],
      [25.0, 0.2, -25.88],
      [25.0, 0.52, -25.88],
    ],
    0.055,
    '#53f2b8',
    0.26,
    3
  );
  addEngineeredFeeder(
    [
      [25.8, 0.56, -28.9],
      [25.8, 0.2, -27.35],
      [25.35, 0.2, -27.35],
      [25.35, 0.2, -25.88],
      [25.35, 0.52, -25.88],
    ],
    0.055,
    '#53f2b8',
    0.28,
    3
  );

  // 3. Power_Feeder_house1: Switchgear -> Utility Gate -> z = -18.75 easement (clear of Gazebo!) -> dips under promenade & back hedge -> House 1 JunctionBox!
  addEngineeredFeeder(
    [
      [24.95, 0.42, -24.92],
      [24.95, 0.08, -18.75],
      [1.85, 0.08, -18.75],
      [1.75, -0.16, -18.75],
      [-1.75, -0.16, -18.75],
      [-1.85, 0.08, -18.75],
      [-10.94, 0.08, -18.75],
      [-10.94, -0.16, -18.45],
      [-10.94, -0.16, -17.35],
      [-10.94, 0.08, -17.15],
      [-10.94, 0.08, -9.8],
    ],
    0.046,
    '#ffe14d',
    0.12,
    5
  );

  // 4. Power_Feeder_house2: Switchgear -> Utility Gate -> z = -18.55 -> dips under back hedge -> House 2 JunctionBox!
  addEngineeredFeeder(
    [
      [25.25, 0.42, -24.92],
      [25.25, 0.08, -18.55],
      [11.64, 0.08, -18.55],
      [11.64, -0.16, -18.4],
      [11.64, -0.16, -17.35],
      [11.64, 0.08, -17.15],
      [11.64, 0.08, -9.8],
    ],
    0.046,
    '#ffe14d',
    0.15,
    4
  );

  // 5. Power_Feeder_house3: Switchgear -> East Cable Trench (x = 27.65, completely clear of Battery 2!) -> dips under Upper Avenue -> House 3 JunctionBox!
  addEngineeredFeeder(
    [
      [25.98, 0.42, -25.4],
      [27.65, 0.2, -25.4],
      [27.65, 0.08, -32.7],
      [27.65, -0.18, -33.0],
      [27.65, -0.18, -42.1],
      [27.65, 0.08, -42.4],
      [4.16, 0.08, -42.4],
      [4.16, 0.08, -47.0],
    ],
    0.046,
    '#ffe14d',
    0.12,
    5
  );

  // 6. Power_Feeder_house4: Switchgear -> East Cable Trench (x = 28.15, completely clear of Battery 2!) -> dips under Upper Avenue -> House 4 JunctionBox!
  addEngineeredFeeder(
    [
      [25.98, 0.42, -25.65],
      [28.15, 0.2, -25.65],
      [28.15, 0.08, -32.7],
      [28.15, -0.18, -33.0],
      [28.15, -0.18, -42.1],
      [28.15, 0.08, -42.4],
      [15.34, 0.08, -42.4],
      [15.34, 0.08, -47.0],
    ],
    0.046,
    '#ffe14d',
    0.14,
    4
  );

  // 7. EV Charging Plaza Feeder: Utility Gate -> z = -18.95 easement (completely south of Gazebo!) -> dips under promenade & parking hedge -> EV Chargers!
  addEngineeredFeeder(
    [
      [24.68, 0.42, -24.92],
      [24.68, 0.08, -18.95],
      [1.85, 0.08, -18.95],
      [1.75, -0.16, -18.95],
      [-1.75, -0.16, -18.95],
      [-1.85, 0.08, -18.95],
      [-15.0, 0.08, -18.95],
      [-15.0, -0.16, -19.1],
      [-15.0, -0.16, -19.85],
      [-15.0, 0.12, -20.55],
    ],
    0.046,
    '#3fbfc0',
    0.13,
    4
  );

  // --- Selection Highlight Ring ---
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.6, 48),
    new THREE.MeshBasicMaterial({
      color: '#ffe14d',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.16;
  selectionRing.visible = false;
  scene.add(selectionRing);

  let lastEnvUpdateHour = -999;
  const regenerateEnvFromSky = () => {
    if (envRenderTarget) envRenderTarget.dispose();
    const skyScene = new THREE.Scene();
    const skyClone = new Sky();
    skyClone.scale.setScalar(10);
    Object.keys(sky.material.uniforms).forEach((k) => {
      skyClone.material.uniforms[k].value = sky.material.uniforms[k].value;
    });
    skyScene.add(skyClone);
    envRenderTarget = pmremGenerator.fromScene(skyScene, 0.04);
    scene.environment = envRenderTarget.texture;
    skyClone.geometry.dispose();
    skyClone.material.dispose();
  };

  /** Smooth 24-hour physical sun arc & night/dawn/day/golden lighting interpolation */
  const applySimulatedHour = (hourFloat: number) => {
    const h = ((hourFloat % 24) + 24) % 24;
    const uniforms = sky.material.uniforms;

    // Day arc: sunrise ~06:00 (0), solar noon 13:00 (pi/2), sunset ~19:30 (pi)
    const dayProgress = (h - 6.0) / 13.5; // 0 at 06:00, 1 at 19:30
    const isDay = dayProgress > -0.06 && dayProgress < 1.06;
    const clampedDay = Math.max(0, Math.min(1, dayProgress));
    const elevDeg = isDay ? Math.sin(clampedDay * Math.PI) * 56 - 2 : -10;
    const azimDeg = 148 - clampedDay * 265; // East morning -> South noon -> West golden hour

    const nightFactor =
      elevDeg >= 10 ? 0 : elevDeg <= -4 ? 1 : (10 - elevDeg) / 14;
    const goldenFactor =
      elevDeg > -2 && elevDeg < 22
        ? Math.sin(((elevDeg + 2) / 24) * Math.PI)
        : 0;

    uniforms['turbidity'].value = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(2.6, 6.8, goldenFactor),
      1.8,
      nightFactor
    );
    uniforms['rayleigh'].value = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.45, 2.45, goldenFactor),
      0.55,
      nightFactor
    );
    uniforms['mieCoefficient'].value = THREE.MathUtils.lerp(0.003, 0.0065, goldenFactor);
    uniforms['mieDirectionalG'].value = THREE.MathUtils.lerp(0.8, 0.87, goldenFactor);

    if (nightFactor < 0.85) {
      const phi = THREE.MathUtils.degToRad(90 - Math.max(-5, elevDeg));
      const theta = THREE.MathUtils.degToRad(azimDeg);
      sunVec.setFromSphericalCoords(1, phi, theta);
      uniforms['sunPosition'].value.copy(sunVec);
      sunLight.position.copy(sunVec).multiplyScalar(82);
    } else {
      const phi = THREE.MathUtils.degToRad(96);
      const theta = THREE.MathUtils.degToRad(40);
      sunVec.setFromSphericalCoords(1, phi, theta);
      uniforms['sunPosition'].value.copy(sunVec);
      sunLight.position.set(32, 48, -36);
    }

    const daySun = new THREE.Color('#fff9ec').lerp(new THREE.Color('#ffcb82'), goldenFactor);
    sunLight.color.copy(daySun).lerp(new THREE.Color('#78b4e6'), nightFactor);
    sunLight.intensity = THREE.MathUtils.lerp(2.75, 0.55, nightFactor);

    const dayHemi = new THREE.Color('#a8d8ff').lerp(new THREE.Color('#ffcf99'), goldenFactor);
    hemiLight.color.copy(dayHemi).lerp(new THREE.Color('#1c618b'), nightFactor);
    hemiLight.groundColor
      .set('#2c4424')
      .lerp(new THREE.Color('#08193d'), nightFactor);
    hemiLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(0.46, 0.36, goldenFactor),
      0.55,
      nightFactor
    );

    bounceLight.color
      .set('#6aa6d8')
      .lerp(new THREE.Color('#3fbfc0'), nightFactor);
    bounceLight.intensity = THREE.MathUtils.lerp(0.24, 0.28, nightFactor);

    const fogCol = new THREE.Color('#b0cde3')
      .lerp(new THREE.Color('#c4a482'), goldenFactor)
      .lerp(new THREE.Color('#071738'), nightFactor);
    const fogDensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(0.0024, 0.0028, goldenFactor),
      0.0066,
      nightFactor
    );
    scene.fog = new THREE.FogExp2(fogCol, fogDensity);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.5, 0.44, nightFactor);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.12, nightFactor);

    cloudMat.color
      .set('#ffffff')
      .lerp(new THREE.Color('#ffdcb0'), goldenFactor)
      .lerp(new THREE.Color('#1e446b'), nightFactor);
    cloudMat.opacity = THREE.MathUtils.lerp(0.5, 0.24, nightFactor);
    starMat.opacity = nightFactor > 0.55 ? (nightFactor - 0.55) * 1.9 : 0;

    // Warm indoor lights, streetlamps, headlights & fountain uplights ramp on naturally at dusk!
    const lampLevel = Math.min(1, goldenFactor * 0.42 + nightFactor * 1.0);
    windowRoomMaterials.forEach((m) => (m.emissiveIntensity = 0.05 + lampLevel * 1.75));
    lampGlowMaterials.forEach((m) => (m.emissiveIntensity = 0.1 + lampLevel * 2.3));
    carHeadlightMaterials.forEach((m) => (m.emissiveIntensity = 0.35 + lampLevel * 2.25));
    nightPointLights.forEach((l) => (l.intensity = lampLevel * 6.0));
    waterPoolMat.emissiveIntensity = 0.08 + lampLevel * 0.68;

    // Throttle PMREM regeneration while scrubbing so 24h slider stays 60 FPS
    if (Math.abs(h - lastEnvUpdateHour) > 0.45) {
      lastEnvUpdateHour = h;
      regenerateEnvFromSky();
    }
  };

  // --- Physical Sky + PMREM Environment Update per Time-of-Day Preset ---
  const applyTimeOfDay = (mode: TimeOfDay) => {
    lastEnvUpdateHour = -999; // Force crisp IBL refresh on explicit preset jump
    if (mode === 'morning') applySimulatedHour(10.5);
    else if (mode === 'golden') applySimulatedHour(17.5);
    else applySimulatedHour(21.5);
  };

  applyTimeOfDay(initialTimeOfDay);

  // --- Smooth Camera Transitions ---
  let flyTarget: CameraTarget | null = null;
  const startCameraFly = (pos: [number, number, number], target: [number, number, number]) => {
    if (reducedMotion) {
      camera.position.set(...pos);
      controls.target.set(...target);
      controls.update();
      return;
    }
    flyTarget = {
      pos: new THREE.Vector3(...pos),
      lookAt: new THREE.Vector3(...target),
    };
  };

  const handleControlStart = () => {
    flyTarget = null;
    if (controls.autoRotate) {
      controls.autoRotate = false;
      onUserInteract?.();
    }
  };
  controls.addEventListener('start', handleControlStart);

  // --- Pointer Raycasting ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  const handlePointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const selectAndHighlight = (asset: TwinAssetInfo, fly = true) => {
    selectionRing.position.set(asset.focusPosition[0], 0.16, asset.focusPosition[2]);
    selectionRing.visible = true;
    if (fly) {
      const [fx, fy, fz] = asset.focusPosition;
      const [ox, oy, oz] = asset.cameraOffset;
      startCameraFly([fx + ox, fy + oy, fz + oz], [fx, fy, fz]);
    }
    onSelectAsset?.(asset);
  };

  // --- 3D-Projected Floating Spatial Pins (Zero React Re-render Lag!) ---
  const PIN_ANCHORS: Record<string, THREE.Vector3> = {
    'house-1': new THREE.Vector3(-15.6, 7.8, -7.6),
    'house-2': new THREE.Vector3(16.3, 7.8, -7.6),
    'house-3': new THREE.Vector3(-0.5, 7.8, -49.2),
    'house-4': new THREE.Vector3(20.0, 7.8, -49.2),
    'battery-yard': new THREE.Vector3(23.8, 4.4, -29.6),
    'ev-plaza': new THREE.Vector3(-15.0, 3.2, -26.8),
  };
  const pinElements = new Map<string, HTMLElement>();
  const projVec = new THREE.Vector3();

  const updateProjectedPins = () => {
    const w = renderer.domElement.clientWidth || window.innerWidth;
    const h = renderer.domElement.clientHeight || window.innerHeight;
    pinElements.forEach((el, id) => {
      const anchor = PIN_ANCHORS[id];
      if (!anchor) return;
      projVec.copy(anchor).project(camera);
      const isBehind = projVec.z > 1 || projVec.z < -1;
      if (isBehind) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      const x = (projVec.x * 0.5 + 0.5) * w;
      const y = (-projVec.y * 0.5 + 0.5) * h;
      const inBounds = x > -60 && x < w + 60 && y > -40 && y < h + 40;
      el.style.opacity = inBounds ? '1' : '0';
      el.style.pointerEvents = inBounds ? 'auto' : 'none';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    });
  };

  const handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(selectableMeshes, false);
    if (hits.length > 0) {
      const assetId = hits[0].object.userData.assetId as string | undefined;
      const found = NEIGHBORHOOD_ASSETS.find((a) => a.id === assetId);
      if (found) {
        selectAndHighlight(found);
        return;
      }
    }
    selectionRing.visible = false;
    onSelectAsset?.(null);
  };

  let lastHoveredId: string | null = null;
  const handlePointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(selectableMeshes, false);
    if (hits.length > 0) {
      renderer.domElement.style.cursor = 'pointer';
      const assetId = hits[0].object.userData.assetId as string | undefined;
      const found = NEIGHBORHOOD_ASSETS.find((a) => a.id === assetId) ?? null;
      if (found) {
        lastHoveredId = found.id;
        onHoverAsset?.(found, { x: e.clientX, y: e.clientY });
        return;
      }
    }
    renderer.domElement.style.cursor = 'grab';
    if (lastHoveredId !== null) {
      lastHoveredId = null;
      onHoverAsset?.(null, null);
    }
  };

  const handlePointerLeave = () => {
    if (lastHoveredId !== null) {
      lastHoveredId = null;
      onHoverAsset?.(null, null);
    }
  };

  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  renderer.domElement.addEventListener('pointerup', handlePointerUp);
  renderer.domElement.addEventListener('pointermove', handlePointerMove);
  renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);

  // --- Animation Loop ---
  const clock = new THREE.Clock();
  let animId = 0;

  const animate = () => {
    animId = requestAnimationFrame(animate);
    if (document.hidden) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (!reducedMotion) {
      for (const d of droplets) {
        const u = (((elapsed * 1.05 + d.phase) % 1) + 1) % 1;
        const r = u * d.radius;
        const y = 2.74 + Math.sin(u * Math.PI) * d.peak - u * u * 2.02;
        d.mesh.position.set(Math.cos(d.angle) * r, Math.max(0.7, y), Math.sin(d.angle) * r);
      }

      const ripplePhase = (elapsed * 0.65) % 1;
      const rippleScale = 0.7 + ripplePhase * 3.4;
      rippleRing.scale.set(rippleScale, rippleScale, 1);
      (rippleRing.material as THREE.MeshBasicMaterial).opacity = (1 - ripplePhase) * 0.45;

      for (const c of clouds) {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 130) c.mesh.position.x = -130;
      }

      // Gently spin BESS top HVAC chiller cooling fans
      for (const fan of coolingFans) {
        fan.rotation.y += dt * 4.5;
      }

      cruisingCar.position.x += 4.4 * dt;
      if (cruisingCar.position.x > 76) cruisingCar.position.x = -76;

      if (flowGroup.visible) {
        for (const p of energyPulses) {
          const t = (elapsed * p.speed + p.offset) % 1;
          p.curve.getPointAt(t, p.mesh.position);
        }
      }

      if (selectionRing.visible) {
        const s = 1 + Math.sin(elapsed * 3.2) * 0.04;
        selectionRing.scale.set(s, s, 1);
      }
    }

    if (flyTarget) {
      camera.position.lerp(flyTarget.pos, 0.065);
      controls.target.lerp(flyTarget.lookAt, 0.065);
      if (
        camera.position.distanceTo(flyTarget.pos) < 0.25 &&
        controls.target.distanceTo(flyTarget.lookAt) < 0.25
      ) {
        flyTarget = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);
    updateProjectedPins();
  };

  animate();

  return {
    setTimeOfDay: applyTimeOfDay,
    setSimulatedHour: applySimulatedHour,
    setShowFlows: (visible) => {
      flowGroup.visible = visible;
    },
    setAutoOrbit: (enabled) => {
      controls.autoRotate = enabled && !reducedMotion;
    },
    focusPreset: (preset) => {
      const cfg = CAMERA_PRESETS[preset];
      startCameraFly(cfg.pos, cfg.target);
    },
    focusAsset: (assetId) => {
      const asset = NEIGHBORHOOD_ASSETS.find((a) => a.id === assetId);
      if (!asset) return;
      selectAndHighlight(asset, true);
    },
    clearSelection: () => {
      selectionRing.visible = false;
      onSelectAsset?.(null);
    },
    registerPinElement: (assetId, el) => {
      if (el) pinElements.set(assetId, el);
      else pinElements.delete(assetId);
    },
    getAssets: () => NEIGHBORHOOD_ASSETS,
    dispose: () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);

      if (envRenderTarget) envRenderTarget.dispose();
      pmremGenerator.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      disposableTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

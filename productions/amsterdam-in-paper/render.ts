import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ProductionRenderer, RenderContext } from '../../src/renderer/types';
import { detectSoftwareWebGL } from '../../src/adapters';
import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  mulberry32,
  seg,
  springPop,
} from '../../src/renderer/math';
import {
  AMSTERDAM_PALETTE,
  CANAL_HOUSES,
  TITLE_OVERLAYS,
  TREE_POSITIONS,
  type CanalHouseSpec,
} from './scenes';

function createPaperTexture(baseHex: string, seed = 42, addBrick = false): THREE.CanvasTexture {
  const size = 256;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(seed);
  // Tactile cotton paper fibers
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 8;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(20,18,16,0.06)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  if (addBrick) {
    ctx.strokeStyle = 'rgba(244,239,228,0.14)';
    ctx.lineWidth = 1;
    const rowH = 14;
    for (let y = 0; y < size; y += rowH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const offset = (Math.floor(y / rowH) % 2) * 16;
      for (let x = offset; x < size; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildCanalHouse(
  spec: CanalHouseSpec,
  anisotropy: number,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] },
  windowMaterials: THREE.MeshStandardMaterial[],
): THREE.Group {
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(spec.x, 0.04, spec.z);

  const tex = createPaperTexture(spec.color, Math.round(Math.abs(spec.x * 97 + spec.height * 31)), true);
  tex.anisotropy = anisotropy;
  disposables.textures.push(tex);

  const wallMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.86,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.trimColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#2B2C32',
    roughness: 0.9,
    metalness: 0.05,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#202A36',
    emissive: new THREE.Color(AMSTERDAM_PALETTE.windowGlow),
    emissiveIntensity: 0.05,
    roughness: 0.35,
    metalness: 0.15,
  });
  disposables.materials.push(wallMat, trimMat, roofMat, winMat);
  windowMaterials.push(winMat);

  // Main extruded building volume
  const bodyGeo = new THREE.BoxGeometry(spec.width, spec.height * 0.76, spec.depth);
  disposables.geometries.push(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, wallMat);
  body.position.y = (spec.height * 0.76) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  hingeGroup.add(body);

  // Distinctive Dutch Gable crown
  const gableBaseY = spec.height * 0.76;
  const gableH = spec.height * 0.24;
  const shape = new THREE.Shape();
  const hw = spec.width / 2;
  shape.moveTo(-hw, 0);
  if (spec.gableType === 'stepped') {
    shape.lineTo(-hw, gableH * 0.28);
    shape.lineTo(-hw * 0.68, gableH * 0.28);
    shape.lineTo(-hw * 0.68, gableH * 0.56);
    shape.lineTo(-hw * 0.36, gableH * 0.56);
    shape.lineTo(-hw * 0.36, gableH * 0.88);
    shape.lineTo(-hw * 0.18, gableH);
    shape.lineTo(hw * 0.18, gableH);
    shape.lineTo(hw * 0.36, gableH * 0.88);
    shape.lineTo(hw * 0.36, gableH * 0.56);
    shape.lineTo(hw * 0.68, gableH * 0.56);
    shape.lineTo(hw * 0.68, gableH * 0.28);
    shape.lineTo(hw, gableH * 0.28);
    shape.lineTo(hw, 0);
  } else if (spec.gableType === 'bell') {
    shape.lineTo(-hw, gableH * 0.18);
    shape.bezierCurveTo(-hw * 0.72, gableH * 0.22, -hw * 0.52, gableH * 0.85, -hw * 0.2, gableH);
    shape.lineTo(hw * 0.2, gableH);
    shape.bezierCurveTo(hw * 0.52, gableH * 0.85, hw * 0.72, gableH * 0.22, hw, gableH * 0.18);
    shape.lineTo(hw, 0);
  } else if (spec.gableType === 'neck') {
    shape.lineTo(-hw, gableH * 0.2);
    shape.lineTo(-hw * 0.42, gableH * 0.24);
    shape.lineTo(-hw * 0.42, gableH * 0.88);
    shape.quadraticCurveTo(0, gableH * 1.15, hw * 0.42, gableH * 0.88);
    shape.lineTo(hw * 0.42, gableH * 0.24);
    shape.lineTo(hw, gableH * 0.2);
    shape.lineTo(hw, 0);
  } else {
    shape.lineTo(0, gableH);
    shape.lineTo(hw, 0);
  }
  shape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: spec.depth * 0.32, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  disposables.geometries.push(gableGeo);
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);
  gableMesh.position.set(0, gableBaseY, spec.depth * 0.18);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  hingeGroup.add(gableMesh);

  // Hoist beam & white cornice trim
  const corniceGeo = new THREE.BoxGeometry(spec.width + 0.08, 0.07, spec.depth + 0.08);
  const beamGeo = new THREE.BoxGeometry(0.06, 0.06, 0.35);
  const roofGeo = new THREE.BoxGeometry(spec.width * 0.94, 0.09, spec.depth * 0.85);
  disposables.geometries.push(corniceGeo, beamGeo, roofGeo);

  const cornice = new THREE.Mesh(corniceGeo, trimMat);
  cornice.position.set(0, gableBaseY, 0.02);
  hingeGroup.add(cornice);

  const beam = new THREE.Mesh(beamGeo, trimMat);
  beam.position.set(0, gableBaseY + gableH * 0.82, spec.depth * 0.56);
  hingeGroup.add(beam);

  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, gableBaseY + 0.06, -0.05);
  hingeGroup.add(roof);

  // Multi-pane windows & front steps
  const winW = (spec.width * 0.68) / spec.windowsCols;
  const winH = (gableBaseY * 0.58) / spec.windowsRows;
  const frameGeo = new THREE.BoxGeometry(winW * 0.84, winH * 0.86, 0.05);
  const paneGeo = new THREE.BoxGeometry(winW * 0.68, winH * 0.7, 0.06);
  disposables.geometries.push(frameGeo, paneGeo);

  for (let r = 0; r < spec.windowsRows; r++) {
    for (let c = 0; c < spec.windowsCols; c++) {
      const wx = -spec.width * 0.34 + (c + 0.5) * winW;
      const wy = 0.62 + r * (winH * 1.16);
      if (wy + winH * 0.5 > gableBaseY - 0.1) continue;
      const frame = new THREE.Mesh(frameGeo, trimMat);
      frame.position.set(wx, wy, spec.depth / 2 + 0.01);
      const pane = new THREE.Mesh(paneGeo, winMat);
      pane.position.set(wx, wy, spec.depth / 2 + 0.015);
      hingeGroup.add(frame, pane);
    }
  }

  // Front entrance door + stoop
  const doorGeo = new THREE.BoxGeometry(0.28, 0.48, 0.06);
  const stoopGeo = new THREE.BoxGeometry(0.42, 0.12, 0.24);
  disposables.geometries.push(doorGeo, stoopGeo);
  const door = new THREE.Mesh(doorGeo, trimMat);
  door.position.set(-spec.width * 0.24, 0.26, spec.depth / 2 + 0.015);
  const stoop = new THREE.Mesh(stoopGeo, trimMat);
  stoop.position.set(-spec.width * 0.24, 0.06, spec.depth / 2 + 0.12);
  hingeGroup.add(door, stoop);

  return hingeGroup;
}

export function createRenderer(): ProductionRenderer {
  let webglRenderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let overlayCanvas: HTMLCanvasElement | null = null;
  let overlayCtx: CanvasRenderingContext2D | null = null;

  let coverPivot: THREE.Group | null = null;
  let bridgePivot: THREE.Group | null = null;
  let boatGroup: THREE.Group | null = null;
  let bikeGroup: THREE.Group | null = null;
  let keyLight: THREE.DirectionalLight | null = null;
  let hemiLight: THREE.HemisphereLight | null = null;
  const housePivots: Array<{ group: THREE.Group; delay: number }> = [];
  const treePivots: Array<{ group: THREE.Group; delay: number }> = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];

  const disposables = {
    geometries: [] as THREE.BufferGeometry[],
    materials: [] as THREE.Material[],
    textures: [] as THREE.Texture[],
  };

  let curW = 1280;
  let curH = 720;
  const dayColor = new THREE.Color('#FFF6E3');
  const duskColor = new THREE.Color('#FF9F5A');
  const nightSky = new THREE.Color('#131926');
  const warmDeskBg = new THREE.Color('#1A181E');
  const tmpColor = new THREE.Color();

  return {
    adapterId: 'threejs',

    initialize(context: RenderContext) {
      curW = context.width;
      curH = context.height;
      const isSoft = detectSoftwareWebGL();

      webglRenderer = new THREE.WebGLRenderer({
        canvas: context.canvas,
        antialias: !isSoft,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      webglRenderer.outputColorSpace = THREE.SRGBColorSpace;
      webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      webglRenderer.toneMappingExposure = 1.08;
      webglRenderer.setPixelRatio(isSoft || context.isExporting ? 1 : Math.min(window.devicePixelRatio, 2));
      webglRenderer.setSize(curW, curH, false);
      webglRenderer.shadowMap.enabled = !isSoft;
      webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

      scene = new THREE.Scene();
      scene.background = warmDeskBg.clone();
      scene.fog = new THREE.FogExp2('#181820', 0.024);

      const pmrem = new THREE.PMREMGenerator(webglRenderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      disposables.textures.push(envTex);
      pmrem.dispose();

      camera = new THREE.PerspectiveCamera(36, curW / curH, 0.1, 120);
      camera.position.set(0, 6.8, 12.2);
      camera.lookAt(0, 1.0, 0);

      // Balanced studio 3-point lighting
      hemiLight = new THREE.HemisphereLight('#DCEBFF', '#52443A', 0.95);
      scene.add(hemiLight);

      keyLight = new THREE.DirectionalLight('#FFF6E3', 2.4);
      keyLight.position.set(9, 13, 8);
      keyLight.castShadow = !isSoft;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
      Object.assign(keyLight.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 45 });
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#86B8E8', 0.75);
      rimLight.position.set(-9, 6, -8);
      scene.add(rimLight);

      const maxAniso = Math.min(8, webglRenderer.capabilities.getMaxAnisotropy());

      // Studio drafting table surface
      const tableTex = createPaperTexture('#211E22', 11);
      tableTex.anisotropy = maxAniso;
      disposables.textures.push(tableTex);
      const tableMat = new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.9, metalness: 0.05 });
      const tableGeo = new THREE.PlaneGeometry(48, 36);
      disposables.materials.push(tableMat);
      disposables.geometries.push(tableGeo);
      const table = new THREE.Mesh(tableGeo, tableMat);
      table.rotation.x = -Math.PI / 2;
      table.position.y = -0.22;
      table.receiveShadow = true;
      scene.add(table);

      // Book base board & open ivory spread
      const paperTex = createPaperTexture(AMSTERDAM_PALETTE.paperBase, 77);
      paperTex.anisotropy = maxAniso;
      const linenTex = createPaperTexture(AMSTERDAM_PALETTE.linenCover, 91);
      linenTex.anisotropy = maxAniso;
      disposables.textures.push(paperTex, linenTex);

      const linenMat = new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.85, metalness: 0.04 });
      const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.88, metalness: 0.01 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#D9A74A', roughness: 0.35, metalness: 0.7 });
      disposables.materials.push(linenMat, paperMat, goldMat);

      const baseBoardGeo = new THREE.BoxGeometry(13.2, 0.18, 8.2);
      const spreadGeo = new THREE.BoxGeometry(12.6, 0.08, 7.6);
      const spineGeo = new THREE.BoxGeometry(0.24, 0.1, 7.64);
      disposables.geometries.push(baseBoardGeo, spreadGeo, spineGeo);

      const baseBoard = new THREE.Mesh(baseBoardGeo, linenMat);
      baseBoard.position.y = -0.11;
      baseBoard.receiveShadow = true;
      baseBoard.castShadow = true;
      scene.add(baseBoard);

      const spread = new THREE.Mesh(spreadGeo, paperMat);
      spread.position.y = 0.01;
      spread.receiveShadow = true;
      scene.add(spread);

      const spineCrease = new THREE.Mesh(spineGeo, new THREE.MeshStandardMaterial({ color: '#D7CEBE', roughness: 0.92 }));
      spineCrease.position.set(0, 0.02, 0);
      disposables.materials.push(spineCrease.material);
      scene.add(spineCrease);

      // Hinged front linen cover (swings open at start, closes at end)
      coverPivot = new THREE.Group();
      coverPivot.position.set(-6.5, 0.08, 0);
      const coverMeshGeo = new THREE.BoxGeometry(13.1, 0.14, 8.1);
      const emblemGeo = new THREE.RingGeometry(0.9, 1.05, 32);
      disposables.geometries.push(coverMeshGeo, emblemGeo);
      const coverMesh = new THREE.Mesh(coverMeshGeo, linenMat);
      coverMesh.position.set(6.55, 0.07, 0);
      coverMesh.castShadow = true;
      coverMesh.receiveShadow = true;
      const emblem = new THREE.Mesh(emblemGeo, goldMat);
      emblem.rotation.x = -Math.PI / 2;
      emblem.position.set(6.55, 0.15, 0);
      coverPivot.add(coverMesh, emblem);
      scene.add(coverPivot);

      // Canal water inlay (offset slightly above paper spread to avoid Z-fighting)
      const waterMat = new THREE.MeshStandardMaterial({
        color: AMSTERDAM_PALETTE.canalWater,
        roughness: 0.22,
        metalness: 0.25,
      });
      const quayMat = new THREE.MeshStandardMaterial({ color: '#C8BFB0', roughness: 0.85 });
      disposables.materials.push(waterMat, quayMat);

      const waterGeo = new THREE.BoxGeometry(12.2, 0.04, 2.35);
      const quayGeo = new THREE.BoxGeometry(12.2, 0.08, 0.32);
      disposables.geometries.push(waterGeo, quayGeo);

      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.set(0, 0.04, 0.92);
      water.receiveShadow = true;
      scene.add(water);

      const quayNorth = new THREE.Mesh(quayGeo, quayMat);
      quayNorth.position.set(0, 0.07, -0.35);
      quayNorth.receiveShadow = true;
      const quaySouth = new THREE.Mesh(quayGeo, quayMat);
      quaySouth.position.set(0, 0.07, 2.2);
      quaySouth.receiveShadow = true;
      scene.add(quayNorth, quaySouth);

      // Build 7 distinct stepped/bell/neck Dutch canal houses
      housePivots.length = 0;
      windowMaterials.length = 0;
      for (const spec of CANAL_HOUSES) {
        const house = buildCanalHouse(spec, maxAniso, disposables, windowMaterials);
        scene.add(house);
        housePivots.push({ group: house, delay: spec.delay });
      }

      // Layered folded paper trees
      treePivots.length = 0;
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#6E5542', roughness: 0.9 });
      const leafMat1 = new THREE.MeshStandardMaterial({ color: AMSTERDAM_PALETTE.treeGreen, roughness: 0.86 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: AMSTERDAM_PALETTE.treeSage, roughness: 0.86 });
      disposables.materials.push(trunkMat, leafMat1, leafMat2);
      const trunkGeo = new THREE.CylinderGeometry(0.05, 0.07, 0.55, 8);
      const crownGeo = new THREE.ConeGeometry(0.38, 0.95, 6);
      disposables.geometries.push(trunkGeo, crownGeo);

      for (const tp of TREE_POSITIONS) {
        const tGroup = new THREE.Group();
        tGroup.position.set(tp.x, 0.06, tp.z);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 0.27;
        trunk.castShadow = true;
        const c1 = new THREE.Mesh(crownGeo, leafMat1);
        c1.position.y = 0.82;
        c1.castShadow = true;
        const c2 = new THREE.Mesh(crownGeo, leafMat2);
        c2.position.y = 1.18;
        c2.scale.set(0.75, 0.78, 0.75);
        c2.castShadow = true;
        tGroup.add(trunk, c1, c2);
        tGroup.scale.setScalar(tp.scale);
        scene.add(tGroup);
        treePivots.push({ group: tGroup, delay: tp.delay });
      }

      // Central Arched Stone Canal Bridge (Composite ExtrudeGeometry + railings + lanterns)
      bridgePivot = new THREE.Group();
      bridgePivot.position.set(-0.2, 0.05, 0.92);
      const bridgeShape = new THREE.Shape();
      bridgeShape.moveTo(-0.55, 0);
      bridgeShape.lineTo(-0.55, 0.42);
      bridgeShape.quadraticCurveTo(0, 0.95, 0.55, 0.42);
      bridgeShape.lineTo(0.55, 0);
      bridgeShape.lineTo(0.35, 0);
      bridgeShape.quadraticCurveTo(0, 0.55, -0.35, 0);
      bridgeShape.closePath();

      const bridgeArchGeo = new THREE.ExtrudeGeometry(bridgeShape, { depth: 2.8, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
      bridgeArchGeo.center();
      const bridgeMat = new THREE.MeshStandardMaterial({ color: AMSTERDAM_PALETTE.stoneBridge, roughness: 0.82 });
      const railMat = new THREE.MeshStandardMaterial({ color: '#27313D', roughness: 0.5, metalness: 0.45 });
      disposables.geometries.push(bridgeArchGeo);
      disposables.materials.push(bridgeMat, railMat);

      const bridgeArch = new THREE.Mesh(bridgeArchGeo, bridgeMat);
      bridgeArch.position.y = 0.44;
      bridgeArch.castShadow = true;
      bridgeArch.receiveShadow = true;
      bridgePivot.add(bridgeArch);

      const postGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8);
      const lampGeo = new THREE.SphereGeometry(0.06, 10, 10);
      const lampMat = new THREE.MeshStandardMaterial({
        color: '#FFF1C8',
        emissive: new THREE.Color('#FFB948'),
        emissiveIntensity: 0.9,
      });
      disposables.geometries.push(postGeo, lampGeo);
      disposables.materials.push(lampMat);

      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, railMat);
        post.position.set(side * 0.45, 0.96, 0);
        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.set(side * 0.45, 1.18, 0);
        bridgePivot.add(post, lamp);
      }
      scene.add(bridgePivot);

      // Composite Miniature Paper Canal Boat (hull + deck + cabin + warm bow lantern)
      boatGroup = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({ color: '#6E402C', roughness: 0.8 });
      const cabinMat = new THREE.MeshStandardMaterial({ color: '#F3ECE0', roughness: 0.82 });
      disposables.materials.push(hullMat, cabinMat);
      const hullGeo = new THREE.BoxGeometry(1.35, 0.18, 0.48);
      const bowGeo = new THREE.ConeGeometry(0.24, 0.38, 4);
      const cabinGeo = new THREE.BoxGeometry(0.72, 0.24, 0.36);
      disposables.geometries.push(hullGeo, bowGeo, cabinGeo);

      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.14;
      hull.castShadow = true;
      const bow = new THREE.Mesh(bowGeo, hullMat);
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.x = Math.PI / 4;
      bow.position.set(0.84, 0.14, 0);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.set(-0.08, 0.33, 0);
      cabin.castShadow = true;
      const boatLamp = new THREE.Mesh(lampGeo, lampMat);
      boatLamp.scale.setScalar(0.7);
      boatLamp.position.set(0.65, 0.3, 0);
      boatGroup.add(hull, bow, cabin, boatLamp);
      boatGroup.position.set(-5.2, 0.04, 1.15);
      scene.add(boatGroup);

      // Composite Dutch Red Bicycle crossing the quay
      bikeGroup = new THREE.Group();
      const bikeRedMat = new THREE.MeshStandardMaterial({ color: AMSTERDAM_PALETTE.bicycleRed, roughness: 0.42, metalness: 0.25 });
      const tireMat = new THREE.MeshStandardMaterial({ color: '#1C1E22', roughness: 0.85 });
      disposables.materials.push(bikeRedMat, tireMat);
      const wheelGeo = new THREE.TorusGeometry(0.16, 0.025, 8, 20);
      const frameBarGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6);
      disposables.geometries.push(wheelGeo, frameBarGeo);

      const rearW = new THREE.Mesh(wheelGeo, tireMat);
      rearW.position.set(-0.22, 0.18, 0);
      const frontW = new THREE.Mesh(wheelGeo, tireMat);
      frontW.position.set(0.22, 0.18, 0);
      const topTube = new THREE.Mesh(frameBarGeo, bikeRedMat);
      topTube.rotation.z = Math.PI / 2;
      topTube.position.set(0, 0.34, 0);
      const seatTube = new THREE.Mesh(frameBarGeo, bikeRedMat);
      seatTube.scale.y = 0.72;
      seatTube.position.set(-0.1, 0.28, 0);
      bikeGroup.add(rearW, frontW, topTube, seatTube);
      bikeGroup.position.set(-5.5, 0.11, -0.35);
      scene.add(bikeGroup);

      // Dedicated 2D typography HUD overlay canvas for titles & export compositing
      overlayCanvas = document.createElement('canvas');
      overlayCanvas.width = curW;
      overlayCanvas.height = curH;
      if (!context.isExporting) {
        overlayCanvas.style.position = 'absolute';
        overlayCanvas.style.inset = '0';
        overlayCanvas.style.width = '100%';
        overlayCanvas.style.height = '100%';
        overlayCanvas.style.pointerEvents = 'none';
        context.container.appendChild(overlayCanvas);
      }
      overlayCtx = overlayCanvas.getContext('2d');
    },

    renderFrame(time: number) {
      if (!webglRenderer || !scene || !camera) return;

      // 1. Book Cover Opening (0..6.5s) and Closing (37.5..41.5s)
      const openU = easeInOutCubic(seg(time, 0.4, 5.8));
      const closeU = easeInOutCubic(seg(time, 37.5, 41.2));
      const bookOpen = clamp(openU * (1 - closeU));
      if (coverPivot) {
        coverPivot.rotation.z = lerp(0, Math.PI * 0.985, bookOpen);
        coverPivot.visible = bookOpen < 0.995 || closeU > 0.01;
      }

      // 2. Staggered Architectural Folding (unfolds 6.2..16s, folds down 35.8..38.8s)
      const foldOut = easeInOutCubic(seg(time, 35.8, 38.6));
      for (const item of housePivots) {
        const startT = 5.4 + item.delay * 7.2;
        const popU = springPop(seg(time, startT, startT + 3.2), 5.6, 8.2);
        const active = clamp(popU * (1 - foldOut));
        // Hinged flat on the paper (-PI/2) -> upright (0)
        item.group.rotation.x = lerp(-Math.PI / 2, 0, active);
        item.group.scale.y = Math.max(0.001, active);
        item.group.visible = active > 0.015;
      }

      for (const tree of treePivots) {
        const startT = 8.0 + tree.delay * 6.5;
        const popU = springPop(seg(time, startT, startT + 2.4), 6.2, 9.0);
        const active = clamp(popU * (1 - foldOut));
        tree.group.rotation.x = lerp(-Math.PI / 2, 0, active);
        tree.group.visible = active > 0.015;
      }

      if (bridgePivot) {
        const bPop = springPop(seg(time, 12.8, 16.5), 5.4, 7.6);
        const bActive = clamp(bPop * (1 - foldOut));
        bridgePivot.scale.y = Math.max(0.001, bActive);
        bridgePivot.visible = bActive > 0.015;
      }

      // 3. Living Canal Motion: Boat gliding & Dutch cyclist riding along quay
      if (boatGroup) {
        const boatU = easeInOutCubic(seg(time, 16.5, 35.0));
        boatGroup.position.x = lerp(-5.6, 5.2, boatU);
        boatGroup.position.z = 1.05 + Math.sin(time * 1.4) * 0.08;
        boatGroup.rotation.z = Math.sin(time * 2.3) * 0.025;
        boatGroup.visible = time > 15.5 && time < 36.2;
      }

      if (bikeGroup) {
        const bikeU = easeInOutCubic(seg(time, 20.0, 33.0));
        bikeGroup.position.x = lerp(-5.5, 5.4, bikeU);
        bikeGroup.position.y = 0.11 + Math.abs(Math.sin(time * 9.0)) * 0.015;
        bikeGroup.visible = time > 19.5 && time < 34.0;
      }

      // 4. Golden Hour -> Twilight Atmosphere & Cutout Window Glow
      const twilightU = easeInOutCubic(seg(time, 23.0, 35.0));
      if (keyLight && hemiLight) {
        keyLight.color.copy(dayColor).lerp(duskColor, twilightU);
        keyLight.intensity = lerp(2.45, 1.35, twilightU);
        keyLight.position.set(lerp(9, -7, twilightU), lerp(13, 6.5, twilightU), lerp(8, 6, twilightU));
        hemiLight.intensity = lerp(0.98, 0.52, twilightU);
      }
      tmpColor.copy(warmDeskBg).lerp(nightSky, twilightU * 0.8);
      scene.background = tmpColor;

      const glowIntensity = lerp(0.06, 2.1, easeOutCubic(seg(time, 25.0, 34.0))) * (1 - foldOut);
      for (let i = 0; i < windowMaterials.length; i++) {
        const flicker = 0.92 + 0.08 * Math.sin(time * 2.1 + i * 1.7);
        windowMaterials[i].emissiveIntensity = glowIntensity * flicker;
      }

      // 5. Motivated Cinematic Camera Trajectory
      const camPhase1 = easeInOutCubic(seg(time, 0, 10));
      const camPhase2 = easeInOutCubic(seg(time, 10, 22));
      const camPhase3 = easeInOutCubic(seg(time, 22, 34));
      const camPhase4 = easeInOutCubic(seg(time, 34, 42));

      let cx = lerp(-3.6, -1.8, camPhase1);
      cx = lerp(cx, 2.8, camPhase2);
      cx = lerp(cx, -2.4, camPhase3);
      cx = lerp(cx, 0.0, camPhase4);

      let cy = lerp(8.6, 5.2, camPhase1);
      cy = lerp(cy, 3.8, camPhase2);
      cy = lerp(cy, 4.4, camPhase3);
      cy = lerp(cy, 8.8, camPhase4);

      let cz = lerp(13.2, 9.8, camPhase1);
      cz = lerp(cz, 8.2, camPhase2);
      cz = lerp(cz, 9.2, camPhase3);
      cz = lerp(cz, 13.0, camPhase4);

      camera.position.set(cx, cy, cz);
      camera.lookAt(lerp(0, 0.2, camPhase2) * (1 - camPhase4), lerp(0.4, 1.35, camPhase2) * (1 - camPhase4), -0.3);

      webglRenderer.render(scene, camera);

      // Draw crisp editorial title overlay on internal 2D overlay canvas
      if (overlayCtx && overlayCanvas) {
        overlayCtx.clearRect(0, 0, curW, curH);
        for (const card of TITLE_OVERLAYS) {
          if (time < card.start || time > card.end) continue;
          const fadeIn = easeOutCubic(seg(time, card.start, card.start + 0.8));
          const fadeOut = 1 - easeOutCubic(seg(time, card.end - 0.8, card.end));
          const alpha = clamp(fadeIn * fadeOut);
          if (alpha <= 0.01) continue;

          overlayCtx.save();
          overlayCtx.globalAlpha = alpha;
          const pad = Math.round(curW * 0.055);
          const yPos = card.align === 'center' ? curH * 0.84 : curH * 0.85;
          const xPos = card.align === 'center' ? curW / 2 : pad;
          overlayCtx.textAlign = card.align;

          // Subtle gradient scrim for WCAG contrast
          const grad = overlayCtx.createLinearGradient(0, curH * 0.68, 0, curH);
          grad.addColorStop(0, 'rgba(9, 9, 11, 0)');
          grad.addColorStop(1, 'rgba(9, 9, 11, 0.68)');
          overlayCtx.fillStyle = grad;
          overlayCtx.fillRect(0, curH * 0.68, curW, curH * 0.32);

          overlayCtx.fillStyle = '#E5A93B';
          overlayCtx.font = `500 ${Math.round(curH * 0.019)}px "JetBrains Mono", monospace`;
          overlayCtx.fillText(card.kicker, xPos, yPos - curH * 0.048);

          overlayCtx.fillStyle = '#F4F4F0';
          overlayCtx.font = `600 ${Math.round(curH * 0.048)}px "Fraunces", Georgia, serif`;
          overlayCtx.fillText(card.title, xPos, yPos);
          overlayCtx.restore();
        }
      }
    },

    resize(width: number, height: number) {
      curW = width;
      curH = height;
      if (camera) {
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
      if (webglRenderer) {
        webglRenderer.setSize(width, height, false);
      }
      if (overlayCanvas) {
        overlayCanvas.width = width;
        overlayCanvas.height = height;
      }
    },

    captureCanvas(targetCanvas: HTMLCanvasElement) {
      const ctx = targetCanvas.getContext('2d');
      if (!ctx || !webglRenderer) return;
      ctx.drawImage(webglRenderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
      if (overlayCanvas) {
        ctx.drawImage(overlayCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
      }
    },

    dispose() {
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
      disposables.geometries.length = 0;
      disposables.materials.length = 0;
      disposables.textures.length = 0;
      housePivots.length = 0;
      treePivots.length = 0;
      windowMaterials.length = 0;
      if (webglRenderer) {
        webglRenderer.dispose();
        webglRenderer = null;
      }
      scene = null;
      camera = null;
      if (overlayCanvas) {
        overlayCanvas.remove();
        overlayCanvas = null;
      }
      overlayCtx = null;
    },
  };
}

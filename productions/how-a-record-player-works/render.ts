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
} from '../../src/renderer/math';
import { TURNTABLE_CALLOUTS } from './scenes';

function createWalnutTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#4B3222';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(551);
  for (let y = 0; y < 512; y += 2) {
    const shade = Math.sin(y * 0.08) * 14 + (rand() - 0.5) * 16;
    ctx.fillStyle = `rgb(${Math.round(75 + shade)}, ${Math.round(49 + shade * 0.65)}, ${Math.round(33 + shade * 0.45)})`;
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createVinylTexture(): THREE.CanvasTexture {
  const size = 512;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#101114';
  ctx.fillRect(0, 0, size, size);

  // Concentric analog microgrooves & track bands
  for (let r = 88; r < 252; r += 2) {
    const isBandGap = r === 136 || r === 182 || r === 222;
    ctx.strokeStyle = isBandGap ? 'rgba(255,255,255,0.16)' : r % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.4)';
    ctx.lineWidth = isBandGap ? 1.8 : 0.9;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Warm amber center record label
  ctx.fillStyle = '#D9933B';
  ctx.beginPath();
  ctx.arc(c, c, 84, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1B1C22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#18181D';
  ctx.textAlign = 'center';
  ctx.font = '700 18px "Bricolage Grotesque", sans-serif';
  ctx.fillText('CINEMA STUDIO', c, c - 26);
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('SIDE A · 33⅓ RPM', c, c + 36);

  // Spindle hole
  ctx.fillStyle = '#09090B';
  ctx.beginPath();
  ctx.arc(c, c, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRenderer(): ProductionRenderer {
  let webglRenderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let camera: THREE.PerspectiveCamera | null = null;
  let overlayCanvas: HTMLCanvasElement | null = null;
  let overlayCtx: CanvasRenderingContext2D | null = null;

  let plinthGroup: THREE.Group | null = null;
  let motorGroup: THREE.Group | null = null;
  let platterGroup: THREE.Group | null = null;
  let vinylGroup: THREE.Group | null = null;
  let tonearmAssembly: THREE.Group | null = null;
  let tonearmPivot: THREE.Group | null = null;
  let cartridgeMesh: THREE.Object3D | null = null;

  const disposables = {
    geometries: [] as THREE.BufferGeometry[],
    materials: [] as THREE.Material[],
    textures: [] as THREE.Texture[],
  };

  let curW = 1280;
  let curH = 720;
  const _proj = new THREE.Vector3();

  const projectToScreen = (obj: THREE.Object3D | null, fallbackX: number, fallbackY: number): [number, number] => {
    if (!obj || !camera) return [fallbackX, fallbackY];
    obj.getWorldPosition(_proj);
    _proj.project(camera);
    return [(_proj.x * 0.5 + 0.5) * curW, (-_proj.y * 0.5 + 0.5) * curH];
  };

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
      webglRenderer.toneMappingExposure = 1.12;
      webglRenderer.setPixelRatio(isSoft || context.isExporting ? 1 : Math.min(window.devicePixelRatio, 2));
      webglRenderer.setSize(curW, curH, false);
      webglRenderer.shadowMap.enabled = !isSoft;
      webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#0E1015');
      scene.fog = new THREE.FogExp2('#0E1015', 0.028);

      const pmrem = new THREE.PMREMGenerator(webglRenderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      disposables.textures.push(envTex);
      pmrem.dispose();

      camera = new THREE.PerspectiveCamera(34, curW / curH, 0.1, 100);
      camera.position.set(6.5, 5.2, 8.6);
      camera.lookAt(0, 0.6, 0);

      // Industrial 3-point studio lighting
      scene.add(new THREE.HemisphereLight('#DCEBFF', '#29221C', 0.85));
      const key = new THREE.DirectionalLight('#FFF5E4', 2.4);
      key.position.set(7, 11, 8);
      key.castShadow = !isSoft;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
      Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 32 });
      scene.add(key);

      const rim = new THREE.DirectionalLight('#6CA4D8', 1.1);
      rim.position.set(-8, 5, -7);
      scene.add(rim);

      const maxAniso = Math.min(8, webglRenderer.capabilities.getMaxAnisotropy());
      const walnutTex = createWalnutTexture();
      const vinylTex = createVinylTexture();
      walnutTex.anisotropy = maxAniso;
      vinylTex.anisotropy = maxAniso;
      disposables.textures.push(walnutTex, vinylTex);

      const walnutMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.56, metalness: 0.06 });
      const rubberMat = new THREE.MeshStandardMaterial({ color: '#1B1C20', roughness: 0.88, metalness: 0.05 });
      const aluminumMat = new THREE.MeshStandardMaterial({ color: '#D4D9E0', roughness: 0.22, metalness: 0.9 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#D6A64E', roughness: 0.28, metalness: 0.88 });
      const chromeMat = new THREE.MeshStandardMaterial({ color: '#E8ECF2', roughness: 0.14, metalness: 0.96 });
      const vinylMat = new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.26, metalness: 0.18 });
      const accentRedMat = new THREE.MeshStandardMaterial({ color: '#C94435', roughness: 0.35, metalness: 0.25 });
      disposables.materials.push(walnutMat, rubberMat, aluminumMat, brassMat, chromeMat, vinylMat, accentRedMat);

      // Subtle architectural floor grid plane
      const floorGeo = new THREE.PlaneGeometry(36, 36);
      const floorMat = new THREE.MeshStandardMaterial({ color: '#12141B', roughness: 0.92, metalness: 0.08 });
      disposables.geometries.push(floorGeo);
      disposables.materials.push(floorMat);
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.58;
      floor.receiveShadow = true;
      scene.add(floor);

      // === LAYER 1: WALNUT PLINTH & ISOLATION FEET ===
      plinthGroup = new THREE.Group();
      const plinthGeo = new THREE.BoxGeometry(6.8, 0.58, 5.2);
      const footGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.26, 20);
      const footRingGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.06, 20);
      const knobGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 20);
      disposables.geometries.push(plinthGeo, footGeo, footRingGeo, knobGeo);

      const plinthMesh = new THREE.Mesh(plinthGeo, walnutMat);
      plinthMesh.castShadow = true;
      plinthMesh.receiveShadow = true;
      plinthGroup.add(plinthMesh);

      for (const [fx, fz] of [[-2.75, -1.95], [2.75, -1.95], [-2.75, 1.95], [2.75, 1.95]]) {
        const foot = new THREE.Mesh(footGeo, rubberMat);
        foot.position.set(fx, -0.42, fz);
        const ring = new THREE.Mesh(footRingGeo, brassMat);
        ring.position.set(fx, -0.34, fz);
        plinthGroup.add(foot, ring);
      }

      // Power/RPM pitch dial on front-left corner
      const knob = new THREE.Mesh(knobGeo, aluminumMat);
      knob.position.set(-2.65, 0.38, 1.85);
      plinthGroup.add(knob);
      scene.add(plinthGroup);

      // === LAYER 2: SYNCHRONOUS MOTOR, BRASS PULLEY & DRIVE BELT ===
      motorGroup = new THREE.Group();
      const motorCanGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.42, 24);
      const pulleyGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 20);
      const subPlatterGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.16, 36);
      const spindleGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.72, 16);
      const beltCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-2.48, 0.44, -1.25),
          new THREE.Vector3(-1.3, 0.44, -0.98),
          new THREE.Vector3(0.45, 0.44, -0.78),
          new THREE.Vector3(0.55, 0.44, 0.35),
          new THREE.Vector3(-0.62, 0.44, 1.02),
          new THREE.Vector3(-1.82, 0.44, 0.22),
          new THREE.Vector3(-2.54, 0.44, -0.95),
        ],
        true,
      );
      const beltGeo = new THREE.TubeGeometry(beltCurve, 56, 0.032, 8, true);
      disposables.geometries.push(motorCanGeo, pulleyGeo, subPlatterGeo, spindleGeo, beltGeo);

      const motorCan = new THREE.Mesh(motorCanGeo, rubberMat);
      motorCan.position.set(-2.32, 0.22, -1.1);
      const pulley = new THREE.Mesh(pulleyGeo, brassMat);
      pulley.position.set(-2.32, 0.48, -1.1);
      const subPlatter = new THREE.Mesh(subPlatterGeo, aluminumMat);
      subPlatter.position.set(-0.62, 0.40, 0.0);
      const spindle = new THREE.Mesh(spindleGeo, chromeMat);
      spindle.position.set(-0.62, 0.66, 0.0);
      const belt = new THREE.Mesh(beltGeo, rubberMat);
      motorGroup.add(motorCan, pulley, subPlatter, spindle, belt);
      scene.add(motorGroup);

      // === LAYER 3: MACHINED ALUMINUM PLATTER ===
      platterGroup = new THREE.Group();
      platterGroup.position.set(-0.62, 0.56, 0);
      const platterGeo = new THREE.CylinderGeometry(2.12, 2.16, 0.24, 56);
      const strobeRimGeo = new THREE.TorusGeometry(2.14, 0.025, 10, 56);
      const matGeo = new THREE.CylinderGeometry(2.04, 2.04, 0.03, 48);
      disposables.geometries.push(platterGeo, strobeRimGeo, matGeo);

      const platterMesh = new THREE.Mesh(platterGeo, aluminumMat);
      platterMesh.castShadow = true;
      platterMesh.receiveShadow = true;
      const strobeRim = new THREE.Mesh(strobeRimGeo, brassMat);
      strobeRim.rotation.x = Math.PI / 2;
      const slipMat = new THREE.Mesh(matGeo, rubberMat);
      slipMat.position.y = 0.135;
      platterGroup.add(platterMesh, strobeRim, slipMat);
      scene.add(platterGroup);

      // === LAYER 4: 12-INCH VINYL LP ===
      vinylGroup = new THREE.Group();
      vinylGroup.position.set(-0.62, 0.72, 0);
      const vinylGeo = new THREE.CylinderGeometry(2.05, 2.05, 0.045, 56);
      disposables.geometries.push(vinylGeo);
      const vinylMesh = new THREE.Mesh(vinylGeo, vinylMat);
      vinylMesh.castShadow = true;
      vinylMesh.receiveShadow = true;
      vinylGroup.add(vinylMesh);
      scene.add(vinylGroup);

      // === LAYER 5 & 6: S-SHAPED TONEARM, GIMBAL & DIAMOND STYLUS CARTRIDGE ===
      tonearmAssembly = new THREE.Group();
      tonearmAssembly.position.set(2.38, 0.34, -1.42);

      const baseCollarGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.16, 28);
      const gimbalRingGeo = new THREE.TorusGeometry(0.32, 0.055, 12, 24);
      const pillarGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.62, 20);
      disposables.geometries.push(baseCollarGeo, gimbalRingGeo, pillarGeo);

      const baseCollar = new THREE.Mesh(baseCollarGeo, rubberMat);
      const pillar = new THREE.Mesh(pillarGeo, aluminumMat);
      pillar.position.y = 0.34;
      const gimbalRing = new THREE.Mesh(gimbalRingGeo, chromeMat);
      gimbalRing.position.y = 0.64;
      tonearmAssembly.add(baseCollar, pillar, gimbalRing);

      // Pivoting arm group (swings inward over record groove + lifts/drops)
      tonearmPivot = new THREE.Group();
      tonearmPivot.position.set(0, 0.64, 0);

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, -0.78),
        new THREE.Vector3(0, 0, 0.2),
        new THREE.Vector3(0.08, 0, 1.3),
        new THREE.Vector3(-0.24, 0, 2.35),
        new THREE.Vector3(-0.56, -0.04, 3.02),
      ]);
      const armTubeGeo = new THREE.TubeGeometry(armCurve, 36, 0.042, 12, false);
      const weightGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.42, 22);
      const headshellGeo = new THREE.BoxGeometry(0.24, 0.07, 0.42);
      const cartBodyGeo = new THREE.BoxGeometry(0.18, 0.14, 0.28);
      const stylusTipGeo = new THREE.ConeGeometry(0.032, 0.12, 8);
      disposables.geometries.push(armTubeGeo, weightGeo, headshellGeo, cartBodyGeo, stylusTipGeo);

      const armTube = new THREE.Mesh(armTubeGeo, chromeMat);
      armTube.castShadow = true;
      const counterWeight = new THREE.Mesh(weightGeo, brassMat);
      counterWeight.rotation.x = Math.PI / 2;
      counterWeight.position.set(0, 0, -0.64);
      const headshell = new THREE.Mesh(headshellGeo, rubberMat);
      headshell.position.set(-0.60, -0.04, 3.12);
      headshell.rotation.y = 0.36;

      const cartGroup = new THREE.Group();
      cartGroup.position.set(-0.62, -0.13, 3.16);
      cartGroup.rotation.y = 0.36;
      const cartBody = new THREE.Mesh(cartBodyGeo, accentRedMat);
      const stylusTip = new THREE.Mesh(stylusTipGeo, chromeMat);
      stylusTip.rotation.x = Math.PI;
      stylusTip.position.set(0, -0.1, 0.06);
      cartGroup.add(cartBody, stylusTip);
      cartridgeMesh = cartGroup;

      tonearmPivot.add(armTube, counterWeight, headshell, cartGroup);
      tonearmAssembly.add(tonearmPivot);
      scene.add(tonearmAssembly);

      // Technical HUD Overlay Canvas (mounted visibly in live preview and composited on export)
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

      // Explode factor: ramps up 9..16s, holds 16..24s, reassembles 24..30s
      const expUp = easeInOutCubic(seg(time, 9.0, 15.8));
      const expDown = easeInOutCubic(seg(time, 23.8, 29.4));
      const explode = clamp(expUp * (1 - expDown));

      if (plinthGroup) plinthGroup.position.y = lerp(0, -0.45, explode);
      if (motorGroup) motorGroup.position.y = lerp(0, 0.32, explode);
      if (platterGroup) {
        platterGroup.position.y = lerp(0.56, 1.65, explode);
        platterGroup.rotation.y = time * 1.85;
      }
      if (vinylGroup) {
        vinylGroup.position.y = lerp(0.72, 2.72, explode);
        // 33.3 RPM ~ 3.49 rad/s
        const spinActive = time < 9.5 ? 0.6 : time > 28.5 ? 3.49 : 0.85;
        vinylGroup.rotation.y = time * spinActive;
      }
      if (tonearmAssembly) {
        tonearmAssembly.position.y = lerp(0.34, 1.55, explode);
      }
      if (tonearmPivot) {
        // Swing arm over outer groove at 28.5..31.5s, cue stylus down at 31.2..32.6s
        const swingU = easeInOutCubic(seg(time, 28.5, 31.2));
        const dropU = easeInOutCubic(seg(time, 31.2, 32.5));
        const trackProgress = seg(time, 32.5, 44.0) * 0.14;
        tonearmPivot.rotation.y = lerp(0.08, 0.56 + trackProgress, swingU);
        tonearmPivot.rotation.x = lerp(0.09, 0.0, dropU);
      }

      // Cinematic Camera Orbit across 4 Acts
      const act1 = easeInOutCubic(seg(time, 0, 9.5));
      const act2 = easeInOutCubic(seg(time, 9.5, 24.0));
      const act3 = easeInOutCubic(seg(time, 24.0, 35.0));
      const act4 = easeInOutCubic(seg(time, 35.0, 44.0));

      const angle = lerp(-0.62, -0.25, act1) + lerp(0, 0.72, act2) + lerp(0, -0.48, act3) + lerp(0, 0.32, act4);
      const radius = lerp(10.8, 12.2, explode) * lerp(1.0, 0.62, act4);
      const camY = lerp(5.4, 6.2, explode) * lerp(1.0, 0.42, act4);
      const targetY = lerp(0.45, 1.25, explode) * (1 - act4 * 0.4);

      camera.position.set(Math.sin(angle) * radius, camY, Math.cos(angle) * radius);
      camera.lookAt(lerp(0.15, 0.65, act4), targetY, lerp(0, 0.85, act4));
      camera.updateMatrixWorld();

      webglRenderer.render(scene, camera);

      // Technical Callout HUD & Title Overlay
      if (overlayCtx && overlayCanvas) {
        const ctx = overlayCtx;
        ctx.clearRect(0, 0, curW, curH);

        // Opening Title Card (0.5..6.8s)
        const titleA = easeOutCubic(seg(time, 0.6, 1.6)) * (1 - easeOutCubic(seg(time, 6.0, 7.2)));
        if (titleA > 0.01) {
          ctx.save();
          ctx.globalAlpha = titleA;
          ctx.fillStyle = '#E5A93B';
          ctx.font = `500 ${Math.round(curH * 0.02)}px "JetBrains Mono", monospace`;
          ctx.fillText('EXPLODED TEARDOWN  ·  CIN-05', curW * 0.055, curH * 0.80);
          ctx.fillStyle = '#F4F4F0';
          ctx.font = `600 ${Math.round(curH * 0.055)}px "Bricolage Grotesque", sans-serif`;
          ctx.fillText('How a Record Player Works', curW * 0.055, curH * 0.875);
          ctx.restore();
        }

        // Precision Leader-Line Callouts during Exploded Teardown (11..27s)
        const hudA = easeOutCubic(seg(time, 11.2, 13.4)) * (1 - easeOutCubic(seg(time, 25.0, 27.2)));
        if (hudA > 0.01) {
          const anchors: Array<[number, number]> = [
            projectToScreen(vinylGroup, curW * 0.45, curH * 0.26),
            projectToScreen(platterGroup, curW * 0.45, curH * 0.48),
            projectToScreen(motorGroup, curW * 0.38, curH * 0.66),
            projectToScreen(tonearmAssembly, curW * 0.68, curH * 0.34),
            projectToScreen(cartridgeMesh, curW * 0.64, curH * 0.52),
            projectToScreen(plinthGroup, curW * 0.55, curH * 0.72),
          ];

          ctx.save();
          ctx.globalAlpha = hudA;
          TURNTABLE_CALLOUTS.forEach((c, idx) => {
            const [ax, ay] = anchors[idx];
            const isLeft = c.side === 'left';
            const labelX = isLeft ? curW * 0.05 : curW * 0.95;
            const labelY = curH * c.screenYRatio;
            const elbowX = isLeft ? curW * 0.25 : curW * 0.75;

            ctx.strokeStyle = 'rgba(229, 169, 59, 0.68)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(elbowX, labelY);
            ctx.lineTo(isLeft ? labelX + curW * 0.16 : labelX - curW * 0.16, labelY);
            ctx.stroke();

            ctx.fillStyle = '#E5A93B';
            ctx.beginPath();
            ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.textAlign = isLeft ? 'left' : 'right';
            ctx.fillStyle = '#E5A93B';
            ctx.font = `500 ${Math.round(curH * 0.017)}px "JetBrains Mono", monospace`;
            ctx.fillText(`${c.code}  ${c.label}`, labelX, labelY - 5);
            ctx.fillStyle = 'rgba(244, 244, 240, 0.68)';
            ctx.font = `400 ${Math.round(curH * 0.015)}px "JetBrains Mono", monospace`;
            ctx.fillText(c.spec, labelX, labelY + 14);
          });
          ctx.restore();
        }

        // Macro Stylus Playback Readout (35..43.5s)
        const playA = easeOutCubic(seg(time, 35.0, 36.4)) * (1 - easeOutCubic(seg(time, 42.5, 43.8)));
        if (playA > 0.01) {
          ctx.save();
          ctx.globalAlpha = playA;
          ctx.fillStyle = '#E5A93B';
          ctx.font = `500 ${Math.round(curH * 0.018)}px "JetBrains Mono", monospace`;
          ctx.fillText('ANALOG TRANSDUCTION  ·  33⅓ RPM LOCKED', curW * 0.055, curH * 0.82);
          ctx.fillStyle = '#F4F4F0';
          ctx.font = `600 ${Math.round(curH * 0.042)}px "Bricolage Grotesque", sans-serif`;
          ctx.fillText('Groove Vibration → Magnetic Flux → Sound', curW * 0.055, curH * 0.885);
          ctx.restore();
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
      if (webglRenderer) webglRenderer.setSize(width, height, false);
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
      if (overlayCanvas) {
        overlayCanvas.remove();
        overlayCanvas = null;
      }
      overlayCtx = null;
      if (webglRenderer) {
        webglRenderer.dispose();
        webglRenderer = null;
      }
      scene = null;
      camera = null;
    },
  };
}

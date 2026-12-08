import type { AdapterId } from '../renderer/types';

export interface AdapterDescriptor {
  id: AdapterId;
  name: string;
  description: string;
  supportsMp4Export: boolean;
  gpuAccelerated: boolean;
}

export const RENDERER_ADAPTERS: Record<AdapterId, AdapterDescriptor> = {
  canvas2d: {
    id: 'canvas2d',
    name: 'HTML5 Canvas 2D',
    description: 'Deterministic procedural illustration, brushwork, silkscreen layers, typography, and classic character animation.',
    supportsMp4Export: true,
    gpuAccelerated: false,
  },
  threejs: {
    id: 'threejs',
    name: 'Three.js WebGL 3D',
    description: 'Physically based 3D staging with RoomEnvironment reflections, procedural geometry, and hinged kinematics.',
    supportsMp4Export: true,
    gpuAccelerated: true,
  },
  webgl: {
    id: 'webgl',
    name: 'WebGL2 / GLSL Shaders',
    description: 'Fragment shader lighting, double-exposure compositing, phosphor CRT post-processing, and fluid fields.',
    supportsMp4Export: true,
    gpuAccelerated: true,
  },
  svg: {
    id: 'svg',
    name: 'SVG Vector Stage',
    description: 'Crisp resolution-independent vector paths, diagrams, and infinite scale zooms with rasterized export.',
    supportsMp4Export: true,
    gpuAccelerated: false,
  },
  'html-css': {
    id: 'html-css',
    name: 'HTML & CSS Stage',
    description: 'Editorial typography and DOM-driven interface staging synchronized to absolute time.',
    supportsMp4Export: false,
    gpuAccelerated: false,
  },
  'upstream-iframe': {
    id: 'upstream-iframe',
    name: 'Upstream Lemo-Opuscar Adapter',
    description: 'Executes genuine MIT-licensed Lemo-Opuscar window.render(t) demos inside a same-origin stage.',
    supportsMp4Export: true,
    gpuAccelerated: true,
  },
};

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

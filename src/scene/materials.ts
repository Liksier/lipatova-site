import * as THREE from 'three';

/**
 * Общие материалы и процедурные текстуры. Создаются один раз на всё приложение
 * (синглтоны переиспользуются, поэтому не «текут»); disposeMaterials() — для HMR/размонтирования.
 */

function noiseCanvas(size: number, base: [number, number, number], variance: number, speckle = 0.0) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  // value-noise в 2 октавы + мелкий шум
  const grid = (s: number) => {
    const g = new Float32Array((s + 1) * (s + 1));
    for (let i = 0; i < g.length; i++) g[i] = Math.random();
    return g;
  };
  const oct = [
    { s: 8, g: grid(8), w: 0.55 },
    { s: 32, g: grid(32), w: 0.3 },
  ];
  const sample = (o: { s: number; g: Float32Array }, x: number, y: number) => {
    const fx = (x / size) * o.s;
    const fy = (y / size) * o.s;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const w = o.s + 1;
    const a = o.g[iy * w + ix];
    const b = o.g[iy * w + ((ix + 1) % o.s)];
    const cc = o.g[((iy + 1) % o.s) * w + ix];
    const d = o.g[((iy + 1) % o.s) * w + ((ix + 1) % o.s)];
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let n = 0;
      for (const o of oct) n += sample(o, x, y) * o.w;
      n += Math.random() * 0.15;
      if (speckle && Math.random() < speckle) n -= 0.35;
      const k = 1 + (n - 0.5) * variance;
      const i = (y * size + x) * 4;
      img.data[i] = Math.min(255, base[0] * k);
      img.data[i + 1] = Math.min(255, base[1] * k);
      img.data[i + 2] = Math.min(255, base[2] * k);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function stripeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#16171a';
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = '#ffc20e';
  for (let x = -32; x < 160; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 32);
    ctx.lineTo(x + 16, 32);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 16, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const textures = {
  ground: noiseCanvas(512, [120, 102, 80], 0.55, 0.01),
  sand: noiseCanvas(256, [222, 184, 122], 0.35, 0.02),
  stripes: stripeTexture(),
};
textures.ground.repeat.set(36, 36);
textures.sand.repeat.set(3, 3);

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

export const mats = {
  yellow: std({ color: '#f2b30a', roughness: 0.42, metalness: 0.25 }),
  yellowDirty: std({ color: '#c9950f', roughness: 0.65, metalness: 0.15 }),
  steel: std({ color: '#2a2c30', roughness: 0.5, metalness: 0.65 }),
  steelLight: std({ color: '#6b6f75', roughness: 0.35, metalness: 0.85 }),
  chrome: std({ color: '#d7dade', roughness: 0.15, metalness: 1 }),
  rubber: std({ color: '#151515', roughness: 0.92, metalness: 0 }),
  glass: std({ color: '#0f1d26', roughness: 0.06, metalness: 0.4, envMapIntensity: 1.6 }),
  orange: std({ color: '#e45f17', roughness: 0.38, metalness: 0.25 }),
  orangeDark: std({ color: '#b8460f', roughness: 0.55, metalness: 0.25 }),
  graphite: std({ color: '#1d1f23', roughness: 0.7, metalness: 0.2 }),
  white: std({ color: '#e9e6df', roughness: 0.6 }),
  headlight: std({ color: '#fff7e0', emissive: '#ffe9b0', emissiveIntensity: 1.6, roughness: 0.2 }),
  taillight: std({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 0.8 }),
  sand: std({ color: '#ffffff', map: textures.sand, roughness: 1, metalness: 0 }),
  ground: std({ color: '#ffffff', map: textures.ground, roughness: 0.97, metalness: 0 }),
  gravel: std({ color: '#7d7f82', roughness: 0.95 }),
  stripes: std({ color: '#ffffff', map: textures.stripes, roughness: 0.6 }),
  paint: std({ color: '#ffc20e', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
  cone: std({ color: '#ff5a12', roughness: 0.55 }),
};

export function disposeMaterials() {
  Object.values(mats).forEach((m) => m.dispose());
  Object.values(textures).forEach((t) => t.dispose());
}

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { particles as cfg } from '../../config/sceneConfig';
import { anim } from '../../animation/animState';
import { rigRegistry } from '../../animation/rigRegistry';
import { pileHeightWorld } from '../SandPile';
import { mats } from '../materials';
import { useDisposable } from '../useDisposable';

/**
 * Лёгкая CPU-система частиц на InstancedMesh (1 draw call на пул).
 * Живые частицы хранятся плотно (swap-remove), поэтому mesh.count = число живых.
 */
class Pool {
  readonly max: number;
  count = 0;
  pos: Float32Array;
  vel: Float32Array;
  age: Float32Array;
  life: Float32Array;
  size: Float32Array;
  floor: Float32Array;
  /** 0 = песок (гравитация, умирает о «пол»), 1 = пыль (всплывает и растёт) */
  constructor(max: number) {
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.age = new Float32Array(max);
    this.life = new Float32Array(max);
    this.size = new Float32Array(max);
    this.floor = new Float32Array(max);
  }
  spawn(p: THREE.Vector3, v: THREE.Vector3, life: number, size: number, floor: number) {
    if (this.count >= this.max) return;
    const i = this.count++;
    this.pos.set([p.x, p.y, p.z], i * 3);
    this.vel.set([v.x, v.y, v.z], i * 3);
    this.age[i] = 0;
    this.life[i] = life;
    this.size[i] = size;
    this.floor[i] = floor;
  }
  kill(i: number) {
    const last = --this.count;
    if (i === last) return;
    this.pos.copyWithin(i * 3, last * 3, last * 3 + 3);
    this.vel.copyWithin(i * 3, last * 3, last * 3 + 3);
    this.age[i] = this.age[last];
    this.life[i] = this.life[last];
    this.size[i] = this.size[last];
    this.floor[i] = this.floor[last];
  }
}

const _p = new THREE.Vector3();
const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function SandParticles() {
  const sandMesh = useRef<THREE.InstancedMesh>(null);
  const dustMesh = useRef<THREE.InstancedMesh>(null);

  const res = useDisposable(() => {
    const grain = new THREE.IcosahedronGeometry(1, 0);
    const puff = new THREE.IcosahedronGeometry(1, 1);
    const dustMat = new THREE.MeshStandardMaterial({
      color: '#b9a081',
      roughness: 1,
      transparent: true,
      opacity: cfg.dust.opacity,
      depthWrite: false,
    });
    return {
      grain,
      puff,
      dustMat,
      dispose() {
        grain.dispose();
        puff.dispose();
        dustMat.dispose();
      },
    };
  });

  const pools = useRef({ sand: new Pool(cfg.sand.maxCount), dust: new Pool(cfg.dust.maxCount) });
  const acc = useRef({ scoop: 0, dump: 0, dust: 0, lastTruckX: anim.truckX });

  useEffect(() => {
    const m = [sandMesh.current, dustMesh.current];
    m.forEach((mesh) => {
      if (!mesh) return;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.frustumCulled = false;
    });
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30); // защита от рывков после неактивной вкладки
    const { sand, dust } = pools.current;
    const a = acc.current;

    // ---------- эмиссия: зачерпывание ----------
    const mouth = rigRegistry.bucketMouth;
    if (mouth && anim.scoopFx > 0.01) {
      a.scoop += cfg.sand.scoopRate * anim.scoopFx * dt;
      mouth.getWorldPosition(_p);
      while (a.scoop >= 1) {
        a.scoop -= 1;
        const px = _p.x + rand(-0.55, 0.55);
        const pz = _p.z + rand(-0.4, 0.4);
        _v.set(rand(-0.6, 0.6), rand(0.2, 1.6), rand(-0.6, 0.6));
        const floor = pileHeightWorld(px, pz);
        sand.spawn(_s.set(px, _p.y + rand(-0.15, 0.25), pz), _v, cfg.sand.life, rand(...cfg.sand.size), floor);
      }
    } else a.scoop = 0;

    // ---------- эмиссия: поток в кузов ----------
    const bedFloor = rigRegistry.bedFloor;
    if (mouth && anim.dumpFx > 0.01) {
      a.dump += cfg.sand.dumpRate * anim.dumpFx * dt;
      mouth.getWorldPosition(_p);
      let floorY = 0;
      if (bedFloor) {
        bedFloor.getWorldPosition(_s);
        floorY = _s.y + anim.bedSand * 1.05;
      }
      while (a.dump >= 1) {
        a.dump -= 1;
        // поток — узкая «лента» по ширине ковша
        const ox = rand(-0.5, 0.5);
        const oz = rand(-0.18, 0.18);
        _v.set(rand(-0.25, 0.25), rand(-1.5, -0.2), rand(-0.25, 0.25));
        sand.spawn(_s.set(_p.x + ox, _p.y + rand(-0.1, 0.1), _p.z + oz), _v, cfg.sand.life, rand(...cfg.sand.size), floorY);
      }
    } else a.dump = 0;

    // ---------- эмиссия: пыль из-под колёс + дым ----------
    const dx = anim.truckX - a.lastTruckX;
    a.lastTruckX = anim.truckX;
    if (dx > 0.0005) {
      a.dust += dx * cfg.dust.perMeter;
      const wheels = rigRegistry.rearWheels;
      while (a.dust >= 1 && wheels.length) {
        a.dust -= 1;
        const w = wheels[(Math.random() * wheels.length) | 0];
        w.getWorldPosition(_p);
        _v.set(rand(-2.2, -0.6), rand(0.4, 1.4), rand(-0.6, 0.6));
        dust.spawn(_s.set(_p.x - 0.5, 0.25, _p.z + rand(-0.3, 0.3)), _v, cfg.dust.life * rand(0.7, 1.2), rand(...cfg.dust.size), 0);
      }
      const ex = rigRegistry.exhaust;
      if (ex && Math.random() < Math.min(1, dx * 6)) {
        ex.getWorldPosition(_p);
        _v.set(rand(-1.2, -0.4), rand(1.2, 2), rand(-0.2, 0.2));
        dust.spawn(_p, _v, cfg.dust.life, rand(0.25, 0.5), 0);
      }
    } else if (dx < 0) a.dust = 0; // скролл назад — без пыли

    // ---------- симуляция песка ----------
    const g = cfg.sand.gravity;
    for (let i = sand.count - 1; i >= 0; i--) {
      const k = i * 3;
      sand.age[i] += dt;
      sand.vel[k + 1] -= g * dt;
      sand.pos[k] += sand.vel[k] * dt;
      sand.pos[k + 1] += sand.vel[k + 1] * dt;
      sand.pos[k + 2] += sand.vel[k + 2] * dt;
      if (sand.pos[k + 1] < sand.floor[i] || sand.age[i] > sand.life[i]) sand.kill(i);
    }
    // ---------- симуляция пыли ----------
    for (let i = dust.count - 1; i >= 0; i--) {
      const k = i * 3;
      dust.age[i] += dt;
      const drag = Math.exp(-1.8 * dt);
      dust.vel[k] *= drag;
      dust.vel[k + 2] *= drag;
      dust.vel[k + 1] = dust.vel[k + 1] * drag + 0.25 * dt;
      dust.pos[k] += dust.vel[k] * dt;
      dust.pos[k + 1] += dust.vel[k + 1] * dt;
      dust.pos[k + 2] += dust.vel[k + 2] * dt;
      if (dust.age[i] > dust.life[i]) dust.kill(i);
    }

    // ---------- запись в InstancedMesh ----------
    const sm = sandMesh.current;
    if (sm) {
      for (let i = 0; i < sand.count; i++) {
        const k = i * 3;
        const s = sand.size[i];
        _e.set(sand.age[i] * 7 + i, sand.age[i] * 5, 0);
        _q.setFromEuler(_e);
        _m.compose(_p.set(sand.pos[k], sand.pos[k + 1], sand.pos[k + 2]), _q, _s.set(s, s, s));
        sm.setMatrixAt(i, _m);
      }
      sm.count = sand.count;
      sm.instanceMatrix.needsUpdate = true;
    }
    const dm = dustMesh.current;
    if (dm) {
      for (let i = 0; i < dust.count; i++) {
        const k = i * 3;
        const t = dust.age[i] / dust.life[i];
        // растёт, затем «тает»
        const s = dust.size[i] * (0.4 + t * 1.4) * (1 - t * t);
        _q.identity();
        _m.compose(_p.set(dust.pos[k], dust.pos[k + 1], dust.pos[k + 2]), _q, _s.set(s, s * 0.8, s));
        dm.setMatrixAt(i, _m);
      }
      dm.count = dust.count;
      dm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <instancedMesh ref={sandMesh} args={[res.grain, mats.sand, cfg.sand.maxCount]} castShadow />
      <instancedMesh ref={dustMesh} args={[res.puff, res.dustMat, cfg.dust.maxCount]} renderOrder={2} />
    </>
  );
}

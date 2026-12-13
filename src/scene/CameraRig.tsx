import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { camera as camCfg } from '../config/sceneConfig';
import { anim } from '../animation/animState';
import { debugBridge } from '../lib/debug';

const _pos = new THREE.Vector3();
const _tgt = new THREE.Vector3();

/**
 * Камера читает каналы anim (их скрабит GSAP), догоняет с экспоненциальным демпфированием
 * и адаптирует дистанцию/FOV под портретные экраны, чтобы техника не обрезалась.
 */
export function CameraRig() {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const lookAt = useRef(new THREE.Vector3(anim.camTgtX, anim.camTgtY, anim.camTgtZ));
  const first = useRef(true);
  const lastOffset = useRef('');

  useFrame((_, dt) => {
    debugBridge.camera = cam;
    if (debugBridge.freeCamera) {
      first.current = true;
      if (cam.view?.enabled) {
        cam.clearViewOffset();
        lastOffset.current = '';
      }
      return;
    }
    const m = camCfg.mobile;
    const aspect = size.width / Math.max(1, size.height);

    // сдвиг кадра под UI (пересчитываем только при смене размера)
    const portrait = aspect < m.aspectThreshold;
    const [ox, oy] = portrait ? camCfg.viewOffset.mobile : camCfg.viewOffset.desktop;
    const key = `${size.width}x${size.height}:${ox}:${oy}`;
    if (key !== lastOffset.current) {
      lastOffset.current = key;
      if (ox || oy) cam.setViewOffset(size.width, size.height, -ox * size.width, oy * size.height, size.width, size.height);
      else cam.clearViewOffset();
    }

    let distK = 1;
    let fovAdd = 0;
    let yOff = 0;
    if (aspect < m.aspectThreshold) {
      const t = m.aspectThreshold / aspect - 1; // 0 на пороге, растёт к узким экранам
      distK = Math.min(m.maxDistanceFactor, 1 + t * m.distanceStrength);
      fovAdd = Math.min(1, t * 1.5) * m.fovBoost;
      yOff = Math.min(1, t) * m.targetYOffset;
    }

    _tgt.set(anim.camTgtX, anim.camTgtY + yOff, anim.camTgtZ);
    _pos.set(anim.camPosX, anim.camPosY, anim.camPosZ).sub(_tgt).multiplyScalar(distK).add(_tgt);
    const fov = anim.camFov + fovAdd;

    const k = first.current ? 1 : 1 - Math.exp(-camCfg.damping * Math.min(dt, 0.1));
    first.current = false;
    cam.position.lerp(_pos, k);
    lookAt.current.lerp(_tgt, k);
    cam.lookAt(lookAt.current);
    const nf = THREE.MathUtils.lerp(cam.fov, fov, k);
    if (Math.abs(nf - cam.fov) > 1e-4) {
      cam.fov = nf;
      cam.updateProjectionMatrix();
    }
    debugBridge.target = lookAt.current;
  });

  return null;
}

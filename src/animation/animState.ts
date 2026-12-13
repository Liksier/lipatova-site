import { excavator, layout, phases, type AnimChannels } from '../config/sceneConfig';

/**
 * Мутабельное состояние анимации. GSAP пишет сюда значения,
 * 3D-компоненты читают их в useFrame — без React-ререндеров.
 */
export interface AnimState extends AnimChannels {
  camPosX: number;
  camPosY: number;
  camPosZ: number;
  camTgtX: number;
  camTgtY: number;
  camTgtZ: number;
  camFov: number;
}

export function createInitialState(): AnimState {
  const cam = phases[0].camera;
  const rest = excavator.poses.rest;
  return {
    camPosX: cam.position[0],
    camPosY: cam.position[1],
    camPosZ: cam.position[2],
    camTgtX: cam.target[0],
    camTgtY: cam.target[1],
    camTgtZ: cam.target[2],
    camFov: cam.fov,
    cabYaw: excavator.yawToPile,
    boom: rest.boom,
    arm: rest.arm,
    bucket: rest.bucket,
    bucketSand: 0,
    pileScale: 1,
    bedSand: 0,
    truckX: layout.kamaz.startX,
    scoopFx: 0,
    dumpFx: 0,
  };
}

export const anim: AnimState = createInitialState();

export function resetAnimState() {
  Object.assign(anim, createInitialState());
}

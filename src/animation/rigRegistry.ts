import type { Object3D } from 'three';

/**
 * Реестр «якорей» сцены: точки, откуда системы частиц берут мировые координаты.
 * Заполняется ригами (процедурными или .glb) при монтировании.
 */
export const rigRegistry: {
  bucketMouth: Object3D | null;
  bedFloor: Object3D | null;
  rearWheels: Object3D[];
  exhaust: Object3D | null;
} = {
  bucketMouth: null,
  bedFloor: null,
  rearWheels: [],
  exhaust: null,
};

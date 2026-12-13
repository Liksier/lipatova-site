/** ?debug=true — OrbitControls, оверлей координат, Stats */
export const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === 'true';

/** Мост между 3D и DOM-оверлеем отладки (без React-состояния) */
export const debugBridge = {
  /** true — камера управляется OrbitControls, скролл-камера отключена */
  freeCamera: DEBUG,
  camera: null as import('three').PerspectiveCamera | null,
  target: null as import('three').Vector3 | null,
};

if (DEBUG && typeof window !== 'undefined') (window as unknown as { __dbg: typeof debugBridge }).__dbg = debugBridge;

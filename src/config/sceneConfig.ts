/**
 * ЕДИНЫЙ КОНФИГ СЦЕНЫ
 * ------------------------------------------------------------------
 * Здесь собраны все параметры, которые имеет смысл подкручивать руками:
 * ракурсы камеры по фазам, позы экскаватора, тайминги и кривые GSAP,
 * параметры частиц, расположение техники и пути к будущим .glb-моделям.
 *
 * Единица времени таймлайна = 1 фаза. Метка фазы N стоит на времени N-1:
 *   phase1 = 0, phase2 = 1, ... phase5 = 4.
 * Всё, что анимируется между меткой N-1 и N, — это «переход» к фазе N.
 * Скролл 500vh даёт 400vh хода, т.е. ровно 100vh на одну фазу.
 *
 * Подсказка: откройте сайт с ?debug=true — появится OrbitControls
 * и оверлей с текущими координатами камеры, которые можно скопировать сюда.
 */

export type Vec3 = [number, number, number];

export type PhaseId = 'hero' | 'dig' | 'swing' | 'dump' | 'dispatch';

export interface CameraShot {
  position: Vec3;
  target: Vec3;
  fov: number;
}

export interface PhaseConfig {
  id: PhaseId;
  /** Короткое имя для HUD-навигации */
  label: string;
  camera: CameraShot;
  /** Кривая, по которой камера приезжает В ЭТУ фазу из предыдущей */
  cameraEase?: string;
}

/** Углы шарниров экскаватора, радианы. Ось X у boom/arm/bucket — «тангаж». */
export interface ExcavatorPose {
  boom: number;
  arm: number;
  bucket: number;
}

/** Все анимируемые числовые каналы сцены (их читают 3D-компоненты каждый кадр). */
export interface AnimChannels {
  cabYaw: number;
  boom: number;
  arm: number;
  bucket: number;
  /** 0..1 — объём песка в ковше */
  bucketSand: number;
  /** 0..1 — относительный объём кучи (1 = исходная) */
  pileScale: number;
  /** 0..1 — заполнение кузова КАМАЗа */
  bedSand: number;
  /** X-координата КАМАЗа в мире */
  truckX: number;
  /** 0..1 — интенсивность осыпания при зачерпывании */
  scoopFx: number;
  /** 0..1 — интенсивность потока песка в кузов */
  dumpFx: number;
}

export interface TimelineStep {
  /** Время старта в единицах фаз (0..4) */
  at: number;
  duration: number;
  ease?: string;
  /** Имя позы из `excavator.poses` — её углы подмешиваются в `to` */
  pose?: keyof typeof excavatorPoses;
  to?: Partial<AnimChannels>;
  /** Комментарий для людей, в анимации не используется */
  note?: string;
}

export interface ModelSlot {
  /** Путь к .glb (например '/models/excavator.glb'). null = процедурная модель. */
  path: string | null;
  scale: number;
  position: Vec3;
  rotation: Vec3;
  /**
   * Имена узлов внутри .glb, к которым будет «привязана» анимация.
   * В Blender назовите объекты так же (или поменяйте имена тут).
   * Pivot (origin) каждого узла должен стоять в точке шарнира.
   */
  nodes: Record<string, string>;
}

// ------------------------------------------------------------------
// РАССТАНОВКА НА ПЛОЩАДКЕ
// ------------------------------------------------------------------

export const layout = {
  /** Экскаватор стоит в начале координат, «вперёд» у башни = +Z */
  excavator: { position: [0, 0, 0] as Vec3 },
  /** Центр кучи песка */
  sandPile: { position: [-7.7, 0, 2.8] as Vec3, radius: 2.9, height: 2.1 },
  /** КАМАЗ ориентирован вдоль +X (нос вправо), уезжает в +X */
  kamaz: { startX: 7.2, z: 3.4, exitX: 46, wheelRadius: 0.55 },
} as const;

// ------------------------------------------------------------------
// ПОЗЫ ЭКСКАВАТОРА
// ------------------------------------------------------------------

const excavatorPoses = {
  /** Транспортная/исходная поза, ковш поджат */
  rest: { boom: -0.73, arm: 2.35, bucket: 2.58 },
  /** Стрела опущена, ковш раскрыт зубьями к куче */
  digApproach: { boom: -0.47, arm: 1.4, bucket: 1.07 },
  /** Ковш врезается в кучу */
  dig: { boom: -0.26, arm: 1.53, bucket: 1.13 },
  /** Ковш поджат — песок набран */
  scoop: { boom: -0.51, arm: 2.04, bucket: 2.47 },
  /** Подъём стрелы с набранным ковшом */
  lift: { boom: -1.04, arm: 1.7, bucket: 3.34 },
  /** Ковш над кузовом */
  carry: { boom: -0.68, arm: 1.37, bucket: 3.31 },
  /** Ковш опрокинут — высыпание */
  dump: { boom: -0.72, arm: 1.27, bucket: 0.35 },
} satisfies Record<string, ExcavatorPose>;

export const excavator = {
  poses: excavatorPoses,
  /** Угол башни на кучу / на кузов (рад). 0 = смотрит в +Z (на камеру) */
  yawToPile: -1.22,
  yawToTruck: 1.12,
  /** Плавность «догоняния» камеры (больше = жёстче) */
} as const;

// ------------------------------------------------------------------
// ФАЗЫ И КАМЕРА
// ------------------------------------------------------------------

export const phases: PhaseConfig[] = [
  {
    id: 'hero',
    label: 'Площадка',
    camera: { position: [5.5, 9.5, 23], target: [0.5, 1.6, 1.5], fov: 40 },
  },
  {
    id: 'dig',
    label: 'Забор песка',
    camera: { position: [-3.4, 4.6, 12.8], target: [-7.4, 1.3, 2.4], fov: 38 },
    cameraEase: 'power2.inOut',
  },
  {
    id: 'swing',
    label: 'Поворот',
    camera: { position: [1.5, 11, 20], target: [3.2, 2.6, 2], fov: 44 },
    cameraEase: 'sine.inOut',
  },
  {
    id: 'dump',
    label: 'Выгрузка',
    camera: { position: [14, 7.6, 13.5], target: [6.4, 2.4, 2.8], fov: 38 },
    cameraEase: 'power2.inOut',
  },
  {
    id: 'dispatch',
    label: 'Рейс и заявка',
    camera: { position: [9, 7.5, 25], target: [6, 1.6, 1], fov: 42 },
    cameraEase: 'power1.inOut',
  },
];

/** Промежуточные точки облёта (между фазами). t — время таймлайна. */
export const cameraWaypoints: Array<CameraShot & { t: number; ease?: string }> = [
  // Облёт в фазе 3: уходим «за плечо» экскаватора, пока поворачивается башня
  { t: 1.5, position: [-6, 8.5, 13.5], target: [-1, 2.8, 1.8], fov: 46, ease: 'sine.inOut' },
];

export const camera = {
  defaultEase: 'power2.inOut',
  /** Демпфирование камеры поверх scrub, 1/сек. Больше — резче. */
  damping: 6,
  near: 0.1,
  far: 400,
  /**
   * Сдвиг центра проекции (доля экрана). Текстовые панели занимают левую часть
   * на десктопе и низ на мобильных — сдвигаем «кадр», чтобы техника не пряталась под UI.
   */
  viewOffset: { desktop: [0.17, 0] as [number, number], mobile: [0, 0.16] as [number, number] },
  /** Адаптация для узких (портретных) экранов */
  mobile: {
    /** Ниже этого соотношения сторон включается адаптация */
    aspectThreshold: 1.1,
    /** Насколько отодвигать камеру от цели (множитель на расстояние) */
    distanceStrength: 0.85,
    maxDistanceFactor: 2.1,
    /** Добавка к FOV, градусы */
    fovBoost: 8,
    /** Сдвиг точки наведения вниз по Y (мир), чтобы техника была над нижней шторкой UI */
    targetYOffset: -1.4,
  },
};

// ------------------------------------------------------------------
// ТАЙМЛАЙН (GSAP)
// ------------------------------------------------------------------

export const timeline: TimelineStep[] = [
  // ---------- 0 → 1 : Забор песка ----------
  { at: 0.12, duration: 0.3, ease: 'power2.inOut', pose: 'digApproach', note: 'стрела вниз, ковш раскрыт' },
  { at: 0.42, duration: 0.2, ease: 'power1.in', pose: 'dig', note: 'врезаемся в кучу' },
  { at: 0.48, duration: 0.08, ease: 'none', to: { scoopFx: 1 } },
  { at: 0.55, duration: 0.35, ease: 'power2.out', to: { pileScale: 0.86 } },
  { at: 0.62, duration: 0.3, ease: 'power2.inOut', pose: 'scoop', note: 'поджимаем ковш' },
  { at: 0.62, duration: 0.28, ease: 'power1.out', to: { bucketSand: 1 } },
  { at: 0.88, duration: 0.1, ease: 'none', to: { scoopFx: 0 } },

  // ---------- 1 → 2 : Поворот к КАМАЗу ----------
  { at: 1.0, duration: 0.38, ease: 'power2.inOut', pose: 'lift', note: 'подъём стрелы' },
  { at: 1.22, duration: 0.6, ease: 'power2.inOut', to: { cabYaw: excavator.yawToTruck }, note: 'поворот башни' },
  { at: 1.7, duration: 0.28, ease: 'power2.out', pose: 'carry', note: 'ковш над кузовом' },

  // ---------- 2 → 3 : Выгрузка в кузов ----------
  { at: 2.12, duration: 0.42, ease: 'power2.inOut', pose: 'dump', note: 'опрокидываем ковш' },
  { at: 2.2, duration: 0.06, ease: 'none', to: { dumpFx: 1 } },
  { at: 2.24, duration: 0.5, ease: 'power1.inOut', to: { bucketSand: 0 } },
  { at: 2.3, duration: 0.58, ease: 'power1.out', to: { bedSand: 1 } },
  { at: 2.76, duration: 0.12, ease: 'none', to: { dumpFx: 0 } },

  // ---------- 3 → 4 : Отправка рейса ----------
  { at: 3.0, duration: 0.5, ease: 'power2.inOut', pose: 'rest', note: 'стрела в транспортное' },
  { at: 3.0, duration: 0.6, ease: 'power2.inOut', to: { cabYaw: excavator.yawToPile } },
  { at: 3.18, duration: 0.78, ease: 'power2.in', to: { truckX: layout.kamaz.exitX }, note: 'КАМАЗ уезжает' },
];

export const scroll = {
  /** Высота скролл-контейнера */
  trackHeight: '500vh',
  /** Сглаживание scrub (сек). true = без сглаживания. */
  scrub: 0.9 as number | true,
  /** Доводка к ближайшей фазе после остановки скролла */
  snap: { enabled: true, duration: { min: 0.35, max: 0.9 }, delay: 0.18, ease: 'power2.inOut' },
  /** Переход по клику на кнопки HUD */
  navigation: { mode: 'smooth' as 'smooth' | 'instant', duration: 1.4, ease: 'power2.inOut' },
};

// ------------------------------------------------------------------
// ЧАСТИЦЫ
// ------------------------------------------------------------------

export const particles = {
  sand: {
    maxCount: 900,
    /** частиц в секунду при intensity = 1 */
    scoopRate: 140,
    dumpRate: 520,
    gravity: 9.8,
    size: [0.045, 0.11] as [number, number],
    life: 2.2,
  },
  dust: {
    maxCount: 260,
    /** частиц на метр пройденного пути КАМАЗа */
    perMeter: 7,
    life: 1.6,
    size: [0.35, 1.1] as [number, number],
    opacity: 0.2,
  },
};

// ------------------------------------------------------------------
// ОСВЕЩЕНИЕ / РЕНДЕР
// ------------------------------------------------------------------

export const lighting = {
  sun: { position: [-14, 22, 12] as Vec3, intensity: 3.1, color: '#ffe2b8' },
  hemi: { sky: '#b9c4d0', ground: '#5a4a38', intensity: 0.55 },
  shadowMapSize: { desktop: 2048, mobile: 1024 },
  background: '#17181b',
  fog: { color: '#17181b', near: 30, far: 95 },
  exposure: 1.05,
};

export const render = {
  dpr: { desktop: [1, 2] as [number, number], mobile: [1, 1.5] as [number, number] },
};

// ------------------------------------------------------------------
// ПОДМЕНА МОДЕЛЕЙ НА .GLB
// ------------------------------------------------------------------
// Положите файлы в /public/models и пропишите путь. Анимация продолжит
// работать, если в .glb есть узлы с именами из `nodes` (pivot = шарнир).

export const modelPaths: Record<'excavator' | 'kamaz' | 'sandPile', string | null> = {
  excavator: null, // '/models/excavator.glb'
  kamaz: null, // '/models/kamaz.glb'
  sandPile: null, // '/models/sand_pile.glb'
};

export const models: Record<'excavator' | 'kamaz' | 'sandPile', ModelSlot> = {
  excavator: {
    path: modelPaths.excavator,
    scale: 1,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    nodes: { cab: 'cab', boom: 'boom', arm: 'arm', bucket: 'bucket', sandInBucket: 'sandInBucket', bucketMouth: 'bucketMouth' },
  },
  kamaz: {
    path: modelPaths.kamaz,
    scale: 1,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    // колёса ищутся по префиксу имени
    nodes: { chassis: 'chassis', dumpBed: 'dumpBed', sandInBed: 'sandInBed', wheelPrefix: 'wheel', exhaust: 'exhaust' },
  },
  sandPile: {
    path: modelPaths.sandPile,
    scale: 1,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    nodes: {},
  },
};

export const sceneConfig = {
  layout,
  excavator,
  phases,
  cameraWaypoints,
  camera,
  timeline,
  scroll,
  particles,
  lighting,
  render,
  models,
  modelPaths,
};

export type SceneConfig = typeof sceneConfig;
export default sceneConfig;

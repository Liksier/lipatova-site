# И.П. Липатова — сайт с интерактивным 3D-первым экраном

## 👉 [Открыть сайт](https://liksier.github.io/lipatova-site/)

**https://liksier.github.io/lipatova-site/** — обновляется автоматически после каждого изменения в ветке `main`.

---

React + Vite + TypeScript · three.js / @react-three/fiber / drei · GSAP ScrollTrigger · Tailwind CSS v4

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc + vite build → dist/
```

## Как устроено

| Что | Где |
| --- | --- |
| **Все параметры сцены** (камеры фаз, позы экскаватора, тайминги/ease, частицы, свет, пути к .glb) | `src/config/sceneConfig.ts` |
| **Все тексты сайта**: контакты, услуги, техника, аренда, этапы, график, реквизиты, адрес Worker и ключ капчи | `src/config/content.ts` |
| Блоки под первым экраном | `src/sections/*.tsx` |
| Форма заявки (согласие, ловушка, SmartCaptcha, запасной вариант) | `src/ui/LeadForm.tsx`, `src/lib/submitLead.ts` |
| Мастер-таймлайн GSAP, ScrollTrigger, переход по клику `goToPhase()` | `src/animation/timeline.ts` |
| Мутабельное состояние анимации (GSAP пишет → useFrame читает, без ререндеров) | `src/animation/animState.ts` |
| Площадка, свет, окружение, куча песка | `src/scene/SiteEnvironment.tsx`, `src/scene/SandPile.tsx` |
| Экскаватор `base → cab(Y) → boom(X) → arm(X) → bucket(X) → sandInBucket` | `src/scene/models/ExcavatorRig.tsx` |
| КАМАЗ `chassis + wheels[]`, `dumpBed → sandInBed` | `src/scene/models/KamazRig.tsx` |
| Частицы песка и пыли (InstancedMesh, 2 draw call) | `src/scene/fx/SandParticles.tsx` |
| Камера с демпфированием и адаптацией под портретные экраны | `src/scene/CameraRig.tsx` |

Скролл-трек — 500vh, по 100vh на фазу; таймлайн длится 4 «единицы фаз»
(фаза N = время N-1). Snap доводит к ближайшей фазе, HUD-кнопки скроллят точно
к нужной точке (Shift+клик на десктопе — мгновенно).

## Замена процедурных моделей на .glb

1. Положите файл в `public/models/`, например `public/models/excavator.glb`.
2. В `sceneConfig.ts` → `modelPaths.excavator = '/models/excavator.glb'`.
3. Подстройте `models.excavator.scale / position / rotation`.
4. В Blender назовите объекты как в `models.excavator.nodes`
   (`cab`, `boom`, `arm`, `bucket`, `sandInBucket`, `bucketMouth`) и поставьте
   origin каждого узла в точку шарнира. Анимация продолжит работать без правок кода.
   Для КАМАЗа: `chassis`, `dumpBed`, `sandInBed`, `exhaust`, колёса — с префиксом `wheel`.

## Отладка ракурсов

Откройте `/?debug=true`:
- OrbitControls + Stats, оверлей с позицией/target/fov камеры;
- галка «свободная камера» отключает скролл-камеру;
- кнопка копирует готовую строку `camera: {...}` для `phases[]`;
- в консоли: `__seek(2.4)` замораживает таймлайн в точке, `__seek()` возвращает скролл.

## Заявки (Cloudflare Worker → Telegram)

Форма шлёт JSON на Worker из прежней версии сайта (`worker.js`, без изменений):
`{ name, phone, comment, website, consent: true, captchaToken }`. Выбранная услуга
дописывается в начало `comment`.

- Адрес Worker: `lead.endpoint` в `content.ts` (или `VITE_LEAD_ENDPOINT` в `.env`).
- Капча: публичный ключ `ysc1_…` в `lead.captchaSiteKey` (или `VITE_SMARTCAPTCHA_KEY`).
  Пока ключа нет — капча выключена. Секретный `ysc2_…` — только в Cloudflare.
- В Worker в переменной `ALLOWED_ORIGIN` должен быть адрес нового сайта, иначе он ответит 403.

## Размещение

`npm run build` → папка `dist/`. В неё автоматически попадают из `public/`:
- `_headers` — для Cloudflare Pages;
- `.htaccess` — для Apache-хостинга (REG.RU).

CSP в обоих файлах разрешает только файлы своего домена + SmartCaptcha + Worker.
Если адрес Worker изменится — поправьте `connect-src` в обоих файлах.

## Перед публикацией

- ИНН и ОГРНИП (`company.inn`, `company.ogrnip` в `content.ts`), полное имя оператора.
- Ключ SmartCaptcha, `ALLOWED_ORIGIN` в Worker, тестовая заявка с телефона.

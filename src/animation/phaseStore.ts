import { useSyncExternalStore } from 'react';

/**
 * Крошечный стор для UI: активная фаза меняется редко (ререндер только при смене),
 * а «сырой» прогресс отдаём подписчикам напрямую — для DOM-индикаторов без React.
 */
type Listener = () => void;
type ProgressListener = (progress: number, time: number) => void;

let activePhase = 0;
const listeners = new Set<Listener>();
const progressListeners = new Set<ProgressListener>();

export const phaseStore = {
  get: () => activePhase,
  set(index: number) {
    if (index === activePhase) return;
    activePhase = index;
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  emitProgress(progress: number, time: number) {
    progressListeners.forEach((l) => l(progress, time));
  },
  onProgress(l: ProgressListener) {
    progressListeners.add(l);
    return () => {
      progressListeners.delete(l);
    };
  },
};

export function useActivePhase() {
  return useSyncExternalStore(phaseStore.subscribe, phaseStore.get, phaseStore.get);
}

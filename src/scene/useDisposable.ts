import { useEffect, useMemo } from 'react';

type Disposable = { dispose: () => void };

/** useMemo + гарантированный dispose() при размонтировании/смене зависимостей. */
export function useDisposable<T extends Disposable | Disposable[] | Record<string, Disposable>>(
  factory: () => T,
  deps: unknown[] = [],
): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(factory, deps);
  useEffect(
    () => () => {
      const list = Array.isArray(value) ? value : 'dispose' in value ? [value as Disposable] : Object.values(value);
      list.forEach((d) => (d as Disposable).dispose());
    },
    [value],
  );
  return value;
}

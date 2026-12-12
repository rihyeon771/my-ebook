'use client';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

// localStorage에 저장하는 작은 상태. 서버 렌더링 때는 초기값을 쓴다.
const listeners = new Set<() => void>();
const memory = new Map<string, string>();

function read(key: string) {
  try { return window.localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => { listeners.delete(listener); window.removeEventListener('storage', listener); };
}

export function useStored<T>(key: string, initial: T): [T, (next: T) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = useMemo<T>(() => {
    if (raw === null) return initial;
    try { return JSON.parse(raw) as T; } catch { return initial; }
    // initial은 고정 기본값이라 의존성에서 제외한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);
  const set = useCallback((next: T) => {
    const text = JSON.stringify(next);
    memory.set(key, text);
    try { window.localStorage.setItem(key, text); } catch { /* 저장 불가 환경에서는 메모리만 사용 */ }
    listeners.forEach(l => l());
  }, [key]);
  return [value, set];
}

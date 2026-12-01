import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useState } from 'react';

/** 挂载时是否允许读取缓存：可直接传布尔值，也可传函数延迟判断 */
export type SessionRestore = boolean | (() => boolean);

const resolveRestore = (restore?: SessionRestore): boolean => {
  if (typeof restore === 'function') {
    return restore();
  }
  return restore ?? true;
};

/**
 * 把单个 state 同步到 sessionStorage 的通用 hook。
 *
 * @param key          sessionStorage 的 key，一个 state 对应一个 key
 * @param defaultState 没有缓存（或不允许恢复）时的初始值，支持传函数延迟计算
 * @param restore      挂载时是否允许读取缓存，默认允许；传函数可实现「刷新用默认值、仅特定场景恢复」
 */
export const useSessionState = <T>(
  key: string,
  defaultState: T | (() => T),
  restore?: SessionRestore,
): [T, Dispatch<SetStateAction<T>>] => {
  const [state, setState] = useState<T>(() => {
    const fallback =
      typeof defaultState === 'function'
        ? (defaultState as () => T)()
        : defaultState;

    // SSR 环境或明确禁止恢复时直接用默认值
    if (typeof window === 'undefined' || !resolveRestore(restore)) {
      return fallback;
    }

    try {
      const raw = window.sessionStorage.getItem(key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      // 读取 / 解析失败时退回默认值
      return fallback;
    }
  });

  /** state 变化后同步写入 session；隐私模式下写失败只影响下次恢复 */
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      window.sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
      // 忽略写入失败，内存状态仍然生效
    }
  }, [key, state]);

  return [state, setState];
};

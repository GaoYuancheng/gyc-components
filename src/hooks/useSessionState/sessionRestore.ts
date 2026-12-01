/** 恢复标记的 key 后缀：与业务缓存 key 拼接，互不干扰 */
const toFlagKey = (key: string) => `${key}::restore`;

/**
 * 同一同步阶段内的消费结果缓存。
 * React 18 StrictMode 会重复调用 useState initializer，若不做缓存，
 * 一次性标记会在第一次调用时被消费、第二次读到 false，导致 state 退回默认值。
 */
const consumeCache = new Map<string, boolean>();

/**
 * 标记「下次挂载该 key 的 state 时从 session 恢复」。
 * 用于「返回列表时保留筛选、刷新页面却用默认值」这类场景。
 */
export const markSessionRestore = (key: string): void => {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(toFlagKey(key), '1');
  } catch {
    // 忽略写入失败，退化为不恢复
  }
};

/**
 * 消费恢复标记（一次性）：返回 true 表示本次应恢复缓存，并清除标记。
 * 同步内重复调用返回一致结果（兼容 StrictMode），微任务后清除缓存，
 * 不影响后续真实挂载的独立判断。
 */
export const consumeSessionRestore = (key: string): boolean => {
  const flagKey = toFlagKey(key);
  const cached = consumeCache.get(flagKey);
  if (cached !== undefined) {
    return cached;
  }

  let flagged = false;
  if (typeof window !== 'undefined') {
    try {
      flagged = window.sessionStorage.getItem(flagKey) === '1';
      window.sessionStorage.removeItem(flagKey);
    } catch {
      // 读写失败退化为不恢复
      flagged = false;
    }
  }

  consumeCache.set(flagKey, flagged);
  Promise.resolve().then(() => consumeCache.delete(flagKey));
  return flagged;
};

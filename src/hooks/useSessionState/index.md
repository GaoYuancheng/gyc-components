---
group:
  title: hooks
  order: 3
---

# useSessionState

把 React `state` 同步到 `sessionStorage`，并提供一次性「恢复」标记，实现「返回列表保留筛选、刷新页面重置」。

## 代码演示

### 基础用法

修改输入后刷新页面，内容依然保留；关闭标签页后失效。

<code src="./demo/base.tsx"></code>

### 返回保留 / 刷新重置

进入详情前打标记，返回列表时恢复筛选；在列表页刷新则回到默认值。

<code src="./demo/restore.tsx"></code>

## API

### useSessionState

```ts
const [state, setState] = useSessionState<T>(
  key: string,
  defaultState: T | (() => T),
  restore?: boolean | (() => boolean),
): [T, Dispatch<SetStateAction<T>>];
```

| 参数         | 说明                                                         | 类型                         | 默认值 |
| ------------ | ------------------------------------------------------------ | ---------------------------- | ------ |
| key          | `sessionStorage` 的 key，一个 state 对应一个 key，需全局唯一 | `string`                     | -      |
| defaultState | 无缓存或不允许恢复时的初始值；传函数可延迟计算               | `T \| (() => T)`             | -      |
| restore      | 挂载时是否允许读取缓存；传函数可实现条件恢复                 | `boolean \| (() => boolean)` | `true` |

行为说明：

1. **初始化**：挂载时若允许恢复且存在缓存，用缓存值初始化；否则使用 `defaultState`。
2. **持久化**：`state` 变化后自动 `JSON.stringify` 写入 `sessionStorage`。
3. **降级**：SSR 环境，以及读取、解析、写入失败时静默忽略，内存状态仍然生效。

### markSessionRestore / consumeSessionRestore

```ts
markSessionRestore(key: string): void;
consumeSessionRestore(key: string): boolean;
```

- `markSessionRestore(key)`：标记「下次挂载该 key 的 state 时从缓存恢复」。
- `consumeSessionRestore(key)`：读取并**清除**标记（一次性），返回标记是否存在。

标记的存储 key 为 `${key}::restore`，与业务缓存互不干扰。消费结果在同一同步阶段内幂等，兼容 React 18 StrictMode 下 initializer 被重复调用的场景。

完整时序：

| 步骤         | 行为                                  |
| ------------ | ------------------------------------- |
| 首次进入     | 无标记 → 默认值 → 写入 session        |
| 切换筛选     | 自动写入 session                      |
| 进入详情     | 写入恢复标记                          |
| 从详情返回   | 消费标记（true）→ 读取缓存 → 恢复筛选 |
| 在列表页刷新 | 标记已被消费（false）→ 默认值         |

## 注意事项

- `T` 必须可被 `JSON.stringify` 序列化：不要放函数、`Symbol`、循环引用；`undefined` 字段序列化后会丢失。
- 同一 `key` 在多个组件中使用会共享缓存，请保证 key 全局唯一（建议 `模块名:用途`）。
- `sessionStorage` 按标签页隔离，关闭标签页即失效，符合「会话内有效」的语义；需要跨会话请改用 `localStorage` 实现。
- 隐私模式或禁用存储时读写会抛异常，模块内部已 `try/catch` 兜底。
- `restore` 只在挂载阶段执行一次；传函数时不要放置与判断无关的重逻辑。一次性标记请使用 `markSessionRestore` / `consumeSessionRestore`，不要自行在 `restore` 中做有副作用的判断。
- `useSessionState` 依赖 `useEffect` 自动写入；若需要「只在特定时机写」，可改用内部 `setState` + 手动 `sessionStorage.setItem`。

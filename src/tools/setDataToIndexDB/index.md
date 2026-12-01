---
group:
  title: node-tools
  order: 1
---

# setDataToIndexDB

## 设置 data 到 indexDB 中 console 中执行

用于处理一个项目在不同组织下，departmentId 一致，但是 code 不一致，导致组织树根结点及其子级展示异常的问题

```js | pure
/**
 * indexedDB 操作工具类
 */
class IndexedDBUtil {
  /**
   * 打开或创建 indexedDB 数据库
   * @param {string} dbName - 数据库名称
   * @param {string} storeName - 对象存储空间名称
   * @param {number} [version=1] - 数据库版本号（必须是正整数）
   * @returns {Promise<IDBDatabase>} - 返回数据库实例
   */
  static openDB(dbName, storeName, version = 1) {
    return new Promise((resolve, reject) => {
      // 参数验证
      if (typeof dbName !== 'string' || !dbName.trim()) {
        reject(new Error('数据库名称必须是非空字符串'));
        return;
      }
      if (typeof storeName !== 'string' || !storeName.trim()) {
        reject(new Error('对象存储空间名称必须是非空字符串'));
        return;
      }
      // version 必须是正整数
      const validVersion = Math.floor(Number(version));
      if (!Number.isInteger(validVersion) || validVersion < 1) {
        reject(new Error('数据库版本号必须是正整数'));
        return;
      }

      const request = indexedDB.open(dbName, validVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, {
            // keyPath: "id",
            autoIncrement: true,
          });
        }
      };
    });
  }

  /**
   * 向 indexedDB 写入数据
   * @param {string} dbName - 数据库名称
   * @param {string} storeName - 对象存储空间名称
   * @param {object|object[]} data - 要写入的数据（单个对象或对象数组）
   * @param {number} [version=1] - 数据库版本号
   * @returns {Promise} - 返回操作结果
   */
  static async writeToDB(dbName, storeName, data, version = 1) {
    // 数据验证
    if (!data || (Array.isArray(data) && data.length === 0)) {
      throw new Error('写入数据不能为空');
    }

    const db = await this.openDB(dbName, storeName, version);

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);

      const request = store.put(data, `PMS_ZHUANG_ORGANIZATION_11597`);

      request.onsuccess = () => {
        db.close();
        resolve({ success: true });
      };

      request.onerror = (event) => {
        db.close();
        reject(event.target.error);
      };
    });
  }
}

// 使用示例
(async () => {
  // __PMS_CONSOLE__.Organization.getDepartmentList().then(console.log);
  const data = [];

  try {
    // 参数顺序：dbName, storeName, data, version(可选)
    const result = await IndexedDBUtil.writeToDB(
      'PMS_ZHUANG_ORGANIZATION',
      'keyvaluepairs',
      data,
      1,
    );
    console.log('写入成功:', result);
  } catch (error) {
    console.error('写入失败:', error);
  }
})();
```

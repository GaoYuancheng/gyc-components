#!/usr/bin/env node

// ========== 默认目标目录（可在此修改） ==========
const mdir = 'D:/git-repo-w/中铁二十四局'; // 可通过命令行参数传入路径，默认为当前目录

// ========== 日志配置 ==========
const ENABLE_LOG = true; // 总开关，设为 false 则完全不写日志文件
const LOG_ERRORS_ONLY = true; // 当 ENABLE_LOG 为 true 时，若此项为 true 则仅记录 ERROR 级别

// ========== 以下为脚本主体 ==========

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { promisify } = require('util');

const readdir = promisify(fs.readdir);
const stat = promisify(fs.stat);
const lstat = promisify(fs.lstat);
const rmdir = promisify(fs.rmdir);
const unlink = promisify(fs.unlink);

// 日志文件路径
const LOG_FILE = path.join(process.cwd(), 'clean-node-modules.log');

// 异步写日志（受配置控制）
async function writeLog(level, message) {
  if (!ENABLE_LOG) return;
  if (LOG_ERRORS_ONLY && level !== 'ERROR') return;
  const timestamp = new Date().toLocaleString('zh-CN', { hour12: false });
  const logLine = `[${timestamp}] [${level}] ${message}\n`;
  try {
    await fs.promises.appendFile(LOG_FILE, logLine, 'utf8');
  } catch (_) {
    /* 忽略写入错误 */
  }
}

// 同步写日志（用于异常退出，同样受控）
function writeLogSync(level, message) {
  if (!ENABLE_LOG) return;
  if (LOG_ERRORS_ONLY && level !== 'ERROR') return;
  const timestamp = new Date().toLocaleString('zh-CN', { hour12: false });
  const logLine = `[${timestamp}] [${level}] ${message}\n`;
  try {
    fs.appendFileSync(LOG_FILE, logLine, 'utf8');
  } catch (_) {
    /* 忽略 */
  }
}

// ========== 优化后的删除函数 ==========

async function deleteDir(dir, retry = false) {
  try {
    await fs.promises.access(dir, fs.constants.F_OK);
  } catch (_) {
    console.log(`⏭️ 已不存在，跳过: ${dir}`);
    await writeLog('INFO', `跳过（已不存在）: ${dir}`);
    return true;
  }

  try {
    const stats = await lstat(dir);
    if (stats.isSymbolicLink()) {
      await unlink(dir);
      // console.log(`✅ 已删除链接: ${dir}`);
      // await writeLog('INFO', `删除链接成功: ${dir}`);
      return true;
    }

    let entries;
    try {
      entries = await readdir(dir);
    } catch (readErr) {
      if (readErr.code === 'ENOENT') {
        console.log(`⏭️ 读取时已消失: ${dir}`);
        await writeLog('INFO', `跳过（读取时消失）: ${dir}`);
        return true;
      }
      throw readErr;
    }

    for (const entry of entries) {
      const fullPath = path.join(dir, entry);
      let entryStats;
      try {
        entryStats = await lstat(fullPath);
      } catch (statErr) {
        if (statErr.code === 'ENOENT') continue;
        throw statErr;
      }

      if (entryStats.isDirectory() && !entryStats.isSymbolicLink()) {
        await deleteDir(fullPath);
      } else {
        try {
          await unlink(fullPath);
        } catch (unlinkErr) {
          if (unlinkErr.code === 'ENOENT') continue;
          throw unlinkErr;
        }
      }
    }

    try {
      await rmdir(dir);
      // console.log(`✅ 已删除: ${dir}`);
      // await writeLog('INFO', `删除成功: ${dir}`);
      return true;
    } catch (rmErr) {
      if (rmErr.code === 'ENOENT') return true;
      if (!retry) {
        await new Promise((resolve) => {
          setTimeout(resolve, 500);
        });
        return deleteDir(dir, true);
      }
      throw rmErr;
    }
  } catch (err) {
    console.error(`❌ 删除失败 ${dir}: ${err.message}`);
    await writeLog('ERROR', `删除失败: ${dir} - ${err.message}`);
    return false;
  }
}

// ========== 收集 node_modules 目录 ==========

async function collectNodeModules(dir, list = []) {
  try {
    const stats = await lstat(dir);
    if (stats.isSymbolicLink()) return list;
  } catch (_) {
    return list;
  }

  try {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.name === 'node_modules') {
        try {
          const entryStats = await lstat(fullPath);
          if (!entryStats.isSymbolicLink()) {
            list.push(fullPath);
          }
        } catch (_) {}
      } else {
        await collectNodeModules(fullPath, list);
      }
    }
  } catch (err) {
    await writeLog('ERROR', `扫描目录 ${dir} 时出错: ${err.message}`);
    console.warn(`⚠️ 扫描 ${dir} 时出现错误，已跳过`);
  }
  return list;
}

// ========== 主函数 ==========

async function main() {
  await writeLog('INFO', '========== 开始执行清理任务（优化版） ==========');

  const targetDir = process.argv[2] || mdir || '.';
  const resolvedPath = path.resolve(targetDir);

  console.log(`🔍 开始扫描目录: ${resolvedPath}`);
  await writeLog('INFO', `扫描根目录: ${resolvedPath}`);

  let found = [];
  try {
    found = await collectNodeModules(resolvedPath);
  } catch (err) {
    console.error(`❌ 扫描出错: ${err.message}`);
    await writeLog('ERROR', `扫描过程发生错误: ${err.message}`);
    process.exit(1);
  }

  await writeLog(
    'INFO',
    `扫描完成，共发现 ${found.length} 个 node_modules 目录`,
  );

  if (found.length === 0) {
    console.log('🎉 没有找到任何 node_modules 目录。');
    await writeLog('INFO', '未发现任何 node_modules，任务结束');
    return;
  }

  console.log(`\n📦 共发现 ${found.length} 个 node_modules 目录：`);
  found.forEach((p) => console.log(`  - ${p}`));
  found.forEach((p) => writeLog('INFO', `发现目录: ${p}`));

  // const rl = readline.createInterface({
  //   input: process.stdin,
  //   output: process.stdout,
  // });

  // const answer = await new Promise((resolve) => {
  //   rl.question('\n⚠️  是否要删除以上所有目录？(y/N) ', resolve);
  // });
  // rl.close();

  // if (answer.toLowerCase() !== 'y') {
  //   console.log('🛑 操作已取消。');
  //   await writeLog('INFO', '用户取消操作');
  //   return;
  // }

  console.log('\n🗑️  开始删除...');
  let successCount = 0;
  let failCount = 0;

  for (const dir of found) {
    const ok = await deleteDir(dir);
    if (ok) successCount++;
    else failCount++;
  }

  const summary = `删除完成: 成功 ${successCount} 个，失败 ${failCount} 个`;
  console.log(`\n✅ ${summary}`);
  await writeLog('INFO', summary);
  await writeLog('INFO', '========== 本次任务结束 ==========');
}

// 捕获未处理异常
main().catch(async (err) => {
  console.error(`❌ 未处理的异常: ${err.message}`);
  await writeLog('ERROR', `未处理异常: ${err.message}`);
  writeLogSync('ERROR', `堆栈: ${err.stack}`);
  process.exit(1);
});

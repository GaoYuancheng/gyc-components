const data = require('./data.json');

// 假设 data 是从 a.js 中读取的数组数据
// const data = require('./a.js');

const idKey = 'departmentId';
const codeKey = 'code';

// 第一步：统计每个 departmentId 出现的次数
const idCountMap = {};
data.forEach((item) => {
  const id = item[idKey];
  idCountMap[id] = (idCountMap[id] || 0) + 1;
});

// 第二步：构建结果对象，只处理重复的 departmentId
const result = {};

data.forEach((item, index) => {
  const currentId = item[idKey];
  const code = item[codeKey];

  // 1. 只有当 departmentId 出现次数大于 1 时才处理
  if (idCountMap[currentId] > 1) {
    const children = data.filter(
      (item1) => item1[codeKey] !== code && item1[codeKey].startsWith(code),
    );

    const node = {
      index: index,
      data: item,
      children,
    };

    // 2. 将节点存入 result 对象中（以数组形式）
    if (!result[currentId]) {
      result[currentId] = [];
    }
    result[currentId].push(node);
  }
});

// 第三步：使用 startsWith 确定层级关系，并挂载到 children 中
Object.keys(result).forEach((key) => {
  const list = result[key];
  if (list.filter((item) => item.children.length > 0).length === 0) {
    delete result[key];
  }
});
// 输出结果查看
console.log(result);
const fs = require('fs');

// 直接写入，spaces: 2 表示缩进 2 个空格
fs.writeFileSync('./b.json', JSON.stringify(result, null, 2));
console.log('数据已成功写入 ./b.json');

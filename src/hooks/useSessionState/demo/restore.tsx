import { Button, Input, Space } from 'antd';
import React, { useState } from 'react';
import {
  consumeSessionRestore,
  markSessionRestore,
  useSessionState,
} from '../index';

const KEY = 'gyc-demo:session-state:filter';
const DEFAULT_FILTER = { keyword: '', status: 'all' };

const ListPage = ({ onToDetail }: { onToDetail: () => void }) => {
  const [filter, setFilter] = useSessionState(
    KEY,
    () => DEFAULT_FILTER,
    // 仅「从详情页返回」时恢复；刷新时标记已被消费，回到默认值
    () => consumeSessionRestore(KEY),
  );

  return (
    <Space direction="vertical" style={{ width: 300 }}>
      <span>当前筛选：{filter.keyword || '（空）'}</span>
      <Input
        value={filter.keyword}
        onChange={(e) => setFilter({ ...filter, keyword: e.target.value })}
        placeholder="输入筛选关键字"
      />
      <Button
        onClick={() => {
          // 进入详情前打标记，返回列表时即可恢复筛选
          markSessionRestore(KEY);
          onToDetail();
        }}
      >
        进入详情（标记返回时恢复）
      </Button>
    </Space>
  );
};

const DetailPage = ({ onBack }: { onBack: () => void }) => (
  <Space direction="vertical">
    <span>详情页：点击返回，观察筛选是否恢复。</span>
    <Button onClick={onBack}>返回列表</Button>
  </Space>
);

/** 用组件切换模拟路由：返回列表时恢复筛选，刷新页面则重置 */
const UseSessionStateRestore = () => {
  const [page, setPage] = useState<'list' | 'detail'>('list');

  return page === 'list' ? (
    <ListPage onToDetail={() => setPage('detail')} />
  ) : (
    <DetailPage onBack={() => setPage('list')} />
  );
};

export default UseSessionStateRestore;

import { Input } from 'antd';
import React from 'react';
import { useSessionState } from '../index';

const KEY = 'gyc-demo:session-state:base';

/** 刷新页面后输入内容依然保留，关闭标签页后失效 */
const UseSessionStateBase = () => {
  const [text, setText] = useSessionState(KEY, '');

  return (
    <div>
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="输入点什么，然后刷新页面"
        style={{ width: 260 }}
      />
      <p style={{ marginTop: 8, color: '#666' }}>当前值：{text || '（空）'}</p>
    </div>
  );
};

export default UseSessionStateBase;

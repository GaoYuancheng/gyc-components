/*
 * @Describe 签名组件
 */
import { CheckOutlined, ClearOutlined, EditOutlined } from '@ant-design/icons';
import { Button, Image, Modal } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';

interface SignProps {
  /** 当前签名值（base64 格式） */
  value?: {
    url?: string;
    fileUrl?: string;
    fileBase64?: string;
    fileUuid?: string;
    uuid?: string;
  };
  /** 是否禁用 */
  disabled?: boolean;
  /** 签名变化时的回调 */
  onChange?: (value: SignProps['value']) => void;
  /** 按钮文本 */
  buttonText?: string;
  /** 弹窗标题 */
  modalTitle?: string;
  /** 按钮样式 */
  buttonStyle?: React.CSSProperties;
}

export const getIsSignEmpty = (value: SignProps['value']) => {
  return !value?.fileBase64 || !value?.url || !value?.fileUrl;
};
/**
 * 手写签名组件
 * @param props - 组件属性
 * @returns 签名组件
 */
const Sign: React.FC<SignProps> = ({
  value,
  onChange,
  disabled = false,
  buttonText = '签名',
  modalTitle = '手写签名',
  buttonStyle,
}) => {
  const fileUrl = value?.fileUrl || value?.url;

  const [visible, setVisible] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const hasDrawingRef = useRef(false);

  /**
   * 获取 Canvas 坐标
   */
  const getCanvasPoint = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;

      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    },
    [],
  );

  /**
   * 开始绘制
   */
  const handleStart = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      isDrawing.current = true;
      const point = getCanvasPoint(e);
      if (point) {
        lastPoint.current = point;
      }
    },
    [getCanvasPoint],
  );

  /**
   * 绘制中
   */
  const handleMove = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      if (!isDrawing.current || !lastPoint.current) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const currentPoint = getCanvasPoint(e);
      if (!currentPoint) return;

      ctx.beginPath();
      ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
      ctx.lineTo(currentPoint.x, currentPoint.y);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      lastPoint.current = currentPoint;
      hasDrawingRef.current = true;
    },
    [getCanvasPoint],
  );

  /**
   * 停止绘制
   */
  const handleEnd = useCallback(() => {
    isDrawing.current = false;
    lastPoint.current = null;
  }, []);

  /**
   * 清空画布
   */
  const handleClear = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  /**
   * 确认签名
   */
  const handleConfirm = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!hasDrawingRef.current) {
      setVisible(false);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
    }

    const base64 = canvas.toDataURL('image/png');
    onChange?.({
      ...value,
      fileBase64: base64,
      fileUuid: undefined,
      uuid: undefined,
    });
    setVisible(false);
  }, [onChange, value]);

  /**
   * 取消签名
   */
  const handleCancel = useCallback(() => {
    setVisible(false);
  }, []);

  /**
   * 初始化画布
   */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  /**
   * 弹窗打开时清空画布并重置绘制状态
   */
  useEffect(() => {
    if (visible) {
      handleClear();
      hasDrawingRef.current = false;
    }
  }, [visible, handleClear]);

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      {/* 签名预览 */}
      {(value?.fileBase64 || fileUrl) && (
        <Image
          src={value.fileBase64 || fileUrl}
          alt="签名"
          style={{
            width: '80px',
            height: '40px',
            objectFit: 'contain',
            border: '1px solid #e8e8e8',
            borderRadius: '4px',
            backgroundColor: '#ffffff',
          }}
        />
      )}

      {/* 签名按钮 */}
      {!disabled && (
        <Button
          type="default"
          size="small"
          icon={<EditOutlined />}
          onClick={() => setVisible(true)}
          style={buttonStyle}
        >
          {buttonText}
        </Button>
      )}

      {/* 签名弹窗 */}
      <Modal
        title={modalTitle}
        visible={visible}
        onCancel={handleCancel}
        footer={[
          <Button key="clear" icon={<ClearOutlined />} onClick={handleClear}>
            清空
          </Button>,
          <Button key="cancel" onClick={handleCancel}>
            取消
          </Button>,
          <Button
            key="confirm"
            type="primary"
            icon={<CheckOutlined />}
            onClick={handleConfirm}
          >
            确定
          </Button>,
        ]}
        width={700}
        destroyOnClose
      >
        <div style={{ textAlign: 'center' }}>
          <canvas
            ref={canvasRef}
            width={600}
            height={260}
            style={{
              border: '1px solid #e8e8e8',
              borderRadius: '4px',
              cursor: 'crosshair',
              touchAction: 'none',
            }}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
          />
          <p style={{ color: '#999999', fontSize: '14px' }}>
            请使用鼠标在上方区域签名
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default Sign;

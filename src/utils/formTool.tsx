import { DownloadOutlined } from '@ant-design/icons';
import { ProFormUploadButtonProps } from '@ant-design/pro-components';
import React from 'react';
import { FileInfo, getFileInfo } from './file';

export function downloadFile(url: string, fileName?: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || 'download';
  a.style.display = 'none';
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadFiles(fields: { url: string; fileName?: string }[]) {
  fields.forEach((file) => {
    downloadFile(file.url, file.fileName);
  });
}

export const uploadButtonCommonProps: ProFormUploadButtonProps = {
  fieldProps: {
    onPreview: (file1) => {
      if (!file1.url) {
        return;
      }
      // previewFile({
      //   fileUuid: file1.uid,
      //   fileName: file1.name,
      //   fileSize: file1.size,
      // });
    },
    onDownload: (file1) => {
      if (!file1.url) {
        return;
      }
      downloadFile(file1.url, file1.fileName);
    },
    showUploadList: {
      showDownloadIcon: true,
      downloadIcon: (file1: any) => {
        return file1?.url ? <DownloadOutlined /> : <div />;
      },
    },
  },
};

export const formatFileListOnGet = (fileList: FileInfo[] | FileInfo) => {
  const resList = Array.isArray(fileList) ? fileList : [fileList];
  return resList.map((item) => {
    const { fileName, fileUrl, fileSize, fileUuid } = getFileInfo(item);

    return {
      uid: fileUuid,
      name: fileName,
      status: 'done',
      url: fileUrl,
      size: fileSize,
      uuid: fileUuid,
      response: {
        fileUuid: fileUuid,
      },
    };
  });
};

export const formatFileListOnSubmit = (fileList: any[] = []) => {
  return (fileList || []).map((item) => item?.response?.fileUuid).join(',');
};

// 获取时格式化成员列表
export const formatMemberListOnGet = (memberString = '') => {
  if (!memberString) return [];
  return (memberString || '').split(',').map((item: any) => {
    return {
      mid: item,
      memberId: item,
    };
  });
};

// 提交时格式化成员列表
export const formatMemberListOnSubmit = (memberList = []) => {
  return (memberList || [])
    .map((item: any) => item.memberId || item.mid)
    .join(',');
};

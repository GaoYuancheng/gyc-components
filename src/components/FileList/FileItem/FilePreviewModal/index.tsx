import { Image, Modal, ModalProps } from 'antd';
import {
  FileInfo,
  getFileExtension,
  imageExtensions,
  videoExtensions,
} from 'gyc-components/utils';
import React from 'react';

interface FilePreviewModalProps extends ModalProps {
  fileInfo: FileInfo;
}

const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  fileInfo,
  ...rest
}) => {
  const fileExtension = getFileExtension(fileInfo.fileName);

  const renderPreviewDom = () => {
    if (imageExtensions.includes(fileExtension)) {
      return <Image src={fileInfo.fileUrl} />;
    }
    if (videoExtensions.includes(fileExtension)) {
      return <video src={fileInfo.fileUrl} controls />;
    }
    return (
      <iframe
        style={{
          width: '100%',
          height: '400px',
        }}
        title={fileInfo.fileName}
        src={`https://officeview.pinming.cn?ssl=1&&n=2&fname=${fileInfo.fileName}&furl=${fileInfo.fileUrl}`}
      />
    );
  };

  return (
    <Modal
      destroyOnClose={true}
      title={fileInfo.fileName}
      width={1200}
      {...rest}
    >
      {renderPreviewDom()}
    </Modal>
  );
};

export default FilePreviewModal;

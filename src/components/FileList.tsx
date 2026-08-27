import React, { useState, useMemo, useCallback } from 'react';
import { Table, Button, Empty, Space, Typography, Grid, Pagination } from 'antd';
import {
  DownloadOutlined,
  FolderOutlined,
  FileOutlined,
  PlayCircleOutlined,
  FileImageOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FilePptOutlined,
  FileTextOutlined,
  FileZipOutlined,
  FileMarkdownOutlined,
  CodeOutlined,
  Html5Outlined,
  DatabaseOutlined
} from '@ant-design/icons';
import type { ColumnsType, TableProps } from 'antd/es/table';
import type { FileItem, MediaState } from '../types';
import MediaPlayer from './MediaPlayer';

const { Text } = Typography;

interface FileListProps {
  items: FileItem[];
  totalItems?: number;
  totalFolders?: number;
  totalFiles?: number;
  totalSize?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  onNavigate: (path: string) => void;
  onDelete?: (file: FileItem) => void;
}

// 工具函数：格式化文件大小
const formatSize = (bytes: number): string => {
  if (bytes === 0) return '-';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
};

// 工具函数：格式化日期
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 工具函数：判断是否为媒体文件
const isMediaFile = (filename: string): 'video' | 'audio' | null => {
  const ext = filename.toLowerCase().split('.').pop();
  const videoExtensions = ['mp4', 'webm', 'ogg', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'm4v'];
  const audioExtensions = ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a', 'wma', 'opus'];

  if (ext && videoExtensions.includes(ext)) return 'video';
  if (ext && audioExtensions.includes(ext)) return 'audio';
  return null;
};

// 工具函数：根据文件扩展名获取图标
const getFileIcon = (filename: string, isDirectory: boolean) => {
  if (isDirectory) {
    return <FolderOutlined style={{ color: '#1890ff', fontSize: '16px' }} />;
  }

  const ext = filename.toLowerCase().split('.').pop();
  const iconStyle = { fontSize: '16px' };

  // 图片文件
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico', 'tiff'];
  if (ext && imageExtensions.includes(ext)) {
    return <FileImageOutlined style={{ ...iconStyle, color: '#f759ab' }} />;
  }

  // PDF 文件
  if (ext === 'pdf') {
    return <FilePdfOutlined style={{ ...iconStyle, color: '#ff4d4f' }} />;
  }

  // Word 文档
  const wordExtensions = ['doc', 'docx'];
  if (ext && wordExtensions.includes(ext)) {
    return <FileWordOutlined style={{ ...iconStyle, color: '#2f54eb' }} />;
  }

  // Excel 表格
  const excelExtensions = ['xls', 'xlsx', 'csv'];
  if (ext && excelExtensions.includes(ext)) {
    return <FileExcelOutlined style={{ ...iconStyle, color: '#52c41a' }} />;
  }

  // PowerPoint 演示文稿
  const pptExtensions = ['ppt', 'pptx'];
  if (ext && pptExtensions.includes(ext)) {
    return <FilePptOutlined style={{ ...iconStyle, color: '#fa8c16' }} />;
  }

  // 压缩文件
  const archiveExtensions = ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'iso'];
  if (ext && archiveExtensions.includes(ext)) {
    return <FileZipOutlined style={{ ...iconStyle, color: '#722ed1' }} />;
  }

  // 代码文件
  const codeExtensions = ['js', 'ts', 'jsx', 'tsx', 'vue', 'py', 'java', 'c', 'cpp', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt'];
  if (ext && codeExtensions.includes(ext)) {
    return <CodeOutlined style={{ ...iconStyle, color: '#13c2c2' }} />;
  }

  // HTML/CSS 文件
  const webExtensions = ['html', 'htm', 'css', 'scss', 'sass', 'less'];
  if (ext && webExtensions.includes(ext)) {
    return <Html5Outlined style={{ ...iconStyle, color: '#fa541c' }} />;
  }

  // 文本文件
  const textExtensions = ['txt', 'log', 'ini', 'cfg', 'conf', 'json', 'xml', 'yaml', 'yml', 'toml'];
  if (ext && textExtensions.includes(ext)) {
    return <FileTextOutlined style={{ ...iconStyle, color: '#8c8c8c' }} />;
  }

  // Markdown 文件
  const markdownExtensions = ['md', 'markdown'];
  if (ext && markdownExtensions.includes(ext)) {
    return <FileMarkdownOutlined style={{ ...iconStyle, color: '#1890ff' }} />;
  }

  // 数据库文件
  const dbExtensions = ['db', 'sqlite', 'sql', 'mdb'];
  if (ext && dbExtensions.includes(ext)) {
    return <DatabaseOutlined style={{ ...iconStyle, color: '#faad14' }} />;
  }

  // 视频文件
  const videoExtensions = ['mp4', 'webm', 'ogg', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'm4v'];
  if (ext && videoExtensions.includes(ext)) {
    return <PlayCircleOutlined style={{ ...iconStyle, color: '#eb2f96' }} />;
  }

  // 音频文件
  const audioExtensions = ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a', 'wma', 'opus'];
  if (ext && audioExtensions.includes(ext)) {
    return <PlayCircleOutlined style={{ ...iconStyle, color: '#52c41a' }} />;
  }

  // 默认文件图标
  return <FileOutlined style={{ ...iconStyle, color: '#8c8c8c' }} />;
};

const FileList: React.FC<FileListProps> = ({
  items,
  totalItems,
  totalFolders,
  totalFiles,
  totalSize,
  currentPage,
  pageSize,
  onPageChange,
  onNavigate,
  onDelete
}) => {
  const [mediaPlayerVisible, setMediaPlayerVisible] = useState(false);
  const [currentMedia, setCurrentMedia] = useState<MediaState | null>(null);
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  // 处理项目点击
  const handleItemClick = useCallback((item: FileItem) => {
    if (item.isDirectory) {
      onNavigate(item.path);
    } else {
      const mediaType = isMediaFile(item.name);
      if (mediaType) {
        setCurrentMedia({
          file: item,
          type: mediaType
        });
        setMediaPlayerVisible(true);
      } else {
        window.open(item.httpUrl, '_blank');
      }
    }
  }, [onNavigate]);

  // 关闭媒体播放器
  const handleClosePlayer = useCallback(() => {
    setMediaPlayerVisible(false);
    setCurrentMedia(null);
  }, []);

  // 计算统计信息
  const stats = useMemo(() => {
    const itemCount = totalItems ?? items.length;
    const folderCount = totalFolders ?? items.filter(item => item.isDirectory).length;
    const fileCount = totalFiles ?? items.filter(item => !item.isDirectory).length;
    const size = totalSize ?? items
      .filter(item => !item.isDirectory)
      .reduce((sum, item) => sum + item.size, 0);

    return { totalItems: itemCount, folderCount, fileCount, totalSize: size };
  }, [items, totalItems, totalFolders, totalFiles, totalSize]);

  // 表格列配置
  const columns: ColumnsType<FileItem> = useMemo(() => {
    const nameColumn: ColumnsType<FileItem>[number] = {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      ellipsis: !isMobile,
      sorter: (a, b) => a.name.localeCompare(b.name, 'zh-CN'),
      onHeaderCell: () => ({
        style: { paddingLeft: '24px', paddingRight: '24px' }
      }),
      render: (name: string, record: FileItem) => {
        const icon = getFileIcon(name, record.isDirectory);
        const shouldScroll = isMobile && name.length > 18;

        const nameContent = isMobile ? (
          <div className="file-name-marquee-container">
            <div className={shouldScroll ? 'file-name-marquee file-name-marquee--scroll' : 'file-name-marquee'}>
              <span>{name}</span>
              {shouldScroll && <span className="file-name-marquee-gap" />}
              {shouldScroll && <span>{name}</span>}
              {shouldScroll && <span className="file-name-marquee-gap" />}
            </div>
          </div>
        ) : (
          <Text ellipsis={{ tooltip: name }}>{name}</Text>
        );

        return (
          <Space>
            <span style={{ padding: '10px', display: 'inline-flex', alignItems: 'center' }}>
              {icon}
            </span>
            {nameContent}
          </Space>
        );
      },
    };

    const downloadColumn: ColumnsType<FileItem>[number] = {
      title: '操作',
      key: 'actions',
      width: 120,
      align: 'center',
      onHeaderCell: () => ({
        style: { paddingLeft: '24px', paddingRight: '24px' }
      }),
      render: (_: any, record: FileItem) => {
        if (record.isDirectory) return null;

        return (
          <Button
            type="link"
            icon={<DownloadOutlined />}
            size="small"
            href={record.httpUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            下载
          </Button>
        );
      },
    };

    if (isMobile) {
      // 移动端：只显示名称和下载按钮
      return [nameColumn, downloadColumn];
    }

    // 桌面端：完整信息
    return [
      nameColumn,
      {
        title: '大小',
        dataIndex: 'size',
        key: 'size',
        width: 120,
        align: 'right',
        sorter: (a, b) => a.size - b.size,
        onHeaderCell: () => ({
          style: { paddingLeft: '24px', paddingRight: '24px' }
        }),
        render: (size: number, record: FileItem) =>
          record.isDirectory ? '-' : formatSize(size),
      },
      {
        title: '修改时间',
        dataIndex: 'lastModified',
        key: 'lastModified',
        width: 180,
        sorter: (a, b) => new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime(),
        onHeaderCell: () => ({
          style: { paddingLeft: '24px', paddingRight: '24px' }
        }),
        render: (date: string) => formatDate(date),
      },
      {
        title: '操作',
        key: 'actions',
        width: 180,
        align: 'center',
        onHeaderCell: () => ({
          style: { paddingLeft: '24px', paddingRight: '24px' }
        }),
        render: (_: any, record: FileItem) => {
          if (record.isDirectory) return null;

          return (
            <Space>
              <Button
                type="link"
                icon={<DownloadOutlined />}
                size="small"
                href={record.httpUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                下载
              </Button>
              <Button
                type="link"
                danger
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`确定要删除文件“${record.name}”吗？`)) {
                    onDelete && onDelete(record);
                  }
                }}
              >
                删除
              </Button>
            </Space>
          );
        },
      },
    ];
  }, [onDelete, isMobile]);

  // 表格行配置
  const rowConfig: TableProps<FileItem>['onRow'] = useCallback((record: any) => ({
    onClick: () => handleItemClick(record),
    style: { cursor: 'pointer' },
  }), [handleItemClick]);

  // 表格底部统计
  const tableFooter = useCallback(() => (
    <div style={{
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : '1fr auto 1fr',
      alignItems: 'center',
      gap: '12px',
      padding: '0 10px'
    }}>
      <Text type="secondary" style={{ textAlign: isMobile ? 'center' : 'left' }}>
        共 {stats.totalItems} 项
        {stats.folderCount > 0 && ` (${stats.folderCount} 个文件夹`}
        {stats.fileCount > 0 && `${stats.folderCount > 0 ? ', ' : ' ('}${stats.fileCount} 个文件)`}
      </Text>
      {onPageChange && currentPage && pageSize && (
        <Pagination
          current={currentPage}
          pageSize={pageSize}
          total={stats.totalItems}
          showSizeChanger
          showQuickJumper
          simple={isMobile}
          pageSizeOptions={[20, 50, 100, 200]}
          showTotal={(total, range) => `${range[0]}-${range[1]} / ${total} 项`}
          onChange={onPageChange}
          style={{ justifySelf: 'center' }}
        />
      )}
      <span style={{ textAlign: isMobile ? 'center' : 'right' }}>
        {stats.totalSize > 0 && (
          <Text type="secondary">
            总大小: {formatSize(stats.totalSize)}
          </Text>
        )}
      </span>
    </div>
  ), [currentPage, isMobile, onPageChange, pageSize, stats]);

  return (
    <div>
      <Table<FileItem>
        columns={columns}
        dataSource={items}
        rowKey={(record) => record.path}
        onRow={rowConfig}
        pagination={false}
        bordered={false}
        size="middle"
        locale={{
          emptyText: <Empty description="此文件夹为空" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        }}
        footer={items.length > 0 ? tableFooter : undefined}
        style={{
          borderRadius: '8px',
          overflow: 'hidden',
          border: '1px solid #f0f0f0'
        }}
      />

      {currentMedia && (
        <MediaPlayer
          visible={mediaPlayerVisible}
          media={currentMedia}
          availableFiles={items}
          onClose={handleClosePlayer}
        />
      )}
    </div>
  );
};

export default FileList;

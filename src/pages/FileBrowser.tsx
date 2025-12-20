import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { filesApi } from '../services/api';
import type { DirectoryContent } from '../types';
import Header from '../components/Header';
import FileList from '../components/FileList';
import { Layout, Spin, Alert, Button, message } from 'antd';

const { Content } = Layout;

const FileBrowser: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [content, setContent] = useState<DirectoryContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const currentPath = searchParams.get('path') || '';

  useEffect(() => {
    loadDirectory(currentPath);
  }, [currentPath]);

  const loadDirectory = async (path: string) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await filesApi.getDirectory(path);
      if (response.success && response.data) {
        setContent(response.data);
      } else {
        setError(response.message || '加载失败');
      }
    } catch (err: any) {
      setError(err.message || '加载目录失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNavigate = (path: string) => {
    setSearchParams({ path });
  };

  const handleBack = () => {
    if (content && content.parentPath !== null) {
      setSearchParams({ path: content.parentPath || '' });
    }
  };

  const handleDelete = async (file: { path: string; name: string }) => {
    try {
      const res = await filesApi.deleteFile(file.path);
      if (res) {
        message.success('删除成功');
        loadDirectory(currentPath);
      } else {
        message.error('删除失败');
      }
    } catch (err: any) {
      message.error(err?.message || '删除失败');
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#f5f5f5aa' }}>
      <Header
        showNavigation={true}
        currentPath={currentPath}
        onNavigate={handleNavigate}
        onBack={handleBack}
        onReload={() => loadDirectory(currentPath)}
        canGoBack={content?.parentPath !== null}
      />
      <Content style={{ padding: '20px 5%',backgroundColor: 'transparent' }}>
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <Spin size="large" tip="加载中..." />
          </div>
        ) : error ? (
          <Alert
            title="加载失败"
            description={error}
            type="error"
            showIcon
            action={
              <Button size="small" onClick={() => loadDirectory(currentPath)}>
                重试
              </Button>
            }
          />
        ) : content ? (
          <FileList items={content.items} onNavigate={handleNavigate} onDelete={handleDelete} />
        ) : null}
      </Content>
    </Layout>
  );
};

export default FileBrowser;

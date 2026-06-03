import React, { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Layout, Button, Space, Typography, message, Grid } from 'antd';
import { UserOutlined, SettingOutlined, LogoutOutlined, ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import CheshireBreadcrumb from './CheshireBreadcrumb';
import { filesApi } from '../services/api';

const { Header: AntHeader } = Layout;
const { Title } = Typography;

interface HeaderProps {
  showNavigation?: boolean;
  currentPath?: string;
  onNavigate?: (path: string) => void;
  onBack?: () => void;
  onReload?: () => void;
  canGoBack?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  showNavigation = false,
  currentPath = '',
  onNavigate,
  onBack,
  onReload,
  canGoBack = true
}) => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSettings = () => {
    navigate('/settings');
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const res = await filesApi.uploadFile(`${currentPath}/${file.name}`, file);
      if (res) {
        message.success('上传成功');
        onReload && onReload();
      } else {
        message.error('上传失败');
      }
    } catch (err: any) {
      message.error(err?.message || '上传失败');
    } finally {
      setIsUploading(false);
      // 重置 input 以便可以选择同一文件再次上传
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };


  return (
    <div style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backgroundColor: '#fff',
      boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
    }}>
      <AntHeader style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: '#fff',
        borderBottom: showNavigation ? 'none' : '1px solid #f0f0f0',
        padding: '0 24px',
        height: 64
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/')}>
            <img src="/icon/柴郡.jpg" alt="Logo" style={{ width: 32, height: 32, marginRight: isMobile ? 0 : 8, borderRadius: '25%' }} />
            {!isMobile && (
              <Title level={3} style={{ margin: 0, textWrap: 'nowrap' }}>柴郡网盘</Title>
            )}
          </div>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={onBack}
            disabled={!canGoBack}
          >
            返回上级
          </Button>
          {isAdmin && (
            <>
              <Button type="primary" loading={isUploading} onClick={handleUploadClick}>
                上传文件
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </>
          )}
          <Button
            icon={<ReloadOutlined />}
            onClick={onReload}
          >
            刷新
          </Button>
          {showNavigation && onNavigate && !isMobile && (
            <div style={{
              borderBottom: '1px solid #e8e8e8',
              padding: '10px 10px',
              backgroundColor: '#fafafa',
              display: "inline-flex",
              maxHeight: '100%'
            }}>
              <CheshireBreadcrumb currentPath={currentPath} onNavigate={onNavigate} />
            </div>
          )}
        </div>
        {!isMobile && (
          <Space>
            {user && (
              <span style={{ textWrap: 'nowrap' }}>
                <UserOutlined style={{ marginRight: 4 }} />
                {user.username}
              </span>
            )}
            {isAdmin && (
              <Button icon={<SettingOutlined />} onClick={handleSettings}>
                设置
              </Button>
            )}
            <Button icon={<LogoutOutlined />} onClick={handleLogout}>
              退出
            </Button>
          </Space>
        )}
      </AntHeader>

    </div>
  );
};

export default Header;

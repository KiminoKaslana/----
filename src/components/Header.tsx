import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Layout, Button, Space, Typography } from 'antd';
import { UserOutlined, SettingOutlined, LogoutOutlined, ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import Breadcrumb from './Breadcrumb';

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
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSettings = () => {
    navigate('/settings');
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
        <Space>
          <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/')}>
            <img src="/icon/柴郡.jpg" alt="Logo" style={{ width: 32, height: 32, marginRight: 8, borderRadius: '25%' }} />
            <Title level={3} style={{ margin: 0 }}>柴郡网盘</Title>
          </div>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={onBack}
            disabled={!canGoBack}
          >
            返回上级
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={onReload}
          >
            刷新
          </Button>
          {showNavigation && onNavigate && (
            <div style={{
              borderBottom: '1px solid #e8e8e8',
              padding: '12px 60px',
              backgroundColor: '#fafafa'
            }}>

              <Breadcrumb currentPath={currentPath} onNavigate={onNavigate} />
            </div>
          )}
        </Space>
        <Space>
          {user && (
            <span>
              <UserOutlined style={{ marginRight: 4 }} />
              {user.username}
            </span>
          )}
          <Button icon={<SettingOutlined />} onClick={handleSettings}>
            设置
          </Button>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>
            退出
          </Button>
        </Space>
      </AntHeader>

    </div>
  );
};

export default Header;

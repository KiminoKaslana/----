import React from 'react';
import { Breadcrumb } from 'antd';
import { HomeOutlined } from '@ant-design/icons';

interface BreadcrumbProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

const CheshireBreadcrumb: React.FC<BreadcrumbProps> = ({ currentPath, onNavigate }) => {
  const parts = currentPath ? currentPath.split('/').filter(p => p) : [];

  const getPathAtIndex = (index: number): string => {
    return parts.slice(0, index + 1).join('/');
  };

  const items = [
    {
      title: (
        <span onClick={() => onNavigate('')} style={{ cursor: 'pointer' }}>
          <HomeOutlined /> 根目录
        </span>
      ),
    },
    ...parts.map((part, index) => ({
      title: (
        <span
          onClick={() => onNavigate(getPathAtIndex(index))}
          style={{ cursor: 'pointer' }}
        >
          {part}
        </span>
      ),
    })),
  ];

  return (
    <Breadcrumb
      items={items}
      style={{
        margin: 0,
        textWrap: 'nowrap',
      }}
    />
  );
};

export default CheshireBreadcrumb;

import React, { useState, useEffect } from 'react';
import { settingsApi } from '../services/api';
import type { StorageSettings } from '../types';
import Header from '../components/Header';
import { Layout, Card, Form, Input, Button, Alert, Typography, List, Spin } from 'antd';
import { SaveOutlined, UndoOutlined, SettingOutlined, InfoCircleOutlined } from '@ant-design/icons';

const { Content } = Layout;
const { Title } = Typography;

const Settings: React.FC = () => {
  const [form] = Form.useForm();
  const [settings, setSettings] = useState<StorageSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await settingsApi.getStorage();
      if (response.success && response.data) {
        setSettings(response.data);
        form.setFieldsValue({
          rootPath: response.data.rootPath,
          httpBaseUrl: response.data.httpBaseUrl,
        });
      } else {
        setError(response.message || '加载配置失败');
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError('您没有权限访问此页面（仅限管理员）');
      } else {
        setError(err.message || '加载配置失败');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (values: { rootPath: string; httpBaseUrl: string }) => {
    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await settingsApi.updateStorage({
        rootPath: values.rootPath,
        httpBaseUrl: values.httpBaseUrl,
      });
      if (response.success && response.data) {
        setSettings(response.data);
        setSuccess('配置保存成功！');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(response.message || '保存失败');
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError('您没有权限修改配置（仅限管理员）');
      } else {
        setError(err.message || '保存配置失败');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (settings) {
      form.setFieldsValue({
        rootPath: settings.rootPath,
        httpBaseUrl: settings.httpBaseUrl,
      });
      setError('');
      setSuccess('');
    }
  };

  if (isLoading) {
    return (
      <Layout style={{ minHeight: '100vh' }}>
        <Header />
        <Content style={{ padding: '24px' }}>
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <Spin size="large" tip="加载中..." />
          </div>
        </Content>
      </Layout>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header />
      <Content style={{ padding: '24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Card>
          <Title level={3}>
            <SettingOutlined /> 存储配置
          </Title>
          
          {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}
          {success && <Alert message={success} type="success" showIcon style={{ marginBottom: 16 }} />}

          <Form
            form={form}
            layout="vertical"
            onFinish={handleSave}
          >
            <Form.Item
              label="文件存储根目录"
              name="rootPath"
              rules={[{ required: true, message: '请输入文件存储根目录' }]}
              extra="文件存储的物理路径"
            >
              <Input placeholder="例如: D:\Files" size="large" />
            </Form.Item>

            <Form.Item
              label="HTTP 访问地址前缀"
              name="httpBaseUrl"
              rules={[{ required: true, message: '请输入 HTTP 访问地址前缀' }]}
              extra="通过 Nginx 或其他 Web 服务器提供的文件访问地址"
            >
              <Input placeholder="例如: http://localhost:8080/files" size="large" />
            </Form.Item>

            <Form.Item>
              <Button
                type="default"
                onClick={handleReset}
                disabled={isSaving}
                icon={<UndoOutlined />}
                style={{ marginRight: 8 }}
              >
                重置
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={isSaving}
                icon={<SaveOutlined />}
              >
                保存配置
              </Button>
            </Form.Item>
          </Form>

          <Card 
            type="inner" 
            title={<><InfoCircleOutlined /> 注意事项</>}
            style={{ marginTop: 24 }}
          >
            <List
              size="small"
              dataSource={[
                '只有管理员用户可以修改配置',
                '修改后配置立即生效，无需重启服务',
                '请确保根目录路径存在且有读写权限',
                '修改 HTTP 地址后需要同步更新 Nginx 配置',
              ]}
              renderItem={(item) => <List.Item>{item}</List.Item>}
            />
          </Card>
        </Card>
      </Content>
    </Layout>
  );
};

export default Settings;

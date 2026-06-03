import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { settingsApi, userManagementApi } from '../services/api';
import type { StorageSettings, UserInfo } from '../types';
import Header from '../components/Header';
import { Layout, Card, Form, Input, Button, Alert, Typography, List, Spin, Space, Select, Switch, Popconfirm } from 'antd';
import { SaveOutlined, UndoOutlined, SettingOutlined, InfoCircleOutlined, UserAddOutlined, KeyOutlined, DeleteOutlined, TeamOutlined } from '@ant-design/icons';

const { Content } = Layout;
const { Title } = Typography;

const Settings: React.FC = () => {
  const [form] = Form.useForm();
  const [settings, setSettings] = useState<StorageSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [deletingUsername, setDeletingUsername] = useState<string | null>(null);
  const [createUserForm] = Form.useForm();
  const [updatePasswordForm] = Form.useForm();
  const navigate = useNavigate();

  useEffect(() => {
    loadSettings();
    loadUsers();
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
          useHostBaseUrl: response.data.useHostBaseUrl,
          hostBaseUrlProtocol: response.data.hostBaseUrlProtocol,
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

  const loadUsers = async () => {
    setIsUsersLoading(true);
    setUserError('');
    try {
      const response = await userManagementApi.listUsers();
      if (response) {
        setUsers(response);
      } else {
        setUserError('加载用户列表失败');
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setUserError('您没有权限查看用户列表（仅限管理员）');
      } else {
        setUserError(err.message || '加载用户列表失败');
      }
    } finally {
      setIsUsersLoading(false);
    }
  };

  const handleSave = async (values: { rootPath: string; httpBaseUrl: string; useHostBaseUrl: boolean; hostBaseUrlProtocol: string }) => {
    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await settingsApi.updateStorage({
        rootPath: values.rootPath,
        httpBaseUrl: values.httpBaseUrl,
        useHostBaseUrl: values.useHostBaseUrl,
        hostBaseUrlProtocol: values.hostBaseUrlProtocol,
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

  const handleCreateUser = async (values: { username: string; password: string; role: string }) => {
    setIsCreatingUser(true);
    setUserError('');
    setUserSuccess('');
    try {
      const response = await userManagementApi.createUser({
        Username: values.username,
        Password: values.password,
        Role: values.role,
      });
      if (response) {
        setUserSuccess(`用户 ${values.username} 创建成功`);
        createUserForm.resetFields();
        loadUsers();
      } else {
        setUserError('创建用户失败');
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setUserError('您没有权限创建用户（仅限管理员）');
      } else {
        setUserError(err.message || '创建用户失败');
      }
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleUpdatePassword = async (values: { username: string; newPassword: string }) => {
    setIsUpdatingPassword(true);
    setUserError('');
    setUserSuccess('');
    try {
      const response = await userManagementApi.updatePassword({
        username: values.username,
        newPassword: values.newPassword,
      });
      if (response) {
        setUserSuccess(`用户 ${values.username} 密码更新成功`);
        updatePasswordForm.resetFields();
      } else {
        setUserError('更新密码失败');
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setUserError('您没有权限更新用户密码（仅限管理员）');
      } else {
        setUserError(err.message || '更新密码失败');
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDeleteUser = async (username: string) => {
    setDeletingUsername(username);
    setUserError('');
    setUserSuccess('');
    try {
      const response = await userManagementApi.deleteUser(username);
      if (response) {
        setUserSuccess(`用户 ${username} 删除成功`);
        loadUsers();
      } else {
        setUserError('删除用户失败');
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setUserError('您没有权限删除用户（仅限管理员）');
      } else {
        setUserError(err.message || '删除用户失败');
      }
    } finally {
      setDeletingUsername(null);
    }
  };

  const handleReset = () => {
    if (settings) {
      form.setFieldsValue({
        rootPath: settings.rootPath,
        httpBaseUrl: settings.httpBaseUrl,
        useHostBaseUrl: settings.useHostBaseUrl,
        hostBaseUrlProtocol: settings.hostBaseUrlProtocol,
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
      <Header onBack={() => navigate(-1)} />
      <Content style={{ padding: '24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Card>
          <Title level={3}>
            <SettingOutlined /> 存储配置
          </Title>

          {error && <Alert title={error} type="error" showIcon style={{ marginBottom: 16 }} />}
          {success && <Alert title={success} type="success" showIcon style={{ marginBottom: 16 }} />}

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

            <Form.Item
              label="跟随 Host 地址"
              name="useHostBaseUrl"
              valuePropName="checked"
              extra="开启后，文件清单中的 URL 将使用当前访问的 Host 地址，而非固定的 HTTP 地址前缀"
            >
              <Switch />
            </Form.Item>

            <Form.Item
              label="Host 协议头"
              name="hostBaseUrlProtocol"
              rules={[{ required: true, message: '请选择协议头' }]}
              extra={'当"跟随 Host 地址"开启时，使用此协议头拼接文件 URL'}
            >
              <Select placeholder="请选择协议头" size="large" style={{ width: 200 }}>
                <Select.Option value="http">http://</Select.Option>
                <Select.Option value="https">https://</Select.Option>
              </Select>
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

          <Card
            type="inner"
            title={<><TeamOutlined /> 用户管理（管理员）</>}
            style={{ marginTop: 24 }}
          >
            {userError && <Alert title={userError} type="error" showIcon style={{ marginBottom: 16 }} />}
            {userSuccess && <Alert title={userSuccess} type="success" showIcon style={{ marginBottom: 16 }} />}

            <Space orientation="vertical" style={{ width: '100%' }} size="large">
              <Card type="inner" title={<><UserAddOutlined /> 创建新用户</>}>
                <Form
                  form={createUserForm}
                  layout="inline"
                  onFinish={handleCreateUser}
                >
                  <Form.Item
                    label="用户名"
                    name="username"
                    rules={[{ required: true, message: '请输入用户名' }]}
                  >
                    <Input placeholder="例如: 千早爱音" />
                  </Form.Item>
                  <Form.Item
                    label="密码"
                    name="password"
                    rules={[{ required: true, message: '请输入密码' }]}
                  >
                    <Input.Password placeholder="请输入密码" />
                  </Form.Item>
                  <Form.Item
                    label="角色"
                    name="role"
                    initialValue="User"
                    rules={[{ required: true, message: '请选择角色' }]}
                  >
                    <Select style={{ width: 140 }}>
                      <Select.Option value="Admin">管理员</Select.Option>
                      <Select.Option value="User">普通用户</Select.Option>
                    </Select>
                  </Form.Item>
                  <Form.Item>
                    <Button type="primary" htmlType="submit" loading={isCreatingUser}>
                      创建
                    </Button>
                  </Form.Item>
                </Form>
              </Card>

              <Card type="inner" title={<><KeyOutlined /> 修改用户密码</>}>
                <Form
                  form={updatePasswordForm}
                  layout="inline"
                  onFinish={handleUpdatePassword}
                >
                  <Form.Item
                    label="用户名"
                    name="username"
                    rules={[{ required: true, message: '请输入用户名' }]}
                  >
                    <Input placeholder="要修改密码的用户名" />
                  </Form.Item>
                  <Form.Item
                    label="新密码"
                    name="newPassword"
                    rules={[{ required: true, message: '请输入新密码' }]}
                  >
                    <Input.Password placeholder="请输入新密码" />
                  </Form.Item>
                  <Form.Item>
                    <Button type="primary" htmlType="submit" loading={isUpdatingPassword}>
                      更新密码
                    </Button>
                  </Form.Item>
                </Form>
              </Card>

              <Card type="inner" title="用户列表">
                <List
                  loading={isUsersLoading}
                  dataSource={users}
                  locale={{ emptyText: '暂无用户' }}
                  renderItem={(item) => (
                    <List.Item
                      actions={[
                        <Popconfirm
                          key="delete"
                          title={`确定删除用户 ${item.username} 吗？`}
                          onConfirm={() => handleDeleteUser(item.username)}
                          okText="确定"
                          cancelText="取消"
                        >
                          <Button
                            type="link"
                            icon={<DeleteOutlined />}
                            loading={deletingUsername === item.username}
                            danger
                          >
                            删除
                          </Button>
                        </Popconfirm>,
                      ]}
                    >
                      <List.Item.Meta
                        title={item.username}
                        description={item.role ? `角色：${item.role}` : undefined}
                      />
                    </List.Item>
                  )}
                />
              </Card>
            </Space>
          </Card>
        </Card>
      </Content>
    </Layout>
  );
};

export default Settings;

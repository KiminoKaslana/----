import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Alert, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';

const { Title } = Typography;

const Login: React.FC = () => {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (values: { username: string; password: string }) => {
    setError('');
    setIsLoading(true);

    try {
      await login(values.username, values.password);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError('登录失败，请检查用户名和密码');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
    }}>
      <Card style={{
        width: 400, boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        backgroundColor: '#ffffffbb', backdropFilter: 'blur(5px)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <img src='/images/柴郡大头.jpg' style={{
            borderRadius: '30%',
            width: '30%',
            marginTop: '-50%',
            boxShadow: '4px 4px 12px rgba(0,0,0,0.6)',
          }}></img>
          <Title level={2} style={{ marginTop: '5px' }}>柴郡网盘</Title>
        </div>
        <Form
          name="login"
          onFinish={handleSubmit}
          autoComplete="off"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="请输入用户名"
              size="large"
              autoFocus
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入密码"
              size="large"
            />
          </Form.Item>

          {error && (
            <Form.Item>
              <Alert title={error} type="error" showIcon />
            </Form.Item>
          )}

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={isLoading} block size="large">
              登录
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default Login;

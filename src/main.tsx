import ReactDOM from 'react-dom/client';
import App from './App';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import './main.css';


ReactDOM.createRoot(document.getElementById('root')!).render(
    <ConfigProvider locale={zhCN}>
      <App />
    </ConfigProvider>
);

// 注册 Service Worker 并同步初始令牌
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js', { scope: '/' })
      .then(() => {
        // 等待激活后同步 token
        const sendToken = () => {
          const token = localStorage.getItem('token');
          if (navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'SET_TOKEN', token });
          }
        };

        // 已有控制器，立即发送；否则在控制权取得后再发
        if (navigator.serviceWorker.controller) {
          sendToken();
        } else {
          navigator.serviceWorker.addEventListener('controllerchange', sendToken);
        }
      })
      .catch((err) => {
        console.error('Service Worker 注册失败:', err);
      });
  });
}

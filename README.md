# 网盘前端

基于 React + TypeScript + Vite 构建的网盘系统前端项目。

## 功能特性

- ✅ 用户登录认证（JWT Token）
- ✅ 文件列表浏览
- ✅ 目录导航（面包屑导航）
- ✅ 文件下载
- ✅ 存储配置管理（管理员）
- ✅ 响应式设计

## 技术栈

- React 18
- TypeScript
- Vite
- React Router v6
- Axios

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发环境运行

```bash
npm run dev
```

项目将在 http://localhost:3000 启动

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 配置

### API 代理配置

在 `vite.config.ts` 中配置了 API 代理：

```typescript
proxy: {
  '/api': {
    target: 'http://localhost:5000',  // 后端 API 地址
    changeOrigin: true
  }
}
```

请根据实际后端服务地址修改 `target`。

## 默认账号

- 用户名：`admin`
- 密码：`admin123`

## 项目结构

```
src/
├── components/          # 组件
│   ├── Login.tsx       # 登录组件
│   ├── ProtectedRoute.tsx  # 路由保护组件
│   ├── Header.tsx      # 头部组件
│   ├── Breadcrumb.tsx  # 面包屑导航
│   └── FileList.tsx    # 文件列表
├── contexts/           # 上下文
│   └── AuthContext.tsx # 认证上下文
├── pages/              # 页面
│   ├── FileBrowser.tsx # 文件浏览页
│   └── Settings.tsx    # 设置页
├── services/           # 服务
│   └── api.ts         # API 请求封装
├── styles/            # 样式文件
│   ├── App.css
│   ├── Login.css
│   ├── Header.css
│   ├── Breadcrumb.css
│   ├── FileList.css
│   ├── FileBrowser.css
│   └── Settings.css
├── types/             # 类型定义
│   └── index.ts
├── App.tsx            # 应用主组件
└── main.tsx           # 应用入口
```

## API 接口说明

详见项目根目录的 `API.md` 文件。

## 功能说明

### 认证功能
- 登录页面，支持用户名密码登录
- 自动保存 Token 到 localStorage
- Token 过期自动跳转登录页
- 路由保护，未登录自动重定向

### 文件管理
- 支持多级目录浏览
- 面包屑导航，快速跳转
- 文件信息展示（名称、大小、修改时间）
- 点击文件夹进入子目录
- 点击文件在新标签页打开
- 支持文件下载

### 配置管理（管理员）
- 修改文件存储根目录
- 修改 HTTP 访问地址前缀
- 配置实时保存，立即生效

## 注意事项

1. 确保后端 API 服务已启动
2. 检查 API 代理配置是否正确
3. 文件下载需要配置 Nginx 或其他 Web 服务器
4. 只有管理员用户可以访问设置页面

## License

MIT

## 认证接口

### 1. 用户登录

**POST** `/api/auth/login`

获取 JWT token，用于后续需要认证的请求。

#### 请求体

```json
{
  "username": "admin",
  "password": "admin123"
}
```

#### 响应示例

**成功 (200 OK)**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2025-12-15T10:30:00Z"
  }
}
```

**失败 (401 Unauthorized)**

```json
{
  "success": false,
  "message": "Invalid username or password",
  "data": null
}
```

---

### 2. 验证 Token（供 Nginx 使用）

**GET** `/api/auth/verify`

此接口专为 Nginx `auth_request` 设计，用于验证请求是否携带有效的 Token。

#### 请求头

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### 响应

- **200 OK**: Token 有效
- **401 Unauthorized**: Token 无效或未提供

#### Nginx 配置示例

```nginx
location /files/ {
    auth_request /auth;
    alias /path/to/files/;
}

location = /auth {
    internal;
    proxy_pass http://localhost:5000/api/auth/verify;
    proxy_pass_request_body off;
    proxy_set_header Content-Length "";
    proxy_set_header X-Original-URI $request_uri;
}
```

---

### 3. 获取当前用户信息

**GET** `/api/auth/me`

获取当前已认证用户的信息。

#### 请求头

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### 响应示例

**成功 (200 OK)**

```json
{
  "success": true,
  "message": "Authenticated",
  "data": {
    "username": "admin"
  }
}
```

---

## 配置管理接口

这些接口仅限管理员（Admin 角色）访问。

### 1. 获取存储配置

**GET** `/api/settings/storage`

获取当前的文件存储配置，包括根目录和 HTTP URL 前缀。

#### 请求头

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

⚠️ **需要管理员权限**

#### 响应示例

**成功 (200 OK)**

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "rootPath": "D:\\Files",
    "httpBaseUrl": "http://localhost:8080/files"
  }
}
```

**未授权 (403 Forbidden)**

```json
{
  "type": "https://tools.ietf.org/html/rfc7231#section-6.5.3",
  "title": "Forbidden",
  "status": 403
}
```

---

### 2. 更新存储配置

**PUT** `/api/settings/storage`

更新文件存储配置。配置立即生效，无需重启服务。

#### 请求头

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

⚠️ **需要管理员权限**

#### 请求体

```json
{
  "rootPath": "E:\\NewFilesPath",
  "httpBaseUrl": "https://files.example.com"
}
```

**字段说明**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| rootPath | string | 否 | 文件存储的根目录路径，如不提供则保持不变 |
| httpBaseUrl | string | 否 | HTTP 访问的 URL 前缀，如不提供则保持不变 |

#### 响应示例

**成功 (200 OK)**

```json
{
  "success": true,
  "message": "Settings updated successfully",
  "data": {
    "rootPath": "E:\\NewFilesPath",
    "httpBaseUrl": "https://files.example.com"
  }
}
```

**参数错误 (400 Bad Request)**

```json
{
  "success": false,
  "message": "Cannot create or access directory: E:\\InvalidPath",
  "data": null
}
```

**未授权 (403 Forbidden)**

```json
{
  "type": "https://tools.ietf.org/html/rfc7231#section-6.5.3",
  "title": "Forbidden",
  "status": 403
}
```

#### 注意事项

1. **目录验证**：系统会验证新的根目录是否存在，如不存在会尝试创建
2. **即时生效**：配置更新后立即生效，所有后续请求都将使用新配置
3. **配置持久化**：更新会保存到 `appsettings.json` 文件中
4. **Nginx 同步**：更改 `httpBaseUrl` 后，需要同步更新 Nginx 配置
5. **权限要求**：只有拥有 Admin 角色的用户才能调用此接口

---

## 文件管理接口

所有文件管理接口都需要 JWT 认证。

### 1. 获取目录内容

**GET** `/api/files?path={relativePath}`

列出指定目录下的所有文件和子文件夹。

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| path | string | 否 | 相对路径，空字符串表示根目录 |

#### 请求示例

```
GET /api/files?path=
GET /api/files?path=documents
GET /api/files?path=documents/2024
```

#### 请求头

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### 响应示例

**成功 (200 OK)**

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "currentPath": "documents",
    "parentPath": "",
    "items": [
      {
        "name": "subfolder",
        "path": "documents/subfolder",
        "httpUrl": "http://localhost:8080/files/documents/subfolder",
        "isDirectory": true,
        "size": 0,
        "lastModified": "2025-12-14T10:00:00Z"
      },
      {
        "name": "example.pdf",
        "path": "documents/example.pdf",
        "httpUrl": "http://localhost:8080/files/documents/example.pdf",
        "isDirectory": false,
        "size": 1048576,
        "lastModified": "2025-12-14T09:30:00Z"
      }
    ]
  }
}
```

**目录不存在 (404 Not Found)**

```json
{
  "success": false,
  "message": "Directory not found: invalid/path",
  "data": null
}
```

**访问被拒绝 (403 Forbidden)**

```json
{
  "success": false,
  "message": "Access denied: Path is outside root directory",
  "data": null
}
```

#### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| currentPath | string | 当前目录的相对路径 |
| parentPath | string? | 父目录的相对路径，根目录时为 null |
| items | array | 文件和文件夹列表 |
| items[].name | string | 文件或文件夹名称 |
| items[].path | string | 相对路径 |
| items[].httpUrl | string | HTTP 访问地址（由 Nginx 提供） |
| items[].isDirectory | boolean | 是否为目录 |
| items[].size | long | 文件大小（字节），目录为 0 |
| items[].lastModified | datetime | 最后修改时间 |

---

### 2. 获取文件 URL

**GET** `/api/files/url?path={relativePath}`

获取指定文件或文件夹的 HTTP 访问地址。

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| path | string | 是 | 文件或文件夹的相对路径 |

#### 请求示例

```
GET /api/files/url?path=documents/example.pdf
```

#### 请求头

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### 响应示例

**成功 (200 OK)**

```json
{
  "success": true,
  "message": "Success",
  "data": "http://localhost:8080/files/documents/example.pdf"
}
```

**参数错误 (400 Bad Request)**

```json
{
  "success": false,
  "message": "Path parameter is required",
  "data": null
}
```

---

## 数据模型

### ApiResponse<T>

通用响应包装器

```typescript
{
  success: boolean;      // 请求是否成功
  message: string;       // 响应消息
  data: T | null;        // 响应数据
}
```

### LoginRequest

```typescript
{
  username: string;      // 用户名
  password: string;      // 密码
}
```

### LoginResponse

```typescript
{
  token: string;         // JWT token
  expiresAt: string;     // Token 过期时间（ISO 8601 格式）
}
```

### DirectoryContent

```typescript
{
  currentPath: string;   // 当前目录路径
  parentPath: string?;   // 父目录路径
  items: FileItem[];     // 文件和文件夹列表
}
```

### FileItem

```typescript
{
  name: string;          // 名称
  path: string;          // 相对路径
  httpUrl: string;       // HTTP 访问地址
  isDirectory: boolean;  // 是否为目录
  size: number;          // 大小（字节）
  lastModified: string;  // 最后修改时间（ISO 8601 格式）
}
```
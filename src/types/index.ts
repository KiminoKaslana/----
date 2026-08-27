// API 响应模型
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
}

// 登录相关
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  expiresAt: string;
}

export interface UserInfo {
  username: string;
  role: string;
}

// 文件相关
export interface FileItem {
  name: string;
  path: string;
  httpUrl: string;
  isDirectory: boolean;
  size: number;
  lastModified: string;
}

export interface MediaState {
  file: FileItem;
  type: 'video' | 'audio';
}

export interface DirectoryContent {
  currentPath: string;
  parentPath: string | null;
  items: FileItem[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalFolders: number;
  totalFiles: number;
  totalSize: number;
}

// 存储配置
export interface StorageSettings {
  rootPath: string;
  httpBaseUrl: string;
  useHostBaseUrl: boolean;
  hostBaseUrlProtocol: string;
}

// 字幕相关
export interface SubtitleTrack {
  index: number;
  language: string;
  title: string;
  codec: string;
  httpUrl: string;
  filePath: string;
}

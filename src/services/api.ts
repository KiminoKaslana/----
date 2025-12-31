import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, LoginRequest, LoginResponse, UserInfo, DirectoryContent, StorageSettings, SubtitleTrack } from '../types';

const api = axios.create({
  baseURL: '/',
  timeout: 10000,
});

// 请求拦截器 - 添加 token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理错误
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 认证接口
export const authApi = {
  login: async (data: LoginRequest) => {
    const response = await api.post<ApiResponse<LoginResponse>>('/api/auth/login', data);
    return response.data;
  },

  verify: async () => {
    const response = await api.get<ApiResponse<null>>('/api/auth/verify');
    return response.data;
  },

  getMe: async () => {
    const response = await api.get<ApiResponse<UserInfo>>('/api/auth/me');
    return response.data;
  }
};

// 文件管理接口
export const filesApi = {
  getDirectory: async (path: string = '') => {
    const response = await api.get<ApiResponse<DirectoryContent>>('/api/files', {
      params: { path },
    });
    return response.data;
  },

  getFileUrl: async (path: string) => {
    const response = await api.get<ApiResponse<string>>('/api/files/url', {
      params: { path },
    });
    return response.data;
  },

  getSubtitles: async (path: string) => {
    const response = await api.get<ApiResponse<SubtitleTrack[]>>('/api/files/subtitles', {
      params: { path },
    });
    return response.data;
  },

  // 上传文件（标准 PUT，直接传文件流）
  uploadFile: async (path: string, file: File) => {
    const response = await api.put<ApiResponse<null>>(`/files/${encodeURIComponent(path)}`, file,
      {
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
      });
    return response.status >= 200 && response.status < 300;
  },

  // 删除文件
  deleteFile: async (path: string) => {
    const response = await api.delete<ApiResponse<null>>(`/files/${encodeURIComponent(path)}`);
    return response.status >= 200 && response.status < 300;
  },
};

// 配置管理接口
export const settingsApi = {
  getStorage: async () => {
    const response = await api.get<ApiResponse<StorageSettings>>('/api/settings/storage');
    return response.data;
  },

  updateStorage: async (data: Partial<StorageSettings>) => {
    const response = await api.put<ApiResponse<StorageSettings>>('/api/settings/storage', data);
    return response.data;
  },
};

// 用户管理接口（仅管理员可用）
export const userManagementApi = {
  // 创建用户
  createUser: async (data: { Username: string; Password: string; Role: string }) => {
    const response = await api.post<ApiResponse<null>>('/api/UserManagement/create', data);
    return response.status >= 200 && response.status < 300;
  },

  // 更新指定用户密码
  updatePassword: async (data: { username: string; newPassword: string }) => {
    const response = await api.put<ApiResponse<null>>('/api/UserManagement/update-password', data);
    return response.status >= 200 && response.status < 300;
  },

  // 删除用户
  deleteUser: async (username: string) => {
    const response = await api.delete<ApiResponse<null>>(`/api/UserManagement/delete/${encodeURIComponent(username)}`);
    return response.status >= 200 && response.status < 300;
  },

  // 获取用户列表
  listUsers: async () => {
    const response = await api.get<UserInfo[]>('/api/UserManagement/list');
    return response.data;
  },
};

export default api;

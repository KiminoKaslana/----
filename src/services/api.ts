import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, LoginRequest, LoginResponse, UserInfo, DirectoryContent, StorageSettings, SubtitleTrack } from '../types';

const api = axios.create({
  baseURL: '/api',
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
    const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', data);
    return response.data;
  },

  verify: async () => {
    const response = await api.get<ApiResponse<null>>('/auth/verify');
    return response.data;
  },

  getMe: async () => {
    const response = await api.get<ApiResponse<UserInfo>>('/auth/me');
    return response.data;
  },
};

// 文件管理接口
export const filesApi = {
  getDirectory: async (path: string = '') => {
    const response = await api.get<ApiResponse<DirectoryContent>>('/files', {
      params: { path },
    });
    return response.data;
  },

  getFileUrl: async (path: string) => {
    const response = await api.get<ApiResponse<string>>('/files/url', {
      params: { path },
    });
    return response.data;
  },

  getSubtitles: async (path: string) => {
    const response = await api.get<ApiResponse<SubtitleTrack[]>>('/files/subtitles', {
      params: { path },
    });
    return response.data;
  },
};

// 配置管理接口
export const settingsApi = {
  getStorage: async () => {
    const response = await api.get<ApiResponse<StorageSettings>>('/settings/storage');
    return response.data;
  },

  updateStorage: async (data: Partial<StorageSettings>) => {
    const response = await api.put<ApiResponse<StorageSettings>>('/settings/storage', data);
    return response.data;
  },
};

export default api;

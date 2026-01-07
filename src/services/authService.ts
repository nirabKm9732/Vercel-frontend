import axios from 'axios';
import { ApiResponse, LoginCredentials, RegisterData, User } from '../types';

// Normalize API base URL to avoid common misconfigurations (e.g., ':5000/api')
function resolveApiBaseUrl(): string {
  const raw = process.env.REACT_APP_API_URL;
  
  // If explicitly set, use it
  if (raw && raw.trim() !== '') {
    // If it starts with http(s), assume correct
    if (/^https?:\/\//i.test(raw)) {
      return raw;
    }
    // If it accidentally starts with ':' (e.g., ':5000/api'), fix to use current hostname
    if (raw.startsWith(':')) {
      const originHost = typeof window !== 'undefined' ? (window.location.hostname || 'localhost') : 'localhost';
      return `http://${originHost}${raw}`;
    }
    // If it starts with '/', use current origin
    if (raw.startsWith('/')) {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      return `${origin}${raw}`;
    }
    // Fallback: assume host:port/path and prefix http://
    return `http://${raw}`;
  }
  
  // Default: Auto-detect based on current hostname
  // This allows network access - if accessed via IP, it will use that IP for API calls
  if (typeof window !== 'undefined') {
    const currentHost = window.location.hostname;
    const apiPort = '5000';
    // If accessing from localhost, use localhost; otherwise use current hostname (IP address)
    return `http://${currentHost}:${apiPort}/api`;
  }
  
  // Server-side fallback
  return 'http://localhost:5000/api';
}

const API_BASE_URL = resolveApiBaseUrl();

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const authStorage = localStorage.getItem('auth-storage');
    if (authStorage) {
      try {
        const { state } = JSON.parse(authStorage);
        if (state?.token) {
          config.headers.Authorization = `Bearer ${state.token}`;
        }
      } catch (error) {
        console.error('Error parsing auth storage:', error);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors and token refresh
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value?: any) => void; reject: (reason?: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // NEVER clear auth on network errors (no response) or during video calls
    const isNetworkError = !error.response;
    const isVideoCallPage = window.location.pathname.includes('/video/');
    
    // Handle 401 errors - try to refresh token
    if (error.response?.status === 401 && !isNetworkError && !isVideoCallPage && !originalRequest._retry) {
      // Skip refresh for auth endpoints - just reject without showing errors
      if (originalRequest.url?.includes('/auth/login') || 
          originalRequest.url?.includes('/auth/register') || 
          originalRequest.url?.includes('/auth/refresh') ||
          originalRequest.url?.includes('/auth/verify')) {
        // Don't show errors for auth endpoints - they're expected during login/register
        return Promise.reject(error);
      }
      
      // Don't interfere with medicine order creation errors - let them be handled by the component
      if (originalRequest.url?.includes('/medicines/orders')) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const authStorage = localStorage.getItem('auth-storage');
        if (authStorage) {
          const { state } = JSON.parse(authStorage);
          if (state?.refreshToken) {
            // Try to refresh token
            const refreshResponse = await api.post('/auth/refresh', { 
              refreshToken: state.refreshToken 
            });
            
            if (refreshResponse.data.success && refreshResponse.data.data) {
              const { token: newToken, refreshToken: newRefreshToken } = refreshResponse.data.data;
              
              // Update stored tokens
              const updatedState = {
                ...state,
                token: newToken,
                refreshToken: newRefreshToken
              };
              localStorage.setItem('auth-storage', JSON.stringify({ state: updatedState }));
              
              // Update authorization header
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              
              // Process queued requests
              processQueue(null, newToken);
              isRefreshing = false;
              
              // Retry original request
              return api(originalRequest);
            }
          }
        }
      } catch (refreshError) {
        // Refresh failed - clear auth and redirect to login
        processQueue(refreshError, null);
        isRefreshing = false;
        
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          localStorage.removeItem('auth-storage');
          setTimeout(() => {
            window.location.href = '/login';
          }, 100);
        }
        return Promise.reject(refreshError);
      }
    }
    
    // For network errors or video calls, don't clear auth - just reject the promise
    return Promise.reject(error);
  }
);

export const authService = {
  // Login user
  login: async (credentials: LoginCredentials): Promise<ApiResponse<{ user: User; token: string; refreshToken: string }>> => {
    try {
      const response = await api.post('/auth/login', credentials);
      return response.data;
    } catch (error: any) {
      // Extract error message from response
      let msg = 'Login failed';
      if (error.response?.data?.message) {
        msg = error.response.data.message;
      } else if (error.message && typeof error.message === 'string') {
        msg = error.message;
      }
      // Create a new error with the message
      const loginError = new Error(msg);
      // Preserve response for better error handling
      (loginError as any).response = error.response;
      throw loginError;
    }
  },

  // Register user
  register: async (data: RegisterData): Promise<ApiResponse<{ user: User; token: string; refreshToken: string }>> => {
    try {
      const response = await api.post('/auth/register', data);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Registration failed');
      throw new Error(msg);
    }
  },

  // Verify token
  verifyToken: async (): Promise<ApiResponse<{ user: User }>> => {
    try {
      const response = await api.get('/auth/verify');
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Token verification failed');
      throw new Error(msg);
    }
  },

  // Get user profile
  getProfile: async (): Promise<ApiResponse<{ user: User }>> => {
    try {
      const response = await api.get('/auth/profile');
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Failed to fetch profile');
      throw new Error(msg);
    }
  },

  // Logout user
  logout: async (): Promise<ApiResponse<null>> => {
    try {
      const response = await api.post('/auth/logout');
      return response.data;
    } catch (error: any) {
      // Even if logout fails on server, we should still clear local storage
      return { success: true, message: 'Logged out successfully' };
    }
  },

  // Refresh access token
  refreshToken: async (refreshToken: string): Promise<ApiResponse<{ token: string; refreshToken: string }>> => {
    try {
      const response = await api.post('/auth/refresh', { refreshToken });
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.message || (typeof error.message === 'string' ? error.message : 'Token refresh failed');
      throw new Error(msg);
    }
  }
};

export default api;

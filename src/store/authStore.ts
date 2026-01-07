import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthState, User, LoginCredentials, RegisterData } from '../types';
import { authService } from '../services/authService';

interface AuthActions {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  setRefreshToken: (refreshToken: string) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
  checkAuth: () => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
}

type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,

      // Actions
      login: async (credentials: LoginCredentials) => {
        try {
          set({ isLoading: true });
          const response = await authService.login(credentials);
          
          if (response.success && response.data) {
            // Normalize user object: ensure _id exists (backend may return 'id')
            const user = response.data.user;
            if (user.id && !user._id) {
              user._id = user.id;
            }
            
            set({
              user: user,
              token: response.data.token,
              refreshToken: response.data.refreshToken || null,
              isAuthenticated: true,
              isLoading: false
            });
            
            // Ensure state is persisted before returning
            // This gives Zustand persist middleware time to update localStorage
            await new Promise(resolve => setTimeout(resolve, 0));
          } else {
            const errorMessage = response.message || 'Login failed';
            set({ isLoading: false });
            throw new Error(errorMessage);
          }
        } catch (error: any) {
          set({ isLoading: false });
          // Extract error message from response if available
          let errorMessage = 'Invalid credentials. Please check your email and password.';
          
          // Try multiple ways to get the error message
          if (error?.response?.data?.message) {
            errorMessage = error.response.data.message;
          } else if (error?.message) {
            errorMessage = error.message;
          } else if (error?.response?.data?.error) {
            errorMessage = error.response.data.error;
          }
          
          // Create error with preserved response for better handling
          const loginError = new Error(errorMessage);
          (loginError as any).response = error?.response;
          throw loginError;
        }
      },

      register: async (data: RegisterData) => {
        try {
          set({ isLoading: true });
          const response = await authService.register(data);
          
          if (response.success && response.data) {
            // Normalize user object: ensure _id exists (backend may return 'id')
            const user = response.data.user;
            if (user.id && !user._id) {
              user._id = user.id;
            }
            
            set({
              user: user,
              token: response.data.token,
              refreshToken: response.data.refreshToken || null,
              isAuthenticated: true,
              isLoading: false
            });
            
            // Ensure state is persisted before returning
            await new Promise(resolve => setTimeout(resolve, 0));
          } else {
            throw new Error(response.message || 'Registration failed');
          }
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false
        });
        // Clear from localStorage
        localStorage.removeItem('auth-storage');
      },

      setUser: (user: User) => {
        set({ user, isAuthenticated: true });
      },

      setToken: (token: string) => {
        set({ token });
      },

      setRefreshToken: (refreshToken: string) => {
        set({ refreshToken });
      },

      clearAuth: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false
        });
      },

      refreshAccessToken: async () => {
        try {
          const refreshToken = get().refreshToken;
          if (!refreshToken) {
            return false;
          }

          const response = await authService.refreshToken(refreshToken);
          if (response.success && response.data) {
            set({
              token: response.data.token,
              refreshToken: response.data.refreshToken
            });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Token refresh failed:', error);
          // If refresh fails, clear auth
          get().clearAuth();
          return false;
        }
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      checkAuth: async () => {
        try {
          const token = get().token;
          const currentUser = get().user; // Preserve current user during verification
          
          // If we're on login/register page, don't check auth to avoid errors
          if (typeof window !== 'undefined' && 
              (window.location.pathname === '/login' || window.location.pathname === '/register')) {
            set({ isLoading: false });
            return;
          }
          
          if (!token) {
            // Only clear if we truly have no token
            if (!currentUser) {
              get().clearAuth();
            }
            return;
          }

          // Don't clear user during verification - keep existing user from localStorage
          set({ isLoading: true });
          
          try {
            // Add timeout to prevent hanging requests
            const timeoutPromise = new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Auth check timeout')), 5000)
            );
            
            const response = await Promise.race([
              authService.verifyToken(),
              timeoutPromise
            ]) as any;
            
            if (response?.success && response?.data) {
              // Normalize user object: ensure _id exists (backend may return 'id')
              const user = response.data.user;
              if (user.id && !user._id) {
                user._id = user.id;
              }
              
              set({ 
                user: user, 
                isAuthenticated: true, 
                isLoading: false 
              });
            } else {
              // Only clear if verification explicitly fails (not network error)
              if (response?.success === false) {
                // Only clear if we're not on login/register page
                if (typeof window !== 'undefined' && 
                    window.location.pathname !== '/login' && 
                    window.location.pathname !== '/register') {
                  get().clearAuth();
                } else {
                  set({ isLoading: false });
                }
              } else {
                // Keep existing state if response is malformed
                set({ isLoading: false });
              }
            }
          } catch (err: any) {
            // Silently handle auth check errors - don't log or show errors on login page
            const isLoginPage = typeof window !== 'undefined' && 
                               (window.location.pathname === '/login' || 
                                window.location.pathname === '/register');
            
            if (!isLoginPage) {
              console.error('Auth verification failed:', err);
            }
            
            // NEVER clear auth on network errors or timeouts
            // Only clear if it's a real 401 unauthorized error
            const is401 = err?.response?.status === 401 || 
                         (err instanceof Error && err.message.includes('401'));
            
            if (is401 && !isLoginPage) {
              // Real authentication failure - only clear if not on login page
              get().clearAuth();
            } else {
              // Network error, timeout, or other issue - PRESERVE existing state
              set({ isLoading: false });
              // Don't clear user data - it might be a temporary network issue
            }
          }
        } catch (error) {
          // Silently handle errors on login page
          const isLoginPage = typeof window !== 'undefined' && 
                             (window.location.pathname === '/login' || 
                              window.location.pathname === '/register');
          
          if (!isLoginPage) {
            console.error('Auth verification failed:', error);
          }
          // Don't clear on unexpected errors - might be network issue
          set({ isLoading: false });
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);

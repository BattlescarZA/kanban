import { create } from 'zustand';
import { authAPI } from '../services/api';

// Auto-logout timer
let logoutTimer = null;
const TOKEN_EXPIRY_TIME = 12 * 60 * 60 * 1000; // 12 hours in milliseconds

const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('user')) || null,
  token: localStorage.getItem('token') || null,
  isAuthenticated: !!localStorage.getItem('token'),
  loading: false,
  error: null,

  // Start auto-logout timer
  startLogoutTimer: () => {
    // Clear any existing timer
    if (logoutTimer) {
      clearTimeout(logoutTimer);
    }

    // Set new timer for 12 hours
    logoutTimer = setTimeout(() => {
      console.log('🔒 Auto-logout: Session expired after 12 hours');
      get().logout();
      
      // Show notification to user
      if (window.location.pathname !== '/login') {
        alert('Your session has expired. Please log in again.');
        window.location.href = '/login';
      }
    }, TOKEN_EXPIRY_TIME);

    // Store login timestamp
    localStorage.setItem('loginTimestamp', Date.now().toString());
  },

  // Check if session is still valid
  checkSessionValidity: () => {
    const loginTimestamp = localStorage.getItem('loginTimestamp');
    if (!loginTimestamp) return false;

    const elapsed = Date.now() - parseInt(loginTimestamp);
    if (elapsed >= TOKEN_EXPIRY_TIME) {
      console.log('🔒 Session expired, logging out');
      get().logout();
      return false;
    }
    return true;
  },

  login: async (credentials) => {
    set({ loading: true, error: null });
    try {
      // Store company name before making the request
      if (credentials.companyName) {
        localStorage.setItem('companyName', credentials.companyName);
      }
      
      const response = await authAPI.login(credentials);
      const { token, user } = response.data.data;
      
      // Store login timestamp BEFORE setting state
      localStorage.setItem('loginTimestamp', Date.now().toString());
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      set({
        user,
        token,
        isAuthenticated: true,
        loading: false,
        error: null
      });

      // Start auto-logout timer
      get().startLogoutTimer();
      
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Login failed';
      set({ loading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  register: async (userData) => {
    set({ loading: true, error: null });
    try {
      const response = await authAPI.register(userData);
      const { token, user } = response.data.data;
      
      // Store login timestamp BEFORE setting state
      localStorage.setItem('loginTimestamp', Date.now().toString());
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      set({
        user,
        token,
        isAuthenticated: true,
        loading: false,
        error: null
      });

      // Start auto-logout timer
      get().startLogoutTimer();
      
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Registration failed';
      set({ loading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  logout: () => {
    // Clear logout timer
    if (logoutTimer) {
      clearTimeout(logoutTimer);
      logoutTimer = null;
    }

    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('companyName');
    localStorage.removeItem('loginTimestamp');
    
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null
    });
  },

  updateUser: (userData) => {
    const updatedUser = { ...useAuthStore.getState().user, ...userData };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    set({ user: updatedUser });
  },

  clearError: () => set({ error: null })
}));

export default useAuthStore;

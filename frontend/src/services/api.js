import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || (
  import.meta.env.PROD
    ? 'https://bffkanban.quantanova.ai/api'
    : 'http://localhost:14888/api'
);

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
});

// Request interceptor to add auth token and company name
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    const companyName = localStorage.getItem('companyName');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (companyName) {
      config.headers['x-company-name'] = companyName;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data)
};

// User API
export const userAPI = {
  getAllUsers: (params) => api.get('/users', { params }),
  getUserById: (id) => api.get(`/users/${id}`),
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`),
  getUserStats: () => api.get('/users/stats'),
  resetUserPassword: (id, data) => api.put(`/users/${id}/reset-password`, data)
};

// Board API
export const boardAPI = {
  getAllBoards: (params) => api.get('/boards', { params }),
  getBoardById: (id) => api.get(`/boards/${id}`),
  createBoard: (data) => api.post('/boards', data),
  updateBoard: (id, data) => api.put(`/boards/${id}`, data),
  deleteBoard: (id) => api.delete(`/boards/${id}`),
  archiveBoard: (id, isArchived) => api.patch(`/boards/${id}/archive`, { isArchived }),
  addMember: (id, data) => api.post(`/boards/${id}/members`, data),
  removeMember: (id, userId) => api.delete(`/boards/${id}/members/${userId}`)
};

// List API
export const listAPI = {
  getListsByBoard: (boardId) => api.get(`/lists/board/${boardId}`),
  createList: (boardId, data) => api.post(`/lists/board/${boardId}`, data),
  updateList: (id, data) => api.put(`/lists/${id}`, data),
  deleteList: (id) => api.delete(`/lists/${id}`),
  reorderLists: (boardId, listOrders) => api.patch(`/lists/board/${boardId}/reorder`, { listOrders })
};

// Card API
export const cardAPI = {
  getCardsByBoard: (boardId) => api.get(`/cards/board/${boardId}`),
  getCardsByList: (listId) => api.get(`/cards/list/${listId}`),
  getCardById: (id) => api.get(`/cards/${id}`),
  createCard: (listId, data) => api.post(`/cards/list/${listId}`, data),
  updateCard: (id, data) => api.put(`/cards/${id}`, data),
  moveCard: (id, data) => api.patch(`/cards/${id}/move`, data),
  deleteCard: (id) => api.delete(`/cards/${id}`),
  addComment: (id, data) => api.post(`/cards/${id}/comments`, data),
  addChecklistItem: (id, data) => api.post(`/cards/${id}/checklist`, data),
  toggleChecklistItem: (id, itemId) => api.patch(`/cards/${id}/checklist/${itemId}`),
  uploadAttachment: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/cards/${id}/attachments`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },
  deleteAttachment: (cardId, attachmentId) => api.delete(`/cards/${cardId}/attachments/${attachmentId}`)
};

// Analytics API
export const analyticsAPI = {
  getDashboardAnalytics: () => api.get('/analytics/dashboard'),
  getBoardAnalytics: (boardId) => api.get(`/analytics/board/${boardId}`)
};

export const searchAPI = {
  globalSearch: (query, type = 'all') => api.get(`/search?q=${encodeURIComponent(query)}&type=${type}`),
  advancedSearch: (filters) => api.post('/search/advanced', filters)
};

export default api;

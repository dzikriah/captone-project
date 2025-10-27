/**
 * API Client
 * Mengelola semua HTTP request ke backend
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

/**
 * Helper function untuk membuat HTTP request
 * @param {string} endpoint - API endpoint (contoh: '/chat')
 * @param {object} options - Fetch options (method, headers, body, dll)
 * @returns {Promise<object>} Response data
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP Error: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API Request Error:', error);
    throw error;
  }
}

/**
 * API Methods
 */
export const api = {
  /**
   * Login dengan Google ID Token
   * @param {string} idToken - Firebase ID token dari Google Sign-In
   */
  login: async (idToken) => {
    return apiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
  },

  /**
   * Kirim pertanyaan ke RAG model
   * @param {string} query - Pertanyaan user
   * @param {string} language - Bahasa response (id/en/ko/ja)
   * @param {string} sessionId - ID session chat (opsional)
   * @param {string} token - Auth token
   */
  sendChat: async (query, language, sessionId, token) => {
    return apiRequest('/chat', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ query, language, sessionId }),
    });
  },

  /**
   * Ambil history chat sessions
   * @param {string} token - Auth token
   */
  getHistory: async (token) => {
    return apiRequest('/history', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  },

  /**
   * Health check
   */
  healthCheck: async () => {
    return apiRequest('/health', {
      method: 'GET',
    });
  },
};

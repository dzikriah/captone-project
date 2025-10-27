import { useState, useCallback } from 'react';

/**
 * Custom Hook: useApi
 * Simplify API calls dengan state management built-in
 * 
 * Benefits:
 * - Tidak perlu manual handle loading/error di setiap komponen
 * - Reusable untuk berbagai API calls
 * - Clean code
 * 
 * Usage:
 * const { execute, loading, error, data } = useApi(apiFunction);
 * await execute(params);
 */
export const useApi = (apiFunction) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  /**
   * Execute API call
   * useCallback untuk prevent unnecessary re-renders
   */
  const execute = useCallback(async (...args) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await apiFunction(...args);
      setData(result);
      
      return result;
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiFunction]);

  /**
   * Reset state
   */
  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    execute,
    loading,
    error,
    data,
    reset,
  };
};

/**
 * Custom Hook: useScrollToBottom
 * Auto scroll ke bawah saat ada message baru
 * Berguna untuk chat window
 */
export const useScrollToBottom = (dependency) => {
  const scrollToBottom = useCallback(() => {
    const chatContainer = document.getElementById('chat-container');
    if (chatContainer) {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  }, []);

  // Auto scroll setiap kali dependency berubah (misal: messages array)
  useState(() => {
    scrollToBottom();
  }, [dependency, scrollToBottom]);

  return scrollToBottom;
};

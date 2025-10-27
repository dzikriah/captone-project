import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/apiClient';
import { useAuth } from './AuthContext';

/**
 * ChatContext
 * Mengelola state chat: messages, sessions, language
 * 
 * State yang dikelola:
 * - messages: array of message objects
 * - sessions: list of chat sessions
 * - currentSessionId: session yang sedang aktif
 * - language: bahasa yang dipilih user
 * - loading: status loading saat kirim message
 */

const ChatContext = createContext(null);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat harus digunakan dalam ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  
  const [messages, setMessages] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [language, setLanguage] = useState('id'); // default: Bahasa Indonesia
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Load chat history saat user login
   */
  useEffect(() => {
    if (isAuthenticated && token) {
      loadHistory();
    }
  }, [isAuthenticated, token]);

  /**
   * Load history dari backend
   * Mengambil semua session dan messages user
   */
  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await api.getHistory(token);
      
      // Data format dari backend:
      // { sessions: [{ sessionId, messages: [...] }] }
      setSessions(data.sessions || []);
      
      // Set session terakhir sebagai active (opsional)
      if (data.sessions && data.sessions.length > 0) {
        const lastSession = data.sessions[0];
        setCurrentSessionId(lastSession.sessionId);
        setMessages(lastSession.messages || []);
      }
      
      setError(null);
    } catch (err) {
      console.error('Error loading history:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Kirim message ke RAG model
   * @param {string} query - Pertanyaan user
   * 
   * Flow:
   * 1. Tambahkan user message ke UI (optimistic update)
   * 2. Kirim request ke backend
   * 3. Terima response dan tambahkan bot message
   * 4. Update messages state
   */
  const sendMessage = async (query) => {
    if (!query.trim()) return;

    try {
      setLoading(true);
      setError(null);

      // Tambah user message ke UI dulu (optimistic update)
      const userMessage = {
        id: Date.now(),
        role: 'user',
        content: query,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, userMessage]);

      // Kirim ke backend
      const response = await api.sendChat(
        query,
        language,
        currentSessionId,
        token
      );

      /**
       * Response format dari backend:
       * {
       *   sessionId: "abc123",
       *   answer: "Jawaban dari model...",
       *   citations: [
       *     { ref: "1", docId: "doc123", title: "Judul Dokumen" }
       *   ]
       * }
       */

      // Update sessionId jika ada session baru
      if (response.sessionId && response.sessionId !== currentSessionId) {
        setCurrentSessionId(response.sessionId);
      }

      // Tambah bot message
      const botMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: response.answer,
        citations: response.citations || [],
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, botMessage]);

    } catch (err) {
      console.error('Error sending message:', err);
      setError(err.message);
      
      // Tambah error message ke UI
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: 'Maaf, terjadi kesalahan. Silakan coba lagi.',
        isError: true,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Buat session baru
   */
  const createNewSession = () => {
    setCurrentSessionId(null);
    setMessages([]);
    setError(null);
  };

  /**
   * Load session yang dipilih dari sidebar
   * @param {string} sessionId - ID session yang akan diload
   */
  const loadSession = (sessionId) => {
    const session = sessions.find(s => s.sessionId === sessionId);
    if (session) {
      setCurrentSessionId(sessionId);
      setMessages(session.messages || []);
      setError(null);
    }
  };

  /**
   * Ganti bahasa
   * @param {string} lang - Kode bahasa (id/en/ko/ja)
   */
  const changeLanguage = (lang) => {
    setLanguage(lang);
  };

  const value = {
    messages,
    sessions,
    currentSessionId,
    language,
    loading,
    error,
    sendMessage,
    loadHistory,
    createNewSession,
    loadSession,
    changeLanguage,
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};

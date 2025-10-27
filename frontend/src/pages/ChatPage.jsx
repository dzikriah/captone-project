import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import InputBar from '../components/InputBar';
import LanguageSelector from '../components/LanguageSelector';

/**
 * ChatPage Component
 * Layout utama untuk aplikasi chat
 * 
 * Layout structure:
 * ┌─────────────┬────────────────────────┐
 * │             │  Header + LangSelector │
 * │   Sidebar   ├────────────────────────┤
 * │             │     Chat Window        │
 * │             ├────────────────────────┤
 * │             │      Input Bar         │
 * └─────────────┴────────────────────────┘
 */

export default function ChatPage() {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  /**
   * Redirect ke login jika belum authenticated
   */
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, loading, navigate]);

  // Show loading saat checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar - Desktop */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Mobile Menu Button - TODO: implement mobile sidebar */}
              <button 
                className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
                aria-label="Menu"
              >
                <svg 
                  className="w-6 h-6 text-gray-600" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M4 6h16M4 12h16M4 18h16" 
                  />
                </svg>
              </button>

              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  RAG LLM Assistant
                </h1>
                <p className="text-xs text-gray-500">
                  Powered by Gemini + Vertex AI
                </p>
              </div>
            </div>

            {/* Language Selector */}
            <LanguageSelector />
          </div>
        </header>

        {/* Chat Window */}
        <ChatWindow />

        {/* Input Bar */}
        <InputBar />
      </div>
    </div>
  );
}

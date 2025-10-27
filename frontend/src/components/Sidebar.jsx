import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';

/**
 * Sidebar Component
 * Menampilkan list chat sessions dan navigasi
 * 
 * Features:
 * - List of previous sessions
 * - Create new session button
 * - Active session indicator
 * - User profile section
 * - Logout button
 */

export default function Sidebar() {
  const { sessions, currentSessionId, loadSession, createNewSession } = useChat();
  const { user, logout } = useAuth();

  /**
   * Format tanggal untuk display
   */
  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Hari ini';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Kemarin';
    } else {
      return date.toLocaleDateString('id-ID', { 
        day: 'numeric', 
        month: 'short' 
      });
    }
  };

  /**
   * Get preview text dari session (first user message)
   */
  const getSessionPreview = (session) => {
    const firstUserMessage = session.messages?.find(m => m.role === 'user');
    if (!firstUserMessage) return 'Session baru';
    
    const preview = firstUserMessage.content.substring(0, 50);
    return preview.length < firstUserMessage.content.length 
      ? preview + '...' 
      : preview;
  };

  return (
    <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <button
          onClick={createNewSession}
          className="w-full px-4 py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 font-medium"
        >
          <svg 
            className="w-5 h-5" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M12 4v16m8-8H4" 
            />
          </svg>
          Session Baru
        </button>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="p-2 space-y-1">
          {sessions.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-gray-500">
              Belum ada riwayat chat
            </div>
          ) : (
            sessions.map((session) => {
              const isActive = session.sessionId === currentSessionId;
              
              return (
                <button
                  key={session.sessionId}
                  onClick={() => loadSession(session.sessionId)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                    isActive 
                      ? 'bg-white shadow-sm border border-gray-200' 
                      : 'hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <svg 
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        isActive ? 'text-blue-500' : 'text-gray-400'
                      }`}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" 
                      />
                    </svg>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${
                        isActive ? 'text-gray-900' : 'text-gray-700'
                      }`}>
                        {getSessionPreview(session)}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatDate(session.createdAt || session.messages?.[0]?.timestamp)}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* User Profile & Logout */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex items-center gap-3 mb-3">
          {user?.photoURL ? (
            <img 
              src={user.photoURL} 
              alt={user.displayName}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
              <span className="text-gray-600 font-medium">
                {user?.displayName?.charAt(0) || 'U'}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user?.displayName || 'User'}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user?.email}
            </p>
          </div>
        </div>
        
        <button
          onClick={logout}
          className="w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <svg 
            className="w-4 h-4" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
            />
          </svg>
          Keluar
        </button>
      </div>
    </div>
  );
}

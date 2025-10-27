import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ChatProvider } from './context/ChatContext';
import LoginPage from './pages/LoginPage';
import ChatPage from './pages/ChatPage';

/**
 * App Component
 * Root component aplikasi
 * 
 * Architecture:
 * - BrowserRouter: Handle routing
 * - AuthProvider: Provide auth state ke seluruh app
 * - ChatProvider: Provide chat state (harus di dalam AuthProvider karena butuh token)
 * - Routes: Define pages
 */

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ChatProvider>
          <Routes>
            {/* Login Page */}
            <Route path="/" element={<LoginPage />} />
            
            {/* Chat Page */}
            <Route path="/chat" element={<ChatPage />} />
            
            {/* Fallback: redirect ke home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

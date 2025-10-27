import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect } from 'react';

/**
 * LoginPage Component
 * Halaman login dengan Google Sign-In
 * 
 * Flow:
 * 1. User klik "Masuk dengan Google"
 * 2. Popup Google Sign-In muncul
 * 3. Setelah berhasil, redirect ke /chat
 */

export default function LoginPage() {
  const { loginWithGoogle, isAuthenticated, loading, error } = useAuth();
  const navigate = useNavigate();

  /**
   * Redirect ke chat jika sudah login
   */
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/chat');
    }
  }, [isAuthenticated, navigate]);

  /**
   * Handle login button click
   */
  const handleLogin = async () => {
    try {
      await loginWithGoogle();
      // Navigate akan dilakukan otomatis oleh useEffect di atas
    } catch (err) {
      // Error sudah di-handle di AuthContext
      console.error('Login failed:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-blue-500 rounded-2xl mx-auto mb-4 flex items-center justify-center">
            <span className="text-4xl">🌏</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            RAG LLM Assistant
          </h1>
          <p className="text-gray-600">
            Persiapan Bekerja di Korea & Jepang
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Selamat Datang
          </h2>
          <p className="text-gray-600 mb-6">
            Masuk untuk mulai bertanya tentang proses, persyaratan, dan tips bekerja di luar negeri.
          </p>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">
                {error}
              </p>
            </div>
          )}

          {/* Google Login Button */}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-white border-2 border-gray-300 hover:border-gray-400 hover:shadow-md text-gray-700 font-medium py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <svg 
                  className="animate-spin w-5 h-5" 
                  fill="none" 
                  viewBox="0 0 24 24"
                >
                  <circle 
                    className="opacity-25" 
                    cx="12" 
                    cy="12" 
                    r="10" 
                    stroke="currentColor" 
                    strokeWidth="4"
                  />
                  <path 
                    className="opacity-75" 
                    fill="currentColor" 
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>Menghubungkan...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Masuk dengan Google</span>
              </>
            )}
          </button>

          {/* Info */}
          <p className="mt-6 text-xs text-gray-500 text-center">
            Dengan masuk, kamu menyetujui penggunaan data sesuai kebijakan privasi kami
          </p>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl mb-1">🇰🇷</div>
            <p className="text-xs text-gray-600">Info Korea</p>
          </div>
          <div>
            <div className="text-2xl mb-1">🇯🇵</div>
            <p className="text-xs text-gray-600">Info Jepang</p>
          </div>
          <div>
            <div className="text-2xl mb-1">📚</div>
            <p className="text-xs text-gray-600">Dokumen Resmi</p>
          </div>
        </div>
      </div>
    </div>
  );
}

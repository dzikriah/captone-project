import { createContext, useContext, useState, useEffect } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleProvider } from '../services/firebaseConfig';
import { api } from '../services/apiClient';

/**
 * AuthContext
 * Mengelola state autentikasi user (login, logout, user info, token)
 * 
 * Konsep Context API:
 * - Context adalah cara React untuk share data ke banyak komponen tanpa props drilling
 * - Context ini akan wrap seluruh aplikasi, jadi semua komponen bisa akses auth state
 */

const AuthContext = createContext(null);

/**
 * Custom Hook untuk mengakses AuthContext
 * Ini shortcut agar kita tidak perlu import useContext di setiap file
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan dalam AuthProvider');
  }
  return context;
};

/**
 * AuthProvider Component
 * Provider yang membungkus aplikasi dan menyediakan auth state ke semua child components
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * useEffect untuk listen perubahan auth state
   * Jika user login/logout, Firebase akan trigger callback ini
   */
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Ambil ID token dari Firebase
          const idToken = await firebaseUser.getIdToken();
          
          // Verifikasi token ke backend kita
          const response = await api.login(idToken);
          
          // Simpan user info & token
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          });
          setToken(response.token || idToken);
          setError(null);
        } catch (err) {
          console.error('Error verifying token:', err);
          setError(err.message);
          setUser(null);
          setToken(null);
        }
      } else {
        // User tidak login
        setUser(null);
        setToken(null);
      }
      setLoading(false);
    });

    // Cleanup subscription saat component unmount
    return () => unsubscribe();
  }, []);

  /**
   * Login dengan Google
   * Menggunakan Firebase popup untuk autentikasi
   */
  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Tampilkan popup Google Sign-In
      const result = await signInWithPopup(auth, googleProvider);
      
      // onAuthStateChanged akan handle sisanya
      return result.user;
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Logout
   */
  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setToken(null);
      setError(null);
    } catch (err) {
      console.error('Logout error:', err);
      setError(err.message);
      throw err;
    }
  };

  // Value yang akan di-share ke semua komponen
  const value = {
    user,
    token,
    loading,
    error,
    loginWithGoogle,
    logout,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

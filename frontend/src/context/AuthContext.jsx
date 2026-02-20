import { createContext, useContext, useState, useEffect } from 'react';
import { getStudentMe } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('studentToken'));
  const [loading, setLoading] = useState(!!token);

  useEffect(() => {
    if (!token) {
      setStudent(null);
      setLoading(false);
      return;
    }
    getStudentMe(token)
      .then(setStudent)
      .catch(() => {
        localStorage.removeItem('studentToken');
        setToken(null);
        setStudent(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = (newToken, studentData) => {
    localStorage.setItem('studentToken', newToken);
    setToken(newToken);
    setStudent(studentData);
  };

  const logout = () => {
    localStorage.removeItem('studentToken');
    setToken(null);
    setStudent(null);
  };

  return (
    <AuthContext.Provider value={{ student, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

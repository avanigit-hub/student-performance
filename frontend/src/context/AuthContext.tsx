import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  token: string | null;
  loading: boolean;
  loginStudent: (name: string, usn: string, email: string, pass: string) => Promise<void>;
  loginTeacher: (email: string, pass: string) => Promise<void>;
  demoLoginStudent: () => Promise<void>;
  demoLoginTeacher: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('sit_token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkAuth = async () => {
      const savedToken = localStorage.getItem('sit_token');
      if (savedToken) {
        try {
          const userData = await authApi.getMe();
          setUser(userData);
        } catch {
          localStorage.removeItem('sit_token');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  const loginStudent = async (name: string, usn: string, email: string, pass: string) => {
    const data = await authApi.loginStudent(name, usn, email, pass);
    localStorage.setItem('sit_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
  };

  const loginTeacher = async (email: string, pass: string) => {
    const data = await authApi.loginTeacher(email, pass);
    localStorage.setItem('sit_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
  };

  const demoLoginStudent = async () => {
    await loginStudent('Avani Sharma', '1SI23CS026', '1si23cs026@sit.ac.in', 'Student@123');
  };

  const demoLoginTeacher = async () => {
    await loginTeacher('prof.sharma@sit.ac.in', 'Teacher@123');
  };

  const logout = () => {
    localStorage.removeItem('sit_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        token,
        loading,
        loginStudent,
        loginTeacher,
        demoLoginStudent,
        demoLoginTeacher,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

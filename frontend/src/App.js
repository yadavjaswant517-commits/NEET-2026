import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import '@/App.css';
import { Toaster } from '@/components/ui/sonner';

import LoginPage from './pages/LoginPage';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import TestListPage from './pages/TestListPage';
import ExamInterface from './pages/ExamInterface';
import ResultPage from './pages/ResultPage';
import CreateTestPage from './pages/CreateTestPage';
import QuestionBankPage from './pages/QuestionBankPage';
import StudentManagementPage from './pages/StudentManagementPage';
import AnswerKeyPage from './pages/AnswerKeyPage';
import TeacherTestListPage from './pages/TeacherTestListPage';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    setLoading(false);
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardRouter />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tests"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <TestListPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/exam/:testId"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ExamInterface />
                </ProtectedRoute>
              }
            />

            <Route
              path="/result/:resultId"
              element={
                <ProtectedRoute>
                  <ResultPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/teacher/create-test"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <CreateTestPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/teacher/questions"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <QuestionBankPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/students"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <StudentManagementPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/answer-key/:testId"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <AnswerKeyPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/teacher/tests"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <TeacherTestListPage />
                </ProtectedRoute>
              }
            />
          </Routes>
          <Toaster position="top-right" />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

const DashboardRouter = () => {
  const { user } = useAuth();

  if (user.role === 'student') {
    return <StudentDashboard />;
  } else if (user.role === 'teacher') {
    return <TeacherDashboard />;
  } else if (user.role === 'admin') {
    return <AdminDashboard />;
  }

  return <Navigate to="/login" replace />;
};

export default App;
export { API };

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StudentRoute, AdminRoute } from './components/ProtectedRoutes';
import AdminLayout from './layouts/AdminLayout';

// Player Pages
import LandingPage from './pages/LandingPage';
import PlayerDashboard from './pages/PlayerDashboard';
import WaitingRoomPage from './pages/WaitingRoomPage';
import QuizPage from './pages/QuizPage';

// Admin Pages
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import QuestionBankPage from './pages/admin/QuestionBankPage';
import CreateQuestionPage from './pages/admin/CreateQuestionPage';
import CreateRoomPage from './pages/admin/CreateRoomPage';
import ActiveRoomsPage from './pages/admin/ActiveRoomsPage';
import ResultsPage from './pages/admin/ResultsPage';
import HistoryPage from './pages/admin/HistoryPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Player Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/dashboard"
            element={
              <StudentRoute>
                <PlayerDashboard />
              </StudentRoute>
            }
          />
          <Route
            path="/waiting/:roomCode"
            element={
              <StudentRoute>
                <WaitingRoomPage />
              </StudentRoute>
            }
          />
          <Route
            path="/quiz/:roomCode"
            element={
              <StudentRoute>
                <QuizPage />
              </StudentRoute>
            }
          />

          {/* Admin Auth */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Portal */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="questions" element={<QuestionBankPage />} />
            <Route path="questions/create" element={<CreateQuestionPage />} />
            <Route path="rooms/create" element={<CreateRoomPage />} />
            <Route path="rooms" element={<ActiveRoomsPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="results/:roomId" element={<ResultsPage />} />
            <Route path="history" element={<HistoryPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

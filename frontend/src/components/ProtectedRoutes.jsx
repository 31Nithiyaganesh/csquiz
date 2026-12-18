import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function StudentRoute({ children }) {
  const { isStudentAuthenticated } = useAuth();
  const location = useLocation();
  if (!isStudentAuthenticated) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }
  return children;
}

export function AdminRoute({ children }) {
  const { isAdminAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAdminAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }
  return children;
}

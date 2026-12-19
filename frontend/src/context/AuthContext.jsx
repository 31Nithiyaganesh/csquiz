import React, { createContext, useContext, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

function readStoredJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(() => readStoredJson('ca_student'));
  const [studentToken, setStudentToken] = useState(() => localStorage.getItem('ca_student_token'));
  const [admin, setAdmin] = useState(() => readStoredJson('ca_admin'));
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('ca_admin_token'));

  const loginStudent = async (credentials) => {
    const data = await api.studentLogin(credentials);
    localStorage.setItem('ca_student', JSON.stringify(data.student));
    localStorage.setItem('ca_student_token', data.token);
    setStudent(data.student);
    setStudentToken(data.token);
    return data.student;
  };

  const logoutStudent = () => {
    localStorage.removeItem('ca_student');
    localStorage.removeItem('ca_student_token');
    setStudent(null);
    setStudentToken(null);
  };

  const loginAdmin = async (credentials) => {
    const data = await api.adminLogin(credentials);
    localStorage.setItem('ca_admin', JSON.stringify(data.admin));
    localStorage.setItem('ca_admin_token', data.token);
    setAdmin(data.admin);
    setAdminToken(data.token);
    return data.admin;
  };

  const registerAdmin = async (payload) => {
    const data = await api.adminRegister(payload);
    localStorage.setItem('ca_admin', JSON.stringify(data.admin));
    localStorage.setItem('ca_admin_token', data.token);
    setAdmin(data.admin);
    setAdminToken(data.token);
    return data.admin;
  };

  const logoutAdmin = () => {
    localStorage.removeItem('ca_admin');
    localStorage.removeItem('ca_admin_token');
    setAdmin(null);
    setAdminToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        student,
        studentToken,
        isStudentAuthenticated: Boolean(student && studentToken),
        loginStudent,
        logoutStudent,
        admin,
        adminToken,
        isAdminAuthenticated: Boolean(admin && adminToken),
        loginAdmin,
        registerAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

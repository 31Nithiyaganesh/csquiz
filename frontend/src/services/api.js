const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getApiBase() {
  return API_BASE;
}

async function request(path, { method = 'GET', body, tokenType = 'none' } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  if (tokenType === 'admin') {
    const token = localStorage.getItem('ca_admin_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (tokenType === 'student') {
    const token = localStorage.getItem('ca_student_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  // Auth
  studentLogin: (payload) => request('/student/login', { method: 'POST', body: payload }),
  adminRegister: (payload) => request('/admin/register', { method: 'POST', body: payload }),
  adminLogin: (payload) => request('/admin/login', { method: 'POST', body: payload }),

  // Public / Student Room & Quiz
  getRoomByCode: (roomCode) => request(`/rooms/${encodeURIComponent(roomCode)}`),
  joinRoom: (roomCode) =>
    request(`/rooms/${encodeURIComponent(roomCode)}/join`, { method: 'POST', tokenType: 'student' }),
  getQuiz: (roomCode) =>
    request(`/rooms/${encodeURIComponent(roomCode)}/quiz`, { tokenType: 'student' }),
  saveProgress: (roomCode, payload) =>
    request(`/rooms/${encodeURIComponent(roomCode)}/progress`, {
      method: 'POST',
      body: payload,
      tokenType: 'student',
    }),
  submitQuiz: (roomCode, payload) =>
    request(`/rooms/${encodeURIComponent(roomCode)}/submit`, {
      method: 'POST',
      body: payload,
      tokenType: 'student',
    }),

  // Admin Questions
  getQuestions: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/questions${qs ? `?${qs}` : ''}`, { tokenType: 'admin' });
  },
  createQuestion: (payload) =>
    request('/questions', { method: 'POST', body: payload, tokenType: 'admin' }),
  updateQuestion: (id, payload) =>
    request(`/questions/${id}`, { method: 'PUT', body: payload, tokenType: 'admin' }),
  deleteQuestion: (id) =>
    request(`/questions/${id}`, { method: 'DELETE', tokenType: 'admin' }),

  // Admin Rooms & Results
  getOverview: () => request('/admin/overview', { tokenType: 'admin' }),
  createRoom: (payload) =>
    request('/rooms', { method: 'POST', body: payload, tokenType: 'admin' }),
  getAdminRooms: () => request('/admin/rooms', { tokenType: 'admin' }),
  startRoom: (roomCode) =>
    request(`/rooms/${encodeURIComponent(roomCode)}/start`, { method: 'POST', tokenType: 'admin' }),
  closeRoom: (roomCode) =>
    request(`/rooms/${encodeURIComponent(roomCode)}/close`, { method: 'POST', tokenType: 'admin' }),
  completeRoom: (roomCode) =>
    request(`/rooms/${encodeURIComponent(roomCode)}/complete`, { method: 'POST', tokenType: 'admin' }),
  getRoomParticipants: (roomId) =>
    request(`/admin/rooms/${roomId}/participants`, { tokenType: 'admin' }),
  getRoomResults: (roomId) =>
    request(`/admin/results/${roomId}`, { tokenType: 'admin' }),
  getSubmissionDetail: (submissionId) =>
    request(`/admin/submissions/${submissionId}`, { tokenType: 'admin' }),
  getLeaderboard: (roomId) =>
    request(`/admin/leaderboard/${roomId}`, { tokenType: 'admin' }),
  getHistory: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/history${qs ? `?${qs}` : ''}`, { tokenType: 'admin' });
  },
};

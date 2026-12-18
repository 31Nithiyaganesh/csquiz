import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  KeyRound,
  Shield,
  Sparkles,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import Logo from '../components/Logo';
import { DEPARTMENTS, YEARS, ROOM_STATUSES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function LandingPage() {
  const navigate = useNavigate();
  const { loginStudent } = useAuth();

  const [form, setForm] = useState({
    name: '',
    department: 'CSE',
    year: '1st Year',
    registerNumber: '',
  });
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [roomError, setRoomError] = useState('');
  const [loading, setLoading] = useState(false);
  const [joiningRoom, setJoiningRoom] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handlePlayerEnter = async (e) => {
    e.preventDefault();
    setError('');
    setRoomError('');

    if (!form.name.trim() || !form.registerNumber.trim()) {
      setError('Please enter your Student Name and Register Number.');
      return;
    }

    setLoading(true);
    try {
      await loginStudent(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinPrivateRoom = async (e) => {
    e.preventDefault();
    setError('');
    setRoomError('');

    if (!form.name.trim() || !form.registerNumber.trim()) {
      setRoomError('Please fill in your Student Name and Register Number above first.');
      return;
    }
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) {
      setRoomError('Please enter a valid Room Code.');
      return;
    }

    setJoiningRoom(true);
    try {
      await loginStudent(form);
      const joinRes = await api.joinRoom(cleanCode);
      const status = joinRes.room?.status;

      if (joinRes.alreadySubmitted) {
        navigate(`/quiz/${cleanCode}`, { state: { alreadySubmitted: true } });
        return;
      }

      if (status === ROOM_STATUSES.ACTIVE) {
        navigate(`/quiz/${cleanCode}`);
      } else {
        navigate(`/waiting/${cleanCode}`);
      }
    } catch (err) {
      setRoomError(err.message || 'Invalid room code or unable to join room.');
    } finally {
      setJoiningRoom(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D0B] text-[#E8F5E9] arena-grid-bg relative overflow-hidden flex flex-col">
      {/* Subtle decorative radial glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[680px] h-[360px] rounded-full bg-[#39FF14]/10 blur-[120px]" />

      {/* Top Bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 flex items-center justify-between">
        <Logo size="md" showSubtitle />
        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-[#84958A] bg-[#101813] border border-[#39FF14]/20 px-3 py-1.5 rounded-full">
          <Code2 className="w-3.5 h-3.5 text-[#39FF14]" />
          <span>CS &amp; Programming Arena</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#39FF14]/10 border border-[#39FF14]/30 text-[#9AFF80] text-xs font-mono mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>REAL-TIME COMPETITIVE PROGRAMMING QUIZZES</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#E8F5E9]">
            Compete. Solve. <span className="text-[#39FF14]">Dominate.</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#84958A]">
            Enter your student credentials to access your player dashboard or jump straight into a live private competition room.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Player Login + Join Private Room Card */}
          <div className="lg:col-span-7 arena-card p-6 sm:p-8 border-[#39FF14]/30">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-[#39FF14]" />
                <h2 className="text-xl font-bold text-[#E8F5E9]">Player Login</h2>
              </div>
              <span className="text-xs font-mono text-[#84958A]">NO PASSWORD REQUIRED</span>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handlePlayerEnter} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                    Student Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Aarav Sharma"
                    className="arena-input w-full px-3.5 py-2.5 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                    Register Number
                  </label>
                  <input
                    type="text"
                    name="registerNumber"
                    value={form.registerNumber}
                    onChange={handleChange}
                    placeholder="e.g. 22CS045"
                    className="arena-input w-full px-3.5 py-2.5 text-sm uppercase font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                    Department
                  </label>
                  <select
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    className="arena-input w-full px-3.5 py-2.5 text-sm"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept} className="bg-[#101813]">
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                    Year
                  </label>
                  <select
                    name="year"
                    value={form.year}
                    onChange={handleChange}
                    className="arena-input w-full px-3.5 py-2.5 text-sm"
                  >
                    {YEARS.map((yr) => (
                      <option key={yr} value={yr} className="bg-[#101813]">
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="arena-btn-primary w-full py-3 text-sm tracking-wide flex items-center justify-center gap-2"
              >
                <span>{loading ? 'ENTERING ARENA...' : 'ENTER'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Join Private Room Section */}
            <div className="mt-7 pt-6 border-t border-[#39FF14]/15">
              <div className="flex items-center gap-2 mb-3">
                <KeyRound className="w-4 h-4 text-[#39FF14]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#E8F5E9]">
                  Join Private Room
                </h3>
              </div>

              {roomError && (
                <div className="mb-3 flex items-start gap-2.5 p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{roomError}</span>
                </div>
              )}

              <form onSubmit={handleJoinPrivateRoom} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => {
                    setRoomCode(e.target.value.toUpperCase());
                    setRoomError('');
                  }}
                  placeholder="Enter Room Code (e.g. CA48291)"
                  className="arena-input flex-1 px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider"
                />
                <button
                  type="submit"
                  disabled={joiningRoom}
                  className="arena-btn-outline px-5 py-2.5 text-sm whitespace-nowrap"
                >
                  {joiningRoom ? 'Joining...' : 'Join Room'}
                </button>
              </form>
            </div>
          </div>

          {/* Admin Portal Card */}
          <div className="lg:col-span-5 arena-card p-6 sm:p-8 flex flex-col justify-between h-full">
            <div>
              <div className="w-11 h-11 rounded-lg bg-[#101813] border border-[#39FF14]/40 flex items-center justify-center mb-5">
                <Shield className="w-5 h-5 text-[#39FF14]" />
              </div>
              <h2 className="text-xl font-bold text-[#E8F5E9]">Administrator Portal</h2>
              <p className="mt-2 text-sm text-[#84958A] leading-relaxed">
                Authorized faculty and competition coordinators can sign in to manage the question bank, launch private competition rooms, monitor live participants, and publish top-3 winner leaderboards.
              </p>

              <div className="mt-6 space-y-2.5 text-xs font-mono text-[#84958A]">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#39FF14]" />
                  <span>Question Bank CRUD &amp; Category Filtering</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#39FF14]" />
                  <span>Real-time Synchronized Competition Rooms</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#39FF14]" />
                  <span>Automated Grading, Answer Analysis &amp; History</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#39FF14]/15">
              <button
                onClick={() => navigate('/admin/login')}
                className="arena-btn-outline w-full py-3 text-sm flex items-center justify-center gap-2"
              >
                <Shield className="w-4 h-4" />
                <span>Admin Login</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

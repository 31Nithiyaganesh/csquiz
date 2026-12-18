import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, User, GraduationCap, Hash, ArrowRight, AlertCircle } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ROOM_STATUSES } from '../config/constants';

export default function PlayerDashboard() {
  const { student, logoutStudent } = useAuth();
  const navigate = useNavigate();

  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) {
      setError('Please enter a valid competition room code.');
      return;
    }

    setJoining(true);
    try {
      const res = await api.joinRoom(cleanCode);
      if (res.alreadySubmitted) {
        navigate(`/quiz/${cleanCode}`, { state: { alreadySubmitted: true } });
        return;
      }
      if (res.room?.status === ROOM_STATUSES.ACTIVE) {
        navigate(`/quiz/${cleanCode}`);
      } else {
        navigate(`/waiting/${cleanCode}`);
      }
    } catch (err) {
      setError(err.message || 'Invalid room code or unable to join competition.');
    } finally {
      setJoining(false);
    }
  };

  const handleLogout = () => {
    logoutStudent();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#080D0B] text-[#E8F5E9] arena-grid-bg flex flex-col">
      <header className="border-b border-[#39FF14]/15 bg-[#101813]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo size="sm" />
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#84958A] hover:text-[#FF5252] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 flex flex-col justify-center">
        {/* Welcome Card */}
        <div className="arena-card p-6 sm:p-8 mb-6">
          <p className="text-xs font-mono uppercase tracking-widest text-[#39FF14] mb-2">
            PLAYER DASHBOARD
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E8F5E9]">
            Welcome, <span className="text-[#39FF14]">{student?.name}</span>
          </h1>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#101813] border border-[#39FF14]/15 rounded-lg p-3.5 flex items-center gap-3">
              <User className="w-4 h-4 text-[#39FF14] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#84958A]">DEPARTMENT</p>
                <p className="text-sm font-semibold truncate">{student?.department}</p>
              </div>
            </div>

            <div className="bg-[#101813] border border-[#39FF14]/15 rounded-lg p-3.5 flex items-center gap-3">
              <GraduationCap className="w-4 h-4 text-[#39FF14] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#84958A]">YEAR</p>
                <p className="text-sm font-semibold truncate">{student?.year}</p>
              </div>
            </div>

            <div className="bg-[#101813] border border-[#39FF14]/15 rounded-lg p-3.5 flex items-center gap-3">
              <Hash className="w-4 h-4 text-[#39FF14] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#84958A]">REGISTER NO.</p>
                <p className="text-sm font-mono font-semibold truncate">{student?.registerNumber}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Enter Room Code Section */}
        <div className="arena-card-active p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <KeyRound className="w-5 h-5 text-[#39FF14]" />
            <h2 className="text-xl font-bold text-[#E8F5E9]">Enter Room Code</h2>
          </div>
          <p className="text-sm text-[#84958A] mb-5">
            Enter the private competition room code shared by your administrator to join the arena.
          </p>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleJoin} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={roomCode}
              onChange={(e) => {
                setRoomCode(e.target.value.toUpperCase());
                setError('');
              }}
              placeholder="ROOM CODE (e.g. CA48291)"
              className="arena-input flex-1 px-4 py-3 text-base font-mono uppercase tracking-widest"
              required
            />
            <button
              type="submit"
              disabled={joining}
              className="arena-btn-primary px-6 py-3 text-sm flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>{joining ? 'Joining...' : 'Join Competition'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

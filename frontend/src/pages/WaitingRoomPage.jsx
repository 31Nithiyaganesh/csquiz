import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, Users, Layers, Radio, ArrowLeft, AlertCircle } from 'lucide-react';
import Logo from '../components/Logo';
import StatusBadge from '../components/StatusBadge';
import { useRoomRealtime } from '../hooks/useRoomRealtime';
import { useAuth } from '../context/AuthContext';
import { ROOM_STATUSES } from '../config/constants';

export default function WaitingRoomPage() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { student } = useAuth();
  const { room, loading, error } = useRoomRealtime(roomCode);

  useEffect(() => {
    if (room?.status === ROOM_STATUSES.ACTIVE) {
      navigate(`/quiz/${room.roomCode}`, { replace: true });
    }
  }, [room?.status, room?.roomCode, navigate]);

  return (
    <div className="min-h-screen bg-[#080D0B] text-[#E8F5E9] arena-grid-bg flex flex-col">
      <header className="border-b border-[#39FF14]/15 bg-[#101813]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo size="sm" />
          <div className="text-xs font-mono text-[#84958A]">
            {student?.name} ({student?.registerNumber})
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 flex flex-col justify-center">
        {loading ? (
          <div className="arena-card p-8 text-center">
            <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-mono text-[#84958A]">Connecting to competition room...</p>
          </div>
        ) : error ? (
          <div className="arena-card p-8 text-center">
            <AlertCircle className="w-10 h-10 text-[#FF5252] mx-auto mb-3" />
            <p className="text-base font-semibold text-[#FF5252]">{error}</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="arena-btn-outline mt-5 px-5 py-2 text-sm inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        ) : room?.status === ROOM_STATUSES.CLOSED || room?.status === ROOM_STATUSES.COMPLETED ? (
          <div className="arena-card p-8 text-center">
            <StatusBadge value={room.status} />
            <h1 className="mt-4 text-2xl font-bold">{room.competitionName}</h1>
            <p className="mt-2 text-sm text-[#84958A]">
              This competition is now {room.status.toLowerCase()}.
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              className="arena-btn-outline mt-6 px-5 py-2.5 text-sm inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        ) : (
          <div className="arena-card-active p-6 sm:p-8 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#39FF14]/10 border border-[#39FF14]/30 text-[#39FF14] text-xs font-mono mb-4">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>WAITING FOR ADMINISTRATOR TO START</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E8F5E9]">
              {room?.competitionName}
            </h1>
            {room?.description && (
              <p className="mt-2 text-sm text-[#84958A]">{room.description}</p>
            )}

            <div className="mt-5 inline-block px-4 py-2 rounded-lg bg-[#101813] border border-[#39FF14]/30 font-mono text-sm">
              ROOM CODE: <span className="text-[#39FF14] font-bold">{room?.roomCode}</span>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 text-left">
              <div className="bg-[#101813] border border-[#39FF14]/15 rounded-lg p-3.5">
                <Layers className="w-4 h-4 text-[#39FF14] mb-1.5" />
                <p className="text-[11px] font-mono text-[#84958A]">QUESTIONS</p>
                <p className="text-lg font-bold">{room?.totalQuestions}</p>
              </div>
              <div className="bg-[#101813] border border-[#39FF14]/15 rounded-lg p-3.5">
                <Clock className="w-4 h-4 text-[#39FF14] mb-1.5" />
                <p className="text-[11px] font-mono text-[#84958A]">DURATION</p>
                <p className="text-lg font-bold">{room?.duration} min</p>
              </div>
              <div className="bg-[#101813] border border-[#39FF14]/15 rounded-lg p-3.5">
                <Users className="w-4 h-4 text-[#39FF14] mb-1.5" />
                <p className="text-[11px] font-mono text-[#84958A]">JOINED</p>
                <p className="text-lg font-bold">{room?.participantCount || 1}</p>
              </div>
            </div>

            <p className="mt-6 text-xs font-mono text-[#84958A]">
              Keep this tab open. Your quiz will launch automatically when the admin starts the competition.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

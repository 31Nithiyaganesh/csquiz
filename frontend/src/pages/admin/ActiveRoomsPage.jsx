import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, XCircle, CheckCircle2, Users, BarChart3, Copy, Check, X } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../services/api';

export default function ActiveRoomsPage() {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');
  const [participantsModal, setParticipantsModal] = useState(null);

  const loadRooms = useCallback(async () => {
    try {
      const res = await api.getAdminRooms();
      setRooms(res.rooms || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
    const interval = setInterval(loadRooms, 5000);
    return () => clearInterval(interval);
  }, [loadRooms]);

  const handleAction = async (roomCode, action) => {
    try {
      if (action === 'start') await api.startRoom(roomCode);
      if (action === 'complete') await api.completeRoom(roomCode);
      if (action === 'close') await api.closeRoom(roomCode);
      await loadRooms();
    } catch (err) {
      alert(err.message || 'Action failed');
    }
  };

  const handleViewParticipants = async (room) => {
    try {
      const res = await api.getRoomParticipants(room.roomId);
      setParticipantsModal({ room, participants: res.participants || [] });
    } catch (err) {
      alert(err.message || 'Failed to load participants');
    }
  };

  const copyCode = async (code) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#E8F5E9]">Active Competitions</h1>
          <p className="text-sm text-[#84958A] mt-1">
            Control live competition rooms, start quizzes simultaneously, and monitor participants.
          </p>
        </div>

        <button
          onClick={() => navigate('/admin/rooms/create')}
          className="arena-btn-primary px-4 py-2.5 text-sm self-start sm:self-auto"
        >
          CREATE ROOM
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : rooms.length === 0 ? (
        <div className="arena-card p-10 text-center text-sm text-[#84958A]">
          No competition rooms found. Click CREATE ROOM to launch one.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {rooms.map((room) => (
            <div key={room.roomId} className="arena-card p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-bold text-[#E8F5E9]">
                      {room.competitionName}
                    </h2>
                    <StatusBadge value={room.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#84958A]">
                    <button
                      onClick={() => copyCode(room.roomCode)}
                      className="inline-flex items-center gap-1.5 text-[#39FF14] bg-[#39FF14]/10 border border-[#39FF14]/30 px-2.5 py-1 rounded"
                    >
                      <span>{room.roomCode}</span>
                      {copiedCode === room.roomCode ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span>Participants: {room.participantCount}</span>
                    <span>Completed: {room.completedCount}</span>
                    <span>Questions: {room.totalQuestions}</span>
                    <span>Duration: {room.duration}m</span>
                    <span>
                      Created: {room.createdAt ? new Date(room.createdAt).toLocaleDateString() : '-'}
                    </span>
                    {room.startedAt && (
                      <span>Started: {new Date(room.startedAt).toLocaleTimeString()}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleViewParticipants(room)}
                    className="arena-btn-outline px-3 py-2 text-xs flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>View Participants</span>
                  </button>

                  {room.status === 'Waiting' && (
                    <button
                      onClick={() => handleAction(room.roomCode, 'start')}
                      className="arena-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start Competition</span>
                    </button>
                  )}

                  {room.status === 'Active' && (
                    <button
                      onClick={() => handleAction(room.roomCode, 'complete')}
                      className="arena-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Complete</span>
                    </button>
                  )}

                  {(room.status === 'Waiting' || room.status === 'Active') && (
                    <button
                      onClick={() => handleAction(room.roomCode, 'close')}
                      className="px-3 py-2 text-xs rounded-lg border border-[#FF5252]/40 text-[#FF5252] hover:bg-[#FF5252]/10 flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Close Room</span>
                    </button>
                  )}

                  <button
                    onClick={() => navigate(`/admin/results/${room.roomId}`)}
                    className="arena-btn-outline px-3 py-2 text-xs flex items-center gap-1.5"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>View Live Results</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Participants Modal */}
      {participantsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="arena-card max-w-2xl w-full max-h-[80vh] flex flex-col">
            <div className="p-5 border-b border-[#39FF14]/15 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#E8F5E9]">
                  Participants — {participantsModal.room.competitionName}
                </h3>
                <p className="text-xs font-mono text-[#84958A]">
                  Room Code: {participantsModal.room.roomCode}
                </p>
              </div>
              <button
                onClick={() => setParticipantsModal(null)}
                className="p-1.5 text-[#84958A] hover:text-[#E8F5E9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              {participantsModal.participants.length === 0 ? (
                <p className="text-sm text-[#84958A] text-center py-6">
                  No students have joined this room yet.
                </p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#39FF14]/15 text-xs font-mono text-[#84958A]">
                      <th className="pb-2">Name</th>
                      <th className="pb-2">Reg No.</th>
                      <th className="pb-2">Dept / Year</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#39FF14]/10">
                    {participantsModal.participants.map((p) => (
                      <tr key={p.participantId}>
                        <td className="py-2.5 font-medium">{p.studentName}</td>
                        <td className="py-2.5 font-mono text-xs">{p.registerNumber}</td>
                        <td className="py-2.5 text-xs text-[#84958A]">
                          {p.department} • {p.year}
                        </td>
                        <td className="py-2.5">
                          <StatusBadge value={p.submissionStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

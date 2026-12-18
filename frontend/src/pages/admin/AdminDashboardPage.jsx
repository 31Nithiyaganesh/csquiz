import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  Trophy,
  Radio,
  Users,
  CheckCircle2,
  PlusSquare,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../services/api';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getOverview()
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const cards = [
    { label: 'Total Questions', value: stats.totalQuestions ?? 0, icon: Database },
    { label: 'Total Competitions', value: stats.totalCompetitions ?? 0, icon: Trophy },
    { label: 'Active Rooms', value: stats.activeRooms ?? 0, icon: Radio },
    { label: 'Total Participants', value: stats.totalParticipants ?? 0, icon: Users },
    { label: 'Completed', value: stats.completedCompetitions ?? 0, icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E8F5E9]">
            Dashboard Overview
          </h1>
          <p className="text-sm text-[#84958A] mt-1">
            Monitor question bank, active rooms, and live competition activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigate('/admin/questions/create')}
            className="arena-btn-outline px-4 py-2 text-sm flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Question</span>
          </button>
          <button
            onClick={() => navigate('/admin/rooms/create')}
            className="arena-btn-primary px-4 py-2 text-sm flex items-center gap-2"
          >
            <PlusSquare className="w-4 h-4" />
            <span>CREATE ROOM</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="arena-card p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase tracking-wider text-[#84958A]">
                  {c.label}
                </span>
                <Icon className="w-4 h-4 text-[#39FF14]" />
              </div>
              <p className="text-3xl font-extrabold text-[#E8F5E9]">{c.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Competitions */}
        <div className="arena-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-[#E8F5E9]">Recent Competitions</h2>
            <button
              onClick={() => navigate('/admin/rooms')}
              className="text-xs font-mono text-[#39FF14] hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {data?.recentCompetitions?.length ? (
            <div className="space-y-3">
              {data.recentCompetitions.map((room) => (
                <div
                  key={room.roomId}
                  onClick={() => navigate(`/admin/results/${room.roomId}`)}
                  className="p-3.5 rounded-lg bg-[#101813] border border-[#39FF14]/15 hover:border-[#39FF14]/45 cursor-pointer transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#E8F5E9] truncate">
                      {room.competitionName}
                    </p>
                    <p className="text-xs font-mono text-[#84958A] mt-0.5">
                      {room.roomCode} • {room.totalQuestions} Qs • {room.duration}m
                    </p>
                  </div>
                  <StatusBadge value={room.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#84958A] py-6 text-center">
              No competitions created yet.
            </p>
          )}
        </div>

        {/* Recent Student Submissions */}
        <div className="arena-card p-6">
          <h2 className="text-lg font-bold text-[#E8F5E9] mb-4">Recent Submissions</h2>

          {data?.recentSubmissions?.length ? (
            <div className="space-y-3">
              {data.recentSubmissions.map((sub) => (
                <div
                  key={sub.submissionId}
                  className="p-3.5 rounded-lg bg-[#101813] border border-[#39FF14]/15 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#E8F5E9] truncate">
                      {sub.studentName}{' '}
                      <span className="text-xs font-mono text-[#84958A]">
                        ({sub.registerNumber})
                      </span>
                    </p>
                    <p className="text-xs font-mono text-[#84958A] truncate mt-0.5">
                      {sub.competitionName} • {sub.roomCode}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-bold text-[#39FF14]">
                      {sub.score} / {sub.totalQuestions}
                    </p>
                    <p className="text-[11px] font-mono text-[#84958A]">
                      {sub.completionTime}s
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#84958A] py-6 text-center">
              No student submissions yet.
            </p>
          )}
        </div>
      </div>

      {/* Latest Winners */}
      <div className="arena-card p-6">
        <h2 className="text-lg font-bold text-[#E8F5E9] mb-4">Latest Winners</h2>
        {data?.latestWinners?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.latestWinners.map((item) => (
              <div
                key={item.roomId}
                className="p-4 rounded-lg bg-[#101813] border border-[#39FF14]/30"
              >
                <p className="text-xs font-mono text-[#39FF14]">{item.competitionName}</p>
                <p className="text-base font-bold text-[#E8F5E9] mt-1">
                  🥇 {item.winner.studentName}
                </p>
                <p className="text-xs font-mono text-[#84958A] mt-1">
                  {item.winner.registerNumber} • Score: {item.winner.score} • {item.winner.completionTime}s
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#84958A]">
            Completed competitions with winners will appear here.
          </p>
        )}
      </div>
    </div>
  );
}

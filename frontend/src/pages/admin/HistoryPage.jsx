import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, Trophy, ArrowRight } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../services/api';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getHistory({ search, date });
      setHistory(res.history || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [search, date]);

  useEffect(() => {
    const timer = setTimeout(loadHistory, 200);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#E8F5E9]">Competition History</h1>
        <p className="text-sm text-[#84958A] mt-1">
          Permanent archive of completed and closed competitions with winners and full records.
        </p>
      </div>

      {/* Search & Date Filter */}
      <div className="arena-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by competition name or room code..."
            className="arena-input w-full pl-10 pr-3.5 py-2 text-sm"
          />
        </div>

        <div className="relative">
          <Calendar className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="arena-input w-full pl-10 pr-3.5 py-2 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : history.length === 0 ? (
        <div className="arena-card p-10 text-center text-sm text-[#84958A]">
          No completed competitions recorded yet.
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => (
            <div
              key={item.roomId}
              onClick={() => navigate(`/admin/results/${item.roomId}`)}
              className="arena-card p-5 sm:p-6 hover:border-[#39FF14]/50 cursor-pointer transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-bold text-[#E8F5E9]">{item.competitionName}</h2>
                    <StatusBadge value={item.status} />
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs font-mono text-[#84958A]">
                    <span className="text-[#39FF14]">{item.roomCode}</span>
                    <span>
                      Date: {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '-'}
                    </span>
                    <span>Participants: {item.participantCount}</span>
                    <span>Questions: {item.totalQuestions}</span>
                    <span>Duration: {item.duration}m</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-xs font-mono space-y-1">
                    <div className="flex items-center gap-1.5 text-[#E8F5E9]">
                      <Trophy className="w-3.5 h-3.5 text-[#39FF14]" />
                      <span>1st: {item.winner ? item.winner.studentName : '—'}</span>
                    </div>
                    <div className="text-[#84958A]">
                      2nd: {item.secondPlace ? item.secondPlace.studentName : '—'} • 3rd:{' '}
                      {item.thirdPlace ? item.thirdPlace.studentName : '—'}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#39FF14] hidden sm:block" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

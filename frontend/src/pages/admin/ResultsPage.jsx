import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trophy, CheckCircle2, XCircle, MinusCircle, X, Eye } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../services/api';

export default function ResultsPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(roomId || '');
  const [resultsData, setResultsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailModal, setDetailModal] = useState(null);

  useEffect(() => {
    api
      .getAdminRooms()
      .then((res) => {
        const list = res.rooms || [];
        setRooms(list);
        if (!selectedRoomId && list.length > 0) {
          setSelectedRoomId(list[0].roomId);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedRoomId]);

  useEffect(() => {
    if (!selectedRoomId) return;
    setLoading(true);
    api
      .getRoomResults(selectedRoomId)
      .then((res) => setResultsData(res))
      .catch(() => setResultsData(null))
      .finally(() => setLoading(false));
  }, [selectedRoomId]);

  const openStudentAnalysis = async (submissionId) => {
    if (!submissionId) return;
    try {
      const res = await api.getSubmissionDetail(submissionId);
      setDetailModal(res);
    } catch (err) {
      alert(err.message || 'Unable to load answer analysis');
    }
  };

  const podium = resultsData?.podium || [];
  const podiumOrder = [
    { entry: podium[1], medal: '🥈', label: '2nd Place – Silver', border: 'border-zinc-300/40', height: 'sm:mt-6' },
    { entry: podium[0], medal: '🥇', label: '1st Place – Gold', border: 'border-[#39FF14]', height: '' },
    { entry: podium[2], medal: '🥉', label: '3rd Place – Bronze', border: 'border-amber-500/40', height: 'sm:mt-10' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#E8F5E9]">
            Student Results &amp; Leaderboard
          </h1>
          <p className="text-sm text-[#84958A] mt-1">
            View ranked leaderboards, top-3 winners, and individual answer analysis.
          </p>
        </div>

        <select
          value={selectedRoomId}
          onChange={(e) => {
            setSelectedRoomId(e.target.value);
            navigate(`/admin/results/${e.target.value}`);
          }}
          className="arena-input px-3.5 py-2.5 text-sm min-w-[240px]"
        >
          {rooms.map((r) => (
            <option key={r.roomId} value={r.roomId} className="bg-[#101813]">
              {r.competitionName} ({r.roomCode})
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !resultsData ? (
        <div className="arena-card p-10 text-center text-sm text-[#84958A]">
          Select a competition room to inspect results.
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          {podium.length > 0 && (
            <div className="arena-card p-6 sm:p-8">
              <div className="flex items-center gap-2 mb-6">
                <Trophy className="w-5 h-5 text-[#39FF14]" />
                <h2 className="text-lg font-bold text-[#E8F5E9]">Winner Announcement — Top 3</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                {podiumOrder.map((slot, idx) =>
                  slot.entry ? (
                    <div
                      key={slot.entry.participantId}
                      className={`p-5 rounded-xl bg-[#101813] border ${slot.border} ${slot.height} text-center`}
                    >
                      <div className="text-3xl mb-2">{slot.medal}</div>
                      <p className="text-xs font-mono text-[#9AFF80] uppercase">{slot.label}</p>
                      <p className="text-lg font-extrabold text-[#E8F5E9] mt-2">
                        {slot.entry.studentName}
                      </p>
                      <p className="text-xs font-mono text-[#84958A]">
                        {slot.entry.registerNumber} • {slot.entry.department}
                      </p>
                      <div className="mt-4 pt-3 border-t border-[#39FF14]/15 flex justify-center gap-4 text-xs font-mono">
                        <span className="text-[#39FF14] font-bold">
                          Score: {slot.entry.score}/{slot.entry.totalQuestions}
                        </span>
                        <span className="text-[#84958A]">{slot.entry.completionTime}s</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={idx}
                      className="p-5 rounded-xl bg-[#101813]/40 border border-[#84958A]/15 text-center text-xs font-mono text-[#84958A]"
                    >
                      {slot.label} — Pending
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* Detailed Results Table */}
          <div className="arena-card overflow-hidden">
            <div className="p-5 border-b border-[#39FF14]/15 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#E8F5E9]">
                Participant Results ({resultsData.results?.length || 0})
              </h2>
              <span className="text-xs font-mono text-[#84958A]">
                Click a student&apos;s name for answer analysis
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#101813] text-[11px] font-mono uppercase text-[#84958A]">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Register No.</th>
                    <th className="px-4 py-3">Dept / Year</th>
                    <th className="px-4 py-3">Total Qs</th>
                    <th className="px-4 py-3 text-[#39FF14]">Correct</th>
                    <th className="px-4 py-3 text-[#FF5252]">Incorrect</th>
                    <th className="px-4 py-3">Unanswered</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#39FF14]/10">
                  {resultsData.results?.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-8 text-center text-[#84958A]">
                        No participants in this room yet.
                      </td>
                    </tr>
                  ) : (
                    resultsData.results.map((r) => (
                      <tr key={r.participantId} className="hover:bg-[#101813]/70">
                        <td className="px-4 py-3 font-mono font-bold text-[#39FF14]">
                          {r.rank}
                        </td>
                        <td className="px-4 py-3">
                          {r.submissionId && r.submissionStatus === 'Submitted' ? (
                            <button
                              onClick={() => openStudentAnalysis(r.submissionId)}
                              className="font-semibold text-[#E8F5E9] hover:text-[#39FF14] inline-flex items-center gap-1.5 text-left"
                            >
                              <span>{r.studentName}</span>
                              <Eye className="w-3.5 h-3.5 text-[#39FF14]" />
                            </button>
                          ) : (
                            <span className="text-[#84958A]">{r.studentName}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{r.registerNumber}</td>
                        <td className="px-4 py-3 text-xs text-[#84958A]">
                          {r.department} • {r.year}
                        </td>
                        <td className="px-4 py-3 font-mono">{r.totalQuestions}</td>
                        <td className="px-4 py-3 font-mono text-[#39FF14]">{r.correctCount}</td>
                        <td className="px-4 py-3 font-mono text-[#FF5252]">{r.incorrectCount}</td>
                        <td className="px-4 py-3 font-mono text-[#84958A]">{r.unansweredCount}</td>
                        <td className="px-4 py-3 font-mono font-bold">{r.score}</td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {r.completionTime !== null ? `${r.completionTime}s` : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge value={r.submissionStatus} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Individual Answer Analysis Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="arena-card max-w-4xl w-full max-h-[88vh] flex flex-col">
            <div className="p-5 border-b border-[#39FF14]/15 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#E8F5E9]">
                  Answer Analysis — {detailModal.submission.participantName}
                </h3>
                <p className="text-xs font-mono text-[#84958A] mt-0.5">
                  {detailModal.submission.registerNumber} • Score:{' '}
                  <span className="text-[#39FF14] font-bold">
                    {detailModal.submission.score}/{detailModal.submission.totalQuestions}
                  </span>{' '}
                  • Time: {detailModal.submission.completionTime}s
                </p>
              </div>
              <button
                onClick={() => setDetailModal(null)}
                className="p-1.5 text-[#84958A] hover:text-[#E8F5E9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {detailModal.analysis.map((item) => {
                const borderCls =
                  item.status === 'correct'
                    ? 'border-[#39FF14]/45 bg-[#39FF14]/5'
                    : item.status === 'incorrect'
                    ? 'border-[#FF5252]/45 bg-[#FF5252]/5'
                    : 'border-zinc-500/30 bg-[#101813]';

                return (
                  <div key={item.questionId} className={`p-4 rounded-xl border ${borderCls}`}>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-mono font-bold text-[#84958A]">
                        Q{String(item.index).padStart(2, '0')} • {item.category}
                      </span>
                      <div className="flex items-center gap-2 text-xs font-mono">
                        {item.status === 'correct' && (
                          <span className="text-[#39FF14] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Correct (+1)
                          </span>
                        )}
                        {item.status === 'incorrect' && (
                          <span className="text-[#FF5252] inline-flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Incorrect (0)
                          </span>
                        )}
                        {item.status === 'unanswered' && (
                          <span className="text-[#84958A] inline-flex items-center gap-1">
                            <MinusCircle className="w-3.5 h-3.5" /> Unanswered (0)
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-medium text-[#E8F5E9] whitespace-pre-wrap mb-3">
                      {item.questionText}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded bg-[#080D0B]/60 border border-[#84958A]/20">
                        <span className="font-mono text-[#84958A]">Selected: </span>
                        <span className="text-[#E8F5E9]">
                          {item.selectedAnswerKey
                            ? `${item.selectedAnswerKey}. ${item.selectedAnswerText}`
                            : 'Not answered'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded bg-[#080D0B]/60 border border-[#39FF14]/30">
                        <span className="font-mono text-[#39FF14]">Correct: </span>
                        <span className="text-[#E8F5E9]">
                          {item.correctAnswerKey}. {item.correctAnswerText}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

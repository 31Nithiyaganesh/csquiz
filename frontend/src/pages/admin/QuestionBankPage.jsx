import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, PlusCircle, Pencil, Trash2, Filter } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import { CATEGORIES, DIFFICULTIES } from '../../config/constants';
import { api } from '../../services/api';

export default function QuestionBankPage() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [deletingId, setDeletingId] = useState(null);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getQuestions({ search, category, difficulty });
      setQuestions(res.questions || []);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, [search, category, difficulty]);

  useEffect(() => {
    const timer = setTimeout(loadQuestions, 200);
    return () => clearTimeout(timer);
  }, [loadQuestions]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question from the question bank?')) return;
    setDeletingId(id);
    try {
      await api.deleteQuestion(id);
      setQuestions((prev) => prev.filter((q) => q.questionId !== id));
    } catch (err) {
      alert(err.message || 'Failed to delete question');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#E8F5E9]">Question Bank</h1>
          <p className="text-sm text-[#84958A] mt-1">
            {questions.length} question{questions.length === 1 ? '' : 's'} matching current filters
          </p>
        </div>

        <button
          onClick={() => navigate('/admin/questions/create')}
          className="arena-btn-primary px-4 py-2.5 text-sm flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add New Question</span>
        </button>
      </div>

      {/* Filters */}
      <div className="arena-card p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search question text..."
            className="arena-input w-full pl-10 pr-3.5 py-2 text-sm"
          />
        </div>

        <div className="relative">
          <Filter className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="arena-input w-full pl-10 pr-3.5 py-2 text-sm"
          >
            <option value="All" className="bg-[#101813]">
              All Categories
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="bg-[#101813]">
                {c}
              </option>
            ))}
          </select>
        </div>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="arena-input w-full px-3.5 py-2 text-sm"
        >
          <option value="All" className="bg-[#101813]">
            All Difficulties
          </option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d} className="bg-[#101813]">
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Questions List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : questions.length === 0 ? (
        <div className="arena-card p-10 text-center">
          <p className="text-[#84958A] text-sm">
            No questions found. Create your first question to build the competition bank.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div key={q.questionId} className="arena-card p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-[#39FF14] bg-[#39FF14]/10 border border-[#39FF14]/30 px-2.5 py-0.5 rounded-full">
                      {q.category}
                    </span>
                    <StatusBadge value={q.difficulty} />
                    <span className="text-xs font-mono text-[#9AFF80]">
                      Correct: {q.correctAnswer}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-medium text-[#E8F5E9] whitespace-pre-wrap">
                    {q.questionText}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-[#84958A]">
                    {['A', 'B', 'C', 'D'].map((k) => (
                      <div
                        key={k}
                        className={`px-2.5 py-1.5 rounded border ${
                          q.correctAnswer === k
                            ? 'border-[#39FF14]/45 bg-[#39FF14]/5 text-[#E8F5E9]'
                            : 'border-[#84958A]/20 bg-[#101813]'
                        }`}
                      >
                        <span className="font-mono font-bold mr-1.5">{k}.</span>
                        <span>{q.options?.[k]}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() =>
                      navigate('/admin/questions/create', { state: { question: q } })
                    }
                    className="p-2 rounded-lg border border-[#39FF14]/30 text-[#39FF14] hover:bg-[#39FF14]/10"
                    title="Edit Question"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(q.questionId)}
                    disabled={deletingId === q.questionId}
                    className="p-2 rounded-lg border border-[#FF5252]/30 text-[#FF5252] hover:bg-[#FF5252]/10"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

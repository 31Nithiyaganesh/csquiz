import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { CATEGORIES, DIFFICULTIES } from '../../config/constants';
import { api } from '../../services/api';

export default function CreateQuestionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const editingQuestion = location.state?.question || null;

  const [form, setForm] = useState({
    questionText: editingQuestion?.questionText || '',
    category: editingQuestion?.category || CATEGORIES[0],
    difficulty: editingQuestion?.difficulty || DIFFICULTIES[0],
    optionA: editingQuestion?.options?.A || '',
    optionB: editingQuestion?.options?.B || '',
    optionC: editingQuestion?.options?.C || '',
    optionD: editingQuestion?.options?.D || '',
    correctAnswer: editingQuestion?.correctAnswer || 'A',
    explanation: editingQuestion?.explanation || '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    const payload = {
      questionText: form.questionText,
      category: form.category,
      difficulty: form.difficulty,
      options: {
        A: form.optionA,
        B: form.optionB,
        C: form.optionC,
        D: form.optionD,
      },
      correctAnswer: form.correctAnswer,
      explanation: form.explanation,
    };

    try {
      if (editingQuestion) {
        await api.updateQuestion(editingQuestion.questionId, payload);
        navigate('/admin/questions');
      } else {
        await api.createQuestion(payload);
        setSuccess('Question saved to Question Bank! You can add another or return to the bank.');
        setForm((prev) => ({
          ...prev,
          questionText: '',
          optionA: '',
          optionB: '',
          optionC: '',
          optionD: '',
          explanation: '',
        }));
      }
    } catch (err) {
      setError(err.message || 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#E8F5E9]">
            {editingQuestion ? 'Edit Question' : 'Create Question'}
          </h1>
          <p className="text-sm text-[#84958A] mt-1">
            Add programming and computer science MCQs to the CodeArena bank.
          </p>
        </div>

        <button
          onClick={() => navigate('/admin/questions')}
          className="arena-btn-outline px-4 py-2 text-xs sm:text-sm flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Question Bank</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="arena-card p-6 sm:p-8 space-y-5">
        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#39FF14]/10 border border-[#39FF14]/40 text-[#9AFF80] text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
            Question Title / Question Text
          </label>
          <textarea
            name="questionText"
            rows={4}
            value={form.questionText}
            onChange={handleChange}
            placeholder="Enter the question or code snippet..."
            className="arena-input w-full px-3.5 py-2.5 text-sm font-sans"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
              Programming Language / Category
            </label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="arena-input w-full px-3.5 py-2.5 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-[#101813]">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
              Difficulty Level
            </label>
            <select
              name="difficulty"
              value={form.difficulty}
              onChange={handleChange}
              className="arena-input w-full px-3.5 py-2.5 text-sm"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d} className="bg-[#101813]">
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {['A', 'B', 'C', 'D'].map((opt) => (
            <div key={opt}>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                Option {opt}
              </label>
              <input
                type="text"
                name={`option${opt}`}
                value={form[`option${opt}`]}
                onChange={handleChange}
                placeholder={`Enter Option ${opt}`}
                className="arena-input w-full px-3.5 py-2.5 text-sm"
                required
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
            Correct Answer
          </label>
          <select
            name="correctAnswer"
            value={form.correctAnswer}
            onChange={handleChange}
            className="arena-input w-full sm:w-48 px-3.5 py-2.5 text-sm font-mono"
          >
            <option value="A" className="bg-[#101813]">Option A</option>
            <option value="B" className="bg-[#101813]">Option B</option>
            <option value="C" className="bg-[#101813]">Option C</option>
            <option value="D" className="bg-[#101813]">Option D</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
            Explanation (Optional)
          </label>
          <textarea
            name="explanation"
            rows={2}
            value={form.explanation}
            onChange={handleChange}
            placeholder="Optional explanation shown to admin during answer review..."
            className="arena-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="arena-btn-primary px-6 py-3 text-sm flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : editingQuestion ? 'Update Question' : 'Save Question'}</span>
        </button>
      </form>
    </div>
  );
}

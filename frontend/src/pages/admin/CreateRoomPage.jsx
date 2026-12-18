import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Check, PlusSquare, Play, XCircle, AlertCircle, ArrowRight } from 'lucide-react';
import { CATEGORIES, DIFFICULTIES } from '../../config/constants';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../services/api';

export default function CreateRoomPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    competitionName: '',
    description: '',
    categories: ['All'],
    difficulty: 'All',
    totalQuestions: 10,
    duration: 20,
    maxParticipants: '',
    lateJoinAllowed: false,
    startImmediately: false,
  });

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [createdRoom, setCreatedRoom] = useState(null);
  const [copied, setCopied] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const toggleCategory = (cat) => {
    if (cat === 'All') {
      setForm((prev) => ({ ...prev, categories: ['All'] }));
      return;
    }
    setForm((prev) => {
      const current = prev.categories.filter((c) => c !== 'All');
      const exists = current.includes(cat);
      const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
      return { ...prev, categories: next.length ? next : ['All'] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const res = await api.createRoom({
        ...form,
        totalQuestions: Number(form.totalQuestions),
        duration: Number(form.duration),
        maxParticipants: form.maxParticipants ? Number(form.maxParticipants) : null,
      });
      setCreatedRoom(res.room);
    } catch (err) {
      setError(err.message || 'Failed to create room');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdRoom?.roomCode) return;
    await navigator.clipboard.writeText(createdRoom.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleActivateOrClose = async (action) => {
    if (!createdRoom) return;
    setUpdatingStatus(true);
    try {
      const res =
        action === 'start'
          ? await api.startRoom(createdRoom.roomCode)
          : await api.closeRoom(createdRoom.roomCode);
      setCreatedRoom(res.room);
    } catch (err) {
      setError(err.message || 'Failed to update room status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (createdRoom) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="arena-card-active p-6 sm:p-8 text-center space-y-6">
          <StatusBadge value={createdRoom.status} />
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E8F5E9]">
              {createdRoom.competitionName}
            </h1>
            <p className="text-sm text-[#84958A] mt-1">
              Share this room code with students to join the competition.
            </p>
          </div>

          <div className="bg-[#101813] border border-[#39FF14]/50 rounded-xl p-6">
            <p className="text-xs font-mono uppercase tracking-widest text-[#84958A] mb-2">
              ROOM CODE
            </p>
            <p className="text-4xl sm:text-5xl font-mono font-extrabold tracking-widest text-[#39FF14]">
              {createdRoom.roomCode}
            </p>
            <button
              onClick={handleCopyCode}
              className="arena-btn-outline mt-5 px-5 py-2 text-sm inline-flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy Room Code'}</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {createdRoom.status === 'Waiting' && (
              <button
                onClick={() => handleActivateOrClose('start')}
                disabled={updatingStatus}
                className="arena-btn-primary px-5 py-2.5 text-sm flex items-center gap-2"
              >
                <Play className="w-4 h-4" />
                <span>Start Competition</span>
              </button>
            )}
            {createdRoom.status !== 'Closed' && (
              <button
                onClick={() => handleActivateOrClose('close')}
                disabled={updatingStatus}
                className="px-5 py-2.5 text-sm rounded-lg border border-[#FF5252]/50 text-[#FF5252] hover:bg-[#FF5252]/10 flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                <span>Close Room</span>
              </button>
            )}
            <button
              onClick={() => navigate('/admin/rooms')}
              className="arena-btn-outline px-5 py-2.5 text-sm flex items-center gap-2"
            >
              <span>Manage Active Rooms</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#E8F5E9]">
          Create Private Competition Room
        </h1>
        <p className="text-sm text-[#84958A] mt-1">
          Configure quiz parameters and generate a unique room code for participants.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="arena-card p-6 sm:p-8 space-y-5">
        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
            Competition Name
          </label>
          <input
            type="text"
            value={form.competitionName}
            onChange={(e) => setForm((p) => ({ ...p, competitionName: e.target.value }))}
            placeholder="e.g. Intra-College Coding Sprint 2026"
            className="arena-input w-full px-3.5 py-2.5 text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
            Competition Description (Optional)
          </label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Brief rules or instructions for students..."
            className="arena-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-2">
            Select Question Categories
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => toggleCategory('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                form.categories.includes('All')
                  ? 'bg-[#39FF14]/15 border-[#39FF14] text-[#39FF14]'
                  : 'bg-[#101813] border-[#84958A]/25 text-[#84958A]'
              }`}
            >
              All Categories
            </button>
            {CATEGORIES.map((cat) => {
              const active = form.categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                    active
                      ? 'bg-[#39FF14]/15 border-[#39FF14] text-[#39FF14]'
                      : 'bg-[#101813] border-[#84958A]/25 text-[#84958A] hover:border-[#39FF14]/40'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
              Difficulty Level
            </label>
            <select
              value={form.difficulty}
              onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value }))}
              className="arena-input w-full px-3 py-2.5 text-sm"
            >
              <option value="All" className="bg-[#101813]">All Levels</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d} className="bg-[#101813]">{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
              No. of Questions
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={form.totalQuestions}
              onChange={(e) => setForm((p) => ({ ...p, totalQuestions: e.target.value }))}
              className="arena-input w-full px-3 py-2.5 text-sm font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
              Duration (Mins)
            </label>
            <input
              type="number"
              min={1}
              max={300}
              value={form.duration}
              onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
              className="arena-input w-full px-3 py-2.5 text-sm font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
              Max Participants
            </label>
            <input
              type="number"
              min={1}
              value={form.maxParticipants}
              onChange={(e) => setForm((p) => ({ ...p, maxParticipants: e.target.value }))}
              placeholder="Unlimited"
              className="arena-input w-full px-3 py-2.5 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center gap-3 p-3.5 rounded-lg bg-[#101813] border border-[#39FF14]/15 cursor-pointer">
            <input
              type="checkbox"
              checked={form.startImmediately}
              onChange={(e) => setForm((p) => ({ ...p, startImmediately: e.target.checked }))}
              className="accent-[#39FF14] w-4 h-4"
            />
            <div>
              <p className="text-sm font-medium text-[#E8F5E9]">Start Immediately (Active)</p>
              <p className="text-xs text-[#84958A]">Otherwise starts in Waiting Lobby</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3.5 rounded-lg bg-[#101813] border border-[#39FF14]/15 cursor-pointer">
            <input
              type="checkbox"
              checked={form.lateJoinAllowed}
              onChange={(e) => setForm((p) => ({ ...p, lateJoinAllowed: e.target.checked }))}
              className="accent-[#39FF14] w-4 h-4"
            />
            <div>
              <p className="text-sm font-medium text-[#E8F5E9]">Allow Late Joining</p>
              <p className="text-xs text-[#84958A]">Let students join after start</p>
            </div>
          </label>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="arena-btn-primary px-6 py-3 text-sm flex items-center gap-2"
        >
          <PlusSquare className="w-4 h-4" />
          <span>{creating ? 'Creating Room...' : 'Generate Room Code & Create'}</span>
        </button>
      </form>
    </div>
  );
}

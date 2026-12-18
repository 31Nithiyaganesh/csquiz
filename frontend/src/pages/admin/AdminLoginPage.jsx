import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowLeft, AlertCircle } from 'lucide-react';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginAdmin } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginAdmin({ identifier, password });
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Invalid administrator credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D0B] text-[#E8F5E9] arena-grid-bg flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Logo size="md" showSubtitle />
        </div>

        <div className="arena-card-active p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#101813] border border-[#39FF14]/40 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#39FF14]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#E8F5E9]">Admin Login</h1>
              <p className="text-xs font-mono text-[#84958A]">AUTHORIZED ACCESS ONLY</p>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                Admin Username / Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@codearena.dev"
                  className="arena-input w-full pl-10 pr-3.5 py-2.5 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="arena-input w-full pl-10 pr-3.5 py-2.5 text-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="arena-btn-primary w-full py-3 text-sm tracking-wide mt-2"
            >
              {loading ? 'AUTHENTICATING...' : 'SIGN IN TO ADMIN PORTAL'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#39FF14]/15 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#84958A] hover:text-[#39FF14] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Player Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

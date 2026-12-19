import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Lock, Mail, User, ArrowLeft, AlertCircle, UserPlus, LogIn } from 'lucide-react';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginAdmin, registerAdmin } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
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

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      setError('All fields are required to create an admin account.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await registerAdmin({
        name: regName.trim(),
        username: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Unable to create admin account');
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
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-lg bg-[#101813] border border-[#39FF14]/40 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#39FF14]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#E8F5E9]">Admin Portal</h1>
              <p className="text-xs font-mono text-[#84958A]">SIGN IN OR CREATE ADMIN ACCOUNT</p>
            </div>
          </div>

          {/* Mode Toggle Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#101813] border border-[#39FF14]/20 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 px-3 rounded-md text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'login'
                  ? 'bg-[#39FF14] text-[#080D0B]'
                  : 'text-[#84958A] hover:text-[#E8F5E9]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 px-3 rounded-md text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'register'
                  ? 'bg-[#39FF14] text-[#080D0B]'
                  : 'text-[#84958A] hover:text-[#E8F5E9]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Admin</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-[#FF5252]/10 border border-[#FF5252]/40 text-[#FF5252] text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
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
                    placeholder="Enter your admin email or name"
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
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                  Admin Name / ID
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Dr. Karthik or karthik_admin"
                    className="arena-input w-full pl-10 pr-3.5 py-2.5 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="e.g. admin@college.edu"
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
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="arena-input w-full pl-10 pr-3.5 py-2.5 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#84958A] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#84958A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Re-enter password"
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
                {loading ? 'CREATING ADMIN...' : 'CREATE ADMIN & ENTER PORTAL'}
              </button>
            </form>
          )}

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

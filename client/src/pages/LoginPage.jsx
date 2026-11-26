import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (role) => {
    if (role === 'ORGANIZER') {
      setEmail('admin@scoreify.com');
      setPassword('Scoreify@2026');
    } else {
      setEmail('scorer@scoreify.com');
      setPassword('Scoreify@2026');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full glass-panel rounded-3xl p-8 border border-white/15 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#00D68F]/20 text-[#00D68F] flex items-center justify-center mx-auto mb-3">
            <LogIn size={24} />
          </div>
          <h1 className="text-2xl font-black text-white">Sign In to Scoreify</h1>
          <p className="text-xs text-gray-400 mt-1">Manage matches, tournaments, and scoring permissions</p>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@scoreify.com"
              className="w-full glass-input rounded-xl p-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full glass-input rounded-xl p-3 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#00D68F] hover:bg-[#B8FF5A] text-black font-black text-xs uppercase tracking-wider shadow-neon transition-all"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-6 pt-4 border-t border-white/10 text-center">
          <span className="text-[10px] text-gray-400 font-bold uppercase block mb-2">
            Quick 1-Click Demo Login
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleDemoLogin('ORGANIZER')}
              className="flex-1 py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-[#00D68F] border border-white/10"
            >
              Organizer Demo
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('SCORER')}
              className="flex-1 py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-blue-400 border border-white/10"
            >
              Scorer Demo
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-[#00D68F] font-bold hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}

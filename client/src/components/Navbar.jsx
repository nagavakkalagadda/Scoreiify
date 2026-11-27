import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Radio, PlusCircle, History, Trophy, Users, Shield, LogIn, LogOut } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [quickCode, setQuickCode] = useState('');

  const handleQuickJoin = (e) => {
    e.preventDefault();
    if (quickCode.trim().length === 6) {
      navigate(`/live/${quickCode.trim().toUpperCase()}`);
      setQuickCode('');
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#07080d] border-b border-white/[0.08] px-4 sm:px-6 py-2.5">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#11141c] border border-white/[0.08] flex items-center justify-center font-mono font-medium text-white text-xs">
            S
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm tracking-tight text-white">SCOREIIFY</span>
            <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
              <span className="w-1 h-1 rounded-full bg-emerald-400" />
              Live
            </span>
          </div>
        </Link>

        {/* Quick Join Match */}
        <form onSubmit={handleQuickJoin} className="flex items-center">
          <input
            type="text"
            value={quickCode}
            onChange={(e) => setQuickCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="6-char ID"
            maxLength={6}
            className="w-32 sm:w-40 px-2.5 py-1 text-xs font-mono tracking-wider bg-[#11141c] border border-white/[0.08] rounded-l-lg focus:border-emerald-500 text-center text-white placeholder-[#7a8296]/50 uppercase focus:outline-none"
          />
          <button
            type="submit"
            disabled={quickCode.length !== 6}
            className="px-3 py-1 text-xs font-medium rounded-r-lg bg-emerald-500 text-black hover:bg-emerald-600 transition-colors duration-150 disabled:opacity-40"
          >
            Watch
          </button>
        </form>

        {/* Navigation Actions */}
        <div className="flex items-center gap-2">
          <Link
            to="/match-history"
            className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
          >
            <History size={14} />
            <span>History</span>
          </Link>
          <Link
            to="/join-match"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-colors"
          >
            <Radio size={13} className="animate-pulse" />
            <span>Join</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

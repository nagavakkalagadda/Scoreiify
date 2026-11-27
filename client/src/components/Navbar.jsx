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
    <header className="sticky top-0 z-50 bg-[#090d16] border-b border-[#1e293b] px-3 sm:px-6 py-2.5">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00D68F] to-[#38bdf8] flex items-center justify-center font-black text-black text-xs">
            SI
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-base tracking-tight text-white">SCOREIIFY</span>
              <span className="flex items-center gap-1 text-[9px] uppercase font-black bg-red-600 text-white px-2 py-0.5 rounded-full shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </span>
            </div>
          </div>
        </Link>

        {/* Quick Join Match */}
        <form onSubmit={handleQuickJoin} className="flex items-center">
          <input
            type="text"
            value={quickCode}
            onChange={(e) => setQuickCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="6-CHAR MATCH ID"
            maxLength={6}
            className="w-36 sm:w-44 px-3 py-1.5 text-xs font-mono font-bold tracking-widest bg-[#131c2e] border border-[#334155] rounded-l-lg focus:border-[#00D68F] text-center text-white placeholder-gray-500 uppercase focus:outline-none"
          />
          <button
            type="submit"
            disabled={quickCode.length !== 6}
            className="px-3 py-1.5 text-xs font-bold rounded-r-lg bg-[#00D68F] text-black hover:bg-[#38bdf8] transition-colors disabled:opacity-50"
          >
            WATCH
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

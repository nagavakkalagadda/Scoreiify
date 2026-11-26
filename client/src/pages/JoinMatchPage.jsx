import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Radio, ArrowRight, AlertCircle } from 'lucide-react';

export default function JoinMatchPage() {
  const [matchCode, setMatchCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setError('');
    // Sanitize: uppercase, max 6 chars, remove invalid chars
    const clean = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    setMatchCode(clean);
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const code = matchCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError('Please enter a valid 6-character Match ID.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.get(`/matches/${code}`);
      if (res.data?.match) {
        navigate(`/live/${code}`);
      } else {
        setError('Match ID not found. Please verify the 6-character code.');
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Invalid Match ID. No cricket match registered with this code.');
      } else {
        setError('Could not verify match. Please check your network connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center px-4 py-8 bg-[#0b1120]">
      <div className="max-w-md w-full bg-[#1e293b] border-2 border-[#334155] rounded-2xl p-6 sm:p-8 text-center shadow-2xl relative">
        <div className="w-14 h-14 rounded-2xl bg-[#00D68F]/15 border border-[#00D68F]/30 flex items-center justify-center mx-auto mb-4 text-[#00D68F]">
          <Radio size={28} className="animate-pulse" />
        </div>

        <span className="text-[10px] font-black uppercase tracking-widest text-[#00D68F] bg-[#00D68F]/10 px-2.5 py-1 rounded-full border border-[#00D68F]/30">
          ZERO-LOGIN SPECTATOR CONNECT
        </span>

        <h1 className="text-2xl font-black text-white mt-2">
          Join Live Cricket Match
        </h1>
        <p className="text-xs text-gray-400 mt-1 mb-6">
          Enter the unique 6-character Match ID to watch real-time ball-by-ball scores.
        </p>

        {/* Input Form */}
        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <div className="relative">
              <input
                type="text"
                value={matchCode}
                onChange={handleInputChange}
                placeholder="MATCH ID"
                maxLength={6}
                autoFocus
                className="w-full text-center text-3xl font-mono font-black tracking-[0.25em] py-4 px-4 bg-[#090d16] border-2 border-[#334155] rounded-xl text-[#00D68F] placeholder-gray-600 focus:border-[#00D68F] focus:outline-none transition-all uppercase"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-500 font-bold">
                {matchCode.length}/6
              </span>
            </div>
            {error && (
              <div className="flex items-center gap-1.5 mt-2 text-rose-400 text-xs font-semibold justify-center">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || matchCode.length !== 6}
            className="w-full py-3.5 rounded-xl bg-[#00D68F] hover:bg-[#B8FF5A] text-black font-black text-xs tracking-wider uppercase transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Connecting to Room...</span>
            ) : (
              <span className="flex items-center gap-2">
                Watch Live Scoreboard
                <ArrowRight size={16} />
              </span>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#334155] text-center">
          <p className="text-[11px] text-gray-400">
            Scoring a match yourself?{' '}
            <button
              onClick={() => navigate('/')}
              className="text-[#38bdf8] font-bold underline hover:text-[#00D68F]"
            >
              Open Scorer Board
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

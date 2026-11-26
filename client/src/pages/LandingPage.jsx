import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Radio, PlusCircle, Trophy, Zap, Shield, Sparkles, Flame, ArrowRight, Award, BarChart3 } from 'lucide-react';

export default function LandingPage() {
  const [quickCode, setQuickCode] = useState('');
  const [liveMatches, setLiveMatches] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchMatches() {
      try {
        const res = await api.get('/matches');
        setLiveMatches(res.data.matches || []);
      } catch (err) {
        console.error('Failed to load matches:', err);
      }
    }
    fetchMatches();
  }, []);

  const handleJoin = (e) => {
    e.preventDefault();
    if (quickCode.trim().length === 6) {
      navigate(`/live/${quickCode.trim().toUpperCase()}`);
    }
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative pt-12 pb-8 px-4 text-center overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-r from-[#00D68F]/15 via-[#B8FF5A]/10 to-transparent blur-3xl pointer-events-none rounded-full" />

        <div className="max-w-4xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00D68F]/10 border border-[#00D68F]/30 text-[#00D68F] text-xs font-black uppercase tracking-wider mb-6">
            <Radio size={14} className="animate-pulse" />
            <span>Scoreify 2.0 • Intelligent Cricket Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-none mb-6">
            CREATE. SCORE. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00D68F] via-[#B8FF5A] to-white">
              CONNECT.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-gray-300 max-w-2xl mx-auto leading-relaxed mb-8">
            Every match gets its own permanent 6-character identity. Real-time ball-by-ball streaming, zero-login spectator access, official Super Over engine, and complete tournament analytics.
          </p>

          {/* Quick Match Code Join Hero Card */}
          <div className="max-w-md mx-auto glass-panel p-2.5 rounded-2xl border border-white/20 shadow-2xl mb-8">
            <form onSubmit={handleJoin} className="flex items-center gap-2">
              <input
                type="text"
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="ENTER 6-CHAR MATCH ID (E.G. SC7K2P)"
                maxLength={6}
                className="flex-1 py-3 px-4 bg-black/50 border border-white/10 rounded-xl font-mono font-bold tracking-widest text-center text-sm text-[#00D68F] placeholder-gray-500 uppercase focus:border-[#00D68F] focus:outline-none"
              />
              <button
                type="submit"
                disabled={quickCode.length !== 6}
                className="py-3 px-5 rounded-xl bg-gradient-to-r from-[#00D68F] to-[#B8FF5A] text-black font-extrabold text-xs tracking-wider uppercase transition-all shadow-neon disabled:opacity-50 flex items-center gap-1.5"
              >
                <span>Watch</span>
                <ArrowRight size={14} />
              </button>
            </form>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/create-match"
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#00D68F] hover:bg-[#B8FF5A] text-black font-black text-xs uppercase tracking-wider shadow-neon transition-all"
            >
              <PlusCircle size={16} />
              Create New Match
            </Link>
            <Link
              to="/tournaments"
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider border border-white/15 transition-all"
            >
              <Trophy size={16} />
              View Tournaments
            </Link>
          </div>
        </div>
      </section>

      {/* Featured / Live Matches Grid */}
      <section className="max-w-7xl mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Radio size={18} className="text-[#00D68F] animate-pulse" />
            <h2 className="text-xl font-black text-white">Live & Recent Matches</h2>
          </div>
          <Link to="/match-history" className="text-xs font-bold text-[#00D68F] hover:underline flex items-center gap-1">
            <span>View All History</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {liveMatches.slice(0, 3).map((match) => (
            <div
              key={match.id}
              className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                    match.status === 'LIVE'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                      : match.status === 'COMPLETED'
                      ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}>
                    {match.status}
                  </span>
                  <span className="font-mono text-xs font-black text-[#00D68F] bg-black/40 px-2 py-0.5 rounded border border-white/10">
                    {match.matchCode}
                  </span>
                </div>

                <h3 className="font-extrabold text-sm text-white mb-2">{match.title}</h3>
                <p className="text-xs text-gray-400 mb-4">{match.teamAName} vs {match.teamBName}</p>

                {match.status === 'LIVE' && (
                  <div className="bg-black/40 p-3 rounded-xl border border-white/5 mb-4 text-center">
                    <span className="text-2xl font-mono font-black text-[#00D68F]">
                      {match.currentRuns}/{match.currentWickets}
                    </span>
                    <span className="text-xs text-gray-400 font-bold ml-2">
                      ({Math.floor(match.currentLegalBalls / 6)}.{match.currentLegalBalls % 6} ov)
                    </span>
                  </div>
                )}

                {match.resultSummary && (
                  <p className="text-xs text-[#00D68F] font-bold mb-4 bg-[#00D68F]/10 p-2 rounded-lg border border-[#00D68F]/20">
                    🏆 {match.resultSummary}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2 border-t border-white/5">
                <Link
                  to={`/live/${match.matchCode}`}
                  className="flex-1 py-2 text-center rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors"
                >
                  Watch Live
                </Link>
                <Link
                  to={`/score/${match.matchCode}`}
                  className="py-2 px-3 rounded-xl bg-[#00D68F]/15 hover:bg-[#00D68F]/30 text-[#00D68F] font-bold text-xs transition-colors"
                  title="Open Scorer Dashboard"
                >
                  Score
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Platform Pillars */}
      <section className="max-w-7xl mx-auto px-4 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#00D68F]">
            PRO GRADE FEATURES
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Engineered for Flawless Cricket Management
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="glass-panel rounded-2xl p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-[#00D68F]/15 border border-[#00D68F]/30 flex items-center justify-center text-[#00D68F] mb-4">
              <Sparkles size={20} />
            </div>
            <h3 className="text-base font-extrabold text-white mb-2">Unique 6-Char Match ID</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Every match is assigned an unforgeable, uppercase six-character alphanumeric identifier for instant QR sharing and permanent database storage.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4">
              <Flame size={20} />
            </div>
            <h3 className="text-base font-extrabold text-white mb-2">ICC Super Over Mode</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Automatic tie detection, 1-over limits, 2-wicket maximums, reversed batting order, and multi-round tiebreaker support.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4">
              <Radio size={20} />
            </div>
            <h3 className="text-base font-extrabold text-white mb-2">Real-Time Socket Rooms</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Dedicated WebSocket rooms push instant ball-by-ball deliveries, ground commentary, and live spectator cheers without manual page refresh.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
              <Zap size={20} />
            </div>
            <h3 className="text-base font-extrabold text-white mb-2">Voice-Assisted Scoring</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Hands-free voice recognition with confirmation safeguards for boundaries, extras, and wickets while umpires and scorers are on the field.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
              <BarChart3 size={20} />
            </div>
            <h3 className="text-base font-extrabold text-white mb-2">Recharts Analytics & PDF</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Momentum curves, run rate comparisons, wagon wheel breakdowns, and downloadable publication-ready PDF scorecards.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4">
              <Trophy size={20} />
            </div>
            <h3 className="text-base font-extrabold text-white mb-2">Tournaments & Net Run Rate</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              League points tables, auto-computed Net Run Rate (NRR), knockouts, playoffs, and cumulative player performance leaderboards.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { History, Search, FileDown, Eye, Filter, Sparkles, Calendar, Trophy } from 'lucide-react';

export default function MatchHistoryPage() {
  const [matches, setMatches] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchMatches = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/matches', { params });
      setMatches(res.data.matches || []);
    } catch (err) {
      console.error('Failed to load match history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, [search, statusFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <History size={20} className="text-[#00D68F]" />
            <h1 className="text-2xl font-black text-white">Permanent Match Archive</h1>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Browse and retrieve historical match records, full ball logs, and downloadable PDF reports.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, Team, Venue..."
              className="w-full glass-input rounded-xl py-2 pl-9 pr-3 text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="glass-input rounded-xl py-2 px-3 text-xs font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="LIVE">Live Matches</option>
            <option value="COMPLETED">Completed</option>
            <option value="UPCOMING">Upcoming</option>
          </select>
        </div>
      </div>

      {/* Match Table / Cards */}
      {loading ? (
        <div className="text-center py-12 text-gray-500 text-xs">Loading records...</div>
      ) : matches.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-gray-400">
          <p className="text-xs font-semibold">No matches found matching your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {matches.map((m) => (
            <div
              key={m.id}
              className="glass-panel glass-panel-hover rounded-2xl p-5 border border-white/10 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                    m.status === 'LIVE'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                      : m.status === 'COMPLETED'
                      ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}>
                    {m.status}
                  </span>
                  <span className="font-mono text-xs font-black text-[#00D68F] bg-black/50 px-2 py-0.5 rounded border border-white/10">
                    {m.matchCode}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-white mb-1 line-clamp-1">{m.title}</h3>
                <p className="text-xs font-semibold text-gray-300 mb-3">{m.teamAName} vs {m.teamBName}</p>

                <div className="space-y-1 text-[11px] text-gray-400 mb-4">
                  <div className="flex items-center gap-1.5">
                    <Trophy size={12} className="text-gray-500" />
                    <span>{m.format} ({m.totalOvers} Overs) • {m.venue || 'Stadium'}</span>
                  </div>
                  {m.resultSummary && (
                    <div className="text-[#00D68F] font-bold mt-2 bg-[#00D68F]/10 p-2 rounded-lg border border-[#00D68F]/20">
                      🏆 {m.resultSummary}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-white/5">
                <Link
                  to={`/live/${m.matchCode}`}
                  className="flex-1 py-2 text-center rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1"
                >
                  <Eye size={14} />
                  <span>View Card</span>
                </Link>

                <a
                  href={`/api/export/matches/${m.matchCode}/pdf`}
                  download
                  className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-colors"
                  title="Download PDF Scorecard"
                >
                  <FileDown size={14} />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

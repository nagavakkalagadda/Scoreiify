import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Shield, Search, Award, Flame, UserCheck } from 'lucide-react';

export default function PlayersPage() {
  const [players, setPlayers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchPlayers = async () => {
    try {
      const res = await api.get('/players', { params: { search } });
      setPlayers(res.data.players || []);
    } catch (err) {
      console.error('Failed to load players:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, [search]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield size={22} className="text-[#00D68F]" />
            <h1 className="text-2xl font-black text-white">Player Analytics & Profiles</h1>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Official career figures, strike rates, bowling economies, and milestone histories.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Player Name..."
            className="w-full glass-input rounded-xl py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      {/* Players Grid */}
      {loading ? (
        <div className="text-center py-12 text-gray-500 text-xs">Loading player profiles...</div>
      ) : players.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-gray-400">
          <p className="text-xs font-semibold">No players found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {players.map((p) => (
            <div key={p.id} className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-[#00D68F] uppercase bg-[#00D68F]/15 px-2 py-0.5 rounded border border-[#00D68F]/30">
                    {p.playingRole}
                  </span>
                  <h3 className="text-base font-extrabold text-white mt-1">{p.name}</h3>
                  <span className="text-xs text-gray-400">{p.team?.name || 'Unassigned'}</span>
                </div>
                {p.jerseyNumber && (
                  <span className="text-2xl font-mono font-black text-white/20">
                    #{p.jerseyNumber}
                  </span>
                )}
              </div>

              {/* Batting Stats */}
              <div className="bg-black/40 rounded-xl p-3 border border-white/5 space-y-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Batting Career
                </span>
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-gray-500 block">RUNS</span>
                    <span className="font-mono font-bold text-[#00D68F]">{p.runs}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">HS</span>
                    <span className="font-mono font-bold text-white">{p.highestScore}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">4s / 6s</span>
                    <span className="font-mono text-gray-300">{p.fours}/{p.sixes}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">50/100</span>
                    <span className="font-mono text-gray-300">{p.fifties}/{p.hundreds}</span>
                  </div>
                </div>
              </div>

              {/* Bowling Stats */}
              <div className="bg-black/40 rounded-xl p-3 border border-white/5 space-y-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Bowling Career
                </span>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-gray-500 block">WKTS</span>
                    <span className="font-mono font-bold text-purple-400">{p.wickets}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">OVERS</span>
                    <span className="font-mono text-gray-300">
                      {Math.floor(p.ballsBowled / 6)}.{p.ballsBowled % 6}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">ECON</span>
                    <span className="font-mono text-[#00D68F]">
                      {p.ballsBowled > 0 ? ((p.runsConceded / p.ballsBowled) * 6).toFixed(2) : '-'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

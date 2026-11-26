import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Users, PlusCircle, Shield, Award } from 'lucide-react';

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [shortName, setShortName] = useState('');

  const fetchTeams = async () => {
    try {
      const res = await api.get('/teams');
      setTeams(res.data.teams || []);
    } catch (err) {
      console.error('Failed to load teams:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!teamName || !shortName) return;
    try {
      await api.post('/teams', { name: teamName, shortName });
      setIsModalOpen(false);
      setTeamName('');
      setShortName('');
      fetchTeams();
    } catch (err) {
      alert('Failed to register team');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users size={22} className="text-[#00D68F]" />
            <h1 className="text-2xl font-black text-white">Teams & Squads</h1>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Registered club squads, player rosters, and win-loss records.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00D68F] hover:bg-[#B8FF5A] text-black font-black text-xs uppercase shadow-neon transition-all"
        >
          <PlusCircle size={16} />
          Register Team
        </button>
      </div>

      {/* Teams Grid */}
      {loading ? (
        <div className="text-center py-12 text-gray-500 text-xs">Loading squads...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((t) => (
            <div key={t.id} className="glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00D68F]/20 to-[#B8FF5A]/10 border border-[#00D68F]/30 flex items-center justify-center font-black text-[#00D68F] text-lg">
                  {t.shortName}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">{t.name}</h3>
                  <span className="text-xs text-gray-400">{t.players?.length || 0} Registered Players</span>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-3 gap-2 bg-black/40 p-3 rounded-xl border border-white/5 text-center">
                <div>
                  <span className="text-[10px] text-gray-400 block font-bold">PLAYED</span>
                  <span className="text-xs font-mono font-bold text-white">{t.matchesPlayed}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#00D68F] block font-bold">WON</span>
                  <span className="text-xs font-mono font-bold text-[#00D68F]">{t.matchesWon}</span>
                </div>
                <div>
                  <span className="text-[10px] text-rose-400 block font-bold">LOST</span>
                  <span className="text-xs font-mono font-bold text-rose-400">{t.matchesLost}</span>
                </div>
              </div>

              {/* Players snippet */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Key Players:
                </span>
                <div className="flex flex-wrap gap-1">
                  {t.players?.slice(0, 4).map((p) => (
                    <span key={p.id} className="text-[11px] bg-white/5 px-2 py-0.5 rounded text-gray-300">
                      {p.name}
                    </span>
                  ))}
                  {(t.players?.length || 0) > 4 && (
                    <span className="text-[11px] text-gray-500">+{t.players.length - 4} more</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/20 space-y-4">
            <h3 className="text-base font-black text-white">Register Team</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Full Team Name
                </label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Coastal Waves"
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Short Code (2-4 Chars)
                </label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value.toUpperCase())}
                  placeholder="e.g. CW"
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-mono font-bold uppercase"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#00D68F] text-black text-xs font-black shadow-neon"
                >
                  Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

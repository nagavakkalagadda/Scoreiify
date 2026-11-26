import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Trophy, PlusCircle, Calendar, MapPin, Users, ArrowRight } from 'lucide-react';

export default function TournamentsPage() {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTournamentName, setNewTournamentName] = useState('');
  const [venue, setVenue] = useState('');

  const fetchTournaments = async () => {
    try {
      const res = await api.get('/tournaments');
      setTournaments(res.data.tournaments || []);
    } catch (err) {
      console.error('Failed to load tournaments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournaments();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTournamentName.trim()) return;
    try {
      await api.post('/tournaments', {
        name: newTournamentName,
        venue: venue || 'Metropolitan Cricket Arena',
        format: 'T20'
      });
      setIsModalOpen(false);
      setNewTournamentName('');
      setVenue('');
      fetchTournaments();
    } catch (err) {
      alert('Failed to create tournament');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Trophy size={22} className="text-[#00D68F]" />
            <h1 className="text-2xl font-black text-white">Tournaments & Leagues</h1>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Manage multi-team championships, calculate automatic Net Run Rate (NRR), and track points tables.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00D68F] hover:bg-[#B8FF5A] text-black font-black text-xs uppercase shadow-neon transition-all"
        >
          <PlusCircle size={16} />
          Create Tournament
        </button>
      </div>

      {/* Tournaments Grid */}
      {loading ? (
        <div className="text-center py-12 text-gray-500 text-xs">Loading tournaments...</div>
      ) : tournaments.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-gray-400">
          <p className="text-xs font-semibold">No tournaments created yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {tournaments.map((t) => (
            <div key={t.id} className="glass-panel rounded-3xl p-6 border border-white/10 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#00D68F]/20 text-[#00D68F] border border-[#00D68F]/30">
                      {t.status}
                    </span>
                    <span className="text-xs text-gray-400 font-bold">{t.format} Format</span>
                  </div>
                  <h2 className="text-xl font-black text-white mt-1">{t.name}</h2>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <MapPin size={12} /> {t.venue || 'Stadium'}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs text-gray-400 font-bold block">
                    {t.matches?.length || 0} Matches Registered
                  </span>
                </div>
              </div>

              {/* Points Table */}
              <div>
                <h3 className="text-xs font-black uppercase text-gray-300 tracking-wider mb-3">
                  Official League Points Table & Net Run Rate (NRR)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-gray-400 font-bold uppercase text-[10px]">
                        <th className="py-2">Pos</th>
                        <th className="py-2">Team</th>
                        <th className="py-2 text-right">P</th>
                        <th className="py-2 text-right">W</th>
                        <th className="py-2 text-right">L</th>
                        <th className="py-2 text-right">T</th>
                        <th className="py-2 text-right">Pts</th>
                        <th className="py-2 text-right">NRR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {t.tournamentTeams?.map((tt, idx) => (
                        <tr key={tt.id} className="hover:bg-white/5">
                          <td className="py-2.5 font-bold text-gray-400">{idx + 1}</td>
                          <td className="py-2.5 font-extrabold text-white">{tt.team?.name}</td>
                          <td className="py-2.5 text-right font-mono text-gray-300">{tt.played}</td>
                          <td className="py-2.5 text-right font-mono text-[#00D68F] font-bold">{tt.won}</td>
                          <td className="py-2.5 text-right font-mono text-rose-400">{tt.lost}</td>
                          <td className="py-2.5 text-right font-mono text-gray-400">{tt.tied}</td>
                          <td className="py-2.5 text-right font-mono font-black text-white">{tt.points}</td>
                          <td className="py-2.5 text-right font-mono text-blue-400 font-bold">
                            {tt.netRunRate >= 0 ? `+${tt.netRunRate.toFixed(3)}` : tt.netRunRate.toFixed(3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
            <h3 className="text-base font-black text-white">Create New Tournament</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Tournament Name
                </label>
                <input
                  type="text"
                  required
                  value={newTournamentName}
                  onChange={(e) => setNewTournamentName(e.target.value)}
                  placeholder="e.g. Winter Cup 2026"
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Primary Venue
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Central Ground"
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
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
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

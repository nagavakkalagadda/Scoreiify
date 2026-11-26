import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import QRCodeModal from '../components/QRCodeModal';
import { PlusCircle, Sparkles, Trophy, Calendar, MapPin, Users, ArrowRight } from 'lucide-react';

export default function CreateMatchPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [createdMatch, setCreatedMatch] = useState(null);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    teamAName: 'Royal Strikers',
    teamBName: 'City Tigers',
    format: 'T20',
    totalOvers: 20,
    venue: 'Metropolitan Cricket Arena',
    tossWinner: 'Royal Strikers',
    tossDecision: 'BAT',
    strikerName: 'Virat Sharma',
    nonStrikerName: 'Rohit Verma',
    bowlerName: 'Jasprit Bumrah'
  });

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...formData,
        title: formData.title || `${formData.teamAName} vs ${formData.teamBName}`,
        totalOvers: parseInt(formData.totalOvers, 10) || 20
      };

      const res = await api.post('/matches', payload);
      setCreatedMatch(res.data.match);
      setIsQRModalOpen(true);
    } catch (err) {
      console.error('Match creation failed:', err);
      alert('Failed to create match. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/15 shadow-2xl relative">
        <div className="mb-6">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#00D68F] bg-[#00D68F]/10 px-2.5 py-1 rounded-full border border-[#00D68F]/30">
            MATCH CREATION SYSTEM
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-2">
            Configure New Cricket Match
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Setting up this match generates an unalterable 6-character Match ID and instant live room.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Match Title */}
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase mb-2">
              Match Title / Tournament Headline
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. SPL 2026 - Match 15 (Super Saturday)"
              className="w-full glass-input rounded-xl p-3 text-xs font-semibold"
            />
          </div>

          {/* Teams Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase mb-2">
                Team A Name *
              </label>
              <input
                type="text"
                name="teamAName"
                required
                value={formData.teamAName}
                onChange={handleChange}
                className="w-full glass-input rounded-xl p-3 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase mb-2">
                Team B Name *
              </label>
              <input
                type="text"
                name="teamBName"
                required
                value={formData.teamBName}
                onChange={handleChange}
                className="w-full glass-input rounded-xl p-3 text-xs font-semibold"
              />
            </div>
          </div>

          {/* Format & Overs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase mb-2">
                Format
              </label>
              <select
                name="format"
                value={formData.format}
                onChange={(e) => {
                  const fmt = e.target.value;
                  let ov = 20;
                  if (fmt === 'T10') ov = 10;
                  else if (fmt === 'ODI') ov = 50;
                  else if (fmt === 'TEST') ov = 90;
                  setFormData(prev => ({ ...prev, format: fmt, totalOvers: ov }));
                }}
                className="w-full glass-input rounded-xl p-3 text-xs font-semibold"
              >
                <option value="T10">T10 (10 Overs)</option>
                <option value="T20">T20 (20 Overs)</option>
                <option value="ODI">ODI (50 Overs)</option>
                <option value="CUSTOM">Custom Overs</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase mb-2">
                Total Overs per Innings
              </label>
              <input
                type="number"
                name="totalOvers"
                min={1}
                max={100}
                value={formData.totalOvers}
                onChange={handleChange}
                className="w-full glass-input rounded-xl p-3 text-xs font-semibold font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase mb-2">
                Venue
              </label>
              <input
                type="text"
                name="venue"
                value={formData.venue}
                onChange={handleChange}
                className="w-full glass-input rounded-xl p-3 text-xs font-semibold"
              />
            </div>
          </div>

          {/* Toss Details */}
          <div className="p-4 bg-black/35 rounded-2xl border border-white/5 space-y-4">
            <h3 className="text-xs font-black uppercase text-white tracking-wider">
              Toss Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Toss Winner
                </label>
                <select
                  name="tossWinner"
                  value={formData.tossWinner}
                  onChange={handleChange}
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
                >
                  <option value={formData.teamAName}>{formData.teamAName}</option>
                  <option value={formData.teamBName}>{formData.teamBName}</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Elected To
                </label>
                <select
                  name="tossDecision"
                  value={formData.tossDecision}
                  onChange={handleChange}
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
                >
                  <option value="BAT">Bat First</option>
                  <option value="BOWL">Bowl / Field First</option>
                </select>
              </div>
            </div>
          </div>

          {/* Opening Players */}
          <div className="p-4 bg-black/35 rounded-2xl border border-white/5 space-y-4">
            <h3 className="text-xs font-black uppercase text-white tracking-wider">
              Opening Players Setup
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Striker (Opening Batter 1)
                </label>
                <input
                  type="text"
                  name="strikerName"
                  value={formData.strikerName}
                  onChange={handleChange}
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Non-Striker (Opening Batter 2)
                </label>
                <input
                  type="text"
                  name="nonStrikerName"
                  value={formData.nonStrikerName}
                  onChange={handleChange}
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                  Opening Bowler
                </label>
                <input
                  type="text"
                  name="bowlerName"
                  value={formData.bowlerName}
                  onChange={handleChange}
                  className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#00D68F] to-[#B8FF5A] text-black font-black text-sm uppercase tracking-wider shadow-neon transition-all hover:opacity-95 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Generating 6-Character Scoreify ID...</span>
            ) : (
              <span className="flex items-center gap-2">
                Generate Match ID & Start Live Scoreboard
                <ArrowRight size={16} />
              </span>
            )}
          </button>
        </form>
      </div>

      {/* QR Code and Success Modal */}
      {createdMatch && (
        <QRCodeModal
          isOpen={isQRModalOpen}
          matchCode={createdMatch.matchCode}
          title={createdMatch.title}
          onClose={() => {
            setIsQRModalOpen(false);
            navigate(`/score/${createdMatch.matchCode}`);
          }}
        />
      )}
    </div>
  );
}

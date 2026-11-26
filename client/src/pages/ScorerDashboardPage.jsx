import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import VoiceScorer from '../components/VoiceScorer';
import BallBadge from '../components/BallBadge';
import {
  RotateCcw,
  RefreshCw,
  Award,
  ArrowRight,
  Shield,
  Zap,
  Flame,
  CheckCircle,
  Eye,
  Volume2
} from 'lucide-react';

export default function ScorerDashboardPage() {
  const { matchCode } = useParams();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeDrawer, setActiveDrawer] = useState(null); // 'WIDE', 'NO_BALL', 'BYES', 'WICKET', 'BOWLER', 'BATSMAN'
  const [wicketModalOpen, setWicketModalOpen] = useState(false);
  const [newBatsmanName, setNewBatsmanName] = useState('');
  const [wicketType, setWicketType] = useState('BOWLED');
  const [submitting, setSubmitting] = useState(false);

  // Sync state
  const fetchMatchState = async () => {
    try {
      const res = await api.get(`/matches/${matchCode.toUpperCase()}`);
      setMatch(res.data.match);
    } catch (err) {
      console.error('Failed to load match:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (matchCode) fetchMatchState();
  }, [matchCode]);

  // Record Scoring Event
  const handleScoreBall = async ({
    runsBat = 0,
    extraType = 'NONE',
    runsExtras = 0,
    isWicket = false,
    wicketType = null,
    dismissedPlayer = null,
    newBatsman = null
  }) => {
    if (submitting) return;
    setSubmitting(true);
    setActiveDrawer(null);

    try {
      await api.post(`/matches/${matchCode.toUpperCase()}/balls`, {
        runsBat,
        extraType,
        runsExtras,
        isWicket,
        wicketType,
        dismissedPlayer,
        newBatsmanName: newBatsman,
        strikerName: match.activeStriker,
        nonStrikerName: match.activeNonStriker,
        bowlerName: match.activeBowler
      });
      await fetchMatchState();
    } catch (err) {
      console.error('Scoring error:', err);
      alert('Failed to record delivery.');
    } finally {
      setSubmitting(false);
    }
  };

  // Undo Last Event
  const handleUndo = async () => {
    if (!window.confirm('Undo the last recorded delivery?')) return;
    try {
      await api.post(`/matches/${matchCode.toUpperCase()}/undo`);
      await fetchMatchState();
    } catch (err) {
      alert('Failed to undo last delivery.');
    }
  };

  // Swap Strike
  const handleSwapStrike = () => {
    setMatch(prev => ({
      ...prev,
      activeStriker: prev.activeNonStriker,
      activeNonStriker: prev.activeStriker
    }));
  };

  // End Innings or Start Super Over
  const handleEndInnings = async (action) => {
    const confirmMsg = action === 'START_SUPER_OVER'
      ? 'Start Official Super Over tie-breaker?'
      : match.currentInnings === 1
      ? 'End 1st Innings and set target?'
      : 'Complete the match?';

    if (!window.confirm(confirmMsg)) return;

    try {
      await api.post(`/matches/${matchCode.toUpperCase()}/innings`, { action });
      await fetchMatchState();
    } catch (err) {
      alert('Failed to transition innings.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#00D68F] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-gray-400">Loading Scorer Console...</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="max-w-md mx-auto my-16 glass-panel rounded-2xl p-6 text-center text-white">
        <h2 className="text-lg font-bold mb-2">Match Not Found</h2>
        <Link to="/join-match" className="text-xs text-[#00D68F] underline">Return to Join</Link>
      </div>
    );
  }

  const batTeam = match.currentInnings === 1 ? match.teamAName : match.teamBName;
  const bowlTeam = match.currentInnings === 1 ? match.teamBName : match.teamAName;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Console Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#00D68F] bg-[#00D68F]/15 px-2 py-0.5 rounded border border-[#00D68F]/30">
              OFFICIAL SCORER CONSOLE
            </span>
            <span className="text-xs font-mono font-bold text-white bg-black/40 px-2 py-0.5 rounded border border-white/10">
              {match.matchCode}
            </span>
          </div>
          <h1 className="text-base sm:text-lg font-black text-white mt-1">
            {match.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/live/${match.matchCode}`}
            target="_blank"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/10 transition-colors"
          >
            <Eye size={14} />
            <span>Spectator View</span>
          </Link>
        </div>
      </div>

      {/* Super Over Banner */}
      {match.isSuperOver && (
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-black text-center py-2 px-4 rounded-xl text-xs uppercase flex items-center justify-center gap-2">
          <Flame size={16} />
          <span>SUPER OVER #{match.superOverNumber} • 1 OVER LIMIT • MAX 2 WICKETS</span>
        </div>
      )}

      {/* Free Hit Banner */}
      {match.isFreeHit && (
        <div className="bg-gradient-to-r from-red-600 to-amber-500 text-white font-black text-center py-2 px-4 rounded-xl text-xs uppercase flex items-center justify-center gap-2 animate-bounce">
          <Zap size={16} />
          <span>⚡ FREE HIT ACTIVE ON THIS BALL (RUN OUT ONLY) ⚡</span>
        </div>
      )}

      {/* Compact Score Bar */}
      <div className="glass-panel rounded-2xl p-4 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-gray-400 block">
            {batTeam} ({match.isSuperOver ? 'Super Over' : `${match.currentInnings === 1 ? '1st' : '2nd'} Innings`})
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-4xl font-mono font-black text-[#00D68F]">
              {match.currentRuns}/{match.currentWickets}
            </span>
            <span className="text-sm font-bold text-gray-300">
              ({Math.floor(match.currentLegalBalls / 6)}.{match.currentLegalBalls % 6} / {match.isSuperOver ? 1 : match.totalOvers} ov)
            </span>
          </div>
        </div>

        {match.currentInnings === 2 && match.target && (
          <div className="text-right">
            <span className="text-xs text-blue-400 font-bold block">Target: {match.target} runs</span>
            <span className="text-xs text-white font-semibold">
              Need {Math.max(0, match.target - match.currentRuns)} runs in {Math.max(0, (match.totalOvers * 6) - match.currentLegalBalls)} balls
            </span>
          </div>
        )}
      </div>

      {/* Active Batters & Bowler Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Batters */}
        <div className="bg-black/35 rounded-xl p-3 border border-white/10 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase block">STRIKER (*)</span>
            <span className="text-xs font-extrabold text-[#00D68F]">{match.activeStriker || 'Striker'} *</span>
            <span className="text-[10px] text-gray-400 block mt-1">Non-Striker: {match.activeNonStriker}</span>
          </div>
          <button
            onClick={handleSwapStrike}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/10"
          >
            Swap Strike
          </button>
        </div>

        {/* Bowler */}
        <div className="bg-black/35 rounded-xl p-3 border border-white/10 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase block">ACTIVE BOWLER</span>
            <span className="text-xs font-extrabold text-white">{match.activeBowler || 'Bowler'}</span>
            <span className="text-[10px] text-gray-400 block mt-1">Bowling for {bowlTeam}</span>
          </div>
          <button
            onClick={() => {
              const name = prompt('Enter new bowler name:', match.activeBowler || '');
              if (name && name.trim()) {
                setMatch(prev => ({ ...prev, activeBowler: name.trim() }));
              }
            }}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/10"
          >
            Change Bowler
          </button>
        </div>
      </div>

      {/* Voice Scoring Component */}
      <VoiceScorer
        onVoiceCommand={(cmd) => {
          if (cmd.isUndo) {
            handleUndo();
          } else {
            handleScoreBall(cmd);
          }
        }}
      />

      {/* Inline Scoring Drawers */}
      {activeDrawer === 'WIDE' && (
        <div className="p-4 bg-amber-950/40 border border-amber-500/30 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-amber-400">Wide Delivery (WD)</span>
            <button onClick={() => setActiveDrawer(null)} className="text-xs text-gray-400 hover:text-white">Cancel</button>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((extra) => (
              <button
                key={extra}
                onClick={() => handleScoreBall({ runsBat: 0, extraType: 'WIDE', runsExtras: extra })}
                className="py-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/30"
              >
                {extra === 1 ? 'WD (1)' : `WD+${extra - 1} (${extra})`}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeDrawer === 'NO_BALL' && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-red-400">No-Ball + Bat Runs (Triggers Free Hit)</span>
            <button onClick={() => setActiveDrawer(null)} className="text-xs text-gray-400 hover:text-white">Cancel</button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {[0, 1, 2, 3, 4, 5, 6].map((batRuns) => (
              <button
                key={batRuns}
                onClick={() => handleScoreBall({ runsBat: batRuns, extraType: 'NO_BALL', runsExtras: 1 })}
                className="py-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold text-xs border border-red-500/30"
              >
                {batRuns === 0 ? 'NB (1)' : `NB+${batRuns} (${batRuns + 1})`}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeDrawer === 'BYES' && (
        <div className="p-4 bg-blue-950/40 border border-blue-500/30 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-blue-400">Byes & Leg Byes</span>
            <button onClick={() => setActiveDrawer(null)} className="text-xs text-gray-400 hover:text-white">Cancel</button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((b) => (
              <button
                key={`b-${b}`}
                onClick={() => handleScoreBall({ runsBat: 0, extraType: 'BYE', runsExtras: b })}
                className="py-2.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 font-bold text-xs border border-blue-500/30"
              >
                Bye {b}
              </button>
            ))}
            {[1, 2, 3, 4].map((lb) => (
              <button
                key={`lb-${lb}`}
                onClick={() => handleScoreBall({ runsBat: 0, extraType: 'LEG_BYE', runsExtras: lb })}
                className="py-2.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-bold text-xs border border-indigo-500/30"
              >
                Leg Bye {lb}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Core Scoring Pad */}
      <div className="glass-panel rounded-3xl p-6 border border-white/15 space-y-6 shadow-2xl">
        <h3 className="text-xs font-black uppercase tracking-wider text-gray-400">
          Scoring Control Pad
        </h3>

        {/* Regular Runs Row */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
          {[0, 1, 2, 3, 4, 5, 6].map((run) => (
            <button
              key={run}
              disabled={submitting}
              onClick={() => handleScoreBall({ runsBat: run, extraType: 'NONE' })}
              className={`py-5 rounded-2xl font-mono text-xl sm:text-2xl font-black transition-all active:scale-95 shadow-md flex items-center justify-center ${
                run === 4
                  ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30'
                  : run === 6
                  ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-600/30'
                  : run === 0
                  ? 'bg-white/10 hover:bg-white/15 text-gray-300 border border-white/10'
                  : 'bg-white/15 hover:bg-white/20 text-white border border-white/10'
              }`}
            >
              {run}
            </button>
          ))}
        </div>

        {/* Action Drawers Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            onClick={() => setActiveDrawer(activeDrawer === 'WIDE' ? null : 'WIDE')}
            className="py-3 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/30 transition-all"
          >
            Wide (WD)
          </button>
          <button
            onClick={() => setActiveDrawer(activeDrawer === 'NO_BALL' ? null : 'NO_BALL')}
            className="py-3 px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold text-xs border border-red-500/30 transition-all"
          >
            No-Ball (NB)
          </button>
          <button
            onClick={() => setActiveDrawer(activeDrawer === 'BYES' ? null : 'BYES')}
            className="py-3 px-3 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 font-bold text-xs border border-blue-500/30 transition-all"
          >
            Byes / Leg-Byes
          </button>
          <button
            onClick={() => setWicketModalOpen(true)}
            className="py-3 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-lg shadow-rose-600/30 transition-all"
          >
            Wicket Out (W)
          </button>
        </div>

        {/* Undo & Match Management */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-white/10">
          <button
            onClick={handleUndo}
            className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 text-xs font-bold border border-white/10 transition-colors"
          >
            <RotateCcw size={14} />
            <span>Undo Last Action</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleEndInnings('NEXT_INNINGS')}
              className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              {match.currentInnings === 1 ? 'End 1st Innings' : 'Finish Match'}
            </button>

            {/* Super Over Trigger */}
            <button
              onClick={() => handleEndInnings('START_SUPER_OVER')}
              className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-black shadow-lg shadow-purple-600/30 transition-all"
            >
              🔥 Start Super Over
            </button>
          </div>
        </div>
      </div>

      {/* Wicket Out Modal */}
      {wicketModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-white">Record Wicket Dismissal</h3>

            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                Dismissal Type
              </label>
              <select
                value={wicketType}
                onChange={(e) => setWicketType(e.target.value)}
                className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
              >
                <option value="BOWLED">Bowled</option>
                <option value="CAUGHT">Caught</option>
                <option value="LBW">LBW</option>
                <option value="RUN_OUT">Run Out</option>
                <option value="STUMPED">Stumped</option>
                <option value="HIT_WICKET">Hit Wicket</option>
                <option value="RETIRED">Retired Out / Hurt</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">
                New Batsman Name
              </label>
              <input
                type="text"
                value={newBatsmanName}
                onChange={(e) => setNewBatsmanName(e.target.value)}
                placeholder="Enter incoming batter name"
                className="w-full glass-input rounded-xl p-2.5 text-xs font-semibold"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWicketModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setWicketModalOpen(false);
                  handleScoreBall({
                    runsBat: 0,
                    extraType: 'NONE',
                    isWicket: true,
                    wicketType,
                    dismissedPlayer: match.activeStriker,
                    newBatsman: newBatsmanName.trim() || 'Next Batter'
                  });
                  setNewBatsmanName('');
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black shadow-lg"
              >
                Confirm Wicket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

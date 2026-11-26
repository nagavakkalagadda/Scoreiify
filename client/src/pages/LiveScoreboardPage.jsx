import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { socket, joinMatchRoom, leaveMatchRoom } from '../services/socket';
import ScoreboardDisplay from '../components/ScoreboardDisplay';
import CommentaryFeed from '../components/CommentaryFeed';
import SpectatorInteractions from '../components/SpectatorInteractions';
import QRCodeModal from '../components/QRCodeModal';
import { QrCode, FileDown, BarChart2, Edit3, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';

export default function LiveScoreboardPage() {
  const { matchCode } = useParams();
  const [matchData, setMatchData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('commentary'); // commentary, scorecard, info

  const fetchMatch = async () => {
    try {
      const res = await api.get(`/matches/${matchCode.toUpperCase()}`);
      setMatchData(res.data.match);
      setStats(res.data.stats);
      setError('');
    } catch (err) {
      console.error('Fetch match error:', err);
      setError('Unable to load match. Please verify the 6-character Match ID.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!matchCode) return;
    fetchMatch();
    joinMatchRoom(matchCode);

    // Socket.IO Real-Time listeners
    const handleScoreUpdate = (data) => {
      if (data.matchCode === matchCode.toUpperCase()) {
        fetchMatch();
      }
    };

    const handleScoreUndo = (data) => {
      if (data.matchCode === matchCode.toUpperCase()) {
        fetchMatch();
      }
    };

    const handleReaction = (data) => {
      if (data.matchCode === matchCode.toUpperCase()) {
        setMatchData(prev => {
          if (!prev) return prev;
          const updatedReactions = [...(prev.reactions || [])];
          const idx = updatedReactions.findIndex(r => r.type === data.reaction.type);
          if (idx >= 0) {
            updatedReactions[idx] = data.reaction;
          } else {
            updatedReactions.push(data.reaction);
          }
          return { ...prev, reactions: updatedReactions };
        });
      }
    };

    const handlePoll = (data) => {
      setMatchData(prev => {
        if (!prev) return prev;
        const updatedPolls = (prev.polls || []).map(p => p.id === data.poll.id ? data.poll : p);
        return { ...prev, polls: updatedPolls };
      });
    };

    socket.on('scoreUpdate', handleScoreUpdate);
    socket.on('scoreUndo', handleScoreUndo);
    socket.on('reactionReceived', handleReaction);
    socket.on('pollUpdated', handlePoll);

    return () => {
      leaveMatchRoom(matchCode);
      socket.off('scoreUpdate', handleScoreUpdate);
      socket.off('scoreUndo', handleScoreUndo);
      socket.off('reactionReceived', handleReaction);
      socket.off('pollUpdated', handlePoll);
    };
  }, [matchCode]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-[#00D68F] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-gray-400">Connecting to Real-time Room: {matchCode}...</p>
      </div>
    );
  }

  if (error || !matchData) {
    return (
      <div className="max-w-md mx-auto my-16 glass-panel rounded-3xl p-8 text-center border border-white/10">
        <AlertCircle size={40} className="mx-auto text-rose-500 mb-3" />
        <h2 className="text-xl font-black text-white mb-2">Match Not Found</h2>
        <p className="text-xs text-gray-400 mb-6">{error || 'Invalid 6-character Match ID.'}</p>
        <Link
          to="/join-match"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00D68F] text-black font-black text-xs uppercase"
        >
          <ArrowLeft size={16} />
          Back to Join Match
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            to="/join-match"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10"
            title="Join another match"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black text-sm text-[#00D68F] tracking-wider">
                {matchData.matchCode}
              </span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                matchData.status === 'LIVE'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                  : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
              }`}>
                {matchData.status}
              </span>
            </div>
            <span className="text-[11px] text-gray-400">Live Match Room</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsQRModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/10 transition-colors"
          >
            <QrCode size={16} />
            <span>Share QR</span>
          </button>

          <a
            href={`/api/export/matches/${matchData.matchCode}/pdf`}
            download
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/10 transition-colors"
          >
            <FileDown size={16} />
            <span>PDF Card</span>
          </a>

          <Link
            to={`/analytics/${matchData.matchCode}`}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/10 transition-colors"
          >
            <BarChart2 size={16} />
            <span>Analytics</span>
          </Link>

          <Link
            to={`/score/${matchData.matchCode}`}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00D68F] hover:bg-[#B8FF5A] text-black text-xs font-black shadow-neon transition-all"
          >
            <Edit3 size={16} />
            <span>Scorer View</span>
          </Link>
        </div>
      </div>

      {/* Main Stadium Scoreboard Display */}
      <ScoreboardDisplay match={matchData} stats={stats} />

      {/* Tabs: Commentary vs Full Scorecard */}
      <div className="flex border-b border-white/10 gap-4 text-xs font-bold uppercase tracking-wider">
        <button
          onClick={() => setActiveTab('commentary')}
          className={`pb-2.5 transition-all ${
            activeTab === 'commentary'
              ? 'text-[#00D68F] border-b-2 border-[#00D68F]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Ball Commentary
        </button>
        <button
          onClick={() => setActiveTab('scorecard')}
          className={`pb-2.5 transition-all ${
            activeTab === 'scorecard'
              ? 'text-[#00D68F] border-b-2 border-[#00D68F]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Full Scorecard
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'commentary' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <CommentaryFeed events={matchData.ballEvents || []} />
          </div>
          <div>
            <SpectatorInteractions
              matchCode={matchData.matchCode}
              reactions={matchData.reactions || []}
              polls={matchData.polls || []}
              onReactionAdded={(newReaction) => {
                setMatchData(prev => {
                  const updated = [...(prev.reactions || [])];
                  const idx = updated.findIndex(r => r.type === newReaction.type);
                  if (idx >= 0) updated[idx] = newReaction;
                  else updated.push(newReaction);
                  return { ...prev, reactions: updated };
                });
              }}
            />
          </div>
        </div>
      )}

      {activeTab === 'scorecard' && (
        <div className="space-y-6">
          {/* Batting Scorecard Table */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10">
            <h3 className="text-sm font-black uppercase text-white mb-4">
              Batting Performance
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-gray-400 font-bold uppercase text-[10px]">
                    <th className="py-2">Batter</th>
                    <th className="py-2">Dismissal</th>
                    <th className="py-2 text-right">R</th>
                    <th className="py-2 text-right">B</th>
                    <th className="py-2 text-right">4s</th>
                    <th className="py-2 text-right">6s</th>
                    <th className="py-2 text-right">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {matchData.battingRecords?.map((b) => (
                    <tr key={b.id} className="hover:bg-white/5">
                      <td className="py-2.5 font-bold text-white">
                        {b.playerName} {b.isNotOut && <span className="text-[#00D68F]">*</span>}
                      </td>
                      <td className="py-2.5 text-gray-400">{b.howOut}</td>
                      <td className="py-2.5 text-right font-mono font-bold text-white">{b.runs}</td>
                      <td className="py-2.5 text-right font-mono text-gray-400">{b.balls}</td>
                      <td className="py-2.5 text-right font-mono text-gray-400">{b.fours}</td>
                      <td className="py-2.5 text-right font-mono text-gray-400">{b.sixes}</td>
                      <td className="py-2.5 text-right font-mono text-[#00D68F] font-bold">
                        {b.strikeRate.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bowling Scorecard Table */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10">
            <h3 className="text-sm font-black uppercase text-white mb-4">
              Bowling Figures
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-gray-400 font-bold uppercase text-[10px]">
                    <th className="py-2">Bowler</th>
                    <th className="py-2 text-right">O</th>
                    <th className="py-2 text-right">M</th>
                    <th className="py-2 text-right">R</th>
                    <th className="py-2 text-right">W</th>
                    <th className="py-2 text-right">Econ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {matchData.bowlingRecords?.map((bw) => (
                    <tr key={bw.id} className="hover:bg-white/5">
                      <td className="py-2.5 font-bold text-white">{bw.playerName}</td>
                      <td className="py-2.5 text-right font-mono text-gray-300">
                        {Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}
                      </td>
                      <td className="py-2.5 text-right font-mono text-gray-400">{bw.maidens}</td>
                      <td className="py-2.5 text-right font-mono text-gray-300">{bw.runsConceded}</td>
                      <td className="py-2.5 text-right font-mono font-bold text-[#00D68F]">{bw.wickets}</td>
                      <td className="py-2.5 text-right font-mono text-gray-300">{bw.economy.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* QR Modal */}
      <QRCodeModal
        isOpen={isQRModalOpen}
        matchCode={matchData.matchCode}
        title={matchData.title}
        onClose={() => setIsQRModalOpen(false)}
      />
    </div>
  );
}

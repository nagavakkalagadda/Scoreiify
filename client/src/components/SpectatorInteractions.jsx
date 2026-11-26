import React, { useState } from 'react';
import api from '../services/api';
import confetti from 'canvas-confetti';
import { Flame, Zap, Award, ThumbsUp, Sparkles, CheckCircle2 } from 'lucide-react';

export default function SpectatorInteractions({ matchCode, reactions, polls, onReactionAdded }) {
  const [submittingReaction, setSubmittingReaction] = useState(false);
  const [votedPolls, setVotedPolls] = useState({});

  const triggerReaction = async (type) => {
    if (submittingReaction) return;
    setSubmittingReaction(true);

    if (type === 'SIX' || type === 'BOUNDARY') {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#00D68F', '#B8FF5A', '#38BDF8']
      });
    }

    try {
      const res = await api.post(`/matches/${matchCode}/reactions`, { type });
      if (onReactionAdded) onReactionAdded(res.data.reaction);
    } catch (err) {
      console.error('Reaction error:', err);
    } finally {
      setTimeout(() => setSubmittingReaction(false), 300);
    }
  };

  const handleVote = async (pollId, option) => {
    if (votedPolls[pollId]) return;
    try {
      await api.post(`/matches/polls/${pollId}/vote`, { option });
      setVotedPolls(prev => ({ ...prev, [pollId]: option }));
    } catch (err) {
      console.error('Vote error:', err);
    }
  };

  const reactionButtons = [
    { type: 'SIX', label: 'Maximum 6', icon: Flame, color: 'text-purple-400 bg-purple-500/10 border-purple-500/30 hover:bg-purple-500/20' },
    { type: 'BOUNDARY', label: 'Four 4', icon: Zap, color: 'text-blue-400 bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20' },
    { type: 'WICKET', label: 'Wicket!', icon: Award, color: 'text-red-400 bg-red-500/10 border-red-500/30 hover:bg-red-500/20' },
    { type: 'APPLAUSE', label: 'Clap', icon: ThumbsUp, color: 'text-[#00D68F] bg-[#00D68F]/10 border-[#00D68F]/30 hover:bg-[#00D68F]/20' }
  ];

  return (
    <div className="space-y-6">
      {/* Live Reactions Section */}
      <div className="glass-panel rounded-2xl p-4 border border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <Sparkles size={16} className="text-[#00D68F]" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">Live Ground Reactions</h3>
          </div>
          <span className="text-[10px] text-gray-400">Tap to cheer in real-time</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {reactionButtons.map((btn) => {
            const Icon = btn.icon;
            const currentCount = reactions?.find(r => r.type === btn.type)?.count || 0;
            return (
              <button
                key={btn.type}
                onClick={() => triggerReaction(btn.type)}
                disabled={submittingReaction}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all active:scale-95 ${btn.color}`}
              >
                <div className="flex items-center gap-2">
                  <Icon size={16} />
                  <span className="text-xs font-bold">{btn.label}</span>
                </div>
                <span className="text-xs font-mono font-black">{currentCount}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fan Polls Section */}
      {polls && polls.length > 0 && (
        <div className="glass-panel rounded-2xl p-4 border border-white/10">
          <h3 className="text-xs font-black uppercase tracking-wider text-white mb-3">
            Spectator Match Poll
          </h3>
          {polls.map((poll) => {
            const totalVotes = poll.votesA + poll.votesB;
            const pctA = totalVotes > 0 ? Math.round((poll.votesA / totalVotes) * 100) : 50;
            const pctB = totalVotes > 0 ? Math.round((poll.votesB / totalVotes) * 100) : 50;
            const hasVoted = !!votedPolls[poll.id];

            return (
              <div key={poll.id} className="bg-black/30 rounded-xl p-3 border border-white/5 space-y-3">
                <p className="text-xs font-bold text-gray-200">{poll.question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    onClick={() => handleVote(poll.id, 'A')}
                    disabled={hasVoted}
                    className={`p-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between transition-all ${
                      votedPolls[poll.id] === 'A'
                        ? 'bg-[#00D68F]/20 border-[#00D68F] text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-300'
                    }`}
                  >
                    <span>{poll.optionA}</span>
                    <span className="font-mono font-bold text-[#00D68F]">{pctA}%</span>
                  </button>

                  <button
                    onClick={() => handleVote(poll.id, 'B')}
                    disabled={hasVoted}
                    className={`p-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between transition-all ${
                      votedPolls[poll.id] === 'B'
                        ? 'bg-[#00D68F]/20 border-[#00D68F] text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-300'
                    }`}
                  >
                    <span>{poll.optionB}</span>
                    <span className="font-mono font-bold text-[#00D68F]">{pctB}%</span>
                  </button>
                </div>

                {hasVoted && (
                  <p className="text-[10px] text-gray-400 text-center flex items-center justify-center gap-1">
                    <CheckCircle2 size={12} className="text-[#00D68F]" />
                    Vote registered! Total community votes: {totalVotes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

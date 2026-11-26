import React from 'react';
import BallBadge from './BallBadge';
import { Flame, ShieldAlert, Award, Target } from 'lucide-react';

export default function ScoreboardDisplay({ match, stats }) {
  const { crr, rrr, oversString, currentOverDeliveries } = stats || {};

  const batTeam = match.currentInnings === 1 ? match.teamAName : match.teamBName;
  const bowlTeam = match.currentInnings === 1 ? match.teamBName : match.teamAName;

  return (
    <div className="space-y-4">
      {/* Super Over Banner */}
      {match.isSuperOver && (
        <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 text-white font-black text-center py-2 px-4 rounded-xl shadow-lg flex items-center justify-center gap-2 animate-pulse text-xs tracking-wider uppercase">
          <Flame size={16} />
          <span>SUPER OVER #{match.superOverNumber} IN PROGRESS (1 OVER • MAX 2 WICKETS)</span>
          <Flame size={16} />
        </div>
      )}

      {/* Free Hit Banner */}
      {match.isFreeHit && (
        <div className="bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white font-black text-center py-2 px-4 rounded-xl shadow-lg flex items-center justify-center gap-2 animate-bounce text-xs tracking-wider uppercase">
          <ShieldAlert size={16} />
          <span>⚡ FREE HIT ACTIVE ON THIS BALL (RUN OUT ONLY) ⚡</span>
        </div>
      )}

      {/* Main Score Card */}
      <div className="glass-panel rounded-3xl p-6 border border-white/15 relative overflow-hidden shadow-2xl">
        {/* Subtle decorative background gradient */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#00D68F]/5 rounded-full blur-3xl pointer-events-none" />

        {/* Match Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-extrabold text-[#00D68F] bg-[#00D68F]/15 px-2.5 py-0.5 rounded-full border border-[#00D68F]/30">
                {match.format} • {match.isSuperOver ? 'Super Over' : `${match.currentInnings === 1 ? '1st' : '2nd'} Innings`}
              </span>
              <span className="text-xs text-gray-400">
                {match.venue || 'Stadium'}
              </span>
            </div>
            <h2 className="text-lg font-black text-white mt-1">
              {match.title}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[11px] text-gray-400 block font-semibold">TOSS DECISION</span>
              <span className="text-xs font-bold text-gray-200">
                {match.tossWinner} opted to {match.tossDecision}
              </span>
            </div>
          </div>
        </div>

        {/* Core Live Score Headline */}
        <div className="my-6 text-center">
          <div className="flex items-baseline justify-center gap-2">
            <span className="text-6xl sm:text-7xl font-mono-numbers font-black text-[#00D68F] tracking-tight">
              {match.currentRuns}
            </span>
            <span className="text-4xl sm:text-5xl font-mono-numbers font-bold text-gray-400">
              /{match.currentWickets}
            </span>
          </div>

          <div className="mt-2 text-base font-bold text-gray-300">
            Overs <span className="text-white font-mono">{oversString || '0.0'}</span> / {match.isSuperOver ? '1.0' : match.totalOvers}
          </div>

          {/* Rates Row */}
          <div className="flex items-center justify-center gap-6 mt-3 text-xs font-bold text-gray-400">
            <div>
              CRR: <span className="text-[#00D68F] font-mono">{crr || '0.00'}</span>
            </div>
            {match.currentInnings === 2 && match.target && (
              <div>
                RRR: <span className="text-amber-400 font-mono">{rrr}</span>
              </div>
            )}
            <div>
              Extras: <span className="text-gray-200 font-mono">{match.currentExtras || 0}</span>
            </div>
          </div>
        </div>

        {/* Target & Chase Equation */}
        {match.currentInnings === 2 && match.target && (
          <div className="bg-blue-950/40 border border-blue-500/30 rounded-2xl p-3.5 mb-6 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-blue-300 mb-1">
              <Target size={14} />
              <span>Target: {match.target} runs</span>
            </div>
            <p className="text-sm font-extrabold text-white">
              {match.resultSummary ? (
                <span className="text-[#00D68F]">{match.resultSummary}</span>
              ) : (
                `${batTeam} need ${Math.max(0, match.target - match.currentRuns)} runs in ${Math.max(0, (match.totalOvers * 6) - match.currentLegalBalls)} balls`
              )}
            </p>
          </div>
        )}

        {/* Active Batsmen & Bowler Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          {/* Batting Box */}
          <div className="bg-black/35 rounded-2xl p-4 border border-white/5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-gray-400 uppercase tracking-wider pb-1 border-b border-white/5">
              <span>Batting ({batTeam})</span>
              <span>R (B)</span>
            </div>

            {/* Striker */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#00D68F] animate-ping" />
                <span className="font-extrabold text-white">{match.activeStriker || 'Striker'} *</span>
              </div>
              <span className="font-mono text-gray-300 font-bold">Live on strike</span>
            </div>

            {/* Non-Striker */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-300 font-semibold pl-3.5">{match.activeNonStriker || 'Non-Striker'}</span>
              <span className="font-mono text-gray-400">Non-striker</span>
            </div>
          </div>

          {/* Bowler Box */}
          <div className="bg-black/35 rounded-2xl p-4 border border-white/5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-gray-400 uppercase tracking-wider pb-1 border-b border-white/5">
              <span>Bowling ({bowlTeam})</span>
              <span>Spell</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-white">{match.activeBowler || 'Bowler'}</span>
              <span className="font-mono text-[#00D68F] font-bold">Active Spell</span>
            </div>
          </div>
        </div>

        {/* Current Over Deliveries Ribbon */}
        <div className="bg-black/50 rounded-2xl p-3 border border-white/10 flex items-center justify-between gap-2 overflow-x-auto">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 whitespace-nowrap">
            This Over:
          </span>
          <div className="flex items-center gap-2">
            {currentOverDeliveries && currentOverDeliveries.length > 0 ? (
              currentOverDeliveries.map((del, idx) => (
                <BallBadge key={del.id || idx} badge={del.ballBadge} isFreeHit={del.isFreeHit} />
              ))
            ) : (
              <span className="text-xs text-gray-500 italic">Over starting...</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  X,
  QrCode,
  Share2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Eye,
  Edit3,
  Award,
  User
} from 'lucide-react';

// Generate a consistent team color & short code from team name
function getTeamMeta(name = 'Team') {
  const clean = name.trim() || 'Team';
  const words = clean.split(/\s+/);
  const short =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : clean.slice(0, 3).toUpperCase();

  // Deterministic vibrant palette for team crest badges
  const palettes = [
    { bg: 'from-blue-600 to-indigo-700', border: 'border-blue-400/40', accent: '#3b82f6' },
    { bg: 'from-emerald-600 to-teal-700', border: 'border-emerald-400/40', accent: '#10b981' },
    { bg: 'from-rose-600 to-red-700', border: 'border-rose-400/40', accent: '#e11d48' },
    { bg: 'from-amber-500 to-orange-600', border: 'border-amber-400/40', accent: '#f59e0b' },
    { bg: 'from-purple-600 to-violet-700', border: 'border-purple-400/40', accent: '#8b5cf6' },
    { bg: 'from-cyan-600 to-sky-700', border: 'border-cyan-400/40', accent: '#06b6d4' }
  ];
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  const palette = palettes[Math.abs(hash) % palettes.length];
  return { name: clean, short, ...palette };
}

function formatOvers(legalBalls = 0) {
  const ov = Math.floor(legalBalls / 6);
  const b = legalBalls % 6;
  return b === 0 ? `${ov}` : `${ov}.${b}`;
}

function formatBowlerOvers(legalBalls = 0) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function PlayerAvatar({ name = 'P', size = 'md' }) {
  const initials = (name || 'P')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const dims = size === 'sm' ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-xs';
  return (
    <div
      className={`${dims} rounded-full bg-[#3c4043] border border-white/15 flex items-center justify-center font-semibold text-[#e8eaed] shrink-0 select-none`}
    >
      {initials || <User size={14} />}
    </div>
  );
}

function TeamCrest({ name, size = 'lg' }) {
  const meta = getTeamMeta(name);
  if (size === 'sm') {
    return (
      <div
        className={`w-5 h-3.5 rounded-[3px] bg-gradient-to-br ${meta.bg} border ${meta.border} flex items-center justify-center text-[8px] font-bold text-white tracking-tight shrink-0 shadow-sm`}
      >
        {meta.short.slice(0, 2)}
      </div>
    );
  }
  return (
    <div
      className={`w-12 h-9 rounded-md bg-gradient-to-br ${meta.bg} border ${meta.border} flex items-center justify-center text-xs font-bold text-white tracking-wider shadow-md mx-auto`}
    >
      {meta.short}
    </div>
  );
}

// Color-coded ball chip matching Google Commentary tab
function CommentaryBallChip({ label = '0' }) {
  const val = String(label).toUpperCase();
  let style = 'bg-[#e8eaed] text-[#202124]'; // default 0, 1, 2, 3
  if (val === '4' || val === '6') {
    style = 'bg-[#188038] text-white';
  } else if (val.startsWith('WD') || val.startsWith('NB') || val.startsWith('B') || val.startsWith('LB')) {
    style = 'bg-[#1a73e8] text-white';
  } else if (val === 'W' || val.includes('W')) {
    style = 'bg-[#d93025] text-white';
  }
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[26px] h-[24px] px-1.5 rounded-[4px] font-mono text-[11px] font-bold shrink-0 ${style}`}
    >
      {label}
    </span>
  );
}

export default function GoogleMatchView({
  matchCode,
  team1,
  team2,
  maxOvers,
  isSuperOver,
  superOverNumber,
  matchResult,
  currentInnings,
  target,
  runs,
  wickets,
  legalBalls,
  extrasTotal,
  crr,
  rrr,
  totalBallsInMatch,
  maxWicketsAllowed,
  isFreeHit,
  bat1,
  bat2,
  isBat1Striker,
  bowler,
  dismissedBatsmen,
  currentInningsBowlers,
  currentOverDeliveries,
  completedOvers,
  innings1Data,
  innings2Data,
  isAuthorizedCreator,
  isSpectatorMode,
  onExit,
  onToggleSpectator,
  onOpenQR,
  onShare,
  onRefresh,
  onRenameTarget,
  scorerControlsNode
}) {
  const [activeTab, setActiveTab] = useState('SUMMARY'); // 'SUMMARY' | 'SCORECARD' | 'COMMENTARY'
  const [scorecardInnTab, setScorecardInnTab] = useState(currentInnings === 2 ? 2 : 1);
  const [expandedDismissals, setExpandedDismissals] = useState({});
  const [isSticky, setIsSticky] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    setScorecardInnTab(currentInnings === 2 ? 2 : 1);
  }, [currentInnings]);

  useEffect(() => {
    const onScroll = () => {
      if (!headerRef.current) return;
      const rect = headerRef.current.getBoundingClientRect();
      setIsSticky(rect.bottom < 56);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Build normalized 1st & 2nd innings snapshots
  const currentBattingTeam = currentInnings === 1 ? team1 : team2;
  const currentBowlingTeam = currentInnings === 1 ? team2 : team1;

  const currentBattingList =
    wickets >= maxWicketsAllowed
      ? [
          ...dismissedBatsmen,
          { ...(isBat1Striker ? bat2 : bat1), howOut: 'not out', isActive: false }
        ]
      : [
          { ...bat1, howOut: 'not out', isActive: true, isStriker: isBat1Striker },
          { ...bat2, howOut: 'not out', isActive: true, isStriker: !isBat1Striker },
          ...dismissedBatsmen
        ];

  const currentOversLog = [
    ...completedOvers,
    ...(currentOverDeliveries.length > 0
      ? [
          {
            overNum: Math.floor(legalBalls / 6) + 1,
            bowlerName: bowler.name,
            overSum: currentOverDeliveries.reduce((acc, d) => acc + (d.runsAdded || 0), 0),
            teamScoreAtEnd: `${runs}/${wickets}`,
            deliveries: currentOverDeliveries,
            isLiveOver: true
          }
        ]
      : [])
  ];

  const inn1 =
    currentInnings === 1
      ? {
          teamName: team1,
          runs,
          wickets,
          legalBalls,
          extrasTotal,
          battingCard: currentBattingList,
          bowlingCard: currentInningsBowlers,
          oversLog: currentOversLog,
          started: true
        }
      : {
          teamName: innings1Data?.teamName || team1,
          runs: innings1Data?.runs ?? 0,
          wickets: innings1Data?.wickets ?? 0,
          legalBalls: innings1Data?.legalBalls ?? 0,
          extrasTotal: innings1Data?.extrasTotal ?? 0,
          battingCard: innings1Data?.battingCard || [],
          bowlingCard: innings1Data?.bowlingCard || [],
          oversLog: innings1Data?.oversLog || [],
          started: true
        };

  const inn2 =
    innings2Data
      ? {
          teamName: innings2Data.teamName || team2,
          runs: innings2Data.runs ?? 0,
          wickets: innings2Data.wickets ?? 0,
          legalBalls: innings2Data.legalBalls ?? 0,
          extrasTotal: innings2Data.extrasTotal ?? 0,
          battingCard: innings2Data.battingCard || [],
          bowlingCard: innings2Data.bowlingCard || [],
          oversLog: innings2Data.oversLog || [],
          started: true
        }
      : currentInnings === 2
      ? {
          teamName: team2,
          runs,
          wickets,
          legalBalls,
          extrasTotal,
          battingCard: currentBattingList,
          bowlingCard: currentInningsBowlers,
          oversLog: currentOversLog,
          started: true
        }
      : {
          teamName: team2,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          extrasTotal: 0,
          battingCard: [],
          bowlingCard: [],
          oversLog: [],
          started: false
        };

  // Status / Result text (Google-style centered line)
  let statusLine = '';
  if (matchResult) {
    statusLine = matchResult.replace(/^[\uFFFD\u{1F300}-\u{1FAFF}\s]+/u, '').trim();
  } else if (currentInnings === 2 && target) {
    if (runs >= target) {
      statusLine = `${team2} won by ${maxWicketsAllowed - wickets} wickets`;
    } else {
      const remRuns = Math.max(0, target - runs);
      const remBalls = Math.max(0, totalBallsInMatch - legalBalls);
      statusLine = `${getTeamMeta(team2).short} need ${remRuns} runs in ${remBalls} balls`;
    }
  } else {
    statusLine = `${currentBattingTeam} batting · CRR ${crr}`;
  }

  // Top performers for Summary tab
  const getTopBatters = (card = []) =>
    [...card].sort((a, b) => (b.runs || 0) - (a.runs || 0)).slice(0, 3);
  const getTopBowlers = (card = []) =>
    [...card]
      .sort((a, b) => (b.wickets || 0) - (a.wickets || 0) || (a.runsConceded || 0) - (b.runsConceded || 0))
      .slice(0, 3);

  const allBatters = [
    ...inn1.battingCard.map((b) => ({ ...b, teamShort: getTeamMeta(inn1.teamName).short })),
    ...inn2.battingCard.map((b) => ({ ...b, teamShort: getTeamMeta(inn2.teamName).short }))
  ];
  const topStarBatter = [...allBatters].sort((a, b) => (b.runs || 0) - (a.runs || 0))[0];

  const selectedInningsObj = scorecardInnTab === 1 ? inn1 : inn2;
  const team1Meta = getTeamMeta(inn1.teamName);
  const team2Meta = getTeamMeta(inn2.teamName);

  // Reverse chronological overs for Commentary tab
  const liveOverBlock =
    currentOverDeliveries.length > 0
      ? {
          overNum: Math.floor(legalBalls / 6) + 1,
          bowlerName: bowler.name,
          overSum: currentOverDeliveries.reduce((acc, d) => acc + (d.runsAdded || 0), 0),
          teamScoreAtEnd: `${runs}/${wickets}`,
          deliveries: currentOverDeliveries,
          isLiveOver: true
        }
      : null;

  const activeCommentaryOvers = [
    ...(liveOverBlock ? [liveOverBlock] : []),
    ...[...completedOvers].reverse()
  ];
  const commentaryOvers =
    activeCommentaryOvers.length > 0
      ? activeCommentaryOvers
      : [...(innings2Data?.oversLog || []), ...(innings1Data?.oversLog || [])].reverse();

  const toggleDismissal = (idx) => {
    setExpandedDismissals((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="w-full max-w-[660px] mx-auto bg-gradient-to-b from-[#161b26] via-[#12161f] to-[#0f131b] text-[#e8eaed] rounded-2xl overflow-hidden border border-white/[0.1] shadow-[0_20px_60px_rgba(0,0,0,0.65)] text-left font-sans relative">
      {/* Stadium Floodlight Top Accent */}
      <div className="h-[2px] w-full bg-gradient-to-r from-emerald-500/80 via-cyan-400/80 to-blue-500/80" />

      {/* Top App Bar */}
      <div className="bg-[#181d29]/90 px-4 py-3 flex items-center justify-between gap-2 border-b border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onExit}
            className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 text-[#e8eaed] transition-colors active:scale-95"
            title="Back to matches"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-[15px] font-medium text-[#e8eaed] truncate">
            {team1} vs {team2}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-mono text-[#9aa0a6] bg-[#202124] px-2 py-0.5 rounded border border-[#3c4043]">
            {matchCode}
          </span>
          {isAuthorizedCreator && (
            <button
              onClick={onToggleSpectator}
              className="px-2.5 py-1 rounded-full bg-[#303134] hover:bg-[#3c4043] text-[#e8eaed] text-[11px] font-medium flex items-center gap-1 border border-[#5f6368]/40 transition-colors active:scale-95"
              title={isSpectatorMode ? 'Switch to Scorer Controls' : 'Preview Spectator View'}
            >
              {isSpectatorMode ? <Edit3 size={12} /> : <Eye size={12} />}
              <span className="hidden sm:inline">{isSpectatorMode ? 'Scorer' : 'Preview'}</span>
            </button>
          )}
          <button
            onClick={onOpenQR}
            className="p-1.5 rounded-full hover:bg-white/10 text-[#9aa0a6] hover:text-[#e8eaed] transition-colors"
            title="Match QR"
          >
            <QrCode size={16} />
          </button>
          <button
            onClick={onExit}
            className="p-1.5 rounded-full hover:bg-white/10 text-[#9aa0a6] hover:text-[#e8eaed] transition-colors"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Sticky Compact Header on Scroll */}
      {isSticky && (
        <div className="fixed top-0 left-0 right-0 z-40 flex justify-center pointer-events-none">
          <div className="w-full max-w-[650px] bg-[#292a2d]/95 backdrop-blur border-b border-[#3c4043] px-4 py-2 flex items-center justify-between gap-2 text-xs shadow-lg pointer-events-auto">
            <div className="flex items-center gap-2">
              <TeamCrest name={inn1.teamName} size="sm" />
              <span className="font-semibold text-[#e8eaed] tabular-nums">
                {inn1.runs}/{inn1.wickets}
              </span>
              <span className="text-[#9aa0a6] text-[11px]">({formatOvers(inn1.legalBalls)})</span>
            </div>
            <div className="text-[11px] text-[#e8eaed] font-medium truncate px-2 text-center">
              {statusLine}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#9aa0a6] text-[11px]">
                {inn2.started ? `(${formatOvers(inn2.legalBalls)})` : ''}
              </span>
              <span className="font-semibold text-[#e8eaed] tabular-nums">
                {inn2.started ? `${inn2.runs}/${inn2.wickets}` : '—'}
              </span>
              <TeamCrest name={inn2.teamName} size="sm" />
            </div>
          </div>
        </div>
      )}

      {/* Expanded Match Header */}
      <div ref={headerRef} className="px-5 pt-4 pb-5 bg-gradient-to-b from-[#1a202e]/70 to-transparent">
        {/* Meta line */}
        <div className="flex items-center justify-between text-xs mb-4">
          <div className="flex items-center gap-2">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 font-bold tracking-wide">
              SCOREIIFY
            </span>
            <span className="text-[#9aa0a6]">·</span>
            <span className="text-[#9aa0a6]">
              {matchResult ? (
                <span className="text-purple-300 font-medium">Completed</span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[#00E599] text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00E599] animate-pulse" />
                  LIVE · Real-Time
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isFreeHit && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-semibold uppercase tracking-wide animate-pulse">
                Free Hit
              </span>
            )}
            <span className="text-[11px] font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
              CRR {crr}
            </span>
          </div>
        </div>

        {/* 2-Team Horizontal Score Row */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 mb-4">
          {/* Left Team */}
          <div className="flex items-center justify-between gap-3">
            <div
              className={`text-center min-w-[76px] ${!isSpectatorMode ? 'cursor-pointer hover:opacity-80' : ''}`}
              onClick={() => !isSpectatorMode && onRenameTarget?.('team1', team1)}
            >
              <TeamCrest name={inn1.teamName} />
              <div className="text-xs text-[#e8eaed] mt-1.5 font-medium truncate max-w-[96px]">
                {inn1.teamName}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xl sm:text-2xl font-medium text-[#e8eaed] tabular-nums">
                {inn1.runs}/{inn1.wickets}
              </div>
              <div className="text-[11px] text-[#9aa0a6] tabular-nums">
                ({formatOvers(inn1.legalBalls)})
              </div>
            </div>
          </div>

          <div className="w-4" />

          {/* Right Team */}
          <div className="flex items-center justify-between gap-3">
            <div className="text-center">
              {inn2.started ? (
                <>
                  <div className="text-xl sm:text-2xl font-medium text-[#e8eaed] tabular-nums">
                    {inn2.runs}/{inn2.wickets}
                  </div>
                  <div className="text-[11px] text-[#9aa0a6] tabular-nums">
                    ({formatOvers(inn2.legalBalls)})
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#9aa0a6]">Yet to bat</div>
              )}
            </div>
            <div
              className={`text-center min-w-[76px] ${!isSpectatorMode ? 'cursor-pointer hover:opacity-80' : ''}`}
              onClick={() => !isSpectatorMode && onRenameTarget?.('team2', team2)}
            >
              <TeamCrest name={inn2.teamName} />
              <div className="text-xs text-[#e8eaed] mt-1.5 font-medium truncate max-w-[96px]">
                {inn2.teamName}
              </div>
            </div>
          </div>
        </div>

        {/* Centered Result / Status & Match Format */}
        <div className="text-center space-y-1">
          <div className="text-[13px] font-medium text-[#e8eaed]">{statusLine}</div>
          <div className="text-[11px] text-[#9aa0a6]">
            {isSuperOver ? `Super Over #${superOverNumber}` : `${currentInnings === 1 ? '1st' : '2nd'} Innings`} · {isSuperOver ? 1 : maxOvers} Overs
            {currentInnings === 2 && target ? ` · Target ${target} · RRR ${rrr}` : ''}
          </div>
        </div>
      </div>

      {/* Host Scorer Controls (Only visible to match creator when not in Preview) */}
      {!isSpectatorMode && scorerControlsNode && (
        <div className="px-4 py-3 bg-[#17181b] border-t border-b border-[#3c4043]">
          {scorerControlsNode}
        </div>
      )}

      {/* Primary 3-Tab Bar: SUMMARY | SCORECARD | COMMENTARY */}
      <div className="grid grid-cols-3 bg-[#202124] border-t border-b border-[#3c4043]">
        {[
          { id: 'SUMMARY', label: 'SUMMARY' },
          { id: 'SCORECARD', label: 'SCORECARD' },
          { id: 'COMMENTARY', label: 'COMMENTARY' }
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 text-[11px] font-medium tracking-wider uppercase transition-colors relative ${
                active
                  ? 'bg-[#303134] text-[#e8eaed]'
                  : 'text-[#9aa0a6] hover:text-[#e8eaed] hover:bg-[#292a2d]'
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#e8eaed]" />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SUMMARY */}
      {activeTab === 'SUMMARY' && (
        <div className="p-4 space-y-5 bg-[#202124]">
          {/* Player of the Match / Top Performer Banner */}
          {topStarBatter && (topStarBatter.runs > 0 || matchResult) && (
            <div
              className="rounded-lg px-4 py-3 flex items-center justify-between gap-3 shadow-md"
              style={{
                background: matchResult
                  ? 'linear-gradient(135deg, #b91c1c, #991b1b)'
                  : 'linear-gradient(135deg, #047857, #065f46)'
              }}
            >
              <div>
                <div className="text-[11px] text-white/80 font-medium flex items-center gap-1">
                  <Award size={12} />
                  <span>{matchResult ? 'Player of the Match' : 'Top Performer'}</span>
                </div>
                <div className="text-sm font-medium text-white mt-0.5">
                  {topStarBatter.name} ({topStarBatter.teamShort}) · {topStarBatter.runs} ({topStarBatter.balls})
                </div>
              </div>
              <PlayerAvatar name={topStarBatter.name} />
            </div>
          )}

          {/* Live Crease Card (when match is live) */}
          {!matchResult && (
            <div className="bg-[#292a2d] rounded-lg p-3 border border-[#3c4043] text-xs space-y-2">
              <div className="flex justify-between items-center text-[11px] text-[#9aa0a6] pb-1.5 border-b border-[#3c4043]">
                <span>Current Partnership & Bowler</span>
                <span className="font-mono text-[#00E599]">
                  Over {Math.floor(legalBalls / 6) + 1} · {currentOverDeliveries.reduce((s, d) => s + (d.runsAdded || 0), 0)} runs
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span
                      onClick={() => !isSpectatorMode && onRenameTarget?.('bat1', bat1.name)}
                      className={`text-[#e8eaed] font-medium flex items-center gap-1.5 ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full bg-[#00E599] ${isBat1Striker ? 'opacity-100 animate-pulse' : 'opacity-0'}`} />
                      {bat1.name}{isBat1Striker ? '*' : ''}
                    </span>
                    <span className="font-mono text-[#e8eaed] tabular-nums">
                      {bat1.runs} <span className="text-[#9aa0a6]">({bat1.balls})</span>
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span
                      onClick={() => !isSpectatorMode && onRenameTarget?.('bat2', bat2.name)}
                      className={`text-[#e8eaed] font-medium flex items-center gap-1.5 ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full bg-[#00E599] ${!isBat1Striker ? 'opacity-100 animate-pulse' : 'opacity-0'}`} />
                      {bat2.name}{!isBat1Striker ? '*' : ''}
                    </span>
                    <span className="font-mono text-[#e8eaed] tabular-nums">
                      {bat2.runs} <span className="text-[#9aa0a6]">({bat2.balls})</span>
                    </span>
                  </div>
                </div>
                <div className="flex flex-col justify-center sm:border-l sm:border-[#3c4043] sm:pl-3">
                  <div className="flex justify-between items-center">
                    <span
                      onClick={() => !isSpectatorMode && onRenameTarget?.('bowler', bowler.name)}
                      className={`text-[#e8eaed] font-medium ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                    >
                      {bowler.name}
                    </span>
                    <span className="font-mono text-[#e8eaed] tabular-nums">
                      {bowler.wickets}/{bowler.runsConceded} <span className="text-[#9aa0a6]">({formatBowlerOvers(bowler.legalBalls)})</span>
                    </span>
                  </div>
                  {currentOverDeliveries.length > 0 && (
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {currentOverDeliveries.map((d, idx) => (
                        <CommentaryBallChip key={idx} label={d.label} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Innings Performer Sections */}
          {[inn1, inn2].filter((inn) => inn.started).map((inn, idx) => {
            const topBats = getTopBatters(inn.battingCard);
            const topBowls = getTopBowlers(inn.bowlingCard);
            return (
              <div key={idx} className="space-y-3">
                {/* Centered section divider header */}
                <div className="flex items-center gap-3">
                  <div className="h-[1px] flex-1 bg-[#3c4043]" />
                  <div className="flex items-center gap-2 text-xs text-[#e8eaed]">
                    <TeamCrest name={inn.teamName} size="sm" />
                    <span className="font-medium">{inn.teamName}</span>
                    <span className="text-[#9aa0a6]">·</span>
                    <span className="tabular-nums">
                      {inn.runs}/{inn.wickets} ({formatOvers(inn.legalBalls)})
                    </span>
                  </div>
                  <div className="h-[1px] flex-1 bg-[#3c4043]" />
                </div>

                {/* 2-Column Batter vs Bowler Split */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Top Batters (Left) */}
                  <div className="space-y-3">
                    {topBats.length === 0 ? (
                      <div className="text-xs text-[#9aa0a6]">No batting data</div>
                    ) : (
                      topBats.map((b, bIdx) => (
                        <div key={bIdx} className="flex items-center gap-2.5">
                          <PlayerAvatar name={b.name} />
                          <div className="min-w-0">
                            <div className="text-xs text-[#e8eaed] font-medium truncate">
                              {b.name}
                            </div>
                            <div className="text-[11px] text-[#9aa0a6] tabular-nums">
                              {b.runs} ({b.balls})
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Top Bowlers (Right) */}
                  <div className="space-y-3">
                    {topBowls.length === 0 ? (
                      <div className="text-xs text-[#9aa0a6] text-right">No bowling data</div>
                    ) : (
                      topBowls.map((bw, bwIdx) => (
                        <div key={bwIdx} className="flex items-center justify-end gap-2.5">
                          <div className="min-w-0 text-right">
                            <div className="text-xs text-[#e8eaed] font-medium truncate">
                              {bw.name}
                            </div>
                            <div className="text-[11px] text-[#9aa0a6] tabular-nums">
                              {bw.wickets}/{bw.runsConceded} ({formatBowlerOvers(bw.legalBalls)})
                            </div>
                          </div>
                          <PlayerAvatar name={bw.name} />
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: SCORECARD */}
      {activeTab === 'SCORECARD' && (
        <div className="bg-[#202124]">
          {/* Secondary Team/Innings Sub-Tab Bar */}
          <div className="grid grid-cols-2 border-b border-[#3c4043]">
            {[
              { id: 1, label: inn1.teamName },
              { id: 2, label: inn2.teamName }
            ].map((sub) => {
              const active = scorecardInnTab === sub.id;
              return (
                <button
                  key={sub.id}
                  onClick={() => setScorecardInnTab(sub.id)}
                  className={`py-3 text-xs font-medium transition-colors relative ${
                    active ? 'text-[#e8eaed]' : 'text-[#9aa0a6] hover:text-[#e8eaed]'
                  }`}
                >
                  {sub.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#e8eaed]" />
                  )}
                </button>
              );
            })}
          </div>

          {!selectedInningsObj.started ? (
            <div className="p-8 text-center text-xs text-[#9aa0a6]">
              {selectedInningsObj.teamName} has not started batting yet.
            </div>
          ) : (
            <div className="p-4 space-y-5">
              {/* Batting Table */}
              <div>
                <div className="grid grid-cols-[1fr_36px_36px_32px_32px_52px] items-center text-[11px] text-[#9aa0a6] pb-2 border-b border-[#3c4043]">
                  <div>Batting</div>
                  <div className="text-right">R</div>
                  <div className="text-right">B</div>
                  <div className="text-right">4s</div>
                  <div className="text-right">6s</div>
                  <div className="text-right">S/R</div>
                </div>

                <div className="divide-y divide-[#3c4043]/70">
                  {selectedInningsObj.battingCard.map((b, idx) => {
                    const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(2) : '0.00';
                    const isOut = b.howOut && b.howOut !== 'not out';
                    const isExpanded = !!expandedDismissals[idx];
                    return (
                      <div key={idx} className="py-2.5">
                        <div className="grid grid-cols-[1fr_36px_36px_32px_32px_52px] items-center text-xs">
                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                            <PlayerAvatar name={b.name} size="sm" />
                            <div className="min-w-0">
                              <div className="text-[#e8eaed] font-medium truncate">
                                {b.name}{b.isStriker ? '*' : ''}
                              </div>
                              {isOut ? (
                                <button
                                  onClick={() => toggleDismissal(idx)}
                                  className="text-[11px] text-[#9aa0a6] hover:text-[#e8eaed] flex items-center gap-1 mt-0.5"
                                >
                                  {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                  <span>{b.howOut}</span>
                                </button>
                              ) : (
                                <div className="text-[11px] text-[#9aa0a6] mt-0.5">not out</div>
                              )}
                            </div>
                          </div>
                          <div className="text-right font-medium text-[#e8eaed] tabular-nums">{b.runs}</div>
                          <div className="text-right text-[#9aa0a6] tabular-nums">{b.balls}</div>
                          <div className="text-right text-[#9aa0a6] tabular-nums">{b.fours || 0}</div>
                          <div className="text-right text-[#9aa0a6] tabular-nums">{b.sixes || 0}</div>
                          <div className="text-right text-[#9aa0a6] tabular-nums">{sr}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Extras & Total Runs Footer */}
                <div className="divide-y divide-[#3c4043]/70 border-t border-[#3c4043]">
                  <div className="py-2.5 flex items-center justify-between text-xs">
                    <span className="text-[#e8eaed]">Extras</span>
                    <span className="text-[#e8eaed] font-medium tabular-nums">
                      {selectedInningsObj.extrasTotal}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between text-xs">
                    <span className="text-[#e8eaed] font-medium">Total runs</span>
                    <span className="text-[#e8eaed] font-semibold tabular-nums">
                      {selectedInningsObj.runs}{' '}
                      <span className="font-normal text-[#9aa0a6]">
                        ({selectedInningsObj.wickets} wkts, {formatOvers(selectedInningsObj.legalBalls)} ov)
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Bowling Table */}
              <div>
                <div className="grid grid-cols-[1fr_42px_32px_36px_32px_52px] items-center text-[11px] text-[#9aa0a6] pb-2 border-b border-[#3c4043]">
                  <div>Bowling</div>
                  <div className="text-right">O</div>
                  <div className="text-right">M</div>
                  <div className="text-right">R</div>
                  <div className="text-right">W</div>
                  <div className="text-right">Econ</div>
                </div>

                <div className="divide-y divide-[#3c4043]/70">
                  {selectedInningsObj.bowlingCard.map((bw, idx) => {
                    const econ =
                      bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00';
                    return (
                      <div
                        key={idx}
                        className="py-2.5 grid grid-cols-[1fr_42px_32px_36px_32px_52px] items-center text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <PlayerAvatar name={bw.name} size="sm" />
                          <span className="text-[#e8eaed] font-medium truncate">{bw.name}</span>
                        </div>
                        <div className="text-right text-[#e8eaed] tabular-nums">
                          {formatBowlerOvers(bw.legalBalls)}
                        </div>
                        <div className="text-right text-[#9aa0a6] tabular-nums">{bw.maidens || 0}</div>
                        <div className="text-right text-[#e8eaed] tabular-nums">{bw.runsConceded}</div>
                        <div className="text-right text-[#e8eaed] font-medium tabular-nums">{bw.wickets}</div>
                        <div className="text-right text-[#9aa0a6] tabular-nums">{econ}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Key Box */}
              <div className="rounded-lg border border-white/[0.08] bg-[#181d29]/60 p-3 text-xs space-y-1.5">
                <div className="text-[#e8eaed] font-medium">Key</div>
                <div className="flex items-center gap-4 text-[11px] text-[#9aa0a6]">
                  <span className="font-mono text-[#e8eaed]">*</span>
                  <span>Striker / Not out</span>
                </div>
              </div>

              {/* Each & Every Ball Breakdown inside Scorecard */}
              <div className="rounded-xl border border-white/[0.08] bg-[#181d29]/60 p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                  <span className="text-xs font-semibold text-[#e8eaed]">
                    Ball-by-Ball Over Log ({selectedInningsObj.teamName})
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">
                    {selectedInningsObj.oversLog?.reduce((acc, o) => acc + (o.deliveries?.length || 0), 0) || 0} balls recorded
                  </span>
                </div>

                {!selectedInningsObj.oversLog || selectedInningsObj.oversLog.length === 0 ? (
                  <div className="text-xs text-[#9aa0a6] py-3 text-center">
                    Every ball bowled in this innings will appear here.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedInningsObj.oversLog.map((ov, ovIdx) => (
                      <div
                        key={ovIdx}
                        className="bg-[#111520] border border-white/[0.06] rounded-lg p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#e8eaed]">
                            Over {ov.overNum}{' '}
                            <span className="font-normal text-[#9aa0a6]">({ov.bowlerName})</span>
                          </span>
                          <span className="font-mono text-cyan-300">
                            {ov.overSum} runs · Score {ov.teamScoreAtEnd}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {ov.deliveries?.map((del, bIdx) => (
                            <div key={bIdx} className="flex flex-col items-center gap-0.5">
                              <CommentaryBallChip label={del.label} />
                              <span className="text-[9px] font-mono text-[#9aa0a6]">
                                {ov.overNum - 1}.{bIdx + 1}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMMENTARY */}
      {activeTab === 'COMMENTARY' && (
        <div className="bg-[#202124]">
          {commentaryOvers.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#9aa0a6]">
              Ball-by-ball commentary will appear here as deliveries are bowled.
            </div>
          ) : (
            <div className="divide-y divide-[#3c4043]">
              {commentaryOvers.map((ov, idx) => (
                <div key={idx}>
                  {/* Elevated Over Summary Header Card */}
                  <div className="bg-[#292a2d] px-4 py-3 border-b border-[#3c4043] space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#e8eaed]">
                      <span>{ov.isLiveOver ? `Over ${ov.overNum} (In Progress)` : `End of over ${ov.overNum}`}</span>
                      <span className="tabular-nums">
                        {getTeamMeta(currentBattingTeam).short} {ov.teamScoreAtEnd}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#9aa0a6] flex-wrap gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{ov.overSum} Runs ·</span>
                        <span className="text-[#e8eaed] font-semibold tracking-wide">
                          {ov.deliveries?.map((d) => d.label).join(' ')}
                        </span>
                      </div>
                      <div className="tabular-nums">
                        RR: {crr} · RRR: {currentInnings === 2 && target ? rrr : '-'}
                      </div>
                    </div>

                    {idx === 0 && (
                      <div className="pt-2 border-t border-[#3c4043] grid grid-cols-2 gap-3 text-[11px]">
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[#e8eaed]">
                            <span className="truncate">{bat1.name}</span>
                            <span className="tabular-nums text-[#9aa0a6]">
                              {bat1.runs}{isBat1Striker ? '*' : ''} ({bat1.balls})
                            </span>
                          </div>
                          <div className="flex justify-between text-[#e8eaed]">
                            <span className="truncate">{bat2.name}</span>
                            <span className="tabular-nums text-[#9aa0a6]">
                              {bat2.runs}{!isBat1Striker ? '*' : ''} ({bat2.balls})
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[#e8eaed] border-l border-[#3c4043] pl-3">
                          <span className="truncate">{ov.bowlerName}</span>
                          <span className="tabular-nums text-[#9aa0a6]">
                            {bowler.wickets}/{bowler.runsConceded} ({formatBowlerOvers(bowler.legalBalls)})
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Ball-by-Ball Rows (Reverse chronological inside over) */}
                  <div className="divide-y divide-[#3c4043]/60 px-4">
                    {[...(ov.deliveries || [])].reverse().map((del, dIdx) => {
                      const ballNum = (ov.deliveries?.length || 1) - dIdx;
                      const labelStr = String(del.label);
                      const isFour = labelStr === '4';
                      const isSix = labelStr === '6';
                      const isWicket = labelStr === 'W' || labelStr.includes('W');
                      let desc = `${labelStr} run${del.runsAdded === 1 ? '' : 's'}.`;
                      if (labelStr === '0') desc = 'No run.';
                      else if (isFour) desc = 'Four! Cracking boundary.';
                      else if (isSix) desc = 'Six! Clean strike over the ropes.';
                      else if (isWicket) desc = 'WICKET! Crucial breakthrough.';
                      else if (labelStr.startsWith('WD')) desc = 'Wide ball.';
                      else if (labelStr.startsWith('NB')) desc = 'No ball! Free hit coming up.';

                      return (
                        <div key={dIdx} className="py-3 flex items-start gap-3">
                          <CommentaryBallChip label={del.label} />
                          <div className="text-xs text-[#e8eaed] leading-relaxed">
                            <span className="text-[#9aa0a6] font-mono mr-1.5">
                              {ov.overNum - 1}.{ballNum}:
                            </span>
                            <span>
                              {ov.bowlerName} to batter, {desc}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Match Metadata Footer (Consistent across tabs, Google Sports style) */}
      <div className="bg-[#292a2d] px-4 py-3 border-t border-[#3c4043] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <div>
            <span className="text-[#34a853] font-medium mr-1.5">Match ID:</span>
            <span className="text-[#e8eaed] font-mono">{matchCode}</span>
            <span className="text-[#9aa0a6] mx-2">·</span>
            <span className="text-[#34a853] font-medium mr-1.5">Format:</span>
            <span className="text-[#e8eaed]">{isSuperOver ? 'Super Over' : `${maxOvers} Overs`}</span>
          </div>
          <div className="text-[11px] text-[#9aa0a6]">
            Live cloud synced via SCOREIIFY · {team1Meta.short} vs {team2Meta.short}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onShare}
            className="px-3 py-1.5 rounded-full bg-[#303134] hover:bg-[#3c4043] text-[#e8eaed] border border-[#5f6368]/40 text-[11px] font-medium flex items-center gap-1.5 active:scale-95 transition-all"
          >
            <Share2 size={12} />
            <span>Share</span>
          </button>
          <button
            onClick={onRefresh}
            className="px-3 py-1.5 rounded-full bg-[#303134] hover:bg-[#3c4043] text-[#8ab4f8] border border-[#5f6368]/40 text-[11px] font-medium flex items-center gap-1.5 active:scale-95 transition-all"
          >
            <RefreshCw size={12} />
            <span>Refresh</span>
          </button>
        </div>
      </div>
    </div>
  );
}

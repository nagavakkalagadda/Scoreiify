import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { fetchMatchByCode } from '../services/neonDb';
import { socket, joinMatchRoom, leaveMatchRoom } from '../services/socket';
import GoogleMatchView from '../components/GoogleMatchView';
import QRCodeModal from '../components/QRCodeModal';
import { ArrowLeft, AlertCircle } from 'lucide-react';

export default function LiveScoreboardPage() {
  const { matchCode } = useParams();
  const navigate = useNavigate();
  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const fetchMatch = async () => {
    try {
      // Try Neon DB / local record first for instant serverless availability
      const dbMatch = await fetchMatchByCode(matchCode.toUpperCase());
      if (dbMatch) {
        setMatchData(dbMatch);
        setError('');
        setLoading(false);
        return;
      }
      const res = await api.get(`/matches/${matchCode.toUpperCase()}`);
      setMatchData(res.data.match);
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

    const handleScoreUpdate = (data) => {
      if (data.matchCode === matchCode.toUpperCase()) fetchMatch();
    };
    const handleScoreUndo = (data) => {
      if (data.matchCode === matchCode.toUpperCase()) fetchMatch();
    };

    socket.on('scoreUpdate', handleScoreUpdate);
    socket.on('scoreUndo', handleScoreUndo);

    // Poll every 1s as fast fallback for serverless deployments + BroadcastChannel
    let bc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('SCOREIIFY_LIVE_SYNC');
        bc.onmessage = (ev) => {
          if (ev?.data?.matchCode === matchCode.toUpperCase() && ev.data.payload) {
            setMatchData(ev.data.payload);
          }
        };
      }
    } catch (e) {}

    const interval = setInterval(fetchMatch, 1000);

    return () => {
      clearInterval(interval);
      if (bc) bc.close();
      leaveMatchRoom(matchCode);
      socket.off('scoreUpdate', handleScoreUpdate);
      socket.off('scoreUndo', handleScoreUndo);
    };
  }, [matchCode]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0d14] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 border-4 border-[#00E599] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-medium text-[#9aa0a6]">Loading match {matchCode}...</p>
      </div>
    );
  }

  if (error || !matchData) {
    return (
      <div className="min-h-screen bg-[#0b0d14] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#202124] rounded-xl p-8 text-center border border-[#3c4043]">
          <AlertCircle size={40} className="mx-auto text-rose-500 mb-3" />
          <h2 className="text-lg font-medium text-[#e8eaed] mb-2">Match Not Found</h2>
          <p className="text-xs text-[#9aa0a6] mb-6">{error || 'Invalid 6-character Match ID.'}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00E599] text-black font-semibold text-xs"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const stateJson = matchData.stateJson || {};
  const team1 = stateJson.team1 || matchData.teamAName || 'Team 1';
  const team2 = stateJson.team2 || matchData.teamBName || 'Team 2';
  const maxOvers = stateJson.maxOvers || matchData.totalOvers || 20;
  const currentInnings = stateJson.currentInnings || matchData.currentInnings || 1;
  const runs = stateJson.runs ?? matchData.currentRuns ?? 0;
  const wickets = stateJson.wickets ?? matchData.currentWickets ?? 0;
  const legalBalls = stateJson.legalBalls ?? matchData.currentLegalBalls ?? 0;
  const extrasTotal = stateJson.extrasTotal ?? matchData.currentExtras ?? 0;
  const target = stateJson.target ?? matchData.target ?? null;
  const isSuperOver = !!stateJson.isSuperOver;
  const superOverNumber = stateJson.superOverNumber || 0;
  const matchResult = stateJson.matchResult || matchData.resultSummary || '';
  const totalBallsInMatch = (isSuperOver ? 1 : maxOvers) * 6;
  const crr = legalBalls > 0 ? ((runs / legalBalls) * 6).toFixed(2) : '0.00';
  const ballsRemaining = Math.max(0, totalBallsInMatch - legalBalls);
  const runsNeeded = target ? Math.max(0, target - runs) : 0;
  const rrr = target && ballsRemaining > 0 ? ((runsNeeded / ballsRemaining) * 6).toFixed(2) : '0.00';

  const bat1 = stateJson.bat1 || { name: 'Striker', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' };
  const bat2 = stateJson.bat2 || { name: 'Non-Striker', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' };
  const isBat1Striker = stateJson.isBat1Striker !== undefined ? stateJson.isBat1Striker : true;
  const bowler = stateJson.bowler || { name: 'Bowler', legalBalls: 0, runsConceded: 0, wickets: 0 };
  const dismissedBatsmen = stateJson.dismissedBatsmen || [];
  const bowlersMap = stateJson.bowlersMap || {};
  const currentInningsBowlers = Object.values({ ...bowlersMap, [bowler.name]: bowler });
  const currentOverDeliveries = stateJson.currentOverDeliveries || [];
  const completedOvers = stateJson.completedOvers || [];
  const innings1Data = stateJson.innings1Data || null;
  const innings2Data = stateJson.innings2Data || null;

  const handleShare = () => {
    const text = `🏏 *SCOREIIFY LIVE*\n*${team1} vs ${team2}* (${matchData.matchCode})\nScore: ${runs}/${wickets} (${Math.floor(legalBalls / 6)}.${legalBalls % 6} ov)\nWatch live: ${window.location.href}`;
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen bg-[#0b0d14] py-6 px-3 sm:px-4">
      <GoogleMatchView
        matchCode={matchData.matchCode}
        team1={team1}
        team2={team2}
        maxOvers={maxOvers}
        isSuperOver={isSuperOver}
        superOverNumber={superOverNumber}
        matchResult={matchResult}
        currentInnings={currentInnings}
        target={target}
        runs={runs}
        wickets={wickets}
        legalBalls={legalBalls}
        extrasTotal={extrasTotal}
        crr={crr}
        rrr={rrr}
        totalBallsInMatch={totalBallsInMatch}
        maxWicketsAllowed={isSuperOver ? 2 : 10}
        isFreeHit={!!stateJson.isFreeHit}
        bat1={bat1}
        bat2={bat2}
        isBat1Striker={isBat1Striker}
        bowler={bowler}
        dismissedBatsmen={dismissedBatsmen}
        currentInningsBowlers={currentInningsBowlers}
        currentOverDeliveries={currentOverDeliveries}
        completedOvers={completedOvers}
        innings1Data={innings1Data}
        innings2Data={innings2Data}
        isAuthorizedCreator={false}
        isSpectatorMode={true}
        onExit={() => navigate('/')}
        onOpenQR={() => setIsQRModalOpen(true)}
        onShare={handleShare}
        onRefresh={fetchMatch}
      />

      <QRCodeModal
        isOpen={isQRModalOpen}
        matchCode={matchData.matchCode}
        title={`${team1} vs ${team2}`}
        onClose={() => setIsQRModalOpen(false)}
      />
    </div>
  );
}

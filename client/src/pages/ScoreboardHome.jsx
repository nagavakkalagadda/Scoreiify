import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { socket, joinMatchRoom, leaveMatchRoom } from '../services/socket';
import {
  createAndSaveMatch,
  updateMatchScore,
  fetchMatchByCode,
  fetchAllMatches,
  generateUniqueMatchCode,
  isMatchCreator,
  purgeLocalDemoData
} from '../services/neonDb';
import BallBadge from '../components/BallBadge';
import QRCodeModal from '../components/QRCodeModal';
import {
  RotateCcw,
  Share2,
  Settings,
  Flame,
  Zap,
  Award,
  QrCode,
  FileDown,
  RefreshCw,
  Eye,
  Check,
  Radio,
  Plus,
  History,
  X,
  ArrowLeft,
  Play,
  Database,
  Trophy,
  Calendar,
  Lock,
  ShieldCheck
} from 'lucide-react';

export default function ScoreboardHome() {
  const [searchParams, setSearchParams] = useSearchParams();
  const codeParam = searchParams.get('m');

  // Gateway vs Scoreboard View Mode
  const [isGatewayView, setIsGatewayView] = useState(!codeParam);
  const [gatewayTab, setGatewayTab] = useState('WATCH'); // 'WATCH' or 'NEW'
  const [gatewayWatchCode, setGatewayWatchCode] = useState('');
  const [gatewayTeam1, setGatewayTeam1] = useState('');
  const [gatewayTeam2, setGatewayTeam2] = useState('');
  const [gatewayOvers, setGatewayOvers] = useState(20);
  const [gatewayCustomOvers, setGatewayCustomOvers] = useState('');
  const [savedDbMatches, setSavedDbMatches] = useState([]);
  const [isCreatingMatch, setIsCreatingMatch] = useState(false);
  const [watchCodeError, setWatchCodeError] = useState('');

  // Match State with immediate 6-character unique ID & Creator Authorization
  const [isAuthorizedCreator, setIsAuthorizedCreator] = useState(false);
  const [isSpectatorMode, setIsSpectatorMode] = useState(true);
  const [matchResult, setMatchResult] = useState('');
  const [matchCode, setMatchCode] = useState(() => {
    if (codeParam && codeParam.trim().length === 6) return codeParam.trim().toUpperCase();
    const saved = localStorage.getItem('SCOREIFY_2_ACTIVE_MATCH');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.matchCode && parsed.matchCode.length === 6 && parsed.matchCode !== 'MATCH') {
          return parsed.matchCode;
        }
      } catch (e) {}
    }
    return generateUniqueMatchCode();
  });
  const [matchId, setMatchId] = useState(null);
  const [team1, setTeam1] = useState('Team 1');
  const [team2, setTeam2] = useState('Team 2');
  const [maxOvers, setMaxOvers] = useState(20);
  const [currentInnings, setCurrentInnings] = useState(1);
  const [target, setTarget] = useState(null);
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [legalBalls, setLegalBalls] = useState(0);
  const [extrasTotal, setExtrasTotal] = useState(0);
  const [isFreeHit, setIsFreeHit] = useState(false);
  const [isSuperOver, setIsSuperOver] = useState(false);
  const [superOverNumber, setSuperOverNumber] = useState(0);

  // Active Players (Current Innings)
  const [bat1, setBat1] = useState({ name: 'Striker', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
  const [bat2, setBat2] = useState({ name: 'Non-Striker', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
  const [isBat1Striker, setIsBat1Striker] = useState(true);
  const [bowler, setBowler] = useState({ name: 'Bowler', legalBalls: 0, runsConceded: 0, wickets: 0 });

  // Over Deliveries and Completed Overs
  const [currentOverDeliveries, setCurrentOverDeliveries] = useState([]);
  const [completedOvers, setCompletedOvers] = useState([]);
  const [dismissedBatsmen, setDismissedBatsmen] = useState([]);
  const [bowlersMap, setBowlersMap] = useState({});

  // Innings 1 Archived Full Scorecard
  const [innings1Data, setInnings1Data] = useState(null);
  // Innings 2 Archived Full Scorecard (when completed)
  const [innings2Data, setInnings2Data] = useState(null);

  // Scorecard View Selection: 'CURRENT', 'INN1', 'INN2', 'BOTH'
  const [scorecardView, setScorecardView] = useState('CURRENT');

  // UI Drawers & Modals
  const [activeDrawer, setActiveDrawer] = useState(null); // 'SETTINGS', 'NO_BALL', 'WIDE', 'BYES', 'WICKET', 'SUPER_OVER', 'RENAME', 'PAST_MATCHES'
  const [renameTarget, setRenameTarget] = useState('');
  const [renameValue, setRenameValue] = useState('');
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [pastMatchesList, setPastMatchesList] = useState([]);
  const [searchCodeInput, setSearchCodeInput] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  };

  // Sync active bowler to bowlersMap
  const syncBowlerToMap = (b = bowler) => {
    setBowlersMap(prev => ({
      ...prev,
      [b.name]: { ...b }
    }));
  };

  // Switch bowler
  const switchBowler = (newName) => {
    if (!newName || !newName.trim()) return;
    const name = newName.trim();
    syncBowlerToMap();
    if (bowlersMap[name]) {
      setBowler({ ...bowlersMap[name] });
    } else {
      const newB = { name, legalBalls: 0, runsConceded: 0, wickets: 0 };
      setBowler(newB);
      setBowlersMap(prev => ({ ...prev, [name]: newB }));
    }
  };

  // Refresh saved matches from Neon DB + Local Storage (Purging demo data)
  const refreshSavedMatches = async () => {
    try {
      purgeLocalDemoData();
      const list = await fetchAllMatches();
      setSavedDbMatches(list);
    } catch (e) {
      console.warn('Error fetching DB matches:', e);
    }
  };

  // Load match from database or localStorage with Creator Verification
  useEffect(() => {
    async function initMatch() {
      if (codeParam && codeParam.trim().length === 6) {
        const code = codeParam.trim().toUpperCase();
        setIsGatewayView(false);
        try {
          // 1. Try Neon DB / Local DB
          const record = await fetchMatchByCode(code);
          if (record) {
            const keyParam = searchParams.get('key');
            const userIsCreator = isMatchCreator(code, record.creatorToken) || (record.creatorToken && keyParam === record.creatorToken);
            setIsAuthorizedCreator(userIsCreator);
            const requestedSpectator = searchParams.get('role') === 'spectator';
            // ONLY the user who created or started the match can score!
            // Non-creators are strictly locked to spectator mode
            setIsSpectatorMode(!userIsCreator || requestedSpectator);

            loadMatchIntoState(record);
            joinMatchRoom(code);
            return;
          }
          // 2. Try REST API
          const res = await api.get(`/matches/${code}`);
          if (res.data?.match) {
            const userIsCreator = isMatchCreator(code);
            setIsAuthorizedCreator(userIsCreator);
            setIsSpectatorMode(!userIsCreator || searchParams.get('role') === 'spectator');
            loadMatchIntoState(res.data.match, res.data.stats);
            joinMatchRoom(code);
            return;
          }
        } catch (e) {
          console.warn('Could not load param match:', e);
        }
      }

      // No match in URL: show the Gateway!
      setIsGatewayView(true);
      refreshSavedMatches();
    }

    initMatch();

    return () => {
      if (matchCode) leaveMatchRoom(matchCode);
    };
  }, [codeParam, searchParams]);

  // Real-time synchronization for Spectator Mode (polling database updates)
  useEffect(() => {
    if (!isSpectatorMode || !matchCode || isGatewayView) return;
    const interval = setInterval(async () => {
      try {
        const m = await fetchMatchByCode(matchCode);
        if (m) {
          loadMatchIntoState(m);
        }
      } catch (e) {}
    }, 3000);
    return () => clearInterval(interval);
  }, [isSpectatorMode, matchCode, isGatewayView]);

  // Handler: Start a New Match from Gateway
  const handleGatewayStartMatch = async (e) => {
    e?.preventDefault();
    const t1 = gatewayTeam1.trim();
    const t2 = gatewayTeam2.trim();

    if (!t1 || !t2) {
      setWatchCodeError('Please enter team names for both Team 1 and Team 2.');
      return;
    }

    setIsCreatingMatch(true);
    setWatchCodeError('');
    const overs = Number(gatewayCustomOvers) > 0 ? Number(gatewayCustomOvers) : Number(gatewayOvers);

    try {
      const newMatch = await createAndSaveMatch({
        teamAName: t1,
        teamBName: t2,
        totalOvers: overs
      });

      setMatchCode(newMatch.matchCode);
      setMatchId(newMatch.id);
      setTeam1(t1);
      setTeam2(t2);
      setMaxOvers(overs);
      setRuns(0);
      setWickets(0);
      setLegalBalls(0);
      setExtrasTotal(0);
      setCurrentInnings(1);
      setTarget(null);
      setMatchResult('');
      setIsFreeHit(false);
      setIsSuperOver(false);
      setSuperOverNumber(0);
      setBat1({ name: `${t1} Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
      setBat2({ name: `${t1} Non-Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
      setIsBat1Striker(true);
      const initBowler = { name: `${t2} Bowler`, legalBalls: 0, runsConceded: 0, wickets: 0 };
      setBowler(initBowler);
      setBowlersMap({ Bowler: initBowler });
      setCurrentOverDeliveries([]);
      setCompletedOvers([]);
      setDismissedBatsmen([]);
      setInnings1Data(null);
      setInnings2Data(null);
      setScorecardView('BOTH');

      // The creator has exclusive scorer authorization
      setIsAuthorizedCreator(true);
      setIsSpectatorMode(false);
      setSearchParams({ m: newMatch.matchCode });
      setIsGatewayView(false);
      joinMatchRoom(newMatch.matchCode);
      showToast(`Match Created: ${newMatch.matchCode} (Authorized Scorer: You)`);
    } catch (err) {
      console.error('Match creation error:', err);
      showToast('Error creating match. Please retry.');
    } finally {
      setIsCreatingMatch(false);
    }
  };

  // Handler: Watch Live Match from Gateway by 6-char Code
  const handleGatewayWatchMatch = async (e) => {
    e?.preventDefault();
    const clean = gatewayWatchCode.trim().toUpperCase();
    if (clean.length !== 6) {
      setWatchCodeError('Please enter a valid 6-character Match ID.');
      return;
    }
    setWatchCodeError('');
    try {
      const found = await fetchMatchByCode(clean);
      if (found) {
        const userIsCreator = isMatchCreator(clean, found.creatorToken);
        setIsAuthorizedCreator(userIsCreator);
        loadMatchIntoState(found);
        // Watching by code defaults strictly to Spectator Mode
        setIsSpectatorMode(true);
        setSearchParams({ m: clean, role: 'spectator' });
        setIsGatewayView(false);
        joinMatchRoom(clean);
        showToast(`Watching Match: ${clean} (Spectator Mode)`);
      } else {
        // Fallback: check REST API
        try {
          const res = await api.get(`/matches/${clean}`);
          if (res.data?.match) {
            const userIsCreator = isMatchCreator(clean);
            setIsAuthorizedCreator(userIsCreator);
            loadMatchIntoState(res.data.match, res.data.stats);
            setIsSpectatorMode(true);
            setSearchParams({ m: clean, role: 'spectator' });
            setIsGatewayView(false);
            joinMatchRoom(clean);
            showToast(`Watching Match: ${clean} (Spectator Mode)`);
            return;
          }
        } catch (apiErr) {}
        setWatchCodeError(`Match ID "${clean}" not found in database.`);
      }
    } catch (err) {
      setWatchCodeError('Could not verify match code. Please try again.');
    }
  };

  // Handler: Select a match from recent/saved matches list
  const handleSelectSavedMatch = async (code) => {
    if (!code) return;
    try {
      const found = await fetchMatchByCode(code);
      if (found) {
        const userIsCreator = isMatchCreator(code, found.creatorToken);
        setIsAuthorizedCreator(userIsCreator);
        loadMatchIntoState(found);
        setIsSpectatorMode(!userIsCreator);
        if (!userIsCreator) {
          setSearchParams({ m: code, role: 'spectator' });
          showToast(`Watching Match: ${code} (Spectator Mode)`);
        } else {
          setSearchParams({ m: code });
          showToast(`Loaded Match: ${code} (Scorer: Host)`);
        }
        setIsGatewayView(false);
        joinMatchRoom(code);
      }
    } catch (e) {
      showToast('Could not load match');
    }
  };

  const createNewCleanMatch = async () => {
    if (!isAuthorizedCreator) {
      showToast('Unauthorized: Only the match creator can reset the match!');
      return;
    }
    setRuns(0);
    setWickets(0);
    setLegalBalls(0);
    setExtrasTotal(0);
    setCurrentInnings(1);
    setTarget(null);
    setMatchResult('');
    setIsFreeHit(false);
    setIsSuperOver(false);
    setSuperOverNumber(0);
    setBat1({ name: `${team1} Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
    setBat2({ name: `${team1} Non-Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
    setIsBat1Striker(true);
    const initBowler = { name: `${team2} Bowler`, legalBalls: 0, runsConceded: 0, wickets: 0 };
    setBowler(initBowler);
    setBowlersMap({ [initBowler.name]: initBowler });
    setCurrentOverDeliveries([]);
    setCompletedOvers([]);
    setDismissedBatsmen([]);
    setInnings1Data(null);
    setInnings2Data(null);
    setScorecardView('BOTH');
    showToast('Match reset to zero.');
  };

  const loadMatchIntoState = (m, stats) => {
    if (!m) return;
    setMatchCode(m.matchCode);
    setMatchId(m.id);
    setTeam1(m.teamAName || m.team1 || 'Team 1');
    setTeam2(m.teamBName || m.team2 || 'Team 2');
    setMaxOvers(m.totalOvers || m.maxOvers || 20);
    setCurrentInnings(m.currentInnings || 1);
    setTarget(m.target !== undefined ? m.target : null);
    setRuns(m.currentRuns !== undefined ? m.currentRuns : (m.runs || 0));
    setWickets(m.currentWickets !== undefined ? m.currentWickets : (m.wickets || 0));
    setLegalBalls(m.currentLegalBalls !== undefined ? m.currentLegalBalls : (m.legalBalls || 0));
    setExtrasTotal(m.currentExtras !== undefined ? m.currentExtras : (m.extrasTotal || 0));
    setIsFreeHit(!!m.isFreeHit);
    setIsSuperOver(!!m.isSuperOver);
    setSuperOverNumber(m.superOverNumber || 0);
    if (m.matchResult) setMatchResult(m.matchResult);

    if (m.bat1) setBat1(m.bat1);
    else if (m.activeStriker) setBat1(prev => ({ ...prev, name: m.activeStriker }));

    if (m.bat2) setBat2(m.bat2);
    else if (m.activeNonStriker) setBat2(prev => ({ ...prev, name: m.activeNonStriker }));

    if (m.bowler) setBowler(m.bowler);
    else if (m.activeBowler) setBowler(prev => ({ ...prev, name: m.activeBowler }));

    if (m.bowlersMap) setBowlersMap(m.bowlersMap);
    if (m.currentOverDeliveries) setCurrentOverDeliveries(m.currentOverDeliveries);
    if (m.completedOvers) setCompletedOvers(m.completedOvers);
    if (m.dismissedBatsmen) setDismissedBatsmen(m.dismissedBatsmen);
    if (m.innings1Data) setInnings1Data(m.innings1Data);
    if (m.innings2Data) setInnings2Data(m.innings2Data);

    // Reconstruct 1st innings if in 2nd innings and records available
    if ((m.currentInnings === 2 || m.status === 'COMPLETED') && m.inningsRecords?.length > 0) {
      const inn1Record = m.inningsRecords.find(i => i.inningsNumber === 1);
      if (inn1Record && !m.innings1Data) {
        const inn1Batters = m.battingRecords?.filter(b => b.inningsNumber === 1) || [];
        const inn1Bowlers = m.bowlingRecords?.filter(b => b.inningsNumber === 1) || [];
        setInnings1Data({
          teamName: inn1Record.battingTeamName || m.teamAName,
          runs: inn1Record.totalRuns,
          wickets: inn1Record.totalWickets,
          legalBalls: inn1Record.legalBalls,
          extrasTotal: inn1Record.extrasTotal,
          battingCard: inn1Batters,
          bowlingCard: inn1Bowlers
        });
      }
    }

    if (m.status === 'COMPLETED' || m.matchResult) {
      setScorecardView('BOTH');
    }
  };

  const loadLocalState = (s) => {
    setTeam1(s.team1 || 'Team 1');
    setTeam2(s.team2 || 'Team 2');
    setMaxOvers(s.maxOvers || 20);
    setCurrentInnings(s.currentInnings || 1);
    setTarget(s.target || null);
    setRuns(s.runs || 0);
    setWickets(s.wickets || 0);
    setLegalBalls(s.legalBalls || 0);
    setExtrasTotal(s.extrasTotal || 0);
    setIsFreeHit(s.isFreeHit || false);
    setIsSuperOver(s.isSuperOver || false);
    setSuperOverNumber(s.superOverNumber || 0);
    setBat1(s.bat1 || { name: 'Striker', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
    setBat2(s.bat2 || { name: 'Non-Striker', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
    setIsBat1Striker(s.isBat1Striker !== undefined ? s.isBat1Striker : true);
    setBowler(s.bowler || { name: 'Bowler', legalBalls: 0, runsConceded: 0, wickets: 0 });
    setBowlersMap(s.bowlersMap || {});
    setCurrentOverDeliveries(s.currentOverDeliveries || []);
    setCompletedOvers(s.completedOvers || []);
    setDismissedBatsmen(s.dismissedBatsmen || []);
    setInnings1Data(s.innings1Data || null);
    setInnings2Data(s.innings2Data || null);
    if (s.matchResult) setMatchResult(s.matchResult);
  };

  const saveStateLocally = (code = matchCode) => {
    const state = {
      matchCode: code,
      team1, team2, maxOvers, currentInnings, target, runs, wickets, legalBalls, extrasTotal,
      isFreeHit, isSuperOver, superOverNumber, bat1, bat2, isBat1Striker, bowler, bowlersMap,
      currentOverDeliveries, completedOvers, dismissedBatsmen, innings1Data, innings2Data,
      matchResult
    };
    try {
      localStorage.setItem('SCOREIFY_2_ACTIVE_MATCH', JSON.stringify(state));

      // Also persist to all-matches database
      const dbStr = localStorage.getItem('SCOREIFY_MATCHES_DATABASE_V2') || '{}';
      const db = JSON.parse(dbStr);
      db[code] = {
        ...(db[code] || {}),
        ...state,
        title: `${team1} vs ${team2}`,
        teamAName: team1,
        teamBName: team2,
        totalOvers: maxOvers,
        currentRuns: runs,
        currentWickets: wickets,
        currentLegalBalls: legalBalls,
        currentExtras: extrasTotal,
        matchResult,
        status: matchResult || (target !== null && runs >= target) || (currentInnings === 2 && legalBalls >= maxOvers * 6) ? 'COMPLETED' : 'LIVE',
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem('SCOREIFY_MATCHES_DATABASE_V2', JSON.stringify(db));
    } catch (e) {}
  };

  useEffect(() => {
    if (matchCode && !isGatewayView) {
      saveStateLocally();
      updateMatchScore(matchCode, {
        currentRuns: runs,
        currentWickets: wickets,
        currentLegalBalls: legalBalls,
        currentExtras: extrasTotal,
        currentInnings,
        target,
        status: matchResult || (target !== null && runs >= target) || (currentInnings === 2 && legalBalls >= maxOvers * 6) ? 'COMPLETED' : 'LIVE'
      });
    }
  }, [runs, wickets, legalBalls, extrasTotal, isFreeHit, bat1, bat2, bowler, bowlersMap, currentOverDeliveries, completedOvers, innings1Data, innings2Data, matchResult, isGatewayView]);

  // Max wickets
  const maxWicketsAllowed = isSuperOver ? 2 : 10;
  const currentBattingTeam = currentInnings === 1 ? team1 : team2;
  const currentBowlingTeam = currentInnings === 1 ? team2 : team1;

  // Run rates
  const oversBowled = Math.floor(legalBalls / 6) + (legalBalls % 6) / 6;
  const crr = oversBowled > 0 ? (runs / oversBowled).toFixed(2) : '0.00';
  const totalBallsInMatch = (isSuperOver ? 1 : maxOvers) * 6;
  const ballsRemaining = Math.max(0, totalBallsInMatch - legalBalls);
  let rrr = '-';
  if (currentInnings === 2 && target !== null) {
    const needed = Math.max(0, target - runs);
    rrr = ballsRemaining > 0 ? ((needed / ballsRemaining) * 6).toFixed(2) : '0.00';
  }

  // Current Over Sum
  const currentOverSum = currentOverDeliveries.reduce((sum, d) => sum + (d.runsAdded || 0), 0);

  // Record delivery with strict over limit & all-out automatic calculations
  const recordDelivery = async ({
    runsBat = 0,
    extraType = 'NONE',
    runsExtras = 0,
    isWicket = false,
    wicketType = null,
    badgeLabel = null,
    incomingDismissedList = null
  }) => {
    // Only the user who created or started the match can score!
    if (!isAuthorizedCreator) {
      showToast('Unauthorized: Only the match creator can enter deliveries!');
      return;
    }

    if (matchResult && matchResult.trim()) {
      showToast('Match is already completed!');
      return;
    }

    const totalBallsThisInnings = (isSuperOver ? 1 : maxOvers) * 6;
    if (legalBalls >= totalBallsThisInnings && extraType !== 'WIDE' && extraType !== 'NO_BALL') {
      showToast('Over limit reached for this innings!');
      return;
    }

    setActiveDrawer(null);
    const isLegal = extraType !== 'WIDE' && extraType !== 'NO_BALL';
    const totalRunsAdded = runsBat + runsExtras;

    // Free hit
    const hadFreeHit = isFreeHit;
    let nextFreeHit = false;
    if (extraType === 'NO_BALL') {
      nextFreeHit = true;
    } else if (hadFreeHit && !isLegal) {
      nextFreeHit = true;
    }

    // Badge
    let badge = badgeLabel || `${runsBat}`;
    if (isWicket) badge = 'W';
    else if (extraType === 'WIDE') badge = runsExtras > 1 ? `WD+${runsExtras - 1}` : 'WD';
    else if (extraType === 'NO_BALL') badge = runsBat > 0 ? `NB+${runsBat}` : 'NB';
    else if (extraType === 'BYE') badge = `B${runsExtras}`;
    else if (extraType === 'LEG_BYE') badge = `LB${runsExtras}`;
    else if (hadFreeHit) badge = `FH(${runsBat})`;

    const newRuns = runs + totalRunsAdded;
    const newLegalBalls = legalBalls + (isLegal ? 1 : 0);
    const newWickets = wickets + (isWicket ? 1 : 0);
    const newExtras = extrasTotal + runsExtras;

    setRuns(newRuns);
    setWickets(newWickets);
    setLegalBalls(newLegalBalls);
    setExtrasTotal(newExtras);
    setIsFreeHit(nextFreeHit);

    // Striker stats
    let updatedBat1 = { ...bat1 };
    let updatedBat2 = { ...bat2 };
    if (isBat1Striker) {
      updatedBat1 = {
        ...bat1,
        runs: bat1.runs + runsBat,
        balls: bat1.balls + (isLegal ? 1 : 0),
        fours: bat1.fours + (runsBat === 4 ? 1 : 0),
        sixes: bat1.sixes + (runsBat === 6 ? 1 : 0)
      };
      setBat1(updatedBat1);
    } else {
      updatedBat2 = {
        ...bat2,
        runs: bat2.runs + runsBat,
        balls: bat2.balls + (isLegal ? 1 : 0),
        fours: bat2.fours + (runsBat === 4 ? 1 : 0),
        sixes: bat2.sixes + (runsBat === 6 ? 1 : 0)
      };
      setBat2(updatedBat2);
    }

    // Bowler stats
    const bowlerCharged = (extraType === 'BYE' || extraType === 'LEG_BYE') ? runsBat : totalRunsAdded;
    const updatedBowler = {
      ...bowler,
      legalBalls: bowler.legalBalls + (isLegal ? 1 : 0),
      runsConceded: bowler.runsConceded + bowlerCharged,
      wickets: bowler.wickets + (isWicket && wicketType !== 'RUN_OUT' ? 1 : 0)
    };
    setBowler(updatedBowler);
    const updatedBowlersMap = { ...bowlersMap, [bowler.name]: updatedBowler };
    setBowlersMap(updatedBowlersMap);

    // Over deliveries
    const deliveryObj = { label: badge, runsAdded: totalRunsAdded, isFreeHit: hadFreeHit };
    const updatedOver = [...currentOverDeliveries, deliveryObj];

    // Strike rotation
    let rotate = false;
    if (extraType === 'BYE' || extraType === 'LEG_BYE') {
      if (runsExtras % 2 === 1) rotate = !rotate;
    } else {
      if (runsBat % 2 === 1) rotate = !rotate;
    }

    const currentDismissed = incomingDismissedList || dismissedBatsmen;

    // Over completion
    if (isLegal && newLegalBalls % 6 === 0) {
      rotate = !rotate;
      setCompletedOvers(prev => [
        ...prev,
        {
          overNum: Math.floor(newLegalBalls / 6),
          bowlerName: bowler.name,
          deliveries: updatedOver,
          overSum: updatedOver.reduce((s, d) => s + (d.runsAdded || 0), 0),
          teamScoreAtEnd: `${newRuns}/${newWickets}`
        }
      ]);
      setCurrentOverDeliveries([]);
      showToast(`Over ${Math.floor(newLegalBalls / 6)} Completed!`);
    } else {
      setCurrentOverDeliveries(updatedOver);
    }

    if (rotate) setIsBat1Striker(prev => !prev);

    // Save to DB
    if (matchCode) {
      try {
        await api.post(`/matches/${matchCode}/balls`, {
          runsBat,
          extraType,
          runsExtras,
          isWicket,
          wicketType,
          strikerName: isBat1Striker ? bat1.name : bat2.name,
          nonStrikerName: isBat1Striker ? bat2.name : bat1.name,
          bowlerName: bowler.name
        });
      } catch (e) {}
    }

    // CHECK INNINGS & MATCH TERMINATION CONDITIONS
    const isAllOut = newWickets >= maxWicketsAllowed;
    const isOverLimit = newLegalBalls >= totalBallsThisInnings;

    // 1ST INNINGS COMPLETION (Over limit or All Out)
    if (currentInnings === 1 && (isOverLimit || isAllOut)) {
      const calculatedTarget = newRuns + 1;

      // Strict 11-player rule: when 10 wickets fall, only 1 surviving batter is not out
      let finalizedBatting1 = [];
      if (isAllOut) {
        const notOutBatter = isBat1Striker ? updatedBat2 : updatedBat1;
        finalizedBatting1 = [
          ...currentDismissed,
          { ...notOutBatter, howOut: 'not out' }
        ];
      } else {
        finalizedBatting1 = [
          ...currentDismissed,
          { ...updatedBat1, howOut: 'not out' },
          { ...updatedBat2, howOut: 'not out' }
        ];
      }

      const finalizedBowling1 = Object.values(updatedBowlersMap);

      setInnings1Data({
        teamName: team1,
        runs: newRuns,
        wickets: newWickets,
        legalBalls: newLegalBalls,
        extrasTotal: newExtras,
        battingCard: finalizedBatting1,
        bowlingCard: finalizedBowling1
      });

      setTarget(calculatedTarget);
      setCurrentInnings(2);
      setRuns(0);
      setWickets(0);
      setLegalBalls(0);
      setExtrasTotal(0);
      setIsFreeHit(false);
      setCurrentOverDeliveries([]);
      setCompletedOvers([]);
      setDismissedBatsmen([]);
      setBat1({ name: `${team2} Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
      setBat2({ name: `${team2} Non-Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
      setIsBat1Striker(true);
      const newBowlerObj = { name: `${team1} Bowler`, legalBalls: 0, runsConceded: 0, wickets: 0 };
      setBowler(newBowlerObj);
      setBowlersMap({ [newBowlerObj.name]: newBowlerObj });
      setScorecardView('BOTH');

      showToast(`1st Innings Ended (${newRuns}/${newWickets})! Target for ${team2}: ${calculatedTarget}`);
      return;
    }

    // 2ND INNINGS COMPLETION (Target Chased, Over Limit, or All Out)
    if (currentInnings === 2) {
      const targetChased = target !== null && newRuns >= target;
      if (targetChased || isOverLimit || isAllOut) {
        let resultMsg = '';
        if (targetChased) {
          const wRemaining = maxWicketsAllowed - newWickets;
          const bRemaining = Math.max(0, totalBallsThisInnings - newLegalBalls);
          resultMsg = `🏆 ${team2} won by ${wRemaining} wicket${wRemaining === 1 ? '' : 's'} (${bRemaining} balls remaining)!`;
        } else if (target !== null && newRuns === target - 1) {
          resultMsg = `🤝 Match Tied! (${team1} ${innings1Data?.runs || (target - 1)} vs ${team2} ${newRuns}). Super Over required!`;
        } else {
          const runsDiff = (target ? target - 1 : innings1Data?.runs || 0) - newRuns;
          resultMsg = `🏆 ${team1} won by ${runsDiff} run${runsDiff === 1 ? '' : 's'}!`;
        }

        let finalizedBatting2 = [];
        if (isAllOut) {
          const notOutBatter = isBat1Striker ? updatedBat2 : updatedBat1;
          finalizedBatting2 = [
            ...currentDismissed,
            { ...notOutBatter, howOut: 'not out' }
          ];
        } else {
          finalizedBatting2 = [
            ...currentDismissed,
            { ...updatedBat1, howOut: 'not out' },
            { ...updatedBat2, howOut: 'not out' }
          ];
        }

        setInnings2Data({
          teamName: team2,
          runs: newRuns,
          wickets: newWickets,
          legalBalls: newLegalBalls,
          extrasTotal: newExtras,
          battingCard: finalizedBatting2,
          bowlingCard: Object.values(updatedBowlersMap)
        });

        setMatchResult(resultMsg);
        setScorecardView('BOTH');
        showToast(resultMsg);

        updateMatchScore(matchCode, {
          currentRuns: newRuns,
          currentWickets: newWickets,
          currentLegalBalls: newLegalBalls,
          currentExtras: newExtras,
          currentInnings: 2,
          target,
          status: 'COMPLETED'
        });
      }
    }
  };

  // Undo (Restricted to Authorized Creator)
  const handleUndo = async () => {
    if (!isAuthorizedCreator) {
      showToast('Unauthorized: Only the match creator can undo deliveries!');
      return;
    }

    if (currentOverDeliveries.length === 0 && completedOvers.length === 0) {
      showToast('No deliveries to undo');
      return;
    }

    if (currentOverDeliveries.length > 0) {
      const last = currentOverDeliveries[currentOverDeliveries.length - 1];
      setCurrentOverDeliveries(prev => prev.slice(0, -1));
      setRuns(prev => Math.max(0, prev - (last.runsAdded || 0)));
      if (last.label === 'W') setWickets(prev => Math.max(0, prev - 1));
      if (!last.label.startsWith('WD') && !last.label.startsWith('NB')) {
        setLegalBalls(prev => Math.max(0, prev - 1));
      }
      showToast('Last delivery undone');
    }

    if (matchCode) {
      try {
        await api.post(`/matches/${matchCode}/undo`);
      } catch (e) {}
    }
  };

  // Switch Innings: saves full scorecard snapshot with strict 11-player count
  const handleSwitchInnings = () => {
    if (!isAuthorizedCreator) {
      showToast('Unauthorized: Only the match creator can switch innings!');
      return;
    }
    if (currentInnings === 1) {
      const calculatedTarget = runs + 1;
      const isAllOut = wickets >= maxWicketsAllowed;
      
      // Archive complete 1st innings scorecard
      let fullBatting1 = [];
      if (isAllOut) {
        const notOutBatter = isBat1Striker ? bat2 : bat1;
        fullBatting1 = [
          ...dismissedBatsmen,
          { ...notOutBatter, howOut: 'not out' }
        ];
      } else {
        fullBatting1 = [
          ...dismissedBatsmen,
          { ...bat1, howOut: 'not out' },
          { ...bat2, howOut: 'not out' }
        ];
      }
      const fullBowling1 = Object.values({ ...bowlersMap, [bowler.name]: bowler });

      setInnings1Data({
        teamName: team1,
        runs,
        wickets,
        legalBalls,
        extrasTotal,
        battingCard: fullBatting1,
        bowlingCard: fullBowling1
      });

      setTarget(calculatedTarget);
      setCurrentInnings(2);
      setRuns(0);
      setWickets(0);
      setLegalBalls(0);
      setExtrasTotal(0);
      setIsFreeHit(false);
      setCurrentOverDeliveries([]);
      setCompletedOvers([]);
      setDismissedBatsmen([]);
      setBat1({ name: `${team2} Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
      setBat2({ name: `${team2} Non-Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
      setIsBat1Striker(true);
      const newBowler = { name: `${team1} Bowler`, legalBalls: 0, runsConceded: 0, wickets: 0 };
      setBowler(newBowler);
      setBowlersMap({ [newBowler.name]: newBowler });
      setScorecardView('BOTH');

      showToast(`2nd Innings Started! Target: ${calculatedTarget}`);
    } else {
      // Archive complete 2nd innings scorecard & declare match winner
      const targetChased = target !== null && runs >= target;
      const isAllOut = wickets >= maxWicketsAllowed;
      const totalBallsInInnings = (isSuperOver ? 1 : maxOvers) * 6;

      let resultMsg = '';
      if (targetChased) {
        const wRemaining = maxWicketsAllowed - wickets;
        const bRemaining = Math.max(0, totalBallsInInnings - legalBalls);
        resultMsg = `🏆 ${team2} won by ${wRemaining} wicket${wRemaining === 1 ? '' : 's'} (${bRemaining} balls remaining)!`;
      } else if (target !== null && runs === target - 1) {
        resultMsg = `🤝 Match Tied! (${team1} ${innings1Data?.runs || (target - 1)} vs ${team2} ${runs}). Super Over required!`;
      } else {
        const runsDiff = (target ? target - 1 : innings1Data?.runs || 0) - runs;
        resultMsg = `🏆 ${team1} won by ${runsDiff} run${runsDiff === 1 ? '' : 's'}!`;
      }

      let fullBatting2 = [];
      if (isAllOut) {
        const notOutBatter = isBat1Striker ? bat2 : bat1;
        fullBatting2 = [
          ...dismissedBatsmen,
          { ...notOutBatter, howOut: 'not out' }
        ];
      } else {
        fullBatting2 = [
          ...dismissedBatsmen,
          { ...bat1, howOut: 'not out' },
          { ...bat2, howOut: 'not out' }
        ];
      }
      const fullBowling2 = Object.values({ ...bowlersMap, [bowler.name]: bowler });

      setInnings2Data({
        teamName: team2,
        runs,
        wickets,
        legalBalls,
        extrasTotal,
        battingCard: fullBatting2,
        bowlingCard: fullBowling2
      });

      setMatchResult(resultMsg);
      setScorecardView('BOTH');
      showToast(resultMsg);

      updateMatchScore(matchCode, {
        currentRuns: runs,
        currentWickets: wickets,
        currentLegalBalls: legalBalls,
        currentExtras: extrasTotal,
        currentInnings: 2,
        target,
        status: 'COMPLETED'
      });
    }
    setActiveDrawer(null);
  };

  // Start Super Over
  const handleStartSuperOver = () => {
    if (!isAuthorizedCreator) {
      showToast('Unauthorized: Only the match creator can start a super over!');
      return;
    }
    setIsSuperOver(true);
    setSuperOverNumber(prev => prev + 1);
    setCurrentInnings(1);
    setTarget(null);
    setRuns(0);
    setWickets(0);
    setLegalBalls(0);
    setExtrasTotal(0);
    setIsFreeHit(false);
    setCurrentOverDeliveries([]);
    setCompletedOvers([]);
    setDismissedBatsmen([]);
    setBat1({ name: 'SO Batter 1', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
    setBat2({ name: 'SO Batter 2', runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' });
    setActiveDrawer(null);
    showToast('Super Over Mode Activated!');
  };

  // Load Past Matches list
  const handleOpenPastMatches = async () => {
    setActiveDrawer('PAST_MATCHES');
    try {
      const res = await api.get('/matches');
      setPastMatchesList(res.data.matches || []);
    } catch (e) {}
  };

  // Load specific match
  const handleLoadSelectedMatch = async (code) => {
    try {
      const res = await api.get(`/matches/${code.toUpperCase()}`);
      if (res.data?.match) {
        loadMatchIntoState(res.data.match, res.data.stats);
        setSearchParams({ m: code.toUpperCase() });
        setActiveDrawer(null);
        setScorecardView('BOTH');
        showToast(`Loaded Match: ${code.toUpperCase()}`);
      }
    } catch (err) {
      showToast('Could not load match code');
    }
  };

  // WhatsApp Share
  const handleWhatsAppShare = () => {
    let text = `🏏 *SCOREIIFY OFFICIAL MATCH SCORECARD*\n` +
      `*Match ID:* ${matchCode}\n` +
      `*${team1} vs ${team2}* (${maxOvers} Overs)\n\n`;

    if (innings1Data) {
      text += `🔹 *1st Innings (${innings1Data.teamName})*: ${innings1Data.runs}/${innings1Data.wickets} (${Math.floor(innings1Data.legalBalls / 6)}.${innings1Data.legalBalls % 6} ov)\n`;
    }

    text += `🔹 *${currentInnings === 2 ? '2nd Innings' : 'Current Score'} (${currentBattingTeam})*: ${runs}/${wickets} (${Math.floor(legalBalls / 6)}.${legalBalls % 6} ov)\n` +
      `*CRR:* ${crr} ${target ? `| *Target:* ${target} | *RRR:* ${rrr}` : ''}\n\n` +
      `*Live Match Link:* ${window.location.origin}/live/${matchCode}\n` +
      `_Powered by SCOREIIFY_`;

    navigator.clipboard.writeText(text);
    showToast('Full Match Scorecard copied to clipboard!');
  };

  // Current active innings batting list
  const currentInningsBatters = [
    { ...bat1, isStriker: isBat1Striker, isLive: true },
    { ...bat2, isStriker: !isBat1Striker, isLive: true },
    ...dismissedBatsmen
  ];

  // Current active innings bowlers list
  const currentInningsBowlers = Object.values({ ...bowlersMap, [bowler.name]: bowler });

  return (
    <div className="min-h-screen py-6 px-4 flex justify-center items-start bg-[#0b0d14] text-[#eef0f5]">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#1a1e28] text-white font-medium text-xs py-2 px-4 rounded-full border border-white/[0.12] shadow-lg transition-all">
          {toastMessage}
        </div>
      )}

      {/* View Switch: Welcome Gateway vs Stadium Scoreboard */}
      {isGatewayView ? (
        <div className="w-full max-w-[560px] bg-[#11141c] border border-white/[0.08] rounded-2xl p-6 sm:p-8 text-left relative">
          {/* Brand Header */}
          <div className="flex items-center justify-between pb-6 mb-6 border-b border-white/[0.08]">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-lg text-white tracking-tight">SCOREIIFY</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Live
                </span>
              </div>
              <p className="text-xs text-[#a3a9b8] mt-1">
                Real-time cricket scoring and live match platform
              </p>
            </div>
          </div>

          {/* Action Tabs: Watch Live vs Start Match */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0b0d14] rounded-xl border border-white/[0.08] mb-6">
            <button
              type="button"
              onClick={() => { setGatewayTab('WATCH'); setWatchCodeError(''); }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-95 ${
                gatewayTab === 'WATCH'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md shadow-emerald-500/20'
                  : 'text-[#7a8296] hover:text-[#eef0f5] hover:bg-[#1a1e28]'
              }`}
            >
              <Eye size={14} />
              <span>Watch match</span>
            </button>
            <button
              type="button"
              onClick={() => { setGatewayTab('NEW'); setWatchCodeError(''); }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-95 ${
                gatewayTab === 'NEW'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-[#7a8296] hover:text-[#eef0f5] hover:bg-[#1a1e28]'
              }`}
            >
              <Plus size={14} />
              <span>Start match</span>
            </button>
          </div>

          {/* Tab 1: WATCH LIVE MATCH (Enter 6-char Code) */}
          {gatewayTab === 'WATCH' && (
            <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-5 mb-6">
              <div className="mb-3">
                <label className="text-xs font-medium text-white block">Match ID</label>
                <p className="text-[11px] text-[#7a8296] mt-0.5">
                  Enter any 6-character match ID to watch real-time scores and scorecards
                </p>
              </div>
              <form onSubmit={handleGatewayWatchMatch} className="space-y-3">
                <div>
                  <input
                    type="text"
                    value={gatewayWatchCode}
                    onChange={(e) => {
                      setWatchCodeError('');
                      setGatewayWatchCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    }}
                    placeholder="e.g. X2UZ3X"
                    maxLength={6}
                    className="w-full bg-[#11141c] border border-white/[0.12] focus:border-emerald-500 rounded-lg py-2.5 px-3 text-center font-mono text-xl tracking-widest text-emerald-400 placeholder:text-[#7a8296]/50 focus:outline-none transition-colors duration-150"
                  />
                  <div className="text-[11px] text-[#7a8296] text-right mt-1 font-mono">
                    {gatewayWatchCode.length} / 6
                  </div>
                </div>

                {watchCodeError && (
                  <p className="text-xs text-red-400 bg-red-950/30 p-2 rounded-lg border border-red-800/40 text-center">
                    {watchCodeError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={gatewayWatchCode.trim().length !== 6}
                  className={`w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 ${
                    gatewayWatchCode.trim().length === 6
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-lg shadow-emerald-500/25 active:scale-95'
                      : 'bg-[#1a1e28] text-[#7a8296] cursor-not-allowed'
                  }`}
                >
                  <Eye size={14} />
                  <span>Watch live match</span>
                </button>
              </form>
            </div>
          )}

          {/* Tab 2: START A NEW MATCH */}
          {gatewayTab === 'NEW' && (
            <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-5 mb-6">
              <div className="mb-3">
                <span className="text-xs font-medium text-white block">Match configuration</span>
                <p className="text-[11px] text-[#7a8296] mt-0.5">
                  Creates a new match and generates a permanent 6-character match ID
                </p>
              </div>
              <form onSubmit={handleGatewayStartMatch} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-[#a3a9b8] block mb-1">Batting team</label>
                    <input
                      type="text"
                      value={gatewayTeam1}
                      onChange={(e) => setGatewayTeam1(e.target.value)}
                      placeholder="e.g. Royal Challengers"
                      className="w-full bg-[#11141c] border border-white/[0.12] focus:border-emerald-500 rounded-lg py-2 px-3 text-xs text-white placeholder:text-[#7a8296]/50 focus:outline-none transition-colors duration-150"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#a3a9b8] block mb-1">Bowling team</label>
                    <input
                      type="text"
                      value={gatewayTeam2}
                      onChange={(e) => setGatewayTeam2(e.target.value)}
                      placeholder="e.g. Super Kings"
                      className="w-full bg-[#11141c] border border-white/[0.12] focus:border-emerald-500 rounded-lg py-2 px-3 text-xs text-white placeholder:text-[#7a8296]/50 focus:outline-none transition-colors duration-150"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-[#a3a9b8] block mb-1.5">Match overs</label>
                  <div className="grid grid-cols-5 gap-1.5 mb-2">
                    {[5, 10, 15, 20, 50].map((ov) => (
                      <button
                        type="button"
                        key={ov}
                        onClick={() => { setGatewayOvers(ov); setGatewayCustomOvers(''); }}
                        className={`py-1.5 rounded-lg text-xs font-mono transition-all duration-150 active:scale-95 ${
                          gatewayOvers === ov && !gatewayCustomOvers
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-500/50 font-semibold shadow-sm shadow-sky-500/20'
                            : 'bg-[#11141c] text-[#7a8296] hover:text-[#eef0f5] hover:bg-[#1a1e28] border border-white/[0.08]'
                        }`}
                      >
                        {ov} ov
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={gatewayCustomOvers}
                    onChange={(e) => {
                      setGatewayCustomOvers(e.target.value);
                      if (Number(e.target.value) > 0) setGatewayOvers(Number(e.target.value));
                    }}
                    placeholder="Custom overs..."
                    className="w-full bg-[#11141c] border border-white/[0.12] focus:border-sky-500 rounded-lg py-1.5 px-3 text-xs text-white placeholder:text-[#7a8296]/50 focus:outline-none transition-colors duration-150 font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isCreatingMatch}
                  className="w-full py-2.5 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-blue-500/25 active:scale-95 transition-all duration-150"
                >
                  <Play size={14} />
                  <span>{isCreatingMatch ? 'Creating match...' : 'Create match'}</span>
                </button>
              </form>
            </div>
          )}

          {/* Section 3: Saved Match Records in Database (Clean & Modulated) */}
          <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Database size={13} className="text-[#7a8296]" />
                <span className="text-xs font-medium text-white">Recent matches</span>
              </div>
              <span className="text-[11px] font-mono text-[#7a8296]">
                {savedDbMatches.length} matches
              </span>
            </div>

            {savedDbMatches.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#7a8296]">
                <p>No matches found</p>
                <p className="text-[11px] text-[#7a8296]/70 mt-1">Create a match above to save records</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                {savedDbMatches.map((m, idx) => {
                  const userIsCreator = isMatchCreator(m.matchCode, m.creatorToken);
                  return (
                    <div
                      key={idx}
                      onClick={() => handleSelectSavedMatch(m.matchCode)}
                      className="p-3 rounded-xl bg-[#11141c] hover:bg-[#161a24] border border-white/[0.06] hover:border-emerald-500/30 cursor-pointer transition-all duration-150 active:scale-[0.99] flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm hover:shadow-emerald-950/20"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-white">
                            {m.title || `${m.teamAName} vs ${m.teamBName}`}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-500/30 font-semibold">
                            {m.matchCode}
                          </span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border font-semibold ${
                            m.status === 'COMPLETED'
                              ? 'text-purple-300 bg-purple-950/40 border-purple-500/40'
                              : 'text-emerald-300 bg-emerald-950/40 border-emerald-500/40'
                          }`}>
                            {m.status === 'COMPLETED' ? 'Completed' : 'Live'}
                          </span>
                          {userIsCreator && (
                            <span className="text-[10px] font-mono text-amber-300 bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-500/40 font-semibold">
                              Scorer
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#7a8296] font-mono mt-1">
                          {m.totalOvers || 20} ov • <span className="text-white font-medium">{m.currentRuns || 0}/{m.currentWickets || 0}</span> ({Math.floor((m.currentLegalBalls || 0) / 6)}.{(m.currentLegalBalls || 0) % 6} ov)
                        </div>
                      </div>
                      <div className="flex items-center justify-end sm:justify-start shrink-0">
                        <button
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 flex items-center gap-1 active:scale-95 ${
                            userIsCreator
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-sm shadow-emerald-500/20'
                              : 'bg-[#1a1e28] hover:bg-[#232836] text-sky-300 border border-sky-500/30'
                          }`}
                        >
                          {userIsCreator ? 'Continue scoring' : 'Watch live'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Main Scoreboard Card */
        <div className="w-full max-w-2xl bg-[#11141c] border border-white/[0.08] rounded-2xl p-5 sm:p-6 text-left relative">
          
          {/* Top Header: Match ID, QR, Load Past Match, Exit */}
          <div className="flex items-center justify-between gap-2 mb-4 bg-[#0b0d14] p-2.5 rounded-xl border border-white/[0.08]">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  setIsGatewayView(true);
                  setSearchParams({});
                  refreshSavedMatches();
                }}
                className="px-2.5 py-1 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#eef0f5] transition-colors duration-150 flex items-center gap-1.5 text-xs font-medium"
                title="Return to match list"
              >
                <ArrowLeft size={13} />
                <span>Exit</span>
              </button>
              <span className="text-xs font-mono text-[#a3a9b8] bg-[#1a1e28] px-2 py-0.5 rounded border border-white/[0.06]">
                {matchCode || 'MATCH'}
              </span>
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Live</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                !isAuthorizedCreator || isSpectatorMode
                  ? 'text-amber-300 bg-amber-950/30 border-amber-800/40'
                  : 'text-sky-300 bg-sky-950/30 border-sky-800/40'
              }`}>
                {!isAuthorizedCreator ? 'Spectator' : (isSpectatorMode ? 'Spectator preview' : 'Host scorer')}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {isAuthorizedCreator && (
                <button
                  onClick={() => {
                    const next = !isSpectatorMode;
                    setIsSpectatorMode(next);
                    if (next) setSearchParams({ m: matchCode, role: 'spectator' });
                    else setSearchParams({ m: matchCode });
                    showToast(next ? 'Viewing spectator preview' : 'Back to scorer controls');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#a3a9b8] hover:text-[#eef0f5] text-xs font-medium transition-colors duration-150"
                  title={isSpectatorMode ? 'Return to scorer controls' : 'Preview as spectator'}
                >
                  {isSpectatorMode ? 'Scorer controls' : 'Preview'}
                </button>
              )}
              <button
                onClick={handleOpenPastMatches}
                className="px-2.5 py-1 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#a3a9b8] hover:text-[#eef0f5] text-xs font-medium transition-colors duration-150 flex items-center gap-1"
                title="View past match scorecards"
              >
                <History size={13} />
                <span className="hidden sm:inline">History</span>
              </button>
              <button
                onClick={() => setIsQRModalOpen(true)}
                className="p-1.5 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150"
                title="Share match QR code"
              >
                <QrCode size={14} />
              </button>
              <Link
                to={`/live/${matchCode}`}
                target="_blank"
                className="p-1.5 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150"
                title="Open public spectator view"
              >
                <Eye size={14} />
              </Link>
            </div>
          </div>

          {/* Celebratory Match Result Banner */}
          {matchResult && (
            <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 font-medium text-xs sm:text-sm py-2 px-3 rounded-xl mb-3 text-center flex items-center justify-center gap-2">
              <Check size={16} />
              <span>{matchResult}</span>
            </div>
          )}

          {/* Super Over Banner */}
          {isSuperOver && (
            <div className="bg-purple-950/40 border border-purple-500/30 text-purple-300 font-medium text-xs py-2 px-3 rounded-xl mb-3 flex items-center justify-center gap-1.5">
              <span>Super over #{superOverNumber} • 1 over limit</span>
            </div>
          )}

          {/* Free Hit Banner */}
          {isFreeHit && (
            <div className="bg-amber-950/40 border border-amber-500/30 text-amber-300 font-medium text-xs py-2 px-3 rounded-xl mb-3 flex items-center justify-center gap-1.5">
              <span>Free hit ball</span>
            </div>
          )}

          {/* Match Header */}
          <div className="bg-[#0b0d14] rounded-xl p-3 mb-3 border border-white/[0.08]">
            <div className="flex items-center justify-between text-xs mb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`font-semibold text-white ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                  onClick={() => {
                    if (isSpectatorMode) return;
                    setRenameTarget('team1');
                    setRenameValue(team1);
                    setActiveDrawer('RENAME');
                  }}
                >
                  {currentBattingTeam}
                </span>
                <span className="text-[10px] font-mono text-[#a3a9b8] bg-[#1a1e28] px-1.5 py-0.5 rounded border border-white/[0.06]">
                  Batting
                </span>
                <span className="text-[#7a8296]">vs</span>
                <span
                  className={`font-medium text-[#a3a9b8] ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                  onClick={() => {
                    if (isSpectatorMode) return;
                    setRenameTarget('team2');
                    setRenameValue(team2);
                    setActiveDrawer('RENAME');
                  }}
                >
                  {currentBowlingTeam}
                </span>
              </div>
              <div className="text-[11px] font-mono text-[#7a8296]">
                {isSuperOver ? `Super over #${superOverNumber}` : `${currentInnings === 1 ? '1st' : '2nd'} innings`} • Max {isSuperOver ? '1' : maxOvers} ov
              </div>
            </div>
          </div>

          {/* Main Scoreboard Display (The Moment) */}
          <div className="bg-[#0b0d14] rounded-xl p-5 mb-3 border border-white/[0.08] text-center shadow-inner relative overflow-hidden">
            <div className="font-mono font-bold text-5xl text-[#00E599] drop-shadow-[0_0_24px_rgba(0,229,153,0.35)] tracking-tight tabular-nums mb-1">
              {runs} <span className="text-[#7a8296] font-normal text-4xl">/</span> {wickets}
            </div>
            <div className="text-xs text-[#a3a9b8] font-mono mb-3">
              {Math.floor(legalBalls / 6)}.{legalBalls % 6} <span className="text-[#7a8296]">/ {isSuperOver ? 1 : maxOvers} ov</span>
            </div>
            <div className="flex items-center justify-center gap-6 text-xs font-mono text-[#a3a9b8] pt-2.5 border-t border-white/[0.06]">
              <div>
                <span className="text-[#7a8296] mr-1 font-sans">CRR</span>
                <span className="text-cyan-400 font-semibold">{crr}</span>
              </div>
              {currentInnings === 2 && target && (
                <div>
                  <span className="text-[#7a8296] mr-1 font-sans">RRR</span>
                  <span className="text-amber-400 font-semibold">{rrr}</span>
                </div>
              )}
              <div>
                <span className="text-[#7a8296] mr-1 font-sans">Extras</span>
                <span className="text-white font-medium">{extrasTotal}</span>
              </div>
            </div>
          </div>

          {/* 2nd Innings Target Banner */}
          {currentInnings === 2 && target && (
            <div className="bg-[#161a24] border border-white/[0.08] rounded-xl p-2.5 mb-3 text-center text-xs">
              <span className="text-[#7a8296] font-mono mr-2">Target {target}</span>
              <span className="text-white font-medium">
                {runs >= target ? (
                  `${currentBattingTeam} won by ${maxWicketsAllowed - wickets} wickets`
                ) : (
                  `Need ${Math.max(0, target - runs)} runs from ${Math.max(0, totalBallsInMatch - legalBalls)} balls`
                )}
              </span>
            </div>
          )}

          {/* Active Batsmen & Bowler Tracker */}
          <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-3 mb-3 text-xs space-y-2">
            {/* Batter 1 */}
            <div className="flex justify-between items-center py-1 border-b border-white/[0.06]">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full bg-emerald-400 ${isBat1Striker ? 'opacity-100 shadow-[0_0_8px_#10b981] animate-pulse' : 'opacity-0'}`} />
                <span
                  onClick={() => {
                    if (isSpectatorMode) return;
                    setRenameTarget('bat1');
                    setRenameValue(bat1.name);
                    setActiveDrawer('RENAME');
                  }}
                  className={`font-medium text-white ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                >
                  {bat1.name}
                </span>
              </div>
              <div className="font-mono text-[#a3a9b8] tabular-nums">
                <span className="text-white font-medium">{bat1.runs}</span>
                <span className="text-[#7a8296]"> ({bat1.balls})</span>
                <span className="mx-1.5 text-white/[0.12]">•</span>
                <span>4s: {bat1.fours}</span>
                <span className="ml-1.5">6s: {bat1.sixes}</span>
                <span className="mx-1.5 text-white/[0.12]">•</span>
                <span>SR: {bat1.balls > 0 ? ((bat1.runs / bat1.balls) * 100).toFixed(1) : '0.0'}</span>
              </div>
            </div>

            {/* Batter 2 */}
            <div className="flex justify-between items-center py-1 border-b border-white/[0.06]">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full bg-emerald-400 ${!isBat1Striker ? 'opacity-100 shadow-[0_0_8px_#10b981] animate-pulse' : 'opacity-0'}`} />
                <span
                  onClick={() => {
                    if (isSpectatorMode) return;
                    setRenameTarget('bat2');
                    setRenameValue(bat2.name);
                    setActiveDrawer('RENAME');
                  }}
                  className={`font-medium text-white ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                >
                  {bat2.name}
                </span>
              </div>
              <div className="font-mono text-[#a3a9b8] tabular-nums">
                <span className="text-white font-medium">{bat2.runs}</span>
                <span className="text-[#7a8296]"> ({bat2.balls})</span>
                <span className="mx-1.5 text-white/[0.12]">•</span>
                <span>4s: {bat2.fours}</span>
                <span className="ml-1.5">6s: {bat2.sixes}</span>
                <span className="mx-1.5 text-white/[0.12]">•</span>
                <span>SR: {bat2.balls > 0 ? ((bat2.runs / bat2.balls) * 100).toFixed(1) : '0.0'}</span>
              </div>
            </div>

            {/* Bowler */}
            <div className="flex justify-between items-center pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-[#7a8296]">BOWL</span>
                <span
                  onClick={() => {
                    if (isSpectatorMode) return;
                    setRenameTarget('bowler');
                    setRenameValue(bowler.name);
                    setActiveDrawer('RENAME');
                  }}
                  className={`font-medium text-white ${!isSpectatorMode ? 'cursor-pointer hover:underline' : ''}`}
                >
                  {bowler.name}
                </span>
              </div>
              <div className="font-mono text-[#a3a9b8] tabular-nums">
                <span>{Math.floor(bowler.legalBalls / 6)}.{bowler.legalBalls % 6} ov</span>
                <span className="mx-1.5 text-white/[0.12]">•</span>
                <span>{bowler.runsConceded} r</span>
                <span className="mx-1.5 text-white/[0.12]">•</span>
                <span className="text-white font-medium">{bowler.wickets} w</span>
              </div>
            </div>
          </div>

          {/* Current Over Live Ribbon with Over Sum */}
          <div className="bg-[#0b0d14] rounded-xl p-3 mb-3 border border-white/[0.08]">
            <div className="flex justify-between items-center mb-2 text-xs">
              <span className="text-[#7a8296] font-mono">
                Over {Math.floor(legalBalls / 6) + 1}
              </span>
              <span className="text-xs font-mono text-[#a3a9b8]">
                {currentOverSum} runs
              </span>
            </div>
            <div className="flex gap-1.5 flex-wrap items-center min-h-[28px]">
              {currentOverDeliveries.length === 0 ? (
                <span className="text-xs text-[#7a8296]">Waiting for delivery</span>
              ) : (
                currentOverDeliveries.map((del, idx) => (
                  <BallBadge key={idx} badge={del.label} isFreeHit={del.isFreeHit} size="sm" />
                ))
              )}
            </div>
          </div>

        {/* Drawers: Past Matches */}
        {activeDrawer === 'PAST_MATCHES' && (
          <div className="bg-[#0b0d14] border border-white/[0.12] rounded-xl p-4 mb-3 text-left space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-white">
                Match history & past scorecards
              </span>
              <button onClick={() => setActiveDrawer(null)} className="text-[#7a8296] hover:text-white">✕</button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={searchCodeInput}
                onChange={(e) => setSearchCodeInput(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="6-character match ID"
                maxLength={6}
                className="flex-1 px-3 py-1.5 bg-[#11141c] border border-white/[0.08] rounded-lg text-xs font-mono text-white placeholder:text-[#7a8296]/50 uppercase focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={() => { if (searchCodeInput) handleLoadSelectedMatch(searchCodeInput); }}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-black font-medium text-xs rounded-lg transition-colors duration-150"
              >
                Load
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 pt-1 pr-0.5">
              {pastMatchesList.length === 0 ? (
                <p className="text-xs text-[#7a8296] text-center py-3">No previously saved matches found</p>
              ) : (
                pastMatchesList.map(pm => (
                  <button
                    key={pm.id}
                    onClick={() => handleLoadSelectedMatch(pm.matchCode)}
                    className="w-full text-left p-2.5 rounded-lg bg-[#11141c] hover:bg-[#161a24] border border-white/[0.06] flex justify-between items-center text-xs transition-colors duration-150"
                  >
                    <div>
                      <span className="font-medium text-white block">{pm.teamAName} vs {pm.teamBName}</span>
                      <span className="text-[10px] text-[#7a8296] font-mono">{pm.resultSummary || `${pm.format} • ${pm.status}`}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#a3a9b8] bg-[#1a1e28] px-1.5 py-0.5 rounded border border-white/[0.06]">{pm.matchCode}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Drawers: No Ball */}
        {activeDrawer === 'NO_BALL' && (
          <div className="bg-[#0b0d14] border border-white/[0.12] rounded-xl p-3 mb-3 text-left">
            <div className="flex justify-between items-center text-xs text-[#a3a9b8] mb-2 font-mono">
              <span>No-ball (1 run penalty + bat runs) → Free hit</span>
              <button onClick={() => setActiveDrawer(null)} className="text-[#7a8296] hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                <button
                  key={r}
                  onClick={() => recordDelivery({ runsBat: r, extraType: 'NO_BALL', runsExtras: 1 })}
                  className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#fde68a] font-mono text-xs border border-white/[0.06] transition-colors duration-150"
                >
                  {r === 0 ? 'NB' : `NB+${r}`} ({r + 1})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drawers: Wide */}
        {activeDrawer === 'WIDE' && (
          <div className="bg-[#0b0d14] border border-white/[0.12] rounded-xl p-3 mb-3 text-left">
            <div className="flex justify-between items-center text-xs text-[#a3a9b8] mb-2 font-mono">
              <span>Wide ball penalty</span>
              <button onClick={() => setActiveDrawer(null)} className="text-[#7a8296] hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((w) => (
                <button
                  key={w}
                  onClick={() => recordDelivery({ runsBat: 0, extraType: 'WIDE', runsExtras: w })}
                  className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#fde68a] font-mono text-xs border border-white/[0.06] transition-colors duration-150"
                >
                  {w === 1 ? 'WD' : `WD+${w - 1}`} ({w})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drawers: Byes */}
        {activeDrawer === 'BYES' && (
          <div className="bg-[#0b0d14] border border-white/[0.12] rounded-xl p-3 mb-3 text-left">
            <div className="flex justify-between items-center text-xs text-[#a3a9b8] mb-2 font-mono">
              <span>Byes and leg byes</span>
              <button onClick={() => setActiveDrawer(null)} className="text-[#7a8296] hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((b) => (
                <button
                  key={`b-${b}`}
                  onClick={() => recordDelivery({ runsBat: 0, extraType: 'BYE', runsExtras: b })}
                  className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#eef0f5] font-mono text-xs border border-white/[0.06] transition-colors duration-150"
                >
                  Bye {b}
                </button>
              ))}
              {[1, 2, 3, 4].map((lb) => (
                <button
                  key={`lb-${lb}`}
                  onClick={() => recordDelivery({ runsBat: 0, extraType: 'LEG_BYE', runsExtras: lb })}
                  className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#eef0f5] font-mono text-xs border border-white/[0.06] transition-colors duration-150"
                >
                  LB {lb}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drawers: Rename */}
        {activeDrawer === 'RENAME' && (
          <div className="bg-[#0b0d14] border border-white/[0.12] rounded-xl p-3 mb-3 text-left">
            <div className="flex justify-between items-center text-xs text-[#a3a9b8] mb-2">
              <span>Rename {renameTarget}</span>
              <button onClick={() => setActiveDrawer(null)} className="text-[#7a8296] hover:text-white">✕</button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                autoFocus
                className="flex-1 px-3 py-1.5 bg-[#11141c] border border-white/[0.08] rounded-lg text-white text-xs focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={() => {
                  if (renameTarget === 'team1') setTeam1(renameValue);
                  else if (renameTarget === 'team2') setTeam2(renameValue);
                  else if (renameTarget === 'bat1') setBat1(prev => ({ ...prev, name: renameValue }));
                  else if (renameTarget === 'bat2') setBat2(prev => ({ ...prev, name: renameValue }));
                  else if (renameTarget === 'bowler') switchBowler(renameValue);
                  setActiveDrawer(null);
                  showToast('Name updated');
                }}
                className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-black font-medium text-xs rounded-lg transition-colors duration-150"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {/* Drawers: Settings */}
        {activeDrawer === 'SETTINGS' && (
          <div className="bg-[#0b0d14] border border-white/[0.12] rounded-xl p-4 mb-3 text-left space-y-3">
            <div className="flex justify-between items-center text-xs font-medium text-white">
              <span>Match settings</span>
              <button onClick={() => setActiveDrawer(null)} className="text-[#7a8296] hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[#a3a9b8] block mb-1">Batting team</label>
                <input
                  type="text"
                  value={team1}
                  onChange={(e) => setTeam1(e.target.value)}
                  className="w-full py-1.5 px-2.5 bg-[#11141c] rounded-lg border border-white/[0.08] text-white text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[#a3a9b8] block mb-1">Bowling team</label>
                <input
                  type="text"
                  value={team2}
                  onChange={(e) => setTeam2(e.target.value)}
                  className="w-full py-1.5 px-2.5 bg-[#11141c] rounded-lg border border-white/[0.08] text-white text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="text-[#a3a9b8] block mb-1">Maximum overs</label>
              <input
                type="number"
                value={maxOvers}
                onChange={(e) => setMaxOvers(parseInt(e.target.value, 10) || 20)}
                className="w-full py-1.5 px-2.5 bg-[#11141c] rounded-lg border border-white/[0.08] text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              onClick={() => { setActiveDrawer(null); showToast('Settings applied'); }}
              className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-medium text-xs rounded-lg transition-colors duration-150"
            >
              Apply settings
            </button>
          </div>
        )}

        {/* Scoring Keypad (Scorer Mode Only) vs Live Broadcast Ribbon (Spectator Mode) */}
        {isSpectatorMode ? (
          <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-4 mb-3">
            {/* Top row: Status header */}
            <div className="flex items-center justify-between gap-2 flex-wrap mb-2 pb-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-xs font-medium text-white">
                  Live spectator broadcast
                </span>
                <span className="text-[10px] font-mono text-[#7a8296] bg-[#1a1e28] px-1.5 py-0.5 rounded border border-white/[0.06]">
                  Read-only
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#7a8296]">
                <Radio size={12} className="text-emerald-400" />
                <span>Cloud synced</span>
              </div>
            </div>

            <p className="text-[11px] text-[#7a8296] mb-3 text-left">
              Watching live ball-by-ball commentary and both-innings scorecards in real time. Scorer controls are locked to the match host.
            </p>

            {/* Action buttons grid */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleWhatsAppShare}
                className="py-2.5 px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all duration-150"
              >
                <Share2 size={13} />
                <span>Share</span>
              </button>
              <button
                onClick={() => setIsQRModalOpen(true)}
                className="py-2.5 px-3 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all duration-150"
              >
                <QrCode size={13} />
                <span>Match QR</span>
              </button>
              <button
                onClick={async () => {
                  if (matchCode) {
                    const m = await fetchMatchByCode(matchCode);
                    if (m) loadMatchIntoState(m);
                    showToast('Scorecard updated');
                  }
                }}
                className="py-2.5 px-3 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all duration-150"
              >
                <RefreshCw size={13} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Standard Bat Runs Grid */}
            <div className="grid grid-cols-6 gap-1.5 mb-2">
              {[0, 1, 2, 3].map((r) => (
                <button
                  key={r}
                  onClick={() => recordDelivery({ runsBat: r })}
                  className="py-2.5 rounded-lg bg-[#1a1e28] hover:bg-[#232836] active:bg-[#2b3243] text-white font-mono text-sm font-semibold border border-white/[0.08] hover:border-white/20 active:scale-90 transition-all duration-100"
                >
                  {r}
                </button>
              ))}
              <button
                onClick={() => recordDelivery({ runsBat: 4 })}
                className="py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-mono text-sm font-bold shadow-[0_0_12px_rgba(59,130,246,0.35)] border border-blue-400/40 active:scale-90 transition-all duration-100"
              >
                4
              </button>
              <button
                onClick={() => recordDelivery({ runsBat: 6 })}
                className="py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white font-mono text-sm font-bold shadow-[0_0_12px_rgba(168,85,247,0.35)] border border-purple-400/40 active:scale-90 transition-all duration-100"
              >
                6
              </button>
            </div>

            {/* Advanced Extras Row */}
            <div className="grid grid-cols-3 gap-1.5 mb-2">
              <button
                onClick={() => setActiveDrawer(activeDrawer === 'NO_BALL' ? null : 'NO_BALL')}
                className="py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold text-xs border border-amber-500/30 hover:border-amber-400/50 active:scale-95 transition-all duration-150"
              >
                No ball (NB)
              </button>
              <button
                onClick={() => setActiveDrawer(activeDrawer === 'WIDE' ? null : 'WIDE')}
                className="py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold text-xs border border-amber-500/30 hover:border-amber-400/50 active:scale-95 transition-all duration-150"
              >
                Wide (WD)
              </button>
              <button
                onClick={() => setActiveDrawer(activeDrawer === 'BYES' ? null : 'BYES')}
                className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#eef0f5] font-semibold text-xs border border-white/[0.08] hover:border-white/20 active:scale-95 transition-all duration-150"
              >
                Byes / LB
              </button>
            </div>

            {/* Wicket Button with Strict 11-Player Rule */}
            <button
              onClick={() => {
                if (matchResult) {
                  showToast('Match is already completed');
                  return;
                }
                const currentDismissedCount = dismissedBatsmen.length;
                const isLastWicket = (wickets + 1) >= maxWicketsAllowed;

                const dismissed = isBat1Striker ? bat1 : bat2;
                const newDismissedEntry = {
                  name: dismissed.name,
                  runs: dismissed.runs,
                  balls: dismissed.balls + 1,
                  fours: dismissed.fours,
                  sixes: dismissed.sixes,
                  howOut: 'c & b Bowler'
                };
                const updatedDismissedList = [...dismissedBatsmen, newDismissedEntry];
                setDismissedBatsmen(updatedDismissedList);

                if (isLastWicket) {
                  recordDelivery({
                    isWicket: true,
                    wicketType: 'BOWLED',
                    incomingDismissedList: updatedDismissedList
                  });
                  showToast('All out');
                } else {
                  const nextBatter = prompt('Wicket. Enter new batter name:', `Batter ${currentDismissedCount + 3}`);
                  if (nextBatter !== null) {
                    const newBatterObj = {
                      name: nextBatter.trim() || `Batter ${currentDismissedCount + 3}`,
                      runs: 0,
                      balls: 0,
                      fours: 0,
                      sixes: 0,
                      howOut: 'not out'
                    };
                    if (isBat1Striker) setBat1(newBatterObj);
                    else setBat2(newBatterObj);

                    recordDelivery({
                      isWicket: true,
                      wicketType: 'BOWLED',
                      incomingDismissedList: updatedDismissedList
                    });
                  }
                }
              }}
              className="w-full py-2.5 mb-2 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 active:from-red-700 active:to-rose-800 text-white font-bold text-xs shadow-[0_0_16px_rgba(239,68,68,0.35)] border border-red-400/40 active:scale-95 transition-all duration-100 tracking-wide uppercase"
            >
              Wicket
            </button>

            {/* Control Buttons */}
            <div className="grid grid-cols-3 gap-1.5 mb-3 text-xs">
              <button onClick={() => setIsBat1Striker(prev => !prev)} className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#a3a9b8] hover:text-white border border-white/[0.06] active:scale-95 transition-all duration-100">Swap strike</button>
              <button onClick={handleUndo} className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#a3a9b8] hover:text-white border border-white/[0.06] active:scale-95 transition-all duration-100">Undo</button>
              <button onClick={handleWhatsAppShare} className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-emerald-400 border border-emerald-500/20 active:scale-95 transition-all duration-100">Share</button>
              <button onClick={handleSwitchInnings} className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-sky-400 font-semibold border border-sky-500/20 active:scale-95 transition-all duration-100">{currentInnings === 1 ? 'End innings' : 'Finish match'}</button>
              <button onClick={() => setActiveDrawer('SETTINGS')} className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#a3a9b8] hover:text-white border border-white/[0.06] active:scale-95 transition-all duration-100">Settings</button>
              <button onClick={() => { if (window.confirm('Reset this match to zero?')) createNewCleanMatch(team1, team2, maxOvers); }} className="py-2 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-red-400 border border-red-500/20 active:scale-95 transition-all duration-100">Reset</button>
              <button onClick={handleStartSuperOver} className="col-span-3 py-2 rounded-lg bg-purple-950/40 hover:bg-purple-950/60 text-purple-200 border border-purple-800/40 font-semibold active:scale-95 transition-all duration-100">Start super over</button>
            </div>
          </>
        )}

        {/* Complete Over-by-Over History Log */}
        <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-3 text-left mb-3">
          <div className="flex justify-between items-center text-xs text-[#a3a9b8] mb-2 font-mono">
            <span>Over history</span>
            <span>{completedOvers.length} overs completed</span>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
            {completedOvers.length === 0 ? (
              <div className="text-xs text-[#7a8296] text-center py-3">
                Completed overs will appear here
              </div>
            ) : (
              completedOvers.map((ov, i) => (
                <div key={i} className="bg-[#11141c] border border-white/[0.06] rounded-lg p-2.5 text-xs">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-medium text-white">Over {ov.overNum} <span className="text-[#7a8296] font-normal">({ov.bowlerName})</span></span>
                    <span className="text-[11px] font-mono text-[#a3a9b8]">{ov.overSum} runs • End: {ov.teamScoreAtEnd}</span>
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {ov.deliveries?.map((d, dIdx) => (
                      <BallBadge key={dIdx} badge={d.label} isFreeHit={d.isFreeHit} size="sm" />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Full Innings Scorecard with BOTH Innings Selector */}
        <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-4 text-left">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-white">
              Full scorecard
            </span>

            {/* Innings Toggle Buttons */}
            <div className="flex items-center gap-1 bg-[#11141c] p-1 rounded-lg border border-white/[0.08] text-[11px] font-mono">
              <button
                onClick={() => setScorecardView('INN1')}
                className={`px-2.5 py-1 rounded transition-colors duration-150 ${scorecardView === 'INN1' ? 'bg-[#1a1e28] text-white' : 'text-[#7a8296] hover:text-[#eef0f5]'}`}
              >
                1st inn
              </button>
              <button
                onClick={() => setScorecardView('INN2')}
                className={`px-2.5 py-1 rounded transition-colors duration-150 ${scorecardView === 'INN2' ? 'bg-[#1a1e28] text-white' : 'text-[#7a8296] hover:text-[#eef0f5]'}`}
              >
                2nd inn
              </button>
              <button
                onClick={() => setScorecardView('BOTH')}
                className={`px-2.5 py-1 rounded transition-colors duration-150 ${scorecardView === 'BOTH' ? 'bg-[#1a1e28] text-white' : 'text-[#7a8296] hover:text-[#eef0f5]'}`}
              >
                Both innings
              </button>
            </div>
          </div>

          {/* VIEW 1: 1st Innings Scorecard */}
          {(scorecardView === 'INN1' || scorecardView === 'BOTH') && (
            <div className="mb-4 p-3 rounded-xl bg-[#11141c] border border-white/[0.06] space-y-3">
              <div className="flex justify-between items-center text-xs font-mono text-[#a3a9b8] border-b border-white/[0.06] pb-1.5">
                <span className="text-white font-medium">1st Innings: {currentInnings === 1 ? currentBattingTeam : (innings1Data?.teamName || team1)}</span>
                <span>
                  {currentInnings === 1
                    ? `${runs}/${wickets} (${Math.floor(legalBalls / 6)}.${legalBalls % 6} ov)`
                    : `${innings1Data?.runs || 0}/${innings1Data?.wickets || 0} (${Math.floor((innings1Data?.legalBalls || 0) / 6)}.${(innings1Data?.legalBalls || 0) % 6} ov)`
                  }
                </span>
              </div>

              {/* Batting 1 */}
              <table className="w-full text-xs text-right mb-2">
                <thead>
                  <tr className="text-[#7a8296] text-[10px] font-mono uppercase border-b border-white/[0.06]">
                    <th className="text-left py-1 font-normal">Batter</th>
                    <th className="py-1 font-normal">Dismissal</th>
                    <th className="py-1 font-normal">R</th>
                    <th className="py-1 font-normal">B</th>
                    <th className="py-1 font-normal">4s</th>
                    <th className="py-1 font-normal">6s</th>
                    <th className="py-1 font-normal">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] font-mono text-[#eef0f5] tabular-nums">
                  {currentInnings === 1 ? (
                    <>
                      {wickets >= maxWicketsAllowed ? (
                        <tr>
                          <td className="text-left py-1.5 font-sans font-medium text-white">
                            {isBat1Striker ? bat2.name : bat1.name} *
                          </td>
                          <td className="text-left py-1.5 font-sans text-[#7a8296] text-[11px]">not out</td>
                          <td className="font-medium text-white">{isBat1Striker ? bat2.runs : bat1.runs}</td>
                          <td className="text-[#a3a9b8]">{isBat1Striker ? bat2.balls : bat1.balls}</td>
                          <td className="text-[#a3a9b8]">{isBat1Striker ? bat2.fours : bat1.fours}</td>
                          <td className="text-[#a3a9b8]">{isBat1Striker ? bat2.sixes : bat1.sixes}</td>
                          <td className="text-emerald-400">
                            {(isBat1Striker ? bat2.balls : bat1.balls) > 0 ? (((isBat1Striker ? bat2.runs : bat1.runs) / (isBat1Striker ? bat2.balls : bat1.balls)) * 100).toFixed(1) : '0.0'}
                          </td>
                        </tr>
                      ) : (
                        <>
                          <tr>
                            <td className="text-left py-1.5 font-sans font-medium text-white">{bat1.name} {isBat1Striker ? '*' : ''}</td>
                            <td className="text-left py-1.5 font-sans text-emerald-400 text-[11px]">batting</td>
                            <td className="font-medium text-white">{bat1.runs}</td>
                            <td className="text-[#a3a9b8]">{bat1.balls}</td>
                            <td className="text-[#a3a9b8]">{bat1.fours}</td>
                            <td className="text-[#a3a9b8]">{bat1.sixes}</td>
                            <td className="text-emerald-400">{bat1.balls > 0 ? ((bat1.runs / bat1.balls) * 100).toFixed(1) : '0.0'}</td>
                          </tr>
                          <tr>
                            <td className="text-left py-1.5 font-sans font-medium text-white">{bat2.name} {!isBat1Striker ? '*' : ''}</td>
                            <td className="text-left py-1.5 font-sans text-emerald-400 text-[11px]">batting</td>
                            <td className="font-medium text-white">{bat2.runs}</td>
                            <td className="text-[#a3a9b8]">{bat2.balls}</td>
                            <td className="text-[#a3a9b8]">{bat2.fours}</td>
                            <td className="text-[#a3a9b8]">{bat2.sixes}</td>
                            <td className="text-emerald-400">{bat2.balls > 0 ? ((bat2.runs / bat2.balls) * 100).toFixed(1) : '0.0'}</td>
                          </tr>
                        </>
                      )}
                      {dismissedBatsmen.map((db, idx) => (
                        <tr key={idx} className="text-[#a3a9b8]">
                          <td className="text-left py-1.5 font-sans">{db.name}</td>
                          <td className="text-left py-1.5 font-sans text-red-400 text-[11px]">{db.howOut || 'out'}</td>
                          <td className="text-white">{db.runs}</td>
                          <td>{db.balls}</td>
                          <td>{db.fours || 0}</td>
                          <td>{db.sixes || 0}</td>
                          <td>{db.balls > 0 ? ((db.runs / db.balls) * 100).toFixed(1) : '0.0'}</td>
                        </tr>
                      ))}
                    </>
                  ) : (
                    innings1Data?.battingCard?.map((b, idx) => (
                      <tr key={idx}>
                        <td className="text-left py-1.5 font-sans font-medium text-white">{b.name}</td>
                        <td className="text-left py-1.5 font-sans text-[#7a8296] text-[11px]">{b.howOut || 'not out'}</td>
                        <td className="font-medium text-white">{b.runs}</td>
                        <td className="text-[#a3a9b8]">{b.balls}</td>
                        <td className="text-[#a3a9b8]">{b.fours || 0}</td>
                        <td className="text-[#a3a9b8]">{b.sixes || 0}</td>
                        <td className="text-emerald-400">{b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Bowling 1 */}
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="text-[#7a8296] text-[10px] font-mono uppercase border-b border-white/[0.06]">
                    <th className="text-left py-1 font-normal">Bowler</th>
                    <th className="py-1 font-normal">O</th>
                    <th className="py-1 font-normal">R</th>
                    <th className="py-1 font-normal">W</th>
                    <th className="py-1 font-normal">Econ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] font-mono text-[#eef0f5] tabular-nums">
                  {currentInnings === 1 ? (
                    currentInningsBowlers.map((bw, idx) => (
                      <tr key={idx}>
                        <td className="text-left py-1.5 font-sans font-medium text-white">
                          {bw.name} {bw.name === bowler.name ? '(current)' : ''}
                        </td>
                        <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                        <td>{bw.runsConceded}</td>
                        <td className="text-emerald-400 font-medium">{bw.wickets}</td>
                        <td>{bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00'}</td>
                      </tr>
                    ))
                  ) : (
                    innings1Data?.bowlingCard?.map((bw, idx) => (
                      <tr key={idx}>
                        <td className="text-left py-1.5 font-sans font-medium text-white">{bw.name}</td>
                        <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                        <td>{bw.runsConceded}</td>
                        <td className="text-emerald-400 font-medium">{bw.wickets}</td>
                        <td>{bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* VIEW 2: 2nd Innings Scorecard */}
          {(scorecardView === 'INN2' || scorecardView === 'BOTH') && (
            <div className="p-3 rounded-xl bg-[#11141c] border border-white/[0.06] space-y-3">
              <div className="flex justify-between items-center text-xs font-mono text-[#a3a9b8] border-b border-white/[0.06] pb-1.5">
                <span className="text-white font-medium">2nd Innings: {innings2Data ? innings2Data.teamName : (currentInnings === 2 ? currentBattingTeam : currentBowlingTeam)}</span>
                <span>
                  {innings2Data
                    ? `${innings2Data.runs}/${innings2Data.wickets} (${Math.floor(innings2Data.legalBalls / 6)}.${innings2Data.legalBalls % 6} ov)`
                    : currentInnings === 2
                    ? `${runs}/${wickets} (${Math.floor(legalBalls / 6)}.${legalBalls % 6} ov)`
                    : (target ? `Target: ${target} runs` : 'Yet to bat')
                  }
                </span>
              </div>

              {currentInnings === 2 || innings2Data ? (
                <>
                  {/* Current Batting Table (2nd Innings) */}
                  <table className="w-full text-xs text-right mb-2">
                    <thead>
                      <tr className="text-[#7a8296] text-[10px] font-mono uppercase border-b border-white/[0.06]">
                        <th className="text-left py-1 font-normal">Batter</th>
                        <th className="py-1 font-normal">Status</th>
                        <th className="py-1 font-normal">R</th>
                        <th className="py-1 font-normal">B</th>
                        <th className="py-1 font-normal">4s</th>
                        <th className="py-1 font-normal">6s</th>
                        <th className="py-1 font-normal">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] font-mono text-[#eef0f5] tabular-nums">
                      {innings2Data?.battingCard ? (
                        innings2Data.battingCard.map((b, idx) => (
                          <tr key={idx}>
                            <td className="text-left py-1.5 font-sans font-medium text-white">{b.name}</td>
                            <td className="text-left py-1.5 font-sans text-[#7a8296] text-[11px]">{b.howOut || 'not out'}</td>
                            <td className="font-medium text-white">{b.runs}</td>
                            <td className="text-[#a3a9b8]">{b.balls}</td>
                            <td className="text-[#a3a9b8]">{b.fours || 0}</td>
                            <td className="text-[#a3a9b8]">{b.sixes || 0}</td>
                            <td className="text-emerald-400">{b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0'}</td>
                          </tr>
                        ))
                      ) : (
                        <>
                          {wickets >= maxWicketsAllowed ? (
                            <tr>
                              <td className="text-left py-1.5 font-sans font-medium text-white">
                                {isBat1Striker ? bat2.name : bat1.name} *
                              </td>
                              <td className="text-left py-1.5 font-sans text-[#7a8296] text-[11px]">not out</td>
                              <td className="font-medium text-white">{isBat1Striker ? bat2.runs : bat1.runs}</td>
                              <td className="text-[#a3a9b8]">{isBat1Striker ? bat2.balls : bat1.balls}</td>
                              <td className="text-[#a3a9b8]">{isBat1Striker ? bat2.fours : bat1.fours}</td>
                              <td className="text-[#a3a9b8]">{isBat1Striker ? bat2.sixes : bat1.sixes}</td>
                              <td className="text-emerald-400">
                                {(isBat1Striker ? bat2.balls : bat1.balls) > 0 ? (((isBat1Striker ? bat2.runs : bat1.runs) / (isBat1Striker ? bat2.balls : bat1.balls)) * 100).toFixed(1) : '0.0'}
                              </td>
                            </tr>
                          ) : (
                            <>
                              <tr>
                                <td className="text-left py-1.5 font-sans font-medium text-white">{bat1.name} {isBat1Striker ? '*' : ''}</td>
                                <td className="text-left py-1.5 font-sans text-emerald-400 text-[11px]">batting</td>
                                <td className="font-medium text-white">{bat1.runs}</td>
                                <td className="text-[#a3a9b8]">{bat1.balls}</td>
                                <td className="text-[#a3a9b8]">{bat1.fours}</td>
                                <td className="text-[#a3a9b8]">{bat1.sixes}</td>
                                <td className="text-emerald-400">{bat1.balls > 0 ? ((bat1.runs / bat1.balls) * 100).toFixed(1) : '0.0'}</td>
                              </tr>
                              <tr>
                                <td className="text-left py-1.5 font-sans font-medium text-white">{bat2.name} {!isBat1Striker ? '*' : ''}</td>
                                <td className="text-left py-1.5 font-sans text-emerald-400 text-[11px]">batting</td>
                                <td className="font-medium text-white">{bat2.runs}</td>
                                <td className="text-[#a3a9b8]">{bat2.balls}</td>
                                <td className="text-[#a3a9b8]">{bat2.fours}</td>
                                <td className="text-[#a3a9b8]">{bat2.sixes}</td>
                                <td className="text-emerald-400">{bat2.balls > 0 ? ((bat2.runs / bat2.balls) * 100).toFixed(1) : '0.0'}</td>
                              </tr>
                            </>
                          )}
                          {dismissedBatsmen.map((db, idx) => (
                            <tr key={idx} className="text-[#a3a9b8]">
                              <td className="text-left py-1.5 font-sans">{db.name}</td>
                              <td className="text-left py-1.5 font-sans text-red-400 text-[11px]">{db.howOut || 'out'}</td>
                              <td className="text-white">{db.runs}</td>
                              <td>{db.balls}</td>
                              <td>{db.fours || 0}</td>
                              <td>{db.sixes || 0}</td>
                              <td>{db.balls > 0 ? ((db.runs / db.balls) * 100).toFixed(1) : '0.0'}</td>
                            </tr>
                          ))}
                        </>
                      )}
                    </tbody>
                  </table>

                  {/* Current Bowling Table (2nd Innings) */}
                  <table className="w-full text-xs text-right">
                    <thead>
                      <tr className="text-[#7a8296] text-[10px] font-mono uppercase border-b border-white/[0.06]">
                        <th className="text-left py-1 font-normal">Bowler</th>
                        <th className="py-1 font-normal">O</th>
                        <th className="py-1 font-normal">R</th>
                        <th className="py-1 font-normal">W</th>
                        <th className="py-1 font-normal">Econ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04] font-mono text-[#eef0f5] tabular-nums">
                      {innings2Data?.bowlingCard ? (
                        innings2Data.bowlingCard.map((bw, idx) => (
                          <tr key={idx}>
                            <td className="text-left py-1.5 font-sans font-medium text-white">{bw.name}</td>
                            <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                            <td>{bw.runsConceded}</td>
                            <td className="text-emerald-400 font-medium">{bw.wickets}</td>
                            <td>{bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00'}</td>
                          </tr>
                        ))
                      ) : (
                        currentInningsBowlers.map((bw, idx) => (
                          <tr key={idx}>
                            <td className="text-left py-1.5 font-sans font-medium text-white">
                              {bw.name} {bw.name === bowler.name ? '(current)' : ''}
                            </td>
                            <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                            <td>{bw.runsConceded}</td>
                            <td className="text-emerald-400 font-medium">{bw.wickets}</td>
                            <td>{bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </>
              ) : (
                <div className="py-6 text-center text-xs text-[#7a8296] bg-[#0b0d14] rounded-lg border border-white/[0.06]">
                  <p className="font-medium text-white mb-0.5">2nd innings: {currentBowlingTeam}</p>
                  <p className="text-[11px] text-[#7a8296]">
                    Lineup activates once 1st innings finishes
                  </p>
                </div>
              )}
            </div>
          )}

        </div>

      </div>

    )}

      {/* QR Code Sharing Modal */}
      {matchCode && (
        <QRCodeModal
          isOpen={isQRModalOpen}
          matchCode={matchCode}
          title={`${team1} vs ${team2}`}
          onClose={() => setIsQRModalOpen(false)}
        />
      )}
    </div>
  );
}

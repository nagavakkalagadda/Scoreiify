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
    <div className="min-h-screen py-4 px-3 flex justify-center items-start bg-[#0b1120] text-[#f8fafc]">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#00D68F] text-black font-extrabold text-xs py-2 px-4 rounded-full shadow-2xl transition-all">
          {toastMessage}
        </div>
      )}

      {/* View Switch: Welcome Gateway vs Stadium Scoreboard */}
      {isGatewayView ? (
        <div className="w-full max-w-[540px] bg-[#1e293b] border-2 border-[#334155] rounded-2xl p-4 sm:p-6 shadow-2xl text-center relative">
          {/* Brand Header */}
          <div className="flex items-center justify-center gap-3 mb-4 pb-3 border-b border-[#334155]">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#00D68F]/25 to-[#38bdf8]/25 border border-[#00D68F]/40 flex items-center justify-center text-[#00D68F] shadow-lg shadow-[#00D68F]/10">
              <Flame size={26} className="animate-pulse text-[#00D68F]" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">SCOREIIFY</h1>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase text-white bg-red-600 px-2.5 py-0.5 rounded-full border border-red-500 font-mono shadow-md shadow-red-600/30">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                  </span>
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-semibold">
                Intelligent Cricket Scoring & Live Match Platform
              </p>
            </div>
          </div>

          {/* Action Tabs: Watch Live vs Start Match */}
          <div className="grid grid-cols-2 gap-2 mb-4 p-1 bg-[#090d16] rounded-xl border border-[#334155]">
            <button
              onClick={() => { setGatewayTab('WATCH'); setWatchCodeError(''); }}
              className={`py-2.5 px-3 rounded-lg font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                gatewayTab === 'WATCH'
                  ? 'bg-[#00D68F] text-black shadow-lg shadow-[#00D68F]/20'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Eye size={16} />
              <span>Watch Live Match</span>
            </button>
            <button
              onClick={() => { setGatewayTab('NEW'); setWatchCodeError(''); }}
              className={`py-2.5 px-3 rounded-lg font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                gatewayTab === 'NEW'
                  ? 'bg-[#38bdf8] text-black shadow-lg shadow-[#38bdf8]/20'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Plus size={16} />
              <span>Start New Match</span>
            </button>
          </div>

          {/* Tab 1: WATCH LIVE MATCH (Enter 6-char Code) */}
          {gatewayTab === 'WATCH' && (
            <div className="bg-[#090d16] border border-[#1e293b] rounded-xl p-4 sm:p-5 mb-5 text-left">
              <div className="flex items-center gap-2 mb-1.5 text-[#00D68F] text-xs font-black uppercase tracking-wider">
                <Radio size={14} className="animate-pulse" />
                <span>Zero-Login Spectator Access</span>
              </div>
              <p className="text-xs text-gray-300 mb-3">
                Enter any 6-character Match ID to watch real-time scores, commentary & full both-innings cards:
              </p>
              <form onSubmit={handleGatewayWatchMatch} className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    value={gatewayWatchCode}
                    onChange={(e) => {
                      setWatchCodeError('');
                      setGatewayWatchCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    }}
                    placeholder="e.g. X2UZ3X"
                    maxLength={6}
                    className="w-full bg-[#131c2e] border-2 border-[#334155] focus:border-[#00D68F] rounded-xl py-3 px-4 text-center font-mono text-xl sm:text-2xl font-black tracking-widest text-[#00D68F] placeholder:text-gray-600 focus:outline-none transition-colors"
                  />
                  <div className="text-[10px] text-gray-500 text-right mt-1 font-mono">
                    {gatewayWatchCode.length}/6 characters
                  </div>
                </div>

                {watchCodeError && (
                  <p className="text-xs font-bold text-red-400 bg-red-950/40 p-2 rounded-lg border border-red-800/40 text-center">
                    {watchCodeError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={gatewayWatchCode.trim().length !== 6}
                  className={`w-full py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all ${
                    gatewayWatchCode.trim().length === 6
                      ? 'bg-[#00D68F] hover:bg-[#00B77A] text-black shadow-lg shadow-[#00D68F]/20'
                      : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <Eye size={18} />
                  <span>Watch Live Match</span>
                </button>
              </form>
            </div>
          )}

          {/* Tab 2: START A NEW MATCH */}
          {gatewayTab === 'NEW' && (
            <div className="bg-[#090d16] border border-[#1e293b] rounded-xl p-4 sm:p-5 mb-5 text-left">
              <div className="flex items-center gap-2 mb-1.5 text-[#38bdf8] text-xs font-black uppercase tracking-wider">
                <Flame size={14} className="animate-pulse" />
                <span>Configure & Start Scoring</span>
              </div>
              <p className="text-xs text-gray-300 mb-3">
                Sets up a fresh match, generates a permanent 6-character Match ID, and stores it in the database:
              </p>
              <form onSubmit={handleGatewayStartMatch} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Team 1 (Batting)</label>
                    <input
                      type="text"
                      value={gatewayTeam1}
                      onChange={(e) => setGatewayTeam1(e.target.value)}
                      placeholder="e.g. Royal Challengers"
                      className="w-full bg-[#131c2e] border border-[#334155] focus:border-[#38bdf8] rounded-lg py-2 px-3 text-xs font-bold text-white placeholder:text-gray-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Team 2 (Bowling)</label>
                    <input
                      type="text"
                      value={gatewayTeam2}
                      onChange={(e) => setGatewayTeam2(e.target.value)}
                      placeholder="e.g. Super Kings"
                      className="w-full bg-[#131c2e] border border-[#334155] focus:border-[#38bdf8] rounded-lg py-2 px-3 text-xs font-bold text-white placeholder:text-gray-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-gray-400 block mb-1">Match Overs</label>
                  <div className="grid grid-cols-5 gap-1 mb-2">
                    {[5, 10, 15, 20, 50].map((ov) => (
                      <button
                        type="button"
                        key={ov}
                        onClick={() => { setGatewayOvers(ov); setGatewayCustomOvers(''); }}
                        className={`py-1.5 rounded-lg text-xs font-black transition-colors ${
                          gatewayOvers === ov && !gatewayCustomOvers
                            ? 'bg-[#38bdf8] text-black'
                            : 'bg-[#131c2e] text-gray-400 hover:text-white border border-[#334155]'
                        }`}
                      >
                        {ov} Ov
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
                    placeholder="Or enter custom overs..."
                    className="w-full bg-[#131c2e] border border-[#334155] focus:border-[#38bdf8] rounded-lg py-2 px-3 text-xs font-bold text-white placeholder:text-gray-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isCreatingMatch}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:from-[#0369a1] hover:to-[#0284c7] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#0284c7]/20 transition-all"
                >
                  <Play size={18} />
                  <span>{isCreatingMatch ? 'Creating Match...' : 'Start Match & Store in Database'}</span>
                </button>
              </form>
            </div>
          )}

          {/* Section 3: Saved Match Records in Database (Clean & Modulated) */}
          <div className="text-left bg-gradient-to-b from-[#0d1627] to-[#080d18] border border-[#1e293b] rounded-2xl p-3.5 sm:p-4 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#1e293b]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-[#00D68F]/20 border border-[#00D68F]/30 flex items-center justify-center text-[#00D68F]">
                  <Database size={13} />
                </div>
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-white">Database Match Archive</span>
                  <span className="hidden sm:inline-block ml-2 text-[10px] text-gray-400 font-mono">• Neon Cloud</span>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#00D68F]/15 text-[#00D68F] border border-[#00D68F]/30 shadow-sm">
                {savedDbMatches.length} Matches Found
              </span>
            </div>

            {savedDbMatches.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-500">
                <p>No active matches found.</p>
                <p className="text-[11px] text-gray-600 mt-1">Start a match above to save records permanently in the database.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {savedDbMatches.map((m, idx) => {
                  const userIsCreator = isMatchCreator(m.matchCode, m.creatorToken);
                  return (
                    <div
                      key={idx}
                      onClick={() => handleSelectSavedMatch(m.matchCode)}
                      className="group p-3 rounded-xl bg-[#111927]/90 hover:bg-[#162235] border border-[#1e293b] hover:border-[#00D68F]/40 cursor-pointer transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm hover:shadow-md"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-white group-hover:text-[#00D68F] transition-colors">
                            {m.title || `${m.teamAName} vs ${m.teamBName}`}
                          </span>
                          <span className="text-[9px] font-black uppercase text-[#00D68F] bg-[#00D68F]/15 px-2 py-0.5 rounded-md border border-[#00D68F]/30 font-mono">
                            ID: {m.matchCode}
                          </span>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border font-mono flex items-center gap-1 ${
                            m.status === 'COMPLETED'
                              ? 'text-purple-300 bg-purple-950/50 border-purple-800/60'
                              : 'text-emerald-300 bg-emerald-950/50 border-emerald-800/60'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${m.status === 'COMPLETED' ? 'bg-purple-400' : 'bg-emerald-400 animate-pulse'}`} />
                            {m.status || 'LIVE'}
                          </span>
                          {userIsCreator && (
                            <span className="text-[9px] font-black uppercase text-amber-300 bg-amber-950/50 px-2 py-0.5 rounded-md border border-amber-800/60 font-mono flex items-center gap-1">
                              <span>👑</span>
                              <span>Host Scorer</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-gray-400 font-mono">
                          <span className="text-gray-300 font-bold">{m.totalOvers || 20} Ov</span>
                          <span>•</span>
                          <span>Score: <strong className="text-white font-extrabold">{m.currentRuns || 0}/{m.currentWickets || 0}</strong> ({Math.floor((m.currentLegalBalls || 0) / 6)}.{(m.currentLegalBalls || 0) % 6} ov)</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end sm:justify-start shrink-0">
                        <button
                          className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                            userIsCreator
                              ? 'bg-[#00D68F] hover:bg-[#00B77A] text-black shadow-md shadow-[#00D68F]/20'
                              : 'bg-[#38bdf8]/15 hover:bg-[#38bdf8]/30 text-[#38bdf8] border border-[#38bdf8]/30'
                          }`}
                        >
                          {userIsCreator ? (
                            <>
                              <Flame size={12} />
                              <span>Continue Scoring</span>
                            </>
                          ) : (
                            <>
                              <Eye size={12} />
                              <span>Watch Live</span>
                            </>
                          )}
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
        <div className="w-full max-w-[540px] bg-[#1e293b] border-2 border-[#334155] rounded-2xl p-4 sm:p-5 shadow-2xl text-center relative">
          
          {/* Top Header: Match ID, QR, Load Past Match, Exit */}
          <div className="flex items-center justify-between gap-2 mb-3 bg-[#090d16] p-2.5 rounded-xl border border-[#1e293b]">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  setIsGatewayView(true);
                  setSearchParams({});
                  refreshSavedMatches();
                }}
                className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-colors flex items-center gap-1 text-[11px] font-bold"
                title="Return to Match Gateway / Start Another Match"
              >
                <ArrowLeft size={13} />
                <span>Exit</span>
              </button>
              <span className="text-[10px] font-black uppercase text-[#00D68F] bg-[#00D68F]/15 px-2 py-0.5 rounded border border-[#00D68F]/30 font-mono">
                ID: {matchCode || 'MATCH'}
              </span>
              <div className="flex items-center gap-1 text-[11px] font-bold text-gray-300">
                <span className="w-2 h-2 rounded-full bg-[#00D68F] animate-pulse" />
                <span>LIVE</span>
              </div>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border font-mono ${
                !isAuthorizedCreator || isSpectatorMode ? 'text-amber-400 bg-amber-400/15 border-amber-400/30' : 'text-[#38bdf8] bg-[#38bdf8]/15 border-[#38bdf8]/30'
              }`}>
                {!isAuthorizedCreator ? 'Spectator Mode' : (isSpectatorMode ? 'Spectator Preview' : 'Scorer (Host)')}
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
                  showToast(next ? 'Viewing Spectator Preview' : 'Back to Scorer Controls');
                }}
                className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white text-xs font-bold transition-colors"
                title={isSpectatorMode ? 'Return to Scorer Controls' : 'Preview as Spectator'}
              >
                {isSpectatorMode ? 'Scorer Controls' : 'Spectator Preview'}
              </button>
            )}
            <button
              onClick={handleOpenPastMatches}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white text-xs font-bold transition-colors flex items-center gap-1"
              title="View Past Match Scorecards"
            >
              <History size={13} />
              <span>Past Matches</span>
            </button>
            <button
              onClick={() => setIsQRModalOpen(true)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-colors"
              title="Share Match QR Code"
            >
              <QrCode size={15} />
            </button>
            <Link
              to={`/live/${matchCode}`}
              target="_blank"
              className="p-1.5 rounded-lg bg-[#00D68F]/20 text-[#00D68F] hover:bg-[#00D68F]/30 transition-colors"
              title="Open Public Spectator View"
            >
              <Eye size={15} />
            </Link>
          </div>
        </div>

        {/* Celebratory Match Result Banner */}
        {matchResult && (
          <div className="bg-gradient-to-r from-amber-500 via-[#00D68F] to-emerald-500 text-black font-black text-xs sm:text-sm py-2.5 px-3 rounded-xl mb-2.5 shadow-xl border border-white/20 text-center flex items-center justify-center gap-2">
            <Trophy size={18} className="text-black shrink-0 animate-bounce" />
            <span>{matchResult}</span>
          </div>
        )}

        {/* Super Over Banner */}
        {isSuperOver && (
          <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 text-white font-black text-xs uppercase py-2 px-3 rounded-xl mb-2.5 shadow-lg flex items-center justify-center gap-1.5 animate-pulse">
            <Flame size={14} />
            <span>SUPER OVER #{superOverNumber} • MAX 1 OVER & 2 WICKETS</span>
          </div>
        )}

        {/* Free Hit Banner */}
        {isFreeHit && (
          <div className="bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white font-black text-xs uppercase py-2 px-3 rounded-xl mb-2.5 shadow-lg flex items-center justify-center gap-1.5 animate-bounce">
            <Zap size={14} />
            <span>⚡ FREE HIT ACTIVE ON THIS BALL ⚡</span>
          </div>
        )}

        {/* Match Header */}
        <div className="bg-[#090d16] rounded-xl p-3 mb-2.5 border border-[#1e293b]">
          <div className="text-sm font-bold text-white flex items-center justify-center gap-2 flex-wrap mb-1">
            <span
              className={!isSpectatorMode ? "cursor-pointer underline decoration-dotted" : ""}
              onClick={() => {
                if (isSpectatorMode) return;
                setRenameTarget('team1');
                setRenameValue(team1);
                setActiveDrawer('RENAME');
              }}
            >
              {currentBattingTeam}
            </span>
            <span className="text-[10px] uppercase font-black bg-blue-600 text-white px-2 py-0.5 rounded-full">
              Batting
            </span>
            <span className="text-gray-500 text-xs">vs</span>
            <span
              className={!isSpectatorMode ? "cursor-pointer underline decoration-dotted text-gray-400" : "text-gray-400"}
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
          <div className="flex items-center justify-between text-xs text-gray-400 font-semibold">
            <span>{isSuperOver ? `Super Over #${superOverNumber}` : `${currentInnings === 1 ? '1st' : '2nd'} Innings`}</span>
            <span>Max: {isSuperOver ? '1' : maxOvers} Overs</span>
          </div>
        </div>

        {/* Main Scoreboard Display */}
        <div className="bg-[#090d16] rounded-xl p-3.5 mb-2.5 border border-[#1e293b]">
          <div className="text-5xl font-black text-[#38bdf8] font-mono leading-none mb-1">
            {runs} / {wickets}
          </div>
          <div className="text-sm font-bold text-gray-300 mb-1.5">
            Overs: <span className="font-mono text-white">{Math.floor(legalBalls / 6)}.{legalBalls % 6}</span> / {isSuperOver ? 1 : maxOvers}
          </div>
          <div className="flex justify-center gap-4 text-xs font-semibold text-gray-400">
            <span>CRR: <b className="text-[#38bdf8] font-mono">{crr}</b></span>
            {currentInnings === 2 && target && (
              <span>RRR: <b className="text-amber-400 font-mono">{rrr}</b></span>
            )}
            <span>Extras: <b className="text-[#38bdf8] font-mono">{extrasTotal}</b></span>
          </div>
        </div>

        {/* 2nd Innings Target Banner */}
        {currentInnings === 2 && target && (
          <div className="bg-[#1e3a5f] border border-blue-500 rounded-xl p-2.5 mb-2.5 text-center">
            <div className="text-xs font-bold text-blue-200">Target: {target}</div>
            <div className="text-xs font-semibold text-white">
              {runs >= target ? (
                `🏆 ${currentBattingTeam} won by ${maxWicketsAllowed - wickets} wickets!`
              ) : (
                `Need ${Math.max(0, target - runs)} runs in ${Math.max(0, totalBallsInMatch - legalBalls)} balls`
              )}
            </div>
          </div>
        )}

        {/* Active Batsmen & Bowler Tracker */}
        <div className="bg-[#090d16] border border-[#1e293b] rounded-xl p-2.5 mb-2.5 text-left text-xs space-y-1.5">
          {/* Batter 1 */}
          <div className="flex justify-between items-center py-1 border-b border-[#1e293b]">
            <div className="flex items-center gap-1">
              <span className={`font-black text-[#38bdf8] ${isBat1Striker ? 'visible' : 'invisible'}`}>*</span>
              <span
                onClick={() => {
                  if (isSpectatorMode) return;
                  setRenameTarget('bat1');
                  setRenameValue(bat1.name);
                  setActiveDrawer('RENAME');
                }}
                className={`font-bold text-white ${!isSpectatorMode ? 'cursor-pointer underline decoration-dotted' : ''}`}
              >
                {bat1.name}
              </span>
            </div>
            <div className="font-mono text-gray-400">
              <b className="text-[#38bdf8]">{bat1.runs}</b> ({bat1.balls}) | 4s:{bat1.fours} 6s:{bat1.sixes} | SR:{bat1.balls > 0 ? ((bat1.runs / bat1.balls) * 100).toFixed(1) : '0.0'}
            </div>
          </div>

          {/* Batter 2 */}
          <div className="flex justify-between items-center py-1 border-b border-[#1e293b]">
            <div className="flex items-center gap-1">
              <span className={`font-black text-[#38bdf8] ${!isBat1Striker ? 'visible' : 'invisible'}`}>*</span>
              <span
                onClick={() => {
                  if (isSpectatorMode) return;
                  setRenameTarget('bat2');
                  setRenameValue(bat2.name);
                  setActiveDrawer('RENAME');
                }}
                className={`font-bold text-white ${!isSpectatorMode ? 'cursor-pointer underline decoration-dotted' : ''}`}
              >
                {bat2.name}
              </span>
            </div>
            <div className="font-mono text-gray-400">
              <b className="text-[#38bdf8]">{bat2.runs}</b> ({bat2.balls}) | 4s:{bat2.fours} 6s:{bat2.sixes} | SR:{bat2.balls > 0 ? ((bat2.runs / bat2.balls) * 100).toFixed(1) : '0.0'}
            </div>
          </div>

          {/* Bowler */}
          <div className="flex justify-between items-center bg-[#0f172a] rounded-lg p-2 mt-1">
            <div>
              <span className="text-[10px] font-black uppercase text-[#38bdf8] mr-1">BOWL:</span>
              <span
                onClick={() => {
                  if (isSpectatorMode) return;
                  setRenameTarget('bowler');
                  setRenameValue(bowler.name);
                  setActiveDrawer('RENAME');
                }}
                className={`font-bold text-white ${!isSpectatorMode ? 'cursor-pointer underline decoration-dotted' : ''}`}
              >
                {bowler.name}
              </span>
            </div>
            <div className="font-mono text-gray-400">
              {Math.floor(bowler.legalBalls / 6)}.{bowler.legalBalls % 6} ov | {bowler.runsConceded} r | <b className="text-[#38bdf8]">{bowler.wickets}</b> w
            </div>
          </div>
        </div>

        {/* Current Over Live Ribbon with Over Sum */}
        <div className="bg-[#090d16] rounded-xl p-2.5 mb-2.5 border border-[#1e293b]">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-black uppercase text-gray-400">
              Current Over (Over {Math.floor(legalBalls / 6) + 1})
            </span>
            <span className="bg-[#1e293b] text-[#38bdf8] font-black text-xs px-2 py-0.5 rounded-full border border-[#334155]">
              Over Sum: {currentOverSum} Runs
            </span>
          </div>
          <div className="flex gap-1.5 flex-wrap items-center min-h-[28px]">
            {currentOverDeliveries.length === 0 ? (
              <span className="text-xs text-gray-500 italic">Waiting for delivery...</span>
            ) : (
              currentOverDeliveries.map((del, idx) => (
                <BallBadge key={idx} badge={del.label} isFreeHit={del.isFreeHit} size="sm" />
              ))
            )}
          </div>
        </div>

        {/* Drawers: Past Matches */}
        {activeDrawer === 'PAST_MATCHES' && (
          <div className="bg-[#0f172a] border-2 border-[#38bdf8] rounded-xl p-3 mb-2.5 text-left space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-black uppercase text-[#38bdf8]">
                Match History & Load Past Scorecards
              </span>
              <button onClick={() => setActiveDrawer(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={searchCodeInput}
                onChange={(e) => setSearchCodeInput(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="ENTER 6-CHAR MATCH ID"
                maxLength={6}
                className="flex-1 px-3 py-1.5 bg-[#1e293b] border border-gray-600 rounded-lg text-xs font-mono font-bold text-white uppercase"
              />
              <button
                onClick={() => { if (searchCodeInput) handleLoadSelectedMatch(searchCodeInput); }}
                className="px-3 py-1.5 bg-[#00D68F] text-black font-black text-xs rounded-lg"
              >
                Load
              </button>
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1.5 pt-1">
              {pastMatchesList.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-2">No previously saved matches found.</p>
              ) : (
                pastMatchesList.map(pm => (
                  <button
                    key={pm.id}
                    onClick={() => handleLoadSelectedMatch(pm.matchCode)}
                    className="w-full text-left p-2 rounded-lg bg-[#1e293b] hover:bg-[#334155] border border-gray-700 flex justify-between items-center text-xs"
                  >
                    <div>
                      <span className="font-bold text-white block">{pm.teamAName} vs {pm.teamBName}</span>
                      <span className="text-[10px] text-gray-400">{pm.resultSummary || `${pm.format} • ${pm.status}`}</span>
                    </div>
                    <span className="font-mono font-black text-[#38bdf8]">{pm.matchCode}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Drawers: No Ball */}
        {activeDrawer === 'NO_BALL' && (
          <div className="bg-[#0f172a] border-2 border-red-500 rounded-xl p-3 mb-2.5 text-left">
            <div className="flex justify-between items-center text-xs font-black uppercase text-red-400 mb-2">
              <span>No-Ball (1 Run + Bat Runs) → Free Hit</span>
              <button onClick={() => setActiveDrawer(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                <button
                  key={r}
                  onClick={() => recordDelivery({ runsBat: r, extraType: 'NO_BALL', runsExtras: 1 })}
                  className="py-2.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 font-bold text-xs border border-red-500/40"
                >
                  {r === 0 ? 'NB' : `NB+${r}`} ({r + 1})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drawers: Wide */}
        {activeDrawer === 'WIDE' && (
          <div className="bg-[#0f172a] border-2 border-amber-500 rounded-xl p-3 mb-2.5 text-left">
            <div className="flex justify-between items-center text-xs font-black uppercase text-amber-400 mb-2">
              <span>Wide Ball (WD)</span>
              <button onClick={() => setActiveDrawer(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((w) => (
                <button
                  key={w}
                  onClick={() => recordDelivery({ runsBat: 0, extraType: 'WIDE', runsExtras: w })}
                  className="py-2.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 font-bold text-xs border border-amber-500/40"
                >
                  {w === 1 ? 'WD' : `WD+${w - 1}`} ({w})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drawers: Byes */}
        {activeDrawer === 'BYES' && (
          <div className="bg-[#0f172a] border-2 border-purple-500 rounded-xl p-3 mb-2.5 text-left">
            <div className="flex justify-between items-center text-xs font-black uppercase text-purple-400 mb-2">
              <span>Byes & Leg Byes</span>
              <button onClick={() => setActiveDrawer(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((b) => (
                <button
                  key={`b-${b}`}
                  onClick={() => recordDelivery({ runsBat: 0, extraType: 'BYE', runsExtras: b })}
                  className="py-2 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 font-bold text-xs border border-purple-500/40"
                >
                  Bye {b}
                </button>
              ))}
              {[1, 2, 3, 4].map((lb) => (
                <button
                  key={`lb-${lb}`}
                  onClick={() => recordDelivery({ runsBat: 0, extraType: 'LEG_BYE', runsExtras: lb })}
                  className="py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 font-bold text-xs border border-indigo-500/40"
                >
                  LB {lb}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drawers: Rename */}
        {activeDrawer === 'RENAME' && (
          <div className="bg-[#0f172a] border-2 border-[#38bdf8] rounded-xl p-3 mb-2.5 text-left">
            <div className="flex justify-between items-center text-xs font-black uppercase text-[#38bdf8] mb-2">
              <span>Rename {renameTarget.toUpperCase()}</span>
              <button onClick={() => setActiveDrawer(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                autoFocus
                className="flex-1 px-3 py-2 bg-[#1e293b] border border-[#475569] rounded-lg text-white text-xs font-semibold"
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
                className="px-4 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs rounded-lg"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {/* Drawers: Settings */}
        {activeDrawer === 'SETTINGS' && (
          <div className="bg-[#0f172a] border-2 border-[#38bdf8] rounded-xl p-3 mb-2.5 text-left space-y-2">
            <div className="flex justify-between items-center text-xs font-black uppercase text-[#38bdf8]">
              <span>Match Settings</span>
              <button onClick={() => setActiveDrawer(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-gray-400 block mb-1">Team 1</label>
                <input
                  type="text"
                  value={team1}
                  onChange={(e) => setTeam1(e.target.value)}
                  className="w-full p-2 bg-[#1e293b] rounded border border-gray-600 text-white"
                />
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Team 2</label>
                <input
                  type="text"
                  value={team2}
                  onChange={(e) => setTeam2(e.target.value)}
                  className="w-full p-2 bg-[#1e293b] rounded border border-gray-600 text-white"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="text-gray-400 block mb-1">Maximum Overs</label>
              <input
                type="number"
                value={maxOvers}
                onChange={(e) => setMaxOvers(parseInt(e.target.value, 10) || 20)}
                className="w-full p-2 bg-[#1e293b] rounded border border-gray-600 text-white font-mono"
              />
            </div>
            <button
              onClick={() => { setActiveDrawer(null); showToast('Settings applied'); }}
              className="w-full py-2 bg-[#0284c7] text-white font-bold text-xs rounded-lg mt-2"
            >
              Apply Settings
            </button>
          </div>
        )}

        {/* Scoring Keypad (Scorer Mode Only) vs Live Broadcast Ribbon (Spectator Mode) */}
        {isSpectatorMode ? (
          <div className="relative overflow-hidden bg-gradient-to-r from-[#0d1627] via-[#0a101f] to-[#0d1627] border border-[#1e293b] rounded-2xl p-3.5 sm:p-4 mb-3 shadow-xl">
            {/* Top row: Status header */}
            <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5 pb-2.5 border-b border-[#1e293b]">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00D68F] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00D68F]"></span>
                </span>
                <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                  Live Spectator Broadcast
                </span>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Read-Only Mode
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-400">
                <Radio size={12} className="text-[#00D68F] animate-pulse" />
                <span>Live Cloud Synced</span>
              </div>
            </div>

            <p className="text-[11px] text-gray-300 mb-3 text-left">
              Watching live scores, ball-by-ball commentary, and full both-innings scorecards in real-time. Scoring controls are restricted to the match scorer.
            </p>

            {/* Action buttons grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                onClick={handleWhatsAppShare}
                className="w-full py-2.5 px-3 rounded-xl bg-[#25D366]/20 hover:bg-[#25D366]/30 text-[#25D366] border border-[#25D366]/40 text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95"
              >
                <Share2 size={14} />
                <span>Share Scorecard</span>
              </button>
              <button
                onClick={() => setIsQRModalOpen(true)}
                className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-gray-200 border border-white/15 text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95"
              >
                <QrCode size={14} />
                <span>Match QR</span>
              </button>
              <button
                onClick={async () => {
                  if (matchCode) {
                    const m = await fetchMatchByCode(matchCode);
                    if (m) loadMatchIntoState(m);
                    showToast('Scorecard Updated!');
                  }
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-[#38bdf8]/20 hover:bg-[#38bdf8]/30 text-[#38bdf8] border border-[#38bdf8]/40 text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95"
              >
                <RefreshCw size={14} />
                <span>Refresh Live Score</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Standard Bat Runs Grid */}
            <div className="grid grid-cols-6 gap-1.5 mb-2">
              <button onClick={() => recordDelivery({ runsBat: 0 })} className="py-3 rounded-lg bg-[#334155] hover:bg-[#475569] text-white font-bold text-sm">0</button>
              <button onClick={() => recordDelivery({ runsBat: 1 })} className="py-3 rounded-lg bg-[#334155] hover:bg-[#475569] text-white font-bold text-sm">1</button>
              <button onClick={() => recordDelivery({ runsBat: 2 })} className="py-3 rounded-lg bg-[#334155] hover:bg-[#475569] text-white font-bold text-sm">2</button>
              <button onClick={() => recordDelivery({ runsBat: 3 })} className="py-3 rounded-lg bg-[#334155] hover:bg-[#475569] text-white font-bold text-sm">3</button>
              <button onClick={() => recordDelivery({ runsBat: 4 })} className="py-3 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-black text-sm">4</button>
              <button onClick={() => recordDelivery({ runsBat: 6 })} className="py-3 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-sm">6</button>
            </div>

            {/* Advanced Extras Row */}
            <div className="grid grid-cols-3 gap-1.5 mb-2">
              <button onClick={() => setActiveDrawer(activeDrawer === 'NO_BALL' ? null : 'NO_BALL')} className="py-2.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white font-bold text-xs">No Ball (NB)</button>
              <button onClick={() => setActiveDrawer(activeDrawer === 'WIDE' ? null : 'WIDE')} className="py-2.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white font-bold text-xs">Wide (WD)</button>
              <button onClick={() => setActiveDrawer(activeDrawer === 'BYES' ? null : 'BYES')} className="py-2.5 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs">Byes / LB</button>
            </div>

            {/* Wicket Button with Strict 11-Player Rule */}
            <button
              onClick={() => {
                if (matchResult) {
                  showToast('Match is already completed!');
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
                  // ALL OUT: Do not prompt for 12th batter
                  recordDelivery({
                    isWicket: true,
                    wicketType: 'BOWLED',
                    incomingDismissedList: updatedDismissedList
                  });
                  showToast('ALL OUT!');
                } else {
                  const nextBatter = prompt('Wicket! Enter new incoming batter name:', `Batter ${currentDismissedCount + 3}`);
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
              className="w-full py-3 mb-2 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-sm shadow-md"
            >
              Wicket! (W)
            </button>

            {/* Control Buttons */}
            <div className="grid grid-cols-3 gap-1.5 mb-3 text-xs">
              <button onClick={() => setIsBat1Striker(prev => !prev)} className="py-2.5 rounded-lg bg-[#334155] hover:bg-[#475569] text-gray-200 font-bold">Swap Strike</button>
              <button onClick={handleUndo} className="py-2.5 rounded-lg bg-[#334155] hover:bg-[#475569] text-gray-200 font-bold">Undo</button>
              <button onClick={handleWhatsAppShare} className="py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-bold">WhatsApp Share</button>
              <button onClick={handleSwitchInnings} className="py-2.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold">{currentInnings === 1 ? 'End Innings' : 'Finish Match'}</button>
              <button onClick={() => setActiveDrawer('SETTINGS')} className="py-2.5 rounded-lg bg-[#334155] hover:bg-[#475569] text-gray-200 font-bold">Settings</button>
              <button onClick={() => { if (window.confirm('Reset this match to zero?')) createNewCleanMatch(team1, team2, maxOvers); }} className="py-2.5 rounded-lg bg-[#334155] hover:bg-[#475569] text-gray-200 font-bold">Reset</button>
              <button onClick={handleStartSuperOver} className="col-span-3 py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white font-black">🔥 Start Super Over (Tie-Breaker Mode)</button>
            </div>
          </>
        )}

        {/* Complete Over-by-Over History Log */}
        <div className="bg-[#090d16] border border-[#1e293b] rounded-xl p-3 text-left mb-3">
          <div className="flex justify-between items-center text-xs font-black uppercase text-gray-400 mb-2">
            <span>Complete Over-by-Over Record</span>
            <span className="text-[#38bdf8]">{completedOvers.length} Overs Completed</span>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {completedOvers.length === 0 ? (
              <div className="text-xs text-gray-500 text-center py-2">
                Every completed over's breakdown and total sum will appear here.
              </div>
            ) : (
              completedOvers.map((ov, i) => (
                <div key={i} className="bg-[#131c2e] border border-[#1e293b] rounded-lg p-2 text-xs">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-bold text-white">Over {ov.overNum} <span className="text-gray-400 font-normal">({ov.bowlerName})</span></span>
                    <span className="bg-[#0f172a] text-[#38bdf8] font-bold px-2 py-0.5 rounded-full text-[10px]">Over Sum: {ov.overSum} | End: {ov.teamScoreAtEnd}</span>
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
        <div className="bg-[#090d16] border border-[#1e293b] rounded-xl p-3 text-left">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-3">
            <span className="text-xs font-black uppercase text-gray-300">
              Full Scorecard — Both Innings
            </span>

            {/* Innings Toggle Buttons */}
            <div className="flex items-center gap-1 bg-[#131c2e] p-1 rounded-lg border border-[#334155] text-[10px] font-bold">
              <button
                onClick={() => setScorecardView('INN1')}
                className={`px-2 py-1 rounded transition-colors ${scorecardView === 'INN1' ? 'bg-[#00D68F] text-black font-black' : 'text-gray-400 hover:text-white'}`}
              >
                1st Inn
              </button>
              <button
                onClick={() => setScorecardView('INN2')}
                className={`px-2 py-1 rounded transition-colors ${scorecardView === 'INN2' ? 'bg-[#00D68F] text-black font-black' : 'text-gray-400 hover:text-white'}`}
              >
                2nd Inn
              </button>
              <button
                onClick={() => setScorecardView('BOTH')}
                className={`px-2 py-1 rounded transition-colors ${scorecardView === 'BOTH' ? 'bg-[#38bdf8] text-black font-black' : 'text-gray-400 hover:text-white'}`}
              >
                Both Innings
              </button>
            </div>
          </div>

          {/* VIEW 1: 1st Innings Scorecard */}
          {(scorecardView === 'INN1' || scorecardView === 'BOTH') && (
            <div className="mb-6 p-2.5 rounded-lg bg-[#0f172a] border border-[#1e293b] space-y-2">
              <div className="flex justify-between items-center text-xs font-black text-[#38bdf8] border-b border-[#334155] pb-1">
                <span>1ST INNINGS: {currentInnings === 1 ? currentBattingTeam : (innings1Data?.teamName || team1)}</span>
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
                  <tr className="text-gray-400 text-[10px] uppercase border-b border-[#334155]">
                    <th className="text-left py-1">Batter</th>
                    <th className="py-1">Dismissal</th>
                    <th className="py-1">R</th>
                    <th className="py-1">B</th>
                    <th className="py-1">4s</th>
                    <th className="py-1">6s</th>
                    <th className="py-1">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b] font-mono text-gray-200">
                  {currentInnings === 1 ? (
                    <>
                      {wickets >= maxWicketsAllowed ? (
                        <tr className="font-bold text-white">
                          <td className="text-left py-1.5 font-sans">
                            {isBat1Striker ? bat2.name : bat1.name} *
                          </td>
                          <td className="text-left py-1.5 font-sans text-gray-400 text-[10px]">not out</td>
                          <td>{isBat1Striker ? bat2.runs : bat1.runs}</td>
                          <td className="text-gray-400">{isBat1Striker ? bat2.balls : bat1.balls}</td>
                          <td className="text-gray-400">{isBat1Striker ? bat2.fours : bat1.fours}</td>
                          <td className="text-gray-400">{isBat1Striker ? bat2.sixes : bat1.sixes}</td>
                          <td className="text-[#38bdf8]">
                            {(isBat1Striker ? bat2.balls : bat1.balls) > 0 ? (((isBat1Striker ? bat2.runs : bat1.runs) / (isBat1Striker ? bat2.balls : bat1.balls)) * 100).toFixed(1) : '0.0'}
                          </td>
                        </tr>
                      ) : (
                        <>
                          <tr className="font-bold text-white">
                            <td className="text-left py-1.5 font-sans">{bat1.name} {isBat1Striker ? '*' : ''}</td>
                            <td className="text-left py-1.5 font-sans text-[#00D68F] text-[10px]">batting</td>
                            <td>{bat1.runs}</td>
                            <td className="text-gray-400">{bat1.balls}</td>
                            <td className="text-gray-400">{bat1.fours}</td>
                            <td className="text-gray-400">{bat1.sixes}</td>
                            <td className="text-[#38bdf8]">{bat1.balls > 0 ? ((bat1.runs / bat1.balls) * 100).toFixed(1) : '0.0'}</td>
                          </tr>
                          <tr className="font-bold text-white">
                            <td className="text-left py-1.5 font-sans">{bat2.name} {!isBat1Striker ? '*' : ''}</td>
                            <td className="text-left py-1.5 font-sans text-[#00D68F] text-[10px]">batting</td>
                            <td>{bat2.runs}</td>
                            <td className="text-gray-400">{bat2.balls}</td>
                            <td className="text-gray-400">{bat2.fours}</td>
                            <td className="text-gray-400">{bat2.sixes}</td>
                            <td className="text-[#38bdf8]">{bat2.balls > 0 ? ((bat2.runs / bat2.balls) * 100).toFixed(1) : '0.0'}</td>
                          </tr>
                        </>
                      )}
                      {dismissedBatsmen.map((db, idx) => (
                        <tr key={idx} className="text-gray-400">
                          <td className="text-left py-1 font-sans">{db.name}</td>
                          <td className="text-left py-1 font-sans text-red-400 text-[10px]">{db.howOut || 'out'}</td>
                          <td>{db.runs}</td>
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
                        <td className="text-left py-1.5 font-sans font-bold text-white">{b.name}</td>
                        <td className="text-left py-1.5 font-sans text-gray-400 text-[10px]">{b.howOut || 'not out'}</td>
                        <td>{b.runs}</td>
                        <td className="text-gray-400">{b.balls}</td>
                        <td className="text-gray-400">{b.fours || 0}</td>
                        <td className="text-gray-400">{b.sixes || 0}</td>
                        <td className="text-[#38bdf8]">{b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Bowling 1 */}
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="text-gray-400 text-[10px] uppercase border-b border-[#334155]">
                    <th className="text-left py-1">Bowler</th>
                    <th className="py-1">O</th>
                    <th className="py-1">R</th>
                    <th className="py-1">W</th>
                    <th className="py-1">Econ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b] font-mono text-gray-200">
                  {currentInnings === 1 ? (
                    currentInningsBowlers.map((bw, idx) => (
                      <tr key={idx}>
                        <td className="text-left py-1.5 font-sans font-bold text-white">
                          {bw.name} {bw.name === bowler.name ? '(current)' : ''}
                        </td>
                        <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                        <td>{bw.runsConceded}</td>
                        <td className="text-[#38bdf8] font-bold">{bw.wickets}</td>
                        <td>{bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00'}</td>
                      </tr>
                    ))
                  ) : (
                    innings1Data?.bowlingCard?.map((bw, idx) => (
                      <tr key={idx}>
                        <td className="text-left py-1.5 font-sans font-bold text-white">{bw.name}</td>
                        <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                        <td>{bw.runsConceded}</td>
                        <td className="text-[#38bdf8] font-bold">{bw.wickets}</td>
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
            <div className="p-2.5 rounded-lg bg-[#0f172a] border border-[#1e293b] space-y-2">
              <div className="flex justify-between items-center text-xs font-black text-[#00D68F] border-b border-[#334155] pb-1">
                <span>2ND INNINGS: {innings2Data ? innings2Data.teamName : (currentInnings === 2 ? currentBattingTeam : currentBowlingTeam)}</span>
                <span>
                  {innings2Data
                    ? `${innings2Data.runs}/${innings2Data.wickets} (${Math.floor(innings2Data.legalBalls / 6)}.${innings2Data.legalBalls % 6} ov)`
                    : currentInnings === 2
                    ? `${runs}/${wickets} (${Math.floor(legalBalls / 6)}.${legalBalls % 6} ov)`
                    : (target ? `Target: ${target} runs` : 'Yet to Bat')
                  }
                </span>
              </div>

              {currentInnings === 2 || innings2Data ? (
                <>
                  {/* Current Batting Table (2nd Innings) */}
                  <table className="w-full text-xs text-right mb-3">
                    <thead>
                      <tr className="text-gray-400 text-[10px] uppercase border-b border-[#334155]">
                        <th className="text-left py-1">Batter</th>
                        <th className="py-1">Status</th>
                        <th className="py-1">R</th>
                        <th className="py-1">B</th>
                        <th className="py-1">4s</th>
                        <th className="py-1">6s</th>
                        <th className="py-1">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#131c2e] font-mono text-gray-200">
                      {innings2Data?.battingCard ? (
                        innings2Data.battingCard.map((b, idx) => (
                          <tr key={idx}>
                            <td className="text-left py-1.5 font-sans font-bold text-white">{b.name}</td>
                            <td className="text-left py-1.5 font-sans text-gray-400 text-[10px]">{b.howOut || 'not out'}</td>
                            <td>{b.runs}</td>
                            <td className="text-gray-400">{b.balls}</td>
                            <td className="text-gray-400">{b.fours || 0}</td>
                            <td className="text-gray-400">{b.sixes || 0}</td>
                            <td className="text-[#38bdf8]">{b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0'}</td>
                          </tr>
                        ))
                      ) : (
                        <>
                          {wickets >= maxWicketsAllowed ? (
                            <tr className="font-bold text-white">
                              <td className="text-left py-1.5 font-sans">
                                {isBat1Striker ? bat2.name : bat1.name} *
                              </td>
                              <td className="text-left py-1.5 font-sans text-gray-400 text-[10px]">not out</td>
                              <td>{isBat1Striker ? bat2.runs : bat1.runs}</td>
                              <td className="text-gray-400">{isBat1Striker ? bat2.balls : bat1.balls}</td>
                              <td className="text-gray-400">{isBat1Striker ? bat2.fours : bat1.fours}</td>
                              <td className="text-gray-400">{isBat1Striker ? bat2.sixes : bat1.sixes}</td>
                              <td className="text-[#38bdf8]">
                                {(isBat1Striker ? bat2.balls : bat1.balls) > 0 ? (((isBat1Striker ? bat2.runs : bat1.runs) / (isBat1Striker ? bat2.balls : bat1.balls)) * 100).toFixed(1) : '0.0'}
                              </td>
                            </tr>
                          ) : (
                            <>
                              <tr className="font-bold text-white">
                                <td className="text-left py-1.5 font-sans">{bat1.name} {isBat1Striker ? '*' : ''}</td>
                                <td className="text-left py-1.5 font-sans text-[#00D68F] text-[10px]">batting</td>
                                <td>{bat1.runs}</td>
                                <td className="text-gray-400">{bat1.balls}</td>
                                <td className="text-gray-400">{bat1.fours}</td>
                                <td className="text-gray-400">{bat1.sixes}</td>
                                <td className="text-[#38bdf8]">{bat1.balls > 0 ? ((bat1.runs / bat1.balls) * 100).toFixed(1) : '0.0'}</td>
                              </tr>
                              <tr className="font-bold text-white">
                                <td className="text-left py-1.5 font-sans">{bat2.name} {!isBat1Striker ? '*' : ''}</td>
                                <td className="text-left py-1.5 font-sans text-[#00D68F] text-[10px]">batting</td>
                                <td>{bat2.runs}</td>
                                <td className="text-gray-400">{bat2.balls}</td>
                                <td className="text-gray-400">{bat2.fours}</td>
                                <td className="text-gray-400">{bat2.sixes}</td>
                                <td className="text-[#38bdf8]">{bat2.balls > 0 ? ((bat2.runs / bat2.balls) * 100).toFixed(1) : '0.0'}</td>
                              </tr>
                            </>
                          )}
                          {dismissedBatsmen.map((db, idx) => (
                            <tr key={idx} className="text-gray-400">
                              <td className="text-left py-1 font-sans">{db.name}</td>
                              <td className="text-left py-1 font-sans text-red-400 text-[10px]">{db.howOut || 'out'}</td>
                              <td>{db.runs}</td>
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
                      <tr className="text-gray-400 text-[10px] uppercase border-b border-[#334155]">
                        <th className="text-left py-1">Bowler</th>
                        <th className="py-1">O</th>
                        <th className="py-1">R</th>
                        <th className="py-1">W</th>
                        <th className="py-1">Econ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#131c2e] font-mono text-gray-200">
                      {innings2Data?.bowlingCard ? (
                        innings2Data.bowlingCard.map((bw, idx) => (
                          <tr key={idx}>
                            <td className="text-left py-1.5 font-sans font-bold text-white">{bw.name}</td>
                            <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                            <td>{bw.runsConceded}</td>
                            <td className="text-[#38bdf8] font-bold">{bw.wickets}</td>
                            <td>{bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00'}</td>
                          </tr>
                        ))
                      ) : (
                        currentInningsBowlers.map((bw, idx) => (
                          <tr key={idx}>
                            <td className="text-left py-1.5 font-sans font-bold text-white">
                              {bw.name} {bw.name === bowler.name ? '(current)' : ''}
                            </td>
                            <td>{Math.floor(bw.legalBalls / 6)}.{bw.legalBalls % 6}</td>
                            <td>{bw.runsConceded}</td>
                            <td className="text-[#38bdf8] font-bold">{bw.wickets}</td>
                            <td>{bw.legalBalls > 0 ? ((bw.runsConceded / bw.legalBalls) * 6).toFixed(2) : '0.00'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </>
              ) : (
                <div className="py-6 text-center text-xs text-gray-400 bg-[#0b1120] rounded-lg border border-[#1e293b]">
                  <p className="font-bold text-gray-300 mb-1">2nd Innings Lineup: {currentBowlingTeam}</p>
                  <p className="text-[11px] text-gray-500">
                    Batting lineup will activate once 1st Innings is completed or target is posted.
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

import { neon } from '@neondatabase/serverless';

const NEON_DB_URL = 'postgresql://neondb_owner:npg_6kodxbmDT9rR@ep-proud-forest-bdeyorv3.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require';

let sqlClient = null;
try {
  sqlClient = neon(NEON_DB_URL);
} catch (err) {
  console.warn('Neon SQL initialization fallback:', err);
}

// 6-Character Unique Match Code Generator (no confusing 0, O, 1, I)
export function generateUniqueMatchCode() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Generate Secret Creator Scorer Token
export function generateCreatorToken() {
  return 'sec_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

// Check if current browser user is the creator of this match
export function isMatchCreator(matchCode, recordCreatorToken = null) {
  if (!matchCode) return false;
  const clean = matchCode.trim().toUpperCase();
  const stored = localStorage.getItem('SCOREIFY_CREATOR_' + clean);
  if (!stored) return false;
  if (recordCreatorToken) return stored === recordCreatorToken;
  return true;
}

// Local Storage Database Helpers
const LOCAL_DB_KEY = 'SCOREIFY_MATCHES_DATABASE_V2';

export function getLocalMatches() {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

export function purgeLocalDemoData() {
  try {
    const localDb = getLocalMatches();
    let modified = false;
    for (const [code, m] of Object.entries(localDb)) {
      const a = (m.teamAName || '').trim().toLowerCase();
      const b = (m.teamBName || '').trim().toLowerCase();
      const isDemo = !m.matchCode || code === 'MATCH' || code === 'QCTQFB' || code === 'VTTJ5A' ||
        a === 'team 1' || b === 'team 2' ||
        a === 'a' || b === 'b' ||
        a.length <= 1 || b.length <= 1 ||
        a === 'test' || b === 'test' ||
        (a === 'two' && b === 'one');
      if (isDemo) {
        delete localDb[code];
        modified = true;
      }
    }
    if (modified) {
      localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(localDb));
    }
  } catch (e) {}
}

export function saveLocalMatch(match) {
  try {
    const db = getLocalMatches();
    db[match.matchCode] = {
      ...match,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('Local DB write error:', e);
  }
}

// Create and Store a New Match in Neon DB + Local Storage
export async function createAndSaveMatch({
  teamAName = '',
  teamBName = '',
  totalOvers = 20,
  format = 'T20',
  venue = 'Club Ground'
}) {
  const matchCode = generateUniqueMatchCode();
  const id = `match_${Date.now()}_${matchCode}`;
  const tA = teamAName.trim() || 'Team A';
  const tB = teamBName.trim() || 'Team B';
  const title = `${tA} vs ${tB}`;
  const creatorToken = generateCreatorToken();

  // Save creator authorization token to browser
  localStorage.setItem('SCOREIFY_CREATOR_' + matchCode, creatorToken);

  const initialStateJson = {
    team1: tA,
    team2: tB,
    maxOvers: Number(totalOvers),
    currentInnings: 1,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extrasTotal: 0,
    target: null,
    isFreeHit: false,
    isSuperOver: false,
    superOverNumber: 0,
    bat1: { name: `${tA} Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' },
    bat2: { name: `${tA} Non-Striker`, runs: 0, balls: 0, fours: 0, sixes: 0, howOut: 'not out' },
    isBat1Striker: true,
    bowler: { name: `${tB} Bowler`, legalBalls: 0, runsConceded: 0, wickets: 0 },
    bowlersMap: { [`${tB} Bowler`]: { name: `${tB} Bowler`, legalBalls: 0, runsConceded: 0, wickets: 0 } },
    currentOverDeliveries: [],
    completedOvers: [],
    dismissedBatsmen: [],
    innings1Data: null,
    innings2Data: null,
    matchResult: ''
  };

  const matchRecord = {
    id,
    matchCode,
    creatorToken,
    title,
    teamAName: tA,
    teamBName: tB,
    totalOvers: Number(totalOvers),
    format,
    venue,
    status: 'LIVE',
    currentInnings: 1,
    currentRuns: 0,
    currentWickets: 0,
    currentLegalBalls: 0,
    currentExtras: 0,
    target: null,
    isFreeHit: false,
    isSuperOver: false,
    superOverNumber: 0,
    activeStriker: initialStateJson.bat1.name,
    activeNonStriker: initialStateJson.bat2.name,
    activeBowler: initialStateJson.bowler.name,
    stateJson: initialStateJson,
    createdAt: new Date().toISOString()
  };

  // Always save locally first for instant zero-latency UI
  saveLocalMatch(matchRecord);

  // Sync to Neon PostgreSQL
  if (sqlClient) {
    try {
      await sqlClient.query(
        `INSERT INTO "Match" (
          "id", "matchCode", "title", "teamAName", "teamBName", "format", "totalOvers",
          "venue", "status", "currentInnings", "currentRuns", "currentWickets",
          "currentLegalBalls", "currentExtras", "stateJson", "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, NOW(), NOW()
        ) ON CONFLICT ("matchCode") DO NOTHING`,
        [
          id, matchCode, title, tA, tB, format, Number(totalOvers),
          venue, 'LIVE', 1, 0, 0, 0, 0, JSON.stringify(initialStateJson)
        ]
      );
      console.log(`✅ Match ${matchCode} stored in Neon PostgreSQL database`);
    } catch (dbErr) {
      console.warn('Neon DB async sync notice:', dbErr.message);
    }
  }

  return matchRecord;
}

// Update Match Live Score & Full Ball-by-Ball State in Neon DB + Local Storage
export async function updateMatchScore(matchCode, scoreUpdate) {
  if (!matchCode) return;

  // Local update
  const localDb = getLocalMatches();
  localDb[matchCode] = {
    ...(localDb[matchCode] || { matchCode }),
    ...scoreUpdate,
    ...(scoreUpdate.stateJson || {}),
    updatedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(localDb));
  } catch (e) {}

  // Neon DB update
  if (sqlClient) {
    try {
      const fields = [];
      const values = [];
      let idx = 1;

      if (scoreUpdate.currentRuns !== undefined) {
        fields.push(`"currentRuns" = $${idx++}`);
        values.push(scoreUpdate.currentRuns);
      }
      if (scoreUpdate.currentWickets !== undefined) {
        fields.push(`"currentWickets" = $${idx++}`);
        values.push(scoreUpdate.currentWickets);
      }
      if (scoreUpdate.currentLegalBalls !== undefined) {
        fields.push(`"currentLegalBalls" = $${idx++}`);
        values.push(scoreUpdate.currentLegalBalls);
      }
      if (scoreUpdate.currentExtras !== undefined) {
        fields.push(`"currentExtras" = $${idx++}`);
        values.push(scoreUpdate.currentExtras);
      }
      if (scoreUpdate.currentInnings !== undefined) {
        fields.push(`"currentInnings" = $${idx++}`);
        values.push(scoreUpdate.currentInnings);
      }
      if (scoreUpdate.status !== undefined) {
        fields.push(`"status" = $${idx++}`);
        values.push(scoreUpdate.status);
      }
      if (scoreUpdate.target !== undefined) {
        fields.push(`"target" = $${idx++}`);
        values.push(scoreUpdate.target);
      }
      if (scoreUpdate.isFreeHit !== undefined) {
        fields.push(`"isFreeHit" = $${idx++}`);
        values.push(!!scoreUpdate.isFreeHit);
      }
      if (scoreUpdate.isSuperOver !== undefined) {
        fields.push(`"isSuperOver" = $${idx++}`);
        values.push(!!scoreUpdate.isSuperOver);
      }
      if (scoreUpdate.superOverNumber !== undefined) {
        fields.push(`"superOverNumber" = $${idx++}`);
        values.push(scoreUpdate.superOverNumber);
      }
      if (scoreUpdate.resultSummary !== undefined) {
        fields.push(`"resultSummary" = $${idx++}`);
        values.push(scoreUpdate.resultSummary);
      }
      if (scoreUpdate.stateJson !== undefined) {
        fields.push(`"stateJson" = $${idx++}::jsonb`);
        values.push(JSON.stringify(scoreUpdate.stateJson));
      }

      if (fields.length > 0) {
        fields.push(`"updatedAt" = NOW()`);
        values.push(matchCode);
        await sqlClient.query(
          `UPDATE "Match" SET ${fields.join(', ')} WHERE "matchCode" = $${idx}`,
          values
        );
      }
    } catch (e) {
      console.warn('Neon score sync notice:', e.message);
    }
  }
}

// Fetch a Match Record by 6-character Match ID
export async function fetchMatchByCode(matchCode) {
  if (!matchCode) return null;
  const cleanCode = matchCode.trim().toUpperCase();

  // 1. Try Neon PostgreSQL
  if (sqlClient) {
    try {
      const rows = await sqlClient.query(
        `SELECT * FROM "Match" WHERE "matchCode" = $1 LIMIT 1`,
        [cleanCode]
      );
      if (rows && rows.length > 0) {
        const m = rows[0];
        let parsedState = {};
        if (m.stateJson) {
          parsedState = typeof m.stateJson === 'string' ? JSON.parse(m.stateJson) : m.stateJson;
        }
        const local = getLocalMatches()[cleanCode] || {};
        return {
          ...local,
          ...parsedState,
          ...m,
          stateJson: parsedState,
          matchCode: cleanCode
        };
      }
    } catch (e) {
      console.warn('Neon match fetch fallback:', e.message);
    }
  }

  // 2. Fallback to Local Storage Database
  const localDb = getLocalMatches();
  if (localDb[cleanCode]) {
    return localDb[cleanCode];
  }

  return null;
}

// Fetch All Match Records from Database (Filtered to exclude raw demo data)
export async function fetchAllMatches() {
  const matchesMap = {};

  // Purge any raw demo records from local storage
  purgeLocalDemoData();

  // Helper validator to exclude dummy/demo test matches
  const isValidMatch = (m) => {
    if (!m || !m.matchCode) return false;
    const a = (m.teamAName || '').trim().toLowerCase();
    const b = (m.teamBName || '').trim().toLowerCase();
    if (a.length <= 1 || b.length <= 1) return false;
    if (a === 'team 1' || b === 'team 2') return false;
    if (a === 'a' && b === 'b') return false;
    if (a === 'two' && b === 'one') return false;
    if (m.matchCode === 'QCTQFB' || m.matchCode === 'VTTJ5A' || m.matchCode === 'MATCH') return false;
    return true;
  };

  // 1. Load from local database first (genuine matches only)
  const localDb = getLocalMatches();
  Object.values(localDb).forEach(m => {
    if (isValidMatch(m)) {
      matchesMap[m.matchCode] = m;
    }
  });

  // 2. Merge from Neon PostgreSQL (genuine matches only)
  if (sqlClient) {
    try {
      const rows = await sqlClient.query(
        `SELECT "id", "matchCode", "title", "teamAName", "teamBName", "totalOvers", "status", "currentRuns", "currentWickets", "currentLegalBalls", "createdAt" 
         FROM "Match" 
         WHERE "teamAName" != 'Team 1' AND "teamBName" != 'Team 2' AND "matchCode" NOT IN ('QCTQFB', 'VTTJ5A', 'MATCH')
         ORDER BY "createdAt" DESC LIMIT 30`
      );
      if (rows && rows.length > 0) {
        rows.forEach(r => {
          if (isValidMatch(r)) {
            matchesMap[r.matchCode] = {
              ...(matchesMap[r.matchCode] || {}),
              ...r
            };
          }
        });
      }
    } catch (e) {
      console.warn('Neon all matches fetch fallback:', e.message);
    }
  }

  return Object.values(matchesMap).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

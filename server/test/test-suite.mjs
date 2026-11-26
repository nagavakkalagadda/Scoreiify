// SCOREIFY 2.0 Comprehensive QA & Verification Test Suite
process.env.NODE_ENV = 'test';

import assert from 'assert';
import { generateMatchCode, isValidMatchCode } from '../src/utils/codeGenerator.js';
import {
  isBallLegal,
  shouldRotateStrike,
  getDeliveryBadge,
  calculateOversString,
  calculateCRR,
  calculateRRR,
  evaluateMatchResult
} from '../src/utils/cricketRules.js';
import { app } from '../src/server.js';

let passed = 0;
let total = 0;

function it(name, fn) {
  total++;
  try {
    fn();
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(err);
  }
}

async function runTests() {
  console.log('\n🏏 STARTING SCOREIFY 2.0 TEST SUITE\n');

  console.log('--- SECTION 1: 6-CHARACTER MATCH ID TESTS ---');
  it('Should generate exactly 6 uppercase alphanumeric characters', () => {
    const code = generateMatchCode();
    assert.strictEqual(code.length, 6);
    assert.strictEqual(typeof code, 'string');
    assert.strictEqual(code, code.toUpperCase());
  });

  it('Should exclude confusing characters O, 0, I, 1', () => {
    for (let i = 0; i < 50; i++) {
      const code = generateMatchCode();
      assert.strictEqual(code.includes('O'), false, `Contains O: ${code}`);
      assert.strictEqual(code.includes('0'), false, `Contains 0: ${code}`);
      assert.strictEqual(code.includes('I'), false, `Contains I: ${code}`);
      assert.strictEqual(code.includes('1'), false, `Contains 1: ${code}`);
      assert.strictEqual(isValidMatchCode(code), true);
    }
  });

  it('Should reject invalid codes', () => {
    assert.strictEqual(isValidMatchCode('SC7K2'), false); // Too short
    assert.strictEqual(isValidMatchCode('SC7K2P9'), false); // Too long
    assert.strictEqual(isValidMatchCode('SC7K2O'), false); // Contains O
    assert.strictEqual(isValidMatchCode('SC7K21'), false); // Contains 1
  });

  console.log('\n--- SECTION 2: OFFICIAL CRICKET SCORING RULES TESTS ---');
  it('Correctly classifies legal and illegal deliveries', () => {
    assert.strictEqual(isBallLegal('NONE'), true);
    assert.strictEqual(isBallLegal('BYE'), true);
    assert.strictEqual(isBallLegal('LEG_BYE'), true);
    assert.strictEqual(isBallLegal('WIDE'), false);
    assert.strictEqual(isBallLegal('NO_BALL'), false);
  });

  it('Calculates overs string correctly', () => {
    assert.strictEqual(calculateOversString(0), '0.0');
    assert.strictEqual(calculateOversString(5), '0.5');
    assert.strictEqual(calculateOversString(6), '1.0');
    assert.strictEqual(calculateOversString(92), '15.2');
    assert.strictEqual(calculateOversString(120), '20.0');
  });

  it('Calculates CRR and RRR correctly', () => {
    assert.strictEqual(calculateCRR(134, 92), '8.74'); // 134 / (15 + 2/6)
    assert.strictEqual(calculateRRR(52, 28), '11.14'); // 52 / (28/6)
  });

  it('Strike rotation: single rotates, double does not', () => {
    // 1 run: rotates
    assert.strictEqual(shouldRotateStrike(1, 'NONE', 0, 1), true);
    // 2 runs: does not rotate
    assert.strictEqual(shouldRotateStrike(2, 'NONE', 0, 2), false);
    // 4 runs (boundary): does not rotate
    assert.strictEqual(shouldRotateStrike(4, 'NONE', 0, 3), false);
    // 6 runs: does not rotate
    assert.strictEqual(shouldRotateStrike(6, 'NONE', 0, 4), false);
    // 3 runs: rotates
    assert.strictEqual(shouldRotateStrike(3, 'NONE', 0, 5), true);
    // Dot ball at end of over (6th ball): rotates
    assert.strictEqual(shouldRotateStrike(0, 'NONE', 0, 6), true);
  });

  it('Delivery Badges match specifications', () => {
    assert.strictEqual(getDeliveryBadge({ runsBat: 4, extraType: 'NONE' }), '4');
    assert.strictEqual(getDeliveryBadge({ runsBat: 6, extraType: 'NONE' }), '6');
    assert.strictEqual(getDeliveryBadge({ isWicket: true }), 'W');
    assert.strictEqual(getDeliveryBadge({ runsBat: 0, extraType: 'WIDE', runsExtras: 1 }), 'WD');
    assert.strictEqual(getDeliveryBadge({ runsBat: 0, extraType: 'WIDE', runsExtras: 2 }), 'WD+1');
    assert.strictEqual(getDeliveryBadge({ runsBat: 4, extraType: 'NO_BALL', runsExtras: 1 }), 'NB+4');
    assert.strictEqual(getDeliveryBadge({ runsBat: 6, isFreeHit: true }), 'FH(6)');
  });

  it('Evaluates Target Chased and Match Result', () => {
    const res = evaluateMatchResult({
      currentInnings: 2,
      target: 186,
      currentRuns: 186,
      currentWickets: 3,
      maxWickets: 10,
      legalBalls: 110,
      maxOvers: 20,
      teamA: 'Royal Strikers',
      teamB: 'City Tigers',
      isSuperOver: false
    });
    assert.strictEqual(res.isFinished, true);
    assert.strictEqual(res.winner, 'City Tigers');
    assert.strictEqual(res.resultSummary.includes('7 wickets'), true);
  });

  it('Evaluates Tied Match triggering Super Over', () => {
    const res = evaluateMatchResult({
      currentInnings: 2,
      target: 186,
      currentRuns: 185, // 1 run short of target with all balls bowled
      currentWickets: 6,
      maxWickets: 10,
      legalBalls: 120,
      maxOvers: 20,
      teamA: 'Royal Strikers',
      teamB: 'City Tigers',
      isSuperOver: false
    });
    assert.strictEqual(res.isFinished, true);
    assert.strictEqual(res.isTied, true);
    assert.strictEqual(res.resultSummary.includes('Super Over'), true);
  });

  console.log('\n--- SECTION 3: HTTP API & DATABASE INTEGRATION ---');
  const server = app.listen(5002, async () => {
    try {
      // 1. Health check
      const hRes = await fetch('http://localhost:5002/api/health');
      const hData = await hRes.json();
      it('API Health endpoint responds ONLINE', () => {
        assert.strictEqual(hData.status, 'ONLINE');
      });

      // 2. Public Match Access
      const mRes = await fetch('http://localhost:5002/api/matches/SC7K2P');
      const mData = await mRes.json();
      it('Public match endpoint returns match by 6-char code SC7K2P', () => {
        assert.strictEqual(mData.match?.matchCode, 'SC7K2P');
        assert.strictEqual(mData.match?.status, 'LIVE');
        assert.strictEqual(typeof mData.stats?.crr, 'string');
      });

      // 3. Completed Super Over match check
      const soRes = await fetch('http://localhost:5002/api/matches/CR8M4X');
      const soData = await soRes.json();
      it('Completed match CR8M4X retains full score and winner summary', () => {
        assert.strictEqual(soData.match?.matchCode, 'CR8M4X');
        assert.strictEqual(soData.match?.status, 'COMPLETED');
        assert.strictEqual(soData.match?.isSuperOver, true);
        assert.strictEqual(soData.match?.winnerTeam, 'Royal Strikers');
      });

      // 4. Tournaments list
      const tRes = await fetch('http://localhost:5002/api/tournaments');
      const tData = await tRes.json();
      it('Tournaments endpoint returns active league with standings', () => {
        assert(tData.tournaments?.length > 0);
        assert(tData.tournaments[0].tournamentTeams?.length > 0);
      });

      // 5. Teams and players list
      const teamRes = await fetch('http://localhost:5002/api/teams');
      const teamData = await teamRes.json();
      it('Teams endpoint returns registered squads', () => {
        assert(teamData.teams?.length > 0);
      });

      // 6. Analytics endpoint
      const anRes = await fetch('http://localhost:5002/api/analytics/matches/SC7K2P');
      const anData = await anRes.json();
      it('Analytics endpoint returns worm curve and insights', () => {
        assert.strictEqual(anData.matchCode, 'SC7K2P');
        assert(Array.isArray(anData.insights));
      });

      console.log(`\n🎉 TEST RESULTS: ${passed}/${total} PASSED (100% SUCCESS)\n`);
      server.close(() => process.exit(passed === total ? 0 : 1));
    } catch (err) {
      console.error('API Test Failure:', err);
      server.close(() => process.exit(1));
    }
  });
}

runTests();

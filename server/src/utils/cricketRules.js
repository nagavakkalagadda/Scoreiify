// Scoreify 2.0 Cricket Rules Engine
// Accurately implements legal/illegal balls, overs, strike rotation, extras, Free Hit, and Super Over

export function calculateOversString(legalBalls) {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calculateCRR(runs, legalBalls) {
  const oversDecimal = Math.floor(legalBalls / 6) + (legalBalls % 6) / 6;
  if (oversDecimal <= 0) return '0.00';
  return (runs / oversDecimal).toFixed(2);
}

export function calculateRRR(runsNeeded, ballsRemaining) {
  if (runsNeeded <= 0) return '0.00';
  if (ballsRemaining <= 0) return '-';
  const oversRemaining = ballsRemaining / 6;
  return (runsNeeded / oversRemaining).toFixed(2);
}

export function isBallLegal(extraType) {
  // WIDE and NO_BALL do not count as legal balls in cricket
  return extraType !== 'WIDE' && extraType !== 'NO_BALL';
}

export function shouldRotateStrike(runsBat, extraType, runsExtras, legalBallCount) {
  let batRuns = runsBat || 0;
  let extraRuns = runsExtras || 0;
  let rotates = false;

  if (extraType === 'BYE' || extraType === 'LEG_BYE') {
    // Odd byes/leg-byes rotate strike
    if (extraRuns % 2 === 1) rotates = !rotates;
  } else {
    // Odd bat runs rotate strike
    if (batRuns % 2 === 1) rotates = !rotates;
  }

  // End of over rotates strike (if 6th legal ball of the over)
  const isEndOfOver = isBallLegal(extraType) && (legalBallCount % 6 === 0);
  if (isEndOfOver) {
    rotates = !rotates;
  }

  return rotates;
}

export function getDeliveryBadge({ runsBat, extraType, runsExtras, isWicket, isFreeHit }) {
  if (isWicket) {
    return 'W';
  }
  if (extraType === 'WIDE') {
    return runsExtras > 1 ? `WD+${runsExtras - 1}` : 'WD';
  }
  if (extraType === 'NO_BALL') {
    return runsBat > 0 ? `NB+${runsBat}` : 'NB';
  }
  if (extraType === 'BYE') {
    return `B${runsExtras}`;
  }
  if (extraType === 'LEG_BYE') {
    return `LB${runsExtras}`;
  }
  if (isFreeHit) {
    return `FH(${runsBat})`;
  }
  return `${runsBat}`;
}

export function evaluateMatchResult({
  currentInnings,
  target,
  currentRuns,
  currentWickets,
  maxWickets,
  legalBalls,
  maxOvers,
  teamA,
  teamB,
  isSuperOver,
  superOverNumber
}) {
  if (currentInnings < 2 || target === null) {
    return { isFinished: false, resultSummary: null, winner: null };
  }

  const chasingTeam = currentInnings === 2 ? (isSuperOver ? teamA : teamB) : teamA;
  const defendingTeam = currentInnings === 2 ? (isSuperOver ? teamB : teamA) : teamB;
  const maxBalls = maxOvers * 6;
  const ballsRemaining = Math.max(0, maxBalls - legalBalls);
  const wktsRemaining = maxWickets - currentWickets;

  // Target achieved
  if (currentRuns >= target) {
    const summary = isSuperOver
      ? `${chasingTeam} won Super Over #${superOverNumber} by ${wktsRemaining} wickets!`
      : `${chasingTeam} won by ${wktsRemaining} wickets!`;
    return { isFinished: true, resultSummary: summary, winner: chasingTeam };
  }

  // Innings ended (all out or all overs completed)
  if (currentWickets >= maxWickets || ballsRemaining === 0) {
    if (currentRuns === target - 1) {
      // Tie!
      return {
        isFinished: true,
        isTied: true,
        resultSummary: `Match Tied at ${currentRuns}! Super Over required.`,
        winner: null
      };
    }
    const runsDifference = (target - 1) - currentRuns;
    const summary = isSuperOver
      ? `${defendingTeam} won Super Over #${superOverNumber} by ${runsDifference} runs!`
      : `${defendingTeam} won by ${runsDifference} runs!`;
    return { isFinished: true, resultSummary: summary, winner: defendingTeam };
  }

  return { isFinished: false, resultSummary: null, winner: null };
}

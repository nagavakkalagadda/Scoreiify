import prisma from '../prisma/client.js';
import { generateUniqueMatchCode } from '../utils/codeGenerator.js';
import {
  isBallLegal,
  shouldRotateStrike,
  getDeliveryBadge,
  evaluateMatchResult,
  calculateOversString,
  calculateCRR,
  calculateRRR
} from '../utils/cricketRules.js';
import { generateCommentary } from '../utils/commentaryGenerator.js';

// Global socket reference set by server.js
let ioInstance = null;
export function setSocketInstance(io) {
  ioInstance = io;
}

// 1. Create Match with Unique 6-character Code
export async function createMatch(req, res) {
  try {
    const {
      title,
      teamAName,
      teamBName,
      teamALogo,
      teamBLogo,
      teamAPlayers,
      teamBPlayers,
      format,
      totalOvers,
      venue,
      scheduledAt,
      tossWinner,
      tossDecision,
      tournamentId,
      strikerName,
      nonStrikerName,
      bowlerName
    } = req.body;

    if (!teamAName || !teamBName) {
      return res.status(400).json({ error: 'Both Team A and Team B names are required' });
    }

    const matchCode = await generateUniqueMatchCode(prisma);
    const parsedOvers = parseInt(totalOvers, 10) || 20;
    const matchFormat = format || 'T20';

    // Batting first team based on toss
    let batFirstTeam = teamAName;
    let bowlFirstTeam = teamBName;
    if (tossWinner && tossDecision) {
      if (tossWinner === teamAName) {
        batFirstTeam = tossDecision === 'BAT' ? teamAName : teamBName;
        bowlFirstTeam = tossDecision === 'BAT' ? teamBName : teamAName;
      } else if (tossWinner === teamBName) {
        batFirstTeam = tossDecision === 'BAT' ? teamBName : teamAName;
        bowlFirstTeam = tossDecision === 'BAT' ? teamAName : teamBName;
      }
    }

    const match = await prisma.match.create({
      data: {
        matchCode,
        title: title || `${teamAName} vs ${teamBName}`,
        teamAName,
        teamBName,
        teamALogo,
        teamBLogo,
        teamAPlayers: teamAPlayers || [],
        teamBPlayers: teamBPlayers || [],
        format: matchFormat,
        totalOvers: parsedOvers,
        venue: venue || 'Local Cricket Ground',
        scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
        tossWinner: tossWinner || teamAName,
        tossDecision: tossDecision || 'BAT',
        status: 'UPCOMING',
        visibility: 'PUBLIC',
        organizerId: req.user ? req.user.id : null,
        tournamentId: tournamentId || null,
        activeStriker: strikerName || 'Striker',
        activeNonStriker: nonStrikerName || 'Non-Striker',
        activeBowler: bowlerName || 'Opening Bowler',
        inningsRecords: {
          create: [
            {
              inningsNumber: 1,
              battingTeamName: batFirstTeam,
              bowlingTeamName: bowlFirstTeam,
              totalRuns: 0,
              totalWickets: 0,
              legalBalls: 0,
              extrasTotal: 0,
              isCompleted: false
            }
          ]
        }
      },
      include: {
        inningsRecords: true
      }
    });

    return res.status(201).json({
      message: 'Match created successfully',
      matchCode: match.matchCode,
      match
    });
  } catch (error) {
    console.error('Create match error:', error);
    return res.status(500).json({ error: 'Failed to create match' });
  }
}

// 2. Public Match Access by 6-Character Match Code
export async function getMatchByCode(req, res) {
  try {
    const rawCode = req.params.matchCode;
    if (!rawCode) return res.status(400).json({ error: 'Match code is required' });
    const matchCode = rawCode.trim().toUpperCase();

    const match = await prisma.match.findUnique({
      where: { matchCode },
      include: {
        inningsRecords: { orderBy: { inningsNumber: 'asc' } },
        battingRecords: { orderBy: { battingOrder: 'asc' } },
        bowlingRecords: { orderBy: { bowlingOrder: 'asc' } },
        ballEvents: {
          orderBy: { createdAt: 'desc' },
          take: 36 // Last 6 overs of deliveries
        },
        reactions: true,
        polls: { where: { isActive: true } }
      }
    });

    if (!match) {
      return res.status(404).json({ error: 'Invalid Match ID' });
    }

    // Compute derived live match stats
    const currentOverDeliveries = match.ballEvents
      .filter(b => b.inningsNumber === match.currentInnings && b.overNumber === Math.floor(match.currentLegalBalls / 6))
      .reverse();

    const crr = calculateCRR(match.currentRuns, match.currentLegalBalls);
    let rrr = '-';
    if (match.currentInnings === 2 && match.target) {
      const runsNeeded = Math.max(0, match.target - match.currentRuns);
      const ballsRemaining = Math.max(0, (match.totalOvers * 6) - match.currentLegalBalls);
      rrr = calculateRRR(runsNeeded, ballsRemaining);
    }

    return res.json({
      match,
      stats: {
        crr,
        rrr,
        oversString: calculateOversString(match.currentLegalBalls),
        currentOverDeliveries
      }
    });
  } catch (error) {
    console.error('Get match error:', error);
    return res.status(500).json({ error: 'Failed to retrieve match' });
  }
}

// 3. Get All Matches (History & Exploration)
export async function getAllMatches(req, res) {
  try {
    const { status, search, tournamentId } = req.query;
    const where = {};

    if (status) where.status = status;
    if (tournamentId) where.tournamentId = tournamentId;
    if (search) {
      where.OR = [
        { matchCode: { contains: search.toUpperCase() } },
        { title: { contains: search, mode: 'insensitive' } },
        { teamAName: { contains: search, mode: 'insensitive' } },
        { teamBName: { contains: search, mode: 'insensitive' } }
      ];
    }

    const matches = await prisma.match.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        inningsRecords: true,
        tournament: { select: { id: true, name: true } }
      }
    });

    return res.json({ matches });
  } catch (error) {
    console.error('Get all matches error:', error);
    return res.status(500).json({ error: 'Failed to fetch matches' });
  }
}

// 4. Record Ball Event (Scorer Action)
export async function recordBallEvent(req, res) {
  try {
    const { matchCode } = req.params;
    const {
      runsBat,
      extraType,
      runsExtras,
      isWicket,
      wicketType,
      dismissedPlayer,
      fielderName,
      strikerName,
      nonStrikerName,
      bowlerName
    } = req.body;

    const match = await prisma.match.findUnique({
      where: { matchCode: matchCode.toUpperCase() },
      include: { inningsRecords: true }
    });

    if (!match) return res.status(404).json({ error: 'Match not found' });
    if (match.status === 'COMPLETED' || match.status === 'ABANDONED') {
      return res.status(400).json({ error: 'Match is already completed or abandoned' });
    }

    const parsedRunsBat = parseInt(runsBat, 10) || 0;
    const parsedRunsExtras = parseInt(runsExtras, 10) || 0;
    const currentExtraType = extraType || 'NONE';
    const isLegal = isBallLegal(currentExtraType);

    const activeStriker = strikerName || match.activeStriker || 'Striker';
    const activeNonStriker = nonStrikerName || match.activeNonStriker || 'Non-Striker';
    const activeBowler = bowlerName || match.activeBowler || 'Bowler';

    const runsAddedThisBall = parsedRunsBat + parsedRunsExtras;
    const newTotalRuns = match.currentRuns + runsAddedThisBall;
    const newLegalBalls = match.currentLegalBalls + (isLegal ? 1 : 0);
    const newWickets = match.currentWickets + (isWicket ? 1 : 0);
    const newExtras = match.currentExtras + parsedRunsExtras;

    const overNumber = Math.floor(match.currentLegalBalls / 6);
    const ballNumber = (match.currentLegalBalls % 6) + 1;

    // Free hit rule: if previously free hit, it expires unless this delivery is a Wide or No-Ball
    let nextFreeHitState = false;
    if (currentExtraType === 'NO_BALL') {
      nextFreeHitState = true;
    } else if (match.isFreeHit && !isLegal) {
      nextFreeHitState = true; // Wide during free hit carries it over
    }

    const badge = getDeliveryBadge({
      runsBat: parsedRunsBat,
      extraType: currentExtraType,
      runsExtras: parsedRunsExtras,
      isWicket,
      isFreeHit: match.isFreeHit
    });

    const commentary = generateCommentary({
      strikerName: activeStriker,
      bowlerName: activeBowler,
      runsBat: parsedRunsBat,
      extraType: currentExtraType,
      runsExtras: parsedRunsExtras,
      isWicket,
      wicketType,
      dismissedPlayer,
      fielderName,
      isFreeHit: match.isFreeHit
    });

    // Check strike rotation
    let nextStriker = activeStriker;
    let nextNonStriker = activeNonStriker;
    const rotate = shouldRotateStrike(parsedRunsBat, currentExtraType, parsedRunsExtras, newLegalBalls);
    if (rotate) {
      nextStriker = activeNonStriker;
      nextNonStriker = activeStriker;
    }

    // Handle new batter on wicket
    if (isWicket && req.body.newBatsmanName) {
      if (dismissedPlayer === activeStriker) {
        nextStriker = req.body.newBatsmanName;
      } else {
        nextNonStriker = req.body.newBatsmanName;
      }
    }

    // Check match completion
    const maxWickets = match.isSuperOver ? 2 : 10;
    const resultCheck = evaluateMatchResult({
      currentInnings: match.currentInnings,
      target: match.target,
      currentRuns: newTotalRuns,
      currentWickets: newWickets,
      maxWickets,
      legalBalls: newLegalBalls,
      maxOvers: match.isSuperOver ? 1 : match.totalOvers,
      teamA: match.teamAName,
      teamB: match.teamBName,
      isSuperOver: match.isSuperOver,
      superOverNumber: match.superOverNumber
    });

    // Transaction to update match, create ballEvent, and update scorecards
    const [updatedMatch, newEvent] = await prisma.$transaction([
      prisma.match.update({
        where: { id: match.id },
        data: {
          currentRuns: newTotalRuns,
          currentWickets: newWickets,
          currentLegalBalls: newLegalBalls,
          currentExtras: newExtras,
          activeStriker: nextStriker,
          activeNonStriker: nextNonStriker,
          activeBowler: (isLegal && newLegalBalls % 6 === 0 && req.body.newBowlerName) ? req.body.newBowlerName : activeBowler,
          isFreeHit: nextFreeHitState,
          status: resultCheck.isFinished ? 'COMPLETED' : 'LIVE',
          resultSummary: resultCheck.resultSummary,
          winnerTeam: resultCheck.winner
        }
      }),
      prisma.ballEvent.create({
        data: {
          matchId: match.id,
          inningsNumber: match.currentInnings,
          overNumber,
          ballNumber,
          legalBallCount: newLegalBalls,
          strikerName: activeStriker,
          nonStrikerName: activeNonStriker,
          bowlerName: activeBowler,
          runsBat: parsedRunsBat,
          runsExtras: parsedRunsExtras,
          extraType: currentExtraType,
          isWicket: !!isWicket,
          wicketType,
          dismissedPlayer: isWicket ? (dismissedPlayer || activeStriker) : null,
          fielderName,
          isFreeHit: match.isFreeHit,
          ballBadge: badge,
          eventDescription: commentary
        }
      }),
      prisma.innings.updateMany({
        where: { matchId: match.id, inningsNumber: match.currentInnings },
        data: {
          totalRuns: newTotalRuns,
          totalWickets: newWickets,
          legalBalls: newLegalBalls,
          extrasTotal: newExtras,
          isCompleted: resultCheck.isFinished
        }
      })
    ]);

    // Upsert Batting Card Entry
    if (parsedRunsBat > 0 || isLegal || isWicket) {
      await prisma.battingScorecard.upsert({
        where: {
          matchId_inningsNumber_playerName: {
            matchId: match.id,
            inningsNumber: match.currentInnings,
            playerName: activeStriker
          }
        },
        create: {
          matchId: match.id,
          inningsNumber: match.currentInnings,
          playerName: activeStriker,
          teamName: match.currentInnings === 1 ? match.teamAName : match.teamBName,
          runs: parsedRunsBat,
          balls: isLegal ? 1 : 0,
          fours: parsedRunsBat === 4 ? 1 : 0,
          sixes: parsedRunsBat === 6 ? 1 : 0,
          strikeRate: isLegal ? (parsedRunsBat * 100) : 0,
          isNotOut: !isWicket,
          howOut: isWicket ? (wicketType || 'Out') : 'not out'
        },
        update: {
          runs: { increment: parsedRunsBat },
          balls: { increment: isLegal ? 1 : 0 },
          fours: { increment: parsedRunsBat === 4 ? 1 : 0 },
          sixes: { increment: parsedRunsBat === 6 ? 1 : 0 },
          isNotOut: isWicket ? false : undefined,
          howOut: isWicket ? (wicketType || 'Out') : undefined
        }
      });
    }

    // Upsert Bowling Card Entry
    const bowlerRunsConceded = (currentExtraType === 'BYE' || currentExtraType === 'LEG_BYE')
      ? parsedRunsBat
      : runsAddedThisBall;

    await prisma.bowlingScorecard.upsert({
      where: {
        matchId_inningsNumber_playerName: {
          matchId: match.id,
          inningsNumber: match.currentInnings,
          playerName: activeBowler
        }
      },
      create: {
        matchId: match.id,
        inningsNumber: match.currentInnings,
        playerName: activeBowler,
        teamName: match.currentInnings === 1 ? match.teamBName : match.teamAName,
        legalBalls: isLegal ? 1 : 0,
        runsConceded: bowlerRunsConceded,
        wickets: (isWicket && wicketType !== 'RUN_OUT') ? 1 : 0,
        economy: isLegal ? (bowlerRunsConceded * 6) : 0
      },
      update: {
        legalBalls: { increment: isLegal ? 1 : 0 },
        runsConceded: { increment: bowlerRunsConceded },
        wickets: { increment: (isWicket && wicketType !== 'RUN_OUT') ? 1 : 0 }
      }
    });

    // Real-time broadcast via Socket.IO room `match:${matchCode}`
    if (ioInstance) {
      ioInstance.to(`match:${matchCode.toUpperCase()}`).emit('scoreUpdate', {
        matchCode: matchCode.toUpperCase(),
        match: updatedMatch,
        latestEvent: newEvent,
        commentary
      });
    }

    return res.json({
      success: true,
      match: updatedMatch,
      event: newEvent
    });
  } catch (error) {
    console.error('Record ball error:', error);
    return res.status(500).json({ error: 'Failed to record ball event' });
  }
}

// 5. Undo Last Ball Event
export async function undoLastBall(req, res) {
  try {
    const { matchCode } = req.params;
    const match = await prisma.match.findUnique({
      where: { matchCode: matchCode.toUpperCase() }
    });
    if (!match) return res.status(404).json({ error: 'Match not found' });

    // Fetch the latest event
    const latestEvent = await prisma.ballEvent.findFirst({
      where: { matchId: match.id, inningsNumber: match.currentInnings },
      orderBy: { createdAt: 'desc' }
    });

    if (!latestEvent) {
      return res.status(400).json({ error: 'No deliveries to undo in this innings' });
    }

    const runsToRemove = latestEvent.runsBat + latestEvent.runsExtras;
    const legalToDecrement = isBallLegal(latestEvent.extraType) ? 1 : 0;
    const wicketToDecrement = latestEvent.isWicket ? 1 : 0;

    // Revert match stats
    const updatedMatch = await prisma.match.update({
      where: { id: match.id },
      data: {
        currentRuns: Math.max(0, match.currentRuns - runsToRemove),
        currentLegalBalls: Math.max(0, match.currentLegalBalls - legalToDecrement),
        currentWickets: Math.max(0, match.currentWickets - wicketToDecrement),
        currentExtras: Math.max(0, match.currentExtras - latestEvent.runsExtras),
        status: 'LIVE',
        resultSummary: null,
        winnerTeam: null
      }
    });

    // Delete the event
    await prisma.ballEvent.delete({ where: { id: latestEvent.id } });

    // Broadcast undo
    if (ioInstance) {
      ioInstance.to(`match:${matchCode.toUpperCase()}`).emit('scoreUndo', {
        matchCode: matchCode.toUpperCase(),
        match: updatedMatch,
        undoneEventId: latestEvent.id
      });
    }

    return res.json({ success: true, message: 'Last action undone', match: updatedMatch });
  } catch (error) {
    console.error('Undo error:', error);
    return res.status(500).json({ error: 'Failed to undo last ball' });
  }
}

// 6. End Innings or Start Super Over
export async function endInnings(req, res) {
  try {
    const { matchCode } = req.params;
    const { action } = req.body; // "NEXT_INNINGS" or "START_SUPER_OVER" or "FINISH"

    const match = await prisma.match.findUnique({
      where: { matchCode: matchCode.toUpperCase() }
    });
    if (!match) return res.status(404).json({ error: 'Match not found' });

    if (action === 'START_SUPER_OVER') {
      const updated = await prisma.match.update({
        where: { id: match.id },
        data: {
          isSuperOver: true,
          superOverNumber: match.superOverNumber + 1,
          currentInnings: 1,
          target: null,
          currentRuns: 0,
          currentWickets: 0,
          currentLegalBalls: 0,
          currentExtras: 0,
          status: 'LIVE'
        }
      });

      if (ioInstance) {
        ioInstance.to(`match:${matchCode.toUpperCase()}`).emit('superOverStarted', { match: updated });
      }
      return res.json({ message: 'Super Over initiated!', match: updated });
    }

    if (match.currentInnings === 1) {
      // Transition to 2nd innings with target
      const target = match.currentRuns + 1;
      const updated = await prisma.match.update({
        where: { id: match.id },
        data: {
          currentInnings: 2,
          target,
          currentRuns: 0,
          currentWickets: 0,
          currentLegalBalls: 0,
          currentExtras: 0
        }
      });

      await prisma.innings.create({
        data: {
          matchId: match.id,
          inningsNumber: 2,
          battingTeamName: match.teamBName,
          bowlingTeamName: match.teamAName
        }
      });

      if (ioInstance) {
        ioInstance.to(`match:${matchCode.toUpperCase()}`).emit('inningsEnded', { match: updated, target });
      }
      return res.json({ message: '1st Innings ended. 2nd Innings ready.', match: updated });
    }

    // Otherwise mark completed
    const updated = await prisma.match.update({
      where: { id: match.id },
      data: { status: 'COMPLETED' }
    });

    if (ioInstance) {
      ioInstance.to(`match:${matchCode.toUpperCase()}`).emit('matchCompleted', { match: updated });
    }
    return res.json({ message: 'Match marked as completed', match: updated });
  } catch (error) {
    console.error('End innings error:', error);
    return res.status(500).json({ error: 'Failed to update innings status' });
  }
}

// 7. Spectator Reactions
export async function addReaction(req, res) {
  try {
    const { matchCode } = req.params;
    const { type } = req.body; // BOUNDARY, SIX, WICKET, APPLAUSE
    const match = await prisma.match.findUnique({ where: { matchCode: matchCode.toUpperCase() } });
    if (!match) return res.status(404).json({ error: 'Match not found' });

    const reaction = await prisma.spectatorReaction.upsert({
      where: { matchId_type: { matchId: match.id, type: type.toUpperCase() } },
      create: { matchId: match.id, type: type.toUpperCase(), count: 1 },
      update: { count: { increment: 1 } }
    });

    if (ioInstance) {
      ioInstance.to(`match:${matchCode.toUpperCase()}`).emit('reactionReceived', {
        matchCode: matchCode.toUpperCase(),
        reaction
      });
    }

    return res.json({ reaction });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to add reaction' });
  }
}

// 8. Spectator Poll Voting
export async function votePoll(req, res) {
  try {
    const { pollId } = req.params;
    const { option } = req.body; // 'A' or 'B'

    const poll = await prisma.spectatorPoll.update({
      where: { id: pollId },
      data: {
        votesA: option === 'A' ? { increment: 1 } : undefined,
        votesB: option === 'B' ? { increment: 1 } : undefined
      },
      include: { match: { select: { matchCode: true } } }
    });

    if (ioInstance && poll.match) {
      ioInstance.to(`match:${poll.match.matchCode}`).emit('pollUpdated', { poll });
    }

    return res.json({ poll });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to vote' });
  }
}

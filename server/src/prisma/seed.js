import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Create Default Users (Organizer, Scorer)
  const passwordHash = await bcrypt.hash('Scoreify@2026', 10);
  
  const organizer = await prisma.user.upsert({
    where: { email: 'admin@scoreify.com' },
    update: {},
    create: {
      email: 'admin@scoreify.com',
      passwordHash,
      name: 'Organizer Alex',
      role: 'ORGANIZER'
    }
  });

  const scorer = await prisma.user.upsert({
    where: { email: 'scorer@scoreify.com' },
    update: {},
    create: {
      email: 'scorer@scoreify.com',
      passwordHash,
      name: 'Chief Scorer David',
      role: 'SCORER'
    }
  });

  console.log('✅ Users seeded');

  // 2. Create Teams & Players
  const team1 = await prisma.team.upsert({
    where: { id: 'team-royal-strikers' },
    update: {},
    create: {
      id: 'team-royal-strikers',
      name: 'Royal Strikers',
      shortName: 'RS',
      logoUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=128&auto=format&fit=crop&q=80',
      matchesPlayed: 14,
      matchesWon: 10,
      matchesLost: 3,
      matchesTied: 1,
      organizerId: organizer.id,
      players: {
        create: [
          { name: 'Virat Sharma (C)', playingRole: 'BATTER', battingStyle: 'RIGHT_HAND', bowlingStyle: 'RIGHT_ARM_MEDIUM', jerseyNumber: 18, matches: 14, innings: 14, runs: 680, highestScore: 104, fours: 62, sixes: 24, fifties: 5, hundreds: 1 },
          { name: 'Rohit Verma (WK)', playingRole: 'WICKET_KEEPER', battingStyle: 'RIGHT_HAND', jerseyNumber: 45, matches: 14, innings: 14, runs: 540, highestScore: 89, fours: 55, sixes: 28, fifties: 4 },
          { name: 'KL Rahul', playingRole: 'BATTER', battingStyle: 'RIGHT_HAND', jerseyNumber: 1, matches: 12, innings: 12, runs: 410, highestScore: 76, fours: 38, sixes: 15, fifties: 3 },
          { name: 'Hardik Patel', playingRole: 'ALL_ROUNDER', battingStyle: 'RIGHT_HAND', bowlingStyle: 'RIGHT_ARM_FAST', jerseyNumber: 33, matches: 14, innings: 11, runs: 280, highestScore: 52, fours: 22, sixes: 18, wickets: 14, runsConceded: 310, ballsBowled: 240 },
          { name: 'Jasprit Bumrah', playingRole: 'BOWLER', battingStyle: 'RIGHT_HAND', bowlingStyle: 'RIGHT_ARM_FAST', jerseyNumber: 93, matches: 14, wickets: 24, runsConceded: 280, ballsBowled: 320, highestScore: 12 }
        ]
      }
    }
  });

  const team2 = await prisma.team.upsert({
    where: { id: 'team-city-tigers' },
    update: {},
    create: {
      id: 'team-city-tigers',
      name: 'City Tigers',
      shortName: 'CT',
      logoUrl: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=128&auto=format&fit=crop&q=80',
      matchesPlayed: 14,
      matchesWon: 9,
      matchesLost: 4,
      matchesTied: 1,
      organizerId: organizer.id,
      players: {
        create: [
          { name: 'David Warner (C)', playingRole: 'BATTER', battingStyle: 'LEFT_HAND', jerseyNumber: 31, matches: 14, innings: 14, runs: 610, highestScore: 98, fours: 68, sixes: 19, fifties: 6 },
          { name: 'Travis Head', playingRole: 'BATTER', battingStyle: 'LEFT_HAND', bowlingStyle: 'RIGHT_ARM_OFF_BREAK', jerseyNumber: 62, matches: 14, innings: 14, runs: 580, highestScore: 112, fours: 60, sixes: 32, fifties: 4, hundreds: 1 },
          { name: 'Glenn Maxwell', playingRole: 'ALL_ROUNDER', battingStyle: 'RIGHT_HAND', bowlingStyle: 'RIGHT_ARM_OFF_SPIN', jerseyNumber: 32, matches: 14, innings: 13, runs: 390, highestScore: 84, fours: 30, sixes: 29, wickets: 11 },
          { name: 'Rashid Khan', playingRole: 'BOWLER', battingStyle: 'RIGHT_HAND', bowlingStyle: 'RIGHT_ARM_LEG_SPIN', jerseyNumber: 19, matches: 14, wickets: 22, runsConceded: 290, ballsBowled: 330, runs: 145 },
          { name: 'Pat Cummins', playingRole: 'BOWLER', battingStyle: 'RIGHT_HAND', bowlingStyle: 'RIGHT_ARM_FAST', jerseyNumber: 30, matches: 14, wickets: 19, runsConceded: 340, ballsBowled: 310 }
        ]
      }
    }
  });

  console.log('✅ Teams & Players seeded');

  // 3. Create Tournament
  const tournament = await prisma.tournament.upsert({
    where: { id: 'spl-2026' },
    update: {},
    create: {
      id: 'spl-2026',
      name: 'Scoreify Premier League 2026',
      venue: 'Metropolitan Cricket Arena',
      format: 'T20',
      status: 'ONGOING',
      organizerId: organizer.id,
      tournamentTeams: {
        create: [
          { teamId: team1.id, played: 6, won: 4, lost: 1, tied: 1, points: 9, netRunRate: 0.842 },
          { teamId: team2.id, played: 6, won: 4, lost: 2, tied: 0, points: 8, netRunRate: 0.418 }
        ]
      }
    }
  });

  console.log('✅ Tournament seeded');

  // 4. Create Live Match (Code: SC7K2P)
  const liveMatch = await prisma.match.upsert({
    where: { matchCode: 'SC7K2P' },
    update: {},
    create: {
      matchCode: 'SC7K2P',
      title: 'SPL 2026 - Match 15 (Super Saturday)',
      teamAName: 'Royal Strikers',
      teamBName: 'City Tigers',
      teamALogo: team1.logoUrl,
      teamBLogo: team2.logoUrl,
      format: 'T20',
      totalOvers: 20,
      venue: 'Metropolitan Cricket Arena',
      tossWinner: 'Royal Strikers',
      tossDecision: 'BAT',
      status: 'LIVE',
      visibility: 'PUBLIC',
      organizerId: organizer.id,
      scorerId: scorer.id,
      tournamentId: tournament.id,
      currentInnings: 2,
      target: 186,
      currentRuns: 134,
      currentWickets: 3,
      currentLegalBalls: 92, // 15.2 overs
      currentExtras: 8,
      activeStriker: 'Travis Head',
      activeNonStriker: 'Glenn Maxwell',
      activeBowler: 'Jasprit Bumrah',
      isFreeHit: false,
      inningsRecords: {
        create: [
          {
            inningsNumber: 1,
            battingTeamName: 'Royal Strikers',
            bowlingTeamName: 'City Tigers',
            totalRuns: 185,
            totalWickets: 5,
            legalBalls: 120,
            extrasTotal: 12,
            isCompleted: true
          },
          {
            inningsNumber: 2,
            battingTeamName: 'City Tigers',
            bowlingTeamName: 'Royal Strikers',
            totalRuns: 134,
            totalWickets: 3,
            legalBalls: 92,
            extrasTotal: 8,
            isCompleted: false
          }
        ]
      },
      battingRecords: {
        create: [
          { inningsNumber: 1, playerName: 'Virat Sharma (C)', teamName: 'Royal Strikers', runs: 74, balls: 46, fours: 7, sixes: 3, strikeRate: 160.87, howOut: 'c Maxwell b Rashid Khan', isNotOut: false, battingOrder: 1 },
          { inningsNumber: 1, playerName: 'Rohit Verma (WK)', teamName: 'Royal Strikers', runs: 42, balls: 28, fours: 4, sixes: 2, strikeRate: 150.00, howOut: 'b Pat Cummins', isNotOut: false, battingOrder: 2 },
          { inningsNumber: 1, playerName: 'Hardik Patel', teamName: 'Royal Strikers', runs: 38, balls: 19, fours: 3, sixes: 3, strikeRate: 200.00, howOut: 'not out', isNotOut: true, battingOrder: 3 },
          { inningsNumber: 2, playerName: 'David Warner (C)', teamName: 'City Tigers', runs: 52, balls: 34, fours: 6, sixes: 2, strikeRate: 152.94, howOut: 'b Bumrah', isNotOut: false, battingOrder: 1 },
          { inningsNumber: 2, playerName: 'Travis Head', teamName: 'City Tigers', runs: 48, balls: 31, fours: 5, sixes: 2, strikeRate: 154.84, howOut: 'not out', isNotOut: true, battingOrder: 2 },
          { inningsNumber: 2, playerName: 'Glenn Maxwell', teamName: 'City Tigers', runs: 24, balls: 15, fours: 2, sixes: 1, strikeRate: 160.00, howOut: 'not out', isNotOut: true, battingOrder: 3 }
        ]
      },
      bowlingRecords: {
        create: [
          { inningsNumber: 1, playerName: 'Rashid Khan', teamName: 'City Tigers', legalBalls: 24, maidens: 0, runsConceded: 28, wickets: 2, economy: 7.00, bowlingOrder: 1 },
          { inningsNumber: 1, playerName: 'Pat Cummins', teamName: 'City Tigers', legalBalls: 24, maidens: 0, runsConceded: 38, wickets: 2, economy: 9.50, bowlingOrder: 2 },
          { inningsNumber: 2, playerName: 'Jasprit Bumrah', teamName: 'Royal Strikers', legalBalls: 20, maidens: 1, runsConceded: 22, wickets: 2, economy: 6.60, bowlingOrder: 1 },
          { inningsNumber: 2, playerName: 'Hardik Patel', teamName: 'Royal Strikers', legalBalls: 24, maidens: 0, runsConceded: 36, wickets: 1, economy: 9.00, bowlingOrder: 2 }
        ]
      },
      ballEvents: {
        create: [
          { inningsNumber: 2, overNumber: 15, ballNumber: 1, legalBallCount: 91, strikerName: 'Travis Head', nonStrikerName: 'Glenn Maxwell', bowlerName: 'Jasprit Bumrah', runsBat: 1, runsExtras: 0, extraType: 'NONE', isWicket: false, ballBadge: '1', eventDescription: 'Bumrah bowls full on off stump, Head pushes to mid-off for a single.' },
          { inningsNumber: 2, overNumber: 15, ballNumber: 2, legalBallCount: 92, strikerName: 'Glenn Maxwell', nonStrikerName: 'Travis Head', bowlerName: 'Jasprit Bumrah', runsBat: 0, runsExtras: 0, extraType: 'NONE', isWicket: false, ballBadge: '0', eventDescription: 'Sharp yorker! Maxwell jams his bat down in the nick of time, no run.' }
        ]
      },
      polls: {
        create: [
          { question: 'Will City Tigers chase down 186?', optionA: 'Yes, Tigers will win!', optionB: 'No, Royal Strikers defend!', votesA: 142, votesB: 98 }
        ]
      },
      reactions: {
        create: [
          { type: 'BOUNDARY', count: 42 },
          { type: 'SIX', count: 18 },
          { type: 'WICKET', count: 14 },
          { type: 'APPLAUSE', count: 88 }
        ]
      }
    }
  });

  // 5. Create Completed Match (Code: CR8M4X)
  await prisma.match.upsert({
    where: { matchCode: 'CR8M4X' },
    update: {},
    create: {
      matchCode: 'CR8M4X',
      title: 'SPL 2026 - Match 11 (Super Over Thriller)',
      teamAName: 'City Tigers',
      teamBName: 'Royal Strikers',
      teamALogo: team2.logoUrl,
      teamBLogo: team1.logoUrl,
      format: 'T20',
      totalOvers: 20,
      venue: 'Metropolitan Cricket Arena',
      tossWinner: 'City Tigers',
      tossDecision: 'BAT',
      status: 'COMPLETED',
      visibility: 'PUBLIC',
      organizerId: organizer.id,
      scorerId: scorer.id,
      tournamentId: tournament.id,
      currentInnings: 2,
      target: 172,
      currentRuns: 171,
      currentWickets: 7,
      currentLegalBalls: 120,
      isSuperOver: true,
      superOverNumber: 1,
      resultSummary: 'Royal Strikers won the Super Over by 4 runs!',
      winnerTeam: 'Royal Strikers'
    }
  });

  // 6. Create Upcoming Match (Code: T9K2QA)
  await prisma.match.upsert({
    where: { matchCode: 'T9K2QA' },
    update: {},
    create: {
      matchCode: 'T9K2QA',
      title: 'SPL 2026 - Grand Championship Final',
      teamAName: 'Royal Strikers',
      teamBName: 'City Tigers',
      teamALogo: team1.logoUrl,
      teamBLogo: team2.logoUrl,
      format: 'T20',
      totalOvers: 20,
      venue: 'Grand National Stadium',
      status: 'UPCOMING',
      visibility: 'PUBLIC',
      organizerId: organizer.id,
      scorerId: scorer.id,
      tournamentId: tournament.id,
      scheduledAt: new Date(Date.now() + 86400000 * 3) // 3 days from now
    }
  });

  console.log('✅ Matches seeded (SC7K2P: Live, CR8M4X: Completed, T9K2QA: Upcoming)');
  console.log('🚀 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

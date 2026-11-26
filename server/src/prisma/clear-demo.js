import prisma from './client.js';

async function clearDemo() {
  console.log('🧹 Clearing raw demo data...');
  await prisma.ballEvent.deleteMany({});
  await prisma.battingScorecard.deleteMany({});
  await prisma.bowlingScorecard.deleteMany({});
  await prisma.innings.deleteMany({});
  await prisma.spectatorReaction.deleteMany({});
  await prisma.spectatorPoll.deleteMany({});
  await prisma.match.deleteMany({});
  await prisma.tournamentTeam.deleteMany({});
  await prisma.tournament.deleteMany({});
  await prisma.player.deleteMany({});
  await prisma.team.deleteMany({});
  console.log('✨ All raw demo data cleared successfully! Database is fresh and clean.');
  await prisma.$disconnect();
}

clearDemo().catch(err => {
  console.error(err);
  process.exit(1);
});

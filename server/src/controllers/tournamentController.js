import prisma from '../prisma/client.js';

export async function getAllTournaments(req, res) {
  try {
    const tournaments = await prisma.tournament.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        matches: { select: { id: true, matchCode: true, title: true, status: true, resultSummary: true } },
        tournamentTeams: {
          include: { team: true },
          orderBy: [{ points: 'desc' }, { netRunRate: 'desc' }]
        }
      }
    });
    return res.json({ tournaments });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
}

export async function getTournamentById(req, res) {
  try {
    const { id } = req.params;
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        matches: {
          orderBy: { scheduledAt: 'asc' },
          include: { inningsRecords: true }
        },
        tournamentTeams: {
          include: { team: true },
          orderBy: [{ points: 'desc' }, { netRunRate: 'desc' }]
        }
      }
    });

    if (!tournament) return res.status(404).json({ error: 'Tournament not found' });
    return res.json({ tournament });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to get tournament details' });
  }
}

export async function createTournament(req, res) {
  try {
    const { name, venue, format, startDate, endDate, teamIds } = req.body;
    if (!name) return res.status(400).json({ error: 'Tournament name is required' });

    const tournament = await prisma.tournament.create({
      data: {
        name,
        venue: venue || 'Main Stadium',
        format: format || 'T20',
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
        organizerId: req.user ? req.user.id : null,
        tournamentTeams: teamIds && teamIds.length > 0 ? {
          create: teamIds.map(tId => ({ teamId: tId }))
        } : undefined
      },
      include: {
        tournamentTeams: { include: { team: true } }
      }
    });

    return res.status(201).json({ message: 'Tournament created successfully', tournament });
  } catch (error) {
    console.error('Create tournament error:', error);
    return res.status(500).json({ error: 'Failed to create tournament' });
  }
}

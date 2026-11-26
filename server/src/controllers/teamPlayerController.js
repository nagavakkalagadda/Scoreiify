import prisma from '../prisma/client.js';

// Teams
export async function getAllTeams(req, res) {
  try {
    const teams = await prisma.team.findMany({
      include: {
        players: true,
        _count: { select: { players: true } }
      },
      orderBy: { name: 'asc' }
    });
    return res.json({ teams });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch teams' });
  }
}

export async function createTeam(req, res) {
  try {
    const { name, shortName, logoUrl } = req.body;
    if (!name || !shortName) {
      return res.status(400).json({ error: 'Team name and short name are required' });
    }

    const team = await prisma.team.create({
      data: {
        name,
        shortName: shortName.toUpperCase(),
        logoUrl,
        organizerId: req.user ? req.user.id : null
      }
    });
    return res.status(201).json({ team });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create team' });
  }
}

// Players
export async function getAllPlayers(req, res) {
  try {
    const { teamId, search } = req.query;
    const where = {};
    if (teamId) where.teamId = teamId;
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const players = await prisma.player.findMany({
      where,
      include: { team: { select: { id: true, name: true, shortName: true } } },
      orderBy: [{ runs: 'desc' }, { wickets: 'desc' }]
    });
    return res.json({ players });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch players' });
  }
}

export async function getPlayerById(req, res) {
  try {
    const { id } = req.params;
    const player = await prisma.player.findUnique({
      where: { id },
      include: { team: true }
    });
    if (!player) return res.status(404).json({ error: 'Player not found' });
    return res.json({ player });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to get player' });
  }
}

export async function createPlayer(req, res) {
  try {
    const {
      name,
      teamId,
      playingRole,
      battingStyle,
      bowlingStyle,
      jerseyNumber,
      photoUrl
    } = req.body;

    if (!name) return res.status(400).json({ error: 'Player name is required' });

    const player = await prisma.player.create({
      data: {
        name,
        teamId: teamId || null,
        playingRole: playingRole || 'BATTER',
        battingStyle: battingStyle || 'RIGHT_HAND',
        bowlingStyle: bowlingStyle || 'RIGHT_ARM_MEDIUM',
        jerseyNumber: jerseyNumber ? parseInt(jerseyNumber, 10) : null,
        photoUrl
      }
    });
    return res.status(201).json({ player });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create player' });
  }
}

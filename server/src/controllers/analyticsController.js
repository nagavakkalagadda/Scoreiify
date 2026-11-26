import prisma from '../prisma/client.js';

export async function getMatchAnalytics(req, res) {
  try {
    const { matchCode } = req.params;
    const match = await prisma.match.findUnique({
      where: { matchCode: matchCode.toUpperCase() },
      include: {
        ballEvents: { orderBy: { createdAt: 'asc' } },
        battingRecords: true,
        bowlingRecords: true,
        inningsRecords: true
      }
    });

    if (!match) return res.status(404).json({ error: 'Match not found' });

    // 1. Over-by-over progression
    const innings1Events = match.ballEvents.filter(b => b.inningsNumber === 1);
    const innings2Events = match.ballEvents.filter(b => b.inningsNumber === 2);

    function computeOverProgression(events) {
      const overMap = {};
      let cumulativeRuns = 0;
      let cumulativeWkts = 0;

      events.forEach(e => {
        const ov = e.overNumber + 1;
        cumulativeRuns += (e.runsBat + e.runsExtras);
        if (e.isWicket) cumulativeWkts += 1;

        overMap[ov] = {
          over: ov,
          runsScoredInOver: (overMap[ov]?.runsScoredInOver || 0) + (e.runsBat + e.runsExtras),
          cumulativeRuns,
          cumulativeWkts,
          runRate: (cumulativeRuns / ov).toFixed(2)
        };
      });

      return Object.values(overMap);
    }

    const progressionInnings1 = computeOverProgression(innings1Events);
    const progressionInnings2 = computeOverProgression(innings2Events);

    // 2. High scoring overs & milestones
    const allOversCombined = [...progressionInnings1, ...progressionInnings2];
    const highestScoringOver = allOversCombined.reduce((max, cur) => (cur.runsScoredInOver > (max?.runsScoredInOver || 0) ? cur : max), null);

    // 3. Batting boundaries distribution
    const topBatters = match.battingRecords.map(b => ({
      name: b.playerName,
      runs: b.runs,
      fours: b.fours,
      sixes: b.sixes,
      strikeRate: b.strikeRate,
      boundaryPercentage: b.runs > 0 ? (((b.fours * 4 + b.sixes * 6) / b.runs) * 100).toFixed(1) : 0
    }));

    // 4. Bowling economy comparison
    const bowlingComparison = match.bowlingRecords.map(b => ({
      name: b.playerName,
      overs: `${Math.floor(b.legalBalls / 6)}.${b.legalBalls % 6}`,
      wickets: b.wickets,
      economy: b.economy,
      runsConceded: b.runsConceded
    }));

    // AI/Statistical Insights
    const insights = [
      highestScoringOver ? `Highest scoring over was Over ${highestScoringOver.over} yielding ${highestScoringOver.runsScoredInOver} runs.` : 'First over in progress.',
      topBatters.length > 0 ? `Top performer: ${topBatters.sort((a,b)=>b.runs-a.runs)[0]?.name} with ${topBatters.sort((a,b)=>b.runs-a.runs)[0]?.runs} runs.` : 'Batting innings building.',
      match.target ? `Chasing team requires ${match.target} to win at RRR.` : `First innings target setting phase.`
    ];

    return res.json({
      matchCode: match.matchCode,
      title: match.title,
      progressionInnings1,
      progressionInnings2,
      topBatters,
      bowlingComparison,
      insights
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({ error: 'Failed to generate analytics' });
  }
}

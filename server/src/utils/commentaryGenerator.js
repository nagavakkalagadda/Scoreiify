// Intelligent cricket commentary generator based on ball events

export function generateCommentary({
  strikerName,
  bowlerName,
  runsBat,
  extraType,
  runsExtras,
  isWicket,
  wicketType,
  dismissedPlayer,
  fielderName,
  isFreeHit
}) {
  if (isWicket) {
    const target = dismissedPlayer || strikerName;
    switch (wicketType) {
      case 'BOWLED':
        return `OUT! BOWLED HIM! ${bowlerName} breaks through the defense and shatters the stumps! ${target} has to walk back!`;
      case 'CAUGHT':
        return `OUT! CAUGHT! ${strikerName} lofts it in the air and ${fielderName || 'the fielder'} takes a safe catch off ${bowlerName}'s bowling!`;
      case 'LBW':
        return `OUT! LBW! Huge appeal and the umpire's finger goes up! ${bowlerName} traps ${target} right in front of the stumps!`;
      case 'RUN_OUT':
        return `OUT! RUN OUT! Chaos between the wickets! Direct hit from ${fielderName || 'the fielder'} finds ${target} well short of the crease!`;
      case 'STUMPED':
        return `OUT! STUMPED! ${strikerName} dances down the track, misses, and the wicketkeeper whips off the bails in a flash!`;
      default:
        return `WICKET! ${target} is dismissed by ${bowlerName}! Big moment in the match!`;
    }
  }

  if (extraType === 'WIDE') {
    return `WIDE! ${bowlerName} strays down the leg side, umpire stretches arms wide. Extra run conceded.`;
  }

  if (extraType === 'NO_BALL') {
    const totalExtra = runsExtras || 1;
    return `NO BALL! Overstepping from ${bowlerName}! ${totalExtra} run added and it's a FREE HIT next ball!`;
  }

  if (extraType === 'BYE') {
    return `BYES! The ball misses the bat and keeper, batsmen sneak through for ${runsExtras} bye${runsExtras > 1 ? 's' : ''}.`;
  }

  if (extraType === 'LEG_BYE') {
    return `LEG BYES! Deflected off the pad into the gap, ${runsExtras} leg bye${runsExtras > 1 ? 's' : ''} taken.`;
  }

  if (isFreeHit) {
    if (runsBat === 6) {
      return `FREE HIT DISPATCHED! MASSIVE SIX! ${strikerName} capitalizes fully on the free hit, launching ${bowlerName} deep into the stands!`;
    }
    if (runsBat === 4) {
      return `FREE HIT CRACKED FOR FOUR! ${strikerName} finds the gap through covers and beats the boundary rider!`;
    }
  }

  switch (runsBat) {
    case 6:
      return `SIX! BOOM! That is huge! ${strikerName} reads the length early and clobbers ${bowlerName} over long-on for a maximum!`;
    case 4:
      return `FOUR! Glorious shot! Pierces the gap between extra cover and mid-off with supreme timing!`;
    case 3:
      return `THREE RUNS! Excellent running between the wickets by ${strikerName} pushing hard into the deep.`;
    case 2:
      return `TWO RUNS! Driven into the pocket, comfortable couple of runs taken.`;
    case 1:
      return `Single taken. ${strikerName} gently nudges to mid-wicket and rotates the strike.`;
    case 0:
    default:
      return `Dot ball. Good length delivery from ${bowlerName}, defended solidly back down the pitch.`;
  }
}

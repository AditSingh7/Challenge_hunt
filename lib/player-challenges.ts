import { challengesCol, teamsCol } from "./db";
import { isOptionalChallenge, type Challenge, type User } from "./types";

export interface PlayerChallengeState {
  challenges: Challenge[];
  solved: string[];
  patterns: string[];
}

/**
 * Builds the challenge list a user may see, with their (or their team's) progress.
 *
 * For players, a challenge's target output is the Stage 1 answer, so it is only
 * sent once that player has verified the pattern or solved the challenge.
 * Administrators always receive the full documents.
 */
export async function getPlayerChallengeState(user: User): Promise<PlayerChallengeState> {
  const isAdmin = user.role === "admin";

  const [all, team] = await Promise.all([
    (await challengesCol()).find({}, { projection: { _id: 0 } }).sort({ createdAt: 1, _id: 1 }).toArray(),
    user.teamId
      ? (await teamsCol()).findOne({ id: user.teamId }, { projection: { _id: 0, solved: 1, patterns: 1 } })
      : Promise.resolve(null),
  ]);

  const visible =
    !isAdmin && user.optionalChallengeId
      ? all.filter((challenge) => !isOptionalChallenge(challenge.number) || challenge.id === user.optionalChallengeId)
      : all;
  const visibleIds = new Set(visible.map((challenge) => challenge.id));
  const personalIds = new Set(
    isAdmin ? [] : visible.filter((challenge) => isOptionalChallenge(challenge.number)).map((challenge) => challenge.id)
  );

  const userSolved = user.solved ?? [];
  const userPatterns = user.patterns ?? [];

  const solved = team
    ? unique([
        ...team.solved.filter((id) => visibleIds.has(id) && !personalIds.has(id)),
        ...userSolved.filter((id) => personalIds.has(id)),
      ])
    : unique(userSolved.filter((id) => visibleIds.has(id)));

  const patterns = team
    ? unique([
        ...(team.patterns ?? []).filter((id) => visibleIds.has(id) && !personalIds.has(id)),
        ...userPatterns.filter((id) => personalIds.has(id)),
      ])
    : unique(userPatterns.filter((id) => visibleIds.has(id)));

  if (isAdmin) return { challenges: visible, solved, patterns };

  const unlocked = new Set([...solved, ...patterns]);
  const challenges = visible.map((challenge) =>
    unlocked.has(challenge.id) ? challenge : { ...challenge, sampleOutput: "" }
  );

  return { challenges, solved, patterns };
}

function unique(ids: string[]): string[] {
  return [...new Set(ids)];
}

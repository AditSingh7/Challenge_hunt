import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { challengesCol, isDuplicateKey, nowISO } from "@/lib/db";
import { getPlayerChallengeState } from "@/lib/player-challenges";
import { getSessionUserRecord } from "@/lib/auth";
import { starterTemplates } from "@/lib/templates";
import { broadcast } from "@/lib/events";
import { validateChallengeInput } from "@/lib/validate";
import { availableRuntimes } from "@/lib/judge";
import { getChallengeWindow } from "@/lib/challenge-window";
import type { Challenge } from "@/lib/types";

export async function GET() {
  const user = await getSessionUserRecord();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  if (user.role !== "admin") {
    const window = await getChallengeWindow();
    if (!window.open) {
      return NextResponse.json(
        { error: "Challenges are locked until the admin opens the event window." },
        { status: 403 }
      );
    }
  }

  const [state, runtimes] = await Promise.all([getPlayerChallengeState(user), availableRuntimes()]);

  return NextResponse.json({
    challenges: state.challenges,
    solved: state.solved,
    patterns: state.patterns,
    optionalChallengeId: user.optionalChallengeId ?? null,
    role: user.role,
    runtimes,
  });
}

export async function POST(req: NextRequest) {
  const admin = await getSessionUserRecord();
  if (!admin) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (admin.role !== "admin") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const parsed = validateChallengeInput(body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const challenges = await challengesCol();

  const challenge: Challenge = {
    id: `c-${randomUUID()}`,
    number: 0,
    title: parsed.value.title,
    category: parsed.value.category,
    difficulty: parsed.value.difficulty,
    points: parsed.value.points,
    patternPoints: parsed.value.patternPoints,
    codePoints: parsed.value.codePoints,
    desc: parsed.value.desc,
    sampleOutput: parsed.value.sampleOutput,
    codeTemplates: { ...starterTemplates(), ...(parsed.value.codeTemplates ?? {}) },
    createdAt: nowISO(),
  };

  // Numbers are unique; if two challenges are created at once, the loser retries with the next one.
  for (let attempt = 0; ; attempt += 1) {
    const latest = await challenges.find({}, { projection: { number: 1 } }).sort({ number: -1 }).limit(1).next();
    challenge.number = typeof latest?.number === "number" ? latest.number + 1 : 1;
    try {
      await challenges.insertOne({ ...challenge });
      break;
    } catch (error) {
      if (!isDuplicateKey(error) || attempt >= 4) throw error;
    }
  }

  broadcast({ type: "challenges" });
  broadcast({ type: "stats" });

  return NextResponse.json({ challenge }, { status: 201 });
}

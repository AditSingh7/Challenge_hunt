# TekQbe — Hack the Pattern

A real-time pattern-programming contest platform. Teams solve pattern challenges in two stages, earn points, and compete on a live leaderboard while administrators run the event from a dashboard.

## How a challenge works

1. **Stage 1 — Write the pattern.** Players read the problem statement and type the exact pattern it describes. A correct pattern earns the challenge's stage 1 points and unlocks the code editor.
2. **Stage 2 — Write the code.** Players write a C or Java program that prints the pattern. The program runs in a hosted sandbox and must match the target output line for line (trailing whitespace is ignored). Submissions that print the pattern directly without any program logic are rejected.

Progress and points are shared within a team (up to 2 players). Challenges 3 and 4 are an either/or pair: each player picks one, and progress on it is personal.

## Features

- Two-stage challenges with separate pattern and code points
- Teams with a shared score and a live leaderboard (Server-Sent Events)
- Event controls: homepage countdown, a timed challenge window, and leaderboard export to Excel
- Anti-cheat: leaving the challenge tab counts as a warning; the third warning suspends the account (admins can pause this, clear warnings, or unban)
- Admin dashboard to create, edit and delete challenges and manage players

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router) with React 19 and Tailwind CSS 4
- [MongoDB](https://www.mongodb.com) (Atlas) for users, teams, challenges, sessions and submissions
- [OnlineCompiler.io](https://onlinecompiler.io) for sandboxed code execution (GCC 15, OpenJDK 25)

## Getting started

Requirements: Node.js 20+ (or Bun) and a MongoDB database.

```bash
bun install          # or: npm install
cp .env.example .env.local
bun dev              # or: npm run dev
```

Open http://localhost:3000. The administrator account from `ADMIN_*` is created on first start.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `MONGODB_DB_NAME` | no | Database name (default `hack_the_pattern`) |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | yes, on first start | Bootstrap administrator account, created if it does not exist |
| `ONLINECOMPILER_API_KEY` | yes, in production | API key for code execution. Keep it server-side; never prefix it with `NEXT_PUBLIC_` |
| `LOCAL_CODE_EXECUTION` | no | Set to `true` in development to compile and run submissions on the local machine when no API key is set. **This is not a sandbox — never enable it in production.** |

## Scripts

| Command | Description |
|---|---|
| `bun dev` | Start the development server |
| `bun run build` | Create a production build |
| `bun start` | Serve the production build |
| `bun run lint` | Run ESLint |

## Project structure

```
app/
  (site)/        Pages: home, challenges, leaderboard, profile, rules, admin
  api/           Route handlers: auth, challenges, submit, teams, settings, events, admin
  login, register, logout
components/      UI components (challenge workspace, admin panel, leaderboard, timers)
lib/             Server logic: database, auth, judge, scoring, teams, events
```

## Deployment

The app needs a long-running Node.js server: live updates use an in-memory event bus over Server-Sent Events, so all users must be served by the same instance. Platforms that run a persistent Node process (Railway, Render, Fly.io, a VPS) work as-is. On serverless platforms such as Vercel, everything except real-time leaderboard updates works; pages refresh on navigation instead.

Set the environment variables above on the host, then build and start:

```bash
bun run build && bun start
```

## Credits

Built by **Adit Singh** and **Abhinav Tiwari**.

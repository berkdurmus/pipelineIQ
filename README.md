# PipelineIQ

Adaptive CI/CD Pipeline Orchestration: an RL-driven system that learns optimal build, test, and deployment strategies from code changes, developer behavior, and runtime metrics.

## Quick Start

1) Install dependencies (root workspaces):

```bash
npm install
```

2) Start the backend (Express on port 4000):

```bash
npm run start
# or during development with hot reload
npm run backend
```

3) Start the web app (Next.js on port 3000):

```bash
npm run web
```

Open `http://localhost:3000`.

## Features

- Change Impact Analysis: heuristic risk score from changed files, coverage, failures
- RL Agent: contextual bandit (epsilon-greedy) selecting pipeline plans
- Deployment Strategies: canary, blue/green, rolling with rollback rules and A/B toggles
- Multi-Environment Orchestration: dev/staging/prod scaling of build/test capacity
- Metrics Ingestion: simple buffer for online updates and policy rewards

## API

- `GET /health` → `{ ok: true }`
- `POST /api/decision` → body `{ changedFiles: string[], testCoverage: number, recentFailures: number, timeOfDay?: number, trafficLevel?: number }` returns `{ riskScore, plan, strategy }`
- `POST /api/metrics` → body `{ reward?: number, chosenAction?: string, ...metrics }` updates metrics and optional online learning
- `GET /api/environments` → lists states
- `POST /api/environments/scale` → body `{ environment: 'dev'|'staging'|'prod', buildAgents?: number, testEnvironments?: number }`

## Architecture

- Backend (`backend/`)
  - `src/index.ts`: HTTP API, wiring
  - `src/modules/changeImpact.ts`: risk scoring
  - `src/modules/rlAgent.ts`: bandit policy + action→plan mapping
  - `src/modules/deployStrategies.ts`: canary/blue-green/rolling builders
  - `src/modules/environments.ts`: environment scaling manager
  - `src/modules/metrics.ts`: metrics ingestor + optional policy update

- Web (`web/`)
  - Next.js App Router (`app/`)
  - Basic UI with shadcn-style components (`components/ui/`) and Tailwind

## Notes

- Backend path alias `@/*` is enabled via tsconfig and `tsconfig-paths` runtime registration.
- You can post rewards from real CI/CD outcomes to `/api/metrics` to adapt the policy online.

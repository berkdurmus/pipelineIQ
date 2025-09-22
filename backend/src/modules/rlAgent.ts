type PipelineAction =
  | "fast_minimal"
  | "balanced_parallel"
  | "thorough_canary"
  | "blue_green_robust";

type Context = {
  riskScore: number; // 0..1
  timeOfDay: number; // hour 0..23
  trafficLevel: number; // 0..1
};

type Plan = {
  action: PipelineAction;
  strategy: "canary" | "blue_green" | "rolling";
  parallelism: number;
  runE2E: boolean;
  scaleBuildAgents: number;
};

// Simple contextual bandit with epsilon-greedy and coarse context buckets
const qValues: Record<string, Record<PipelineAction, number>> = {};
const actionSpace: PipelineAction[] = [
  "fast_minimal",
  "balanced_parallel",
  "thorough_canary",
  "blue_green_robust",
];

const epsilon = 0.1;
const alpha = 0.2; // learning rate

export function selectPipelinePlan(context: Context): Plan {
  const key = contextKey(context);
  if (!qValues[key]) {
    qValues[key] = Object.fromEntries(
      actionSpace.map((a) => [a, 0] as const)
    ) as Record<PipelineAction, number>;
  }

  let chosen: PipelineAction;
  if (Math.random() < epsilon) {
    chosen = actionSpace[Math.floor(Math.random() * actionSpace.length)];
  } else {
    chosen = argmax(qValues[key]);
  }

  return actionToPlan(chosen, context);
}

export function updatePolicyWithOutcome(
  action: PipelineAction,
  reward: number,
  context?: Context
) {
  const key = context ? contextKey(context) : "global";
  if (!qValues[key]) {
    qValues[key] = Object.fromEntries(
      actionSpace.map((a) => [a, 0] as const)
    ) as Record<PipelineAction, number>;
  }
  const old = qValues[key][action] ?? 0;
  qValues[key][action] = old + alpha * (reward - old);
}

function contextKey(ctx: Context): string {
  const risk = Math.round(ctx.riskScore * 4); // 0..4
  const traffic = Math.round(ctx.trafficLevel * 4); // 0..4
  const tod = Math.floor(ctx.timeOfDay / 6); // 0..3
  return `r${risk}_t${traffic}_h${tod}`;
}

function argmax(values: Record<PipelineAction, number>): PipelineAction {
  return Object.entries(values).reduce(
    (best, [a, v]) => (v > values[best] ? (a as PipelineAction) : best),
    "fast_minimal" as PipelineAction
  );
}

function actionToPlan(action: PipelineAction, ctx: Context): Plan {
  switch (action) {
    case "fast_minimal":
      return {
        action,
        strategy: "rolling",
        parallelism: ctx.riskScore < 0.3 ? 6 : 3,
        runE2E: ctx.riskScore > 0.6 ? true : false,
        scaleBuildAgents: ctx.trafficLevel > 0.7 ? 1 : 0,
      };
    case "balanced_parallel":
      return {
        action,
        strategy: "rolling",
        parallelism: 4,
        runE2E: true,
        scaleBuildAgents: 1,
      };
    case "thorough_canary":
      return {
        action,
        strategy: "canary",
        parallelism: 3,
        runE2E: true,
        scaleBuildAgents: 2,
      };
    case "blue_green_robust":
      return {
        action,
        strategy: "blue_green",
        parallelism: 2,
        runE2E: true,
        scaleBuildAgents: 2,
      };
  }
}

export type { PipelineAction, Context, Plan };

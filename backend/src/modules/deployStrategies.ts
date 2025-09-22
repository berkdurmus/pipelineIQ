type StrategyKind = "canary" | "blue_green" | "rolling";

type Strategy = {
  kind: StrategyKind;
  steps: Array<{ name: string; description: string; canRollback: boolean }>;
  rollbackPolicy: "immediate" | "threshold" | "manual";
  metricsToWatch: string[];
  abTesting?: { variants: number; metric: string };
};

export function buildDeploymentStrategy(
  kind: StrategyKind,
  opts: { riskScore: number }
): Strategy {
  const commonMetrics = ["error_rate", "latency_p95", "cpu", "memory"];
  if (kind === "canary") {
    return {
      kind,
      steps: [
        {
          name: "deploy_canary_5%",
          description: "Deploy to 5% traffic",
          canRollback: true,
        },
        {
          name: "observe_10m",
          description: "Observe metrics for 10 minutes",
          canRollback: true,
        },
        {
          name: "ramp_25%",
          description: "Increase canary to 25%",
          canRollback: true,
        },
        {
          name: "ramp_50%",
          description: "Increase canary to 50%",
          canRollback: true,
        },
        {
          name: "full_rollout",
          description: "Rollout to 100%",
          canRollback: true,
        },
      ],
      rollbackPolicy: opts.riskScore > 0.6 ? "immediate" : "threshold",
      metricsToWatch: commonMetrics,
      abTesting: { variants: 2, metric: "error_rate" },
    };
  }
  if (kind === "blue_green") {
    return {
      kind,
      steps: [
        {
          name: "provision_green",
          description: "Provision green environment",
          canRollback: true,
        },
        {
          name: "run_smoke_tests",
          description: "Run smoke and E2E tests",
          canRollback: true,
        },
        {
          name: "switch_traffic",
          description: "Switch traffic to green",
          canRollback: true,
        },
      ],
      rollbackPolicy: "immediate",
      metricsToWatch: [...commonMetrics, "availability"],
      abTesting: { variants: 2, metric: "latency_p95" },
    };
  }
  // rolling
  return {
    kind,
    steps: [
      {
        name: "batch_1",
        description: "Deploy to first batch of instances",
        canRollback: true,
      },
      {
        name: "batch_2",
        description: "Deploy to second batch of instances",
        canRollback: true,
      },
      {
        name: "batch_3",
        description: "Deploy to final batch of instances",
        canRollback: true,
      },
    ],
    rollbackPolicy: "threshold",
    metricsToWatch: commonMetrics,
  };
}

export type { StrategyKind, Strategy };

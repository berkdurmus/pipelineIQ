type EnvironmentName = "dev" | "staging" | "prod";

type EnvironmentState = {
  name: EnvironmentName;
  buildAgents: number;
  testEnvironments: number;
};

export class EnvironmentManager {
  private states: Record<EnvironmentName, EnvironmentState> = {
    dev: { name: "dev", buildAgents: 1, testEnvironments: 1 },
    staging: { name: "staging", buildAgents: 2, testEnvironments: 2 },
    prod: { name: "prod", buildAgents: 3, testEnvironments: 3 },
  };

  listEnvironments(): EnvironmentState[] {
    return Object.values(this.states);
  }

  scale(input: {
    environment: EnvironmentName;
    buildAgents?: number;
    testEnvironments?: number;
  }): EnvironmentState {
    const state = this.states[input.environment];
    if (!state) throw new Error("unknown_environment");
    if (typeof input.buildAgents === "number")
      state.buildAgents = clampMin(1, input.buildAgents);
    if (typeof input.testEnvironments === "number")
      state.testEnvironments = clampMin(1, input.testEnvironments);
    return state;
  }
}

function clampMin(min: number, val: number): number {
  return Math.max(min, val);
}

export type { EnvironmentName, EnvironmentState };

export type ChangeImpactInput = {
  changedFiles?: string[];
  testCoverage?: number; // 0..1
  recentFailures?: number; // count of failed runs in recent history
};

export function computeChangeImpactRisk(input: ChangeImpactInput): number {
  const files = input.changedFiles?.length ?? 0;
  const coverage = clamp01(input.testCoverage ?? 0.7);
  const failures = Math.min(10, Math.max(0, input.recentFailures ?? 0));

  // Heuristic: more files + lower coverage + recent failures => higher risk
  const fileRisk = 1 - Math.exp(-files / 8);
  const coverageRisk = 1 - coverage; // low coverage -> high risk
  const failureRisk = failures / 10;

  const risk = clamp01(0.5 * fileRisk + 0.3 * coverageRisk + 0.2 * failureRisk);
  return Number(risk.toFixed(3));
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

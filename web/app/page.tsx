"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function HomePage() {
  const [changedFiles, setChangedFiles] = useState<string>(
    "src/app.ts, src/utils/helpers.ts"
  );
  const [testCoverage, setTestCoverage] = useState<number>(0.75);
  const [recentFailures, setRecentFailures] = useState<number>(0);

  const [decision, setDecision] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);

  async function requestDecision() {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:4000/api/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          changedFiles: changedFiles
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          testCoverage,
          recentFailures,
        }),
      });
      const data = await res.json();
      setDecision(data);
    } finally {
      setLoading(false);
    }
  }

  async function sendDecisionFeedback(reward: number) {
    try {
      const chosenAction = decision?.plan?.action;
      if (!chosenAction) return;
      await fetch("http://localhost:4000/api/metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reward, chosenAction }),
      });
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="advisor">
        <TabsList>
          <TabsTrigger value="advisor">Advisor</TabsTrigger>
          <TabsTrigger value="environments">Environments</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
        </TabsList>

        <TabsContent value="advisor" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Change Impact Analysis</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Changed Files (comma-separated)
                </label>
                <input
                  className="w-full rounded-md border px-3 py-2"
                  value={changedFiles}
                  onChange={(e) => setChangedFiles(e.target.value)}
                  placeholder="src/app.ts, src/utils/helpers.ts"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Test Coverage
                </label>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.01}
                  className="w-full rounded-md border px-3 py-2"
                  value={testCoverage}
                  onChange={(e) => setTestCoverage(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Recent Failures
                </label>
                <input
                  type="number"
                  min={0}
                  className="w-full rounded-md border px-3 py-2"
                  value={recentFailures}
                  onChange={(e) => setRecentFailures(Number(e.target.value))}
                />
              </div>

              <div className="flex items-end">
                <Button disabled={loading} onClick={requestDecision}>
                  {loading ? "Analyzing…" : "Get Recommendation"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {decision && (
            <Card>
              <CardHeader>
                <CardTitle>Recommended Plan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">
                      Risk Score
                    </div>
                    <div className="text-xl font-semibold">
                      {decision.riskScore}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">Action</div>
                    <div className="text-xl font-semibold">
                      {decision.plan.action}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">
                      Strategy
                    </div>
                    <div className="text-xl font-semibold">
                      {decision.plan.strategy}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">
                      Parallelism
                    </div>
                    <div className="text-xl font-semibold">
                      {decision.plan.parallelism}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">Run E2E</div>
                    <div className="text-xl font-semibold">
                      {decision.plan.runE2E ? "Yes" : "No"}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">
                      Scale Build Agents
                    </div>
                    <div className="text-xl font-semibold">
                      {decision.plan.scaleBuildAgents}
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="mb-2 text-sm font-medium">
                    Deployment Steps
                  </div>
                  <ol className="list-decimal space-y-2 pl-5">
                    {decision.strategy.steps.map((s: any) => (
                      <li key={s.name} className="">
                        <span className="font-medium">{s.name}</span>:{" "}
                        {s.description}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-6 flex gap-3">
                  <Button onClick={() => sendDecisionFeedback(1)}>
                    Mark Success (reward +1)
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => sendDecisionFeedback(0)}
                  >
                    Mark Neutral (reward 0)
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => sendDecisionFeedback(-1)}
                  >
                    Mark Failure (reward -1)
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="environments">
          <Environments />
        </TabsContent>

        <TabsContent value="metrics">
          <MetricsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Environments() {
  const [envs, setEnvs] = useState<any[]>([]);
  async function load() {
    const res = await fetch("http://localhost:4000/api/environments");
    const data = await res.json();
    setEnvs(data);
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Environments</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-3">
          {envs.map((e) => (
            <div key={e.name} className="rounded-lg border p-4">
              <div className="text-sm text-muted-foreground">{e.name}</div>
              <div className="mt-1 text-xl font-semibold">
                {e.buildAgents} build agents
              </div>
              <div className="text-sm">{e.testEnvironments} test envs</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function MetricsPanel() {
  const [items, setItems] = useState<any[]>([]);
  async function refresh() {
    const res = await fetch("http://localhost:4000/api/metrics/recent");
    const data = await res.json();
    setItems(data.items ?? []);
  }
  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 5000);
    return () => clearInterval(id);
  }, []);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Metrics</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Reward</th>
                <th className="py-2 pr-4">Error Rate</th>
                <th className="py-2 pr-4">Latency P95</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.timestamp} className="border-b">
                  <td className="py-2 pr-4">{formatTime(m.timestamp)}</td>
                  <td className="py-2 pr-4">{m.chosenAction ?? "-"}</td>
                  <td className="py-2 pr-4">{m.reward ?? "-"}</td>
                  <td className="py-2 pr-4">{m.error_rate ?? "-"}</td>
                  <td className="py-2 pr-4">{m.latency_p95 ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function formatTime(ts?: number) {
  if (!ts) return "-";
  const d = new Date(ts);
  return d.toLocaleTimeString();
}

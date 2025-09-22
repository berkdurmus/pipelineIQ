import express, { Request, Response } from "express";
import cors from "cors";
import pino from "pino";

import { computeChangeImpactRisk } from "@/modules/changeImpact";
import { selectPipelinePlan, updatePolicyWithOutcome } from "@/modules/rlAgent";
import { buildDeploymentStrategy } from "@/modules/deployStrategies";
import { EnvironmentManager } from "@/modules/environments";
import { MetricsIngestor } from "@/modules/metrics";

const logger = pino({ name: "pipelineiq-backend" });
const app = express();
app.use(cors());
app.use(express.json());

const envManager = new EnvironmentManager();
const metricsIngestor = new MetricsIngestor();

app.get("/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post("/api/decision", (req: Request, res: Response) => {
  try {
    const {
      changedFiles,
      testCoverage,
      recentFailures,
      timeOfDay,
      trafficLevel,
    } = req.body ?? {};
    const riskScore = computeChangeImpactRisk({
      changedFiles,
      testCoverage,
      recentFailures,
    });
    const context = {
      riskScore,
      timeOfDay:
        typeof timeOfDay === "number" ? timeOfDay : new Date().getHours(),
      trafficLevel: typeof trafficLevel === "number" ? trafficLevel : 0.5,
    };

    const plan = selectPipelinePlan(context);
    const strategy = buildDeploymentStrategy(plan.strategy, { riskScore });
    res.json({ plan, strategy, riskScore });
  } catch (error) {
    logger.error({ err: error }, "decision error");
    res.status(400).json({ error: "invalid_request" });
  }
});

app.post("/api/metrics", (req: Request, res: Response) => {
  try {
    metricsIngestor.ingest(req.body);

    // Optional online learning update
    const { reward, chosenAction } = req.body ?? {};
    if (typeof reward === "number" && chosenAction) {
      updatePolicyWithOutcome(chosenAction, reward);
    }

    res.json({ ok: true });
  } catch (error) {
    logger.error({ err: error }, "metrics error");
    res.status(400).json({ error: "invalid_request" });
  }
});

app.get("/api/metrics/recent", (_req: Request, res: Response) => {
  try {
    res.json({ items: metricsIngestor.recent(100) });
  } catch (error) {
    logger.error({ err: error }, "metrics_recent error");
    res.status(400).json({ error: "invalid_request" });
  }
});

app.get("/api/environments", (_req: Request, res: Response) => {
  res.json(envManager.listEnvironments());
});

app.post("/api/environments/scale", (req: Request, res: Response) => {
  const { environment, buildAgents, testEnvironments } = req.body ?? {};
  try {
    const result = envManager.scale({
      environment,
      buildAgents,
      testEnvironments,
    });
    res.json(result);
  } catch (error) {
    logger.error({ err: error }, "scale error");
    res.status(400).json({ error: "invalid_request" });
  }
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(PORT, () => {
  logger.info(`Backend listening on http://localhost:${PORT}`);
});

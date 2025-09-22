import { z } from "zod";

const MetricsSchema = z.object({
  pipelineId: z.string().optional(),
  chosenAction: z.string().optional(),
  reward: z.number().optional(),
  error_rate: z.number().optional(),
  latency_p95: z.number().optional(),
  cpu: z.number().optional(),
  memory: z.number().optional(),
  timestamp: z.number().optional(),
});

export class MetricsIngestor {
  private buffer: Array<z.infer<typeof MetricsSchema>> = [];

  ingest(data: unknown) {
    const parsed = MetricsSchema.parse(data);
    const record = { ...parsed, timestamp: parsed.timestamp ?? Date.now() };
    this.buffer.push(record);
    if (this.buffer.length > 1000) {
      this.buffer.shift();
    }
  }

  recent(limit = 100) {
    return this.buffer.slice(-limit);
  }
}

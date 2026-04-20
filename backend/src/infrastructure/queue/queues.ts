import { Queue, QueueEvents, Worker, Job } from "bullmq";
import { createQueueConnection } from "@/infrastructure/redis/redis";
import { logger } from "@/infrastructure/logger/logger";
import { QueueName, type QueueNameType } from "@/constants";

const connections = new Map<QueueNameType, ReturnType<typeof createQueueConnection>>();
const queues = new Map<QueueNameType, Queue>();

function conn(name: QueueNameType) {
  if (!connections.has(name)) connections.set(name, createQueueConnection());
  return connections.get(name)!;
}

export function getQueue(name: QueueNameType): Queue {
  if (!queues.has(name)) {
    queues.set(
      name,
      new Queue(name, {
        connection: conn(name),
        defaultJobOptions: {
          attempts: 5,
          backoff: { type: "exponential", delay: 1_000 },
          removeOnComplete: { age: 3_600, count: 1_000 },
          removeOnFail: { age: 24 * 3_600 },
        },
      }),
    );
  }
  return queues.get(name)!;
}

export function createWorker<T = unknown, R = unknown>(
  name: QueueNameType,
  processor: (job: Job<T, R>) => Promise<R>,
  concurrency = 5,
): Worker<T, R> {
  const w = new Worker<T, R>(name, processor, {
    connection: createQueueConnection(),
    concurrency,
  });
  w.on("failed", (job, err) =>
    logger.error("job failed", { queue: name, id: job?.id, err: err.message }),
  );
  w.on("completed", (job) => logger.debug("job done", { queue: name, id: job.id }));
  return w;
}

export function createQueueEvents(name: QueueNameType): QueueEvents {
  return new QueueEvents(name, { connection: createQueueConnection() });
}

export async function closeAllQueues(): Promise<void> {
  for (const q of queues.values()) await q.close();
  for (const c of connections.values()) c.disconnect();
}

export { QueueName };

import http from "http";
import { createApp } from "./app";
import { env } from "@/config/env";
import { logger } from "@/infrastructure/logger/logger";
import { initSocket } from "@/infrastructure/websocket/socket";
import { startEventBus } from "@/infrastructure/events/eventBus";
import { startWorkers } from "@/workers";
import { closePool } from "@/infrastructure/db/pool";
import { closeAllQueues } from "@/infrastructure/queue/queues";

async function bootstrap() {
  const app = createApp();
  const server = http.createServer(app);

  initSocket(server);
  await startEventBus();
  startWorkers();

  server.listen(env.PORT, () => {
    logger.info(`🚀 SwiftEats API listening on :${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received — graceful shutdown`);
    server.close();
    try {
      await closeAllQueues();
      await closePool();
    } catch (err) {
      logger.error("shutdown error", { err: (err as Error).message });
    }
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("unhandledRejection", (reason) =>
    logger.error("unhandledRejection", { reason: String(reason) }),
  );
  process.on("uncaughtException", (err) =>
    logger.error("uncaughtException", { err: err.message, stack: err.stack }),
  );
}

bootstrap().catch((err) => {
  logger.error("bootstrap failed", { err: (err as Error).message });
  process.exit(1);
});

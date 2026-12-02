import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

async function startServer(): Promise<void> {
  await connectDatabase(env.MONGODB_URI);

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        clientUrl: env.CLIENT_URL,
        demoModeEnabled: env.ENABLE_DEMO_MODE,
      },
      "SocialMax API server listening",
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down SocialMax API server");
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

startServer().catch((error) => {
  logger.fatal({ err: error }, "Failed to start SocialMax API server");
  process.exit(1);
});

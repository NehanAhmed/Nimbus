import { createServer } from "node:http";
import app from "./app.js";
import { env } from "./config.js";
import { config } from "dotenv";
import { initWebSocketServer } from "./realtime/ws.js";
import { closePublisher } from "./redis/publisher.js";
import {
  closeSubscriber,
  subscribeToChannel,
} from "./redis/subscriber.js";
import { WORKSPACE_EVENTS_CHANNEL } from "./redis/channels.js";

interface WorkspaceEventMessage {
  workspaceId: string;
  event: {
    type: string;
    data: unknown;
  };
}

config({ path: ".env.local" });

const server = createServer(app);
initWebSocketServer(server);

server.listen(env.PORT, () => {
  subscribeToChannel(WORKSPACE_EVENTS_CHANNEL, (message) => {
    try {
      const parsed = JSON.parse(message) as WorkspaceEventMessage;
      console.log(
        `Workspace event (${parsed.event.type}) for workspace ${parsed.workspaceId}`,
      );
    } catch (error) {
      console.error("Failed to parse workspace event:", error);
    }
  });
  console.log(`Server is running on port ${env.PORT}`);
});

const shutdown = (): void => {
  console.log("Shutting down...");
  void closePublisher();
  void closeSubscriber();
  server.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

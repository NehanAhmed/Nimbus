import { createServer } from "node:http";
import app from "./app.js";
import { env } from "./config.js";
import { config } from "dotenv";
import {
  broadcastToWorkspace,
  clearWorkspaceSubscriptions,
  initWebSocketServer,
  removeUserWorkspaceSubscriptions,
  sendToUser,
} from "./realtime/ws.js";
import { closePublisher } from "./redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "./redis/channels.js";
import type { EventMessage } from "./redis/publisher.js";
import { closeSubscriber, subscribeToChannel } from "./redis/subscriber.js";
import {
  startRecurrenceScheduler,
  stopRecurrenceScheduler,
} from "./jobs/recurrence.js";

config({ path: ".env.local" });

const server = createServer(app);
initWebSocketServer(server);

function handleWorkspaceEvent(parsed: EventMessage): void {
  const { workspaceId, event, targetUserId } = parsed;

  if (targetUserId) {
    sendToUser(targetUserId, event);
    return;
  }

  if (event.type === "member.removed") {
    const removedUserId = (event.data as { userId?: string }).userId;
    if (removedUserId) {
      sendToUser(removedUserId, event);
      removeUserWorkspaceSubscriptions(removedUserId, workspaceId);
    }
    broadcastToWorkspace(workspaceId, event);
    return;
  }

  broadcastToWorkspace(workspaceId, event);

  if (event.type === "workspace.deleted") {
    clearWorkspaceSubscriptions(workspaceId);
  }
}

server.listen(env.PORT, () => {
  subscribeToChannel(WORKSPACE_EVENTS_CHANNEL, (message) => {
    try {
      const parsed = JSON.parse(message) as EventMessage;
      handleWorkspaceEvent(parsed);
    } catch (error) {
      console.error("Failed to parse workspace event:", error);
    }
  });
  // Recurring templates materialize in-process on a timer; the catch-up pass
  // inside the start also covers downtime after a restart.
  startRecurrenceScheduler();
  console.log(`Server is running on port ${env.PORT}`);
});

const shutdown = (): void => {
  console.log("Shutting down...");
  stopRecurrenceScheduler();
  void closePublisher();
  void closeSubscriber();
  server.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

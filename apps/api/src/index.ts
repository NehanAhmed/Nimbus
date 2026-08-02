import { createServer } from "node:http";
import app from "./app.js";
import { env } from "./config.js";
import { config } from "dotenv";
import { initWebSocketServer } from "./realtime/ws.js";

config({ path: ".env.local" });

const server = createServer(app);
initWebSocketServer(server);

server.listen(env.PORT, () => {
  console.log(`Server is running on port ${env.PORT}`);
});

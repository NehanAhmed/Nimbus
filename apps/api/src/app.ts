import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import issueRoutes from "./routes/issue.js";
import sprintRoutes from "./routes/sprint.js";
import { generalLimiter } from "./middleware/rate-limiter.js";
import workspaceRoutes from "./routes/workspace.js";
import labelRoutes from "./routes/label.js";
import commentRoutes from "./routes/comment.js";
import notificationRoutes from "./routes/notification.js";
import watcherRoutes from "./routes/watcher.js";
import templateRoutes from "./routes/template.js";
import linkRoutes from "./routes/link.js";
import viewRoutes from "./routes/view.js";
import analyticsRoutes from "./routes/analytics.js";
import { sendError } from "./helpers/api.helper.js";
import { env } from "./config.js";

const app: Express = express();

// Trust the reverse proxy hop only when explicitly enabled, so rate limiting
// sees the real client IP. Never enable unless the proxy overwrites
// X-Forwarded-For — otherwise clients can spoof it and bypass the limiters.
app.set("trust proxy", env.TRUST_PROXY);

const allowedOrigins = env.WEB_APP_ORIGIN.split(",").map((origin) =>
  origin.trim(),
);

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  }),
);
app.use(generalLimiter);
app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRoutes);
app.use("/workspace", workspaceRoutes);
app.use("/workspace", issueRoutes);
app.use("/workspace", sprintRoutes);
app.use("/workspace", labelRoutes);
app.use("/workspace", commentRoutes);
app.use("/workspace", watcherRoutes);
app.use("/workspace", templateRoutes);
app.use("/workspace", linkRoutes);
app.use("/workspace", viewRoutes);
app.use("/workspace", analyticsRoutes);
app.use("/notifications", notificationRoutes);

app.use((req: Request, res: Response) => {
  sendError(res, "Route not found", 404, {});
});

/* eslint-disable @typescript-eslint/no-unused-vars */
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  // Malformed JSON bodies are a client error, not a server error.
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    sendError(res, "Invalid JSON payload", 400, {});
    return;
  }
  console.error("Unhandled error:", err);
  sendError(res, "Internal server error", 500, {});
});
/* eslint-enable @typescript-eslint/no-unused-vars */

export default app;

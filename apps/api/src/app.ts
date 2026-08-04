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
import { generalLimiter } from "./middleware/rate-limiter.js";
import workspaceRoutes from "./routes/workspace.js";
import labelRoutes from "./routes/label.js";
import { sendError } from "./helpers/api.helper.js";
import { env } from "./config.js";

const app: Express = express();

// Trust the single hop in front of the API (reverse proxy / load balancer) so
// rate limiting sees the real client IP instead of the proxy's.
app.set("trust proxy", 1);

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
app.use("/workspace", labelRoutes);

app.use((req: Request, res: Response) => {
  sendError(res, "Route not found", 404, {});
});

/* eslint-disable @typescript-eslint/no-unused-vars */
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  sendError(res, "Internal server error", 500, {});
});
/* eslint-enable @typescript-eslint/no-unused-vars */

export default app;

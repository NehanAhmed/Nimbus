import express, { type Express } from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.js";
import { generalLimiter } from "./middleware/rate-limiter.js";

const app: Express = express();

app.use(generalLimiter);
app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRoutes);

export default app;

import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/index.js";
import { apiRouter } from "./routes/index.js";

export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.corsOrigins, credentials: false }));
app.use(express.json({ limit: "20kb" }));
app.use("/api/v1", apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

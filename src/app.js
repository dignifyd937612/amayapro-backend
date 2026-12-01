import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";

import contactRoutes from "./routes/contact.routes.js";
import authRoutes from "./routes/auth.routes.js";

import { errorHandler } from "./middleware/errorHandler.js";

import {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  SESSION_TTL_MS,
} from "./config/session.js";

import leadsRoutes from "./routes/leads.routes.js";

export const createApp = () => {
  const app = express();

  const isProduction = process.env.NODE_ENV === "production";

  const sessionSecret = process.env.SESSION_SECRET;

  if (!sessionSecret || Buffer.byteLength(sessionSecret) < 32) {
    throw new Error(
      "SESSION_SECRET must contain at least 32 bytes.",
    );
  }

  // Configure trusted proxy only when the deployment requires it.
  if (process.env.TRUST_PROXY === "1") {
    app.set("trust proxy", 1);
  }

  app.disable("x-powered-by");

  // Exact frontend origin allowlist.
  const allowedOrigins = new Set(
    (process.env.CORS_ORIGINS || "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  );

  app.use(helmet());

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }

        return callback(new Error("CORS_ORIGIN_NOT_ALLOWED"));
      },

      credentials: true,

      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],

      allowedHeaders: ["Content-Type"],

      maxAge: 86400,
    }),
  );

  if (!isProduction) {
    app.use(morgan("dev"));
  }

  app.use(express.json({ limit: "10kb" }));

  app.use(
    express.urlencoded({
      extended: false,
      limit: "10kb",
    }),
  );

  // MongoDB-backed session store.
  const sessionStore = MongoStore.create({
    client: mongoose.connection.getClient(),
    dbName: mongoose.connection.name,
    collectionName: "amaya_sessions",
    ttl: SESSION_TTL_MS / 1000,
    autoRemove: "native",
  });

  app.use(
    session({
      name: SESSION_COOKIE_NAME,

      secret: sessionSecret,

      store: sessionStore,

      resave: false,

      saveUninitialized: false,

      rolling: false,

      proxy: process.env.TRUST_PROXY === "1",

      cookie: sessionCookieOptions,
    }),
  );

  // Health check.
  app.get("/api/health", (_req, res) => {
    const databaseConnected = mongoose.connection.readyState === 1;

    return res.status(databaseConnected ? 200 : 503).json({
      success: databaseConnected,
      message: databaseConnected
        ? "Backend and database are running successfully."
        : "Database connection unavailable.",
      database: databaseConnected ? "connected" : "disconnected",
    });
  });

  // Authentication routes.
  app.use("/api/auth", authRoutes);

  app.use("/api/leads", leadsRoutes);

  // Public website contact form.
  app.use("/api/contact", contactRoutes);

  // Unknown routes.
  app.use((_req, res) => {
    return res.status(404).json({
      success: false,
      message: "API endpoint not found.",
    });
  });

  // Must be the final middleware.
  app.use(errorHandler);

  return app;
};
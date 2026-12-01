import "dotenv/config";

import mongoose from "mongoose";

import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT) || 5005;

const startServer = async () => {
  try {
    // Validate essential configuration.
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing.");
    }

    // Connect database before creating the session store.
    await connectDB();

    // Initialize Express application.
    const app = createApp();

    const server = app.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log("AMAYA BACKEND STARTED");
      console.log("-----------------------------------");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
      console.log("MongoDB: Connected");
      console.log("-----------------------------------");
    });

    let isShuttingDown = false;

    const shutdown = (signal) => {
      if (isShuttingDown) return;

      isShuttingDown = true;

      console.log(`${signal} received. Shutting down...`);

      server.close(async () => {
        try {
          await mongoose.disconnect();
          console.log("MongoDB disconnected.");
        } catch (error) {
          console.error("Database shutdown error:", error.message);
          process.exitCode = 1;
        }
      });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Server startup failed:", error.message);

    await mongoose.disconnect();

    process.exitCode = 1;
  }
};

startServer();
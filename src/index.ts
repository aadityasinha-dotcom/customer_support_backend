import express from "express";
import cors from "cors";

import { config, validateConfig } from "./config.js";
import chatRouter from "./routes/chat.js";
import { initializeDatabase } from "./init-db.js";

validateConfig();

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/chat", chatRouter);

async function start() {
  await initializeDatabase();

  app.listen(config.port, () => {
    console.log(
      `🚀 Server running on port ${config.port}`
    );
  });
}

start();

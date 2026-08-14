import "dotenv/config";
import express from "express";
import cors from "cors";
import { Pool } from "pg";
import { handleDemo } from "./routes/demo";
import { createMathHeroesRouter } from "./routes/math-heroes";
import { createMemoryStore, createPostgresStore } from "./data/store";

export function createServer() {
  const app = express();
  const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;
  const store = pool ? createPostgresStore(pool) : createMemoryStore();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);
  app.use("/api", createMathHeroesRouter(store));
  app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error?.name === "ZodError") return res.status(400).json({ error: "Invalid request" });
    console.error("Math Heroes API error", error instanceof Error ? error.message : error);
    res.status(500).json({ error: "Something went wrong" });
  });

  return app;
}

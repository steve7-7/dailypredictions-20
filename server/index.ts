import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handlePredictions } from "./routes/predictions";
import { handlePerformanceStats } from "./routes/performance-stats";
import { handlePastPredictions } from "./routes/past-predictions";
import { handleBetigoloHistory } from "./routes/betigolo-history";
import {
  handleBetminerAccumulators,
  handleClearBetminerCache,
} from "./routes/betminer-accumulators";
import { handleLiveMatches } from "./routes/live-matches";
import { handleTeamMedia } from "./routes/team-media";
import { handlePages } from "./routes/pages";
import { handleGetFlag } from "./routes/flags";
import { handleGetNews } from "./routes/news";
import { handleEspnAssets } from "./routes/espn-assets";
import scoreboard from "./routes/scoreboard";
import oddsApi from "./routes/odds";
import basketballMatches from "./routes/basketball";
import summary from "./routes/summary";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/debug/env", (_req, res) => {
    res.json({
      hasApiKey: !!process.env.RAPIDAPI_KEY,
      nodeEnv: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/pages", handlePages);
  app.get("/api/demo", handleDemo);
  app.get("/api/predictions", handlePredictions);
  app.get("/api/performance-stats", handlePerformanceStats);
  app.get("/api/past-predictions", handlePastPredictions);
  app.get("/api/betigolo-history", handleBetigoloHistory);
  app.get("/api/betminer-accumulators", handleBetminerAccumulators);
  app.post("/api/cache/clear", handleClearBetminerCache);
  app.get("/api/live-matches", handleLiveMatches);
  app.get("/api/team/:teamId/media", handleTeamMedia);
  app.get("/api/flag", handleGetFlag);
  app.get("/api/news", handleGetNews);
  app.get("/api/espn-assets", handleEspnAssets);
  const toFlatQuery = (
    query: express.Request["query"],
  ): Record<string, string | string[] | undefined> => {
    const out: Record<string, string | string[] | undefined> = {};
    for (const [key, value] of Object.entries(query ?? {})) {
      if (typeof value === "string") {
        out[key] = value;
      } else if (Array.isArray(value)) {
        out[key] = value.filter((v): v is string => typeof v === "string");
      }
    }
    return out;
  };

  app.all("/api/matches/scoreboard", (req, res) => {
    void scoreboard({ method: req.method, query: toFlatQuery(req.query) }, res);
  });
  app.all("/api/matches/odds", (req, res) => {
    void oddsApi(
      { method: req.method, query: toFlatQuery(req.query), body: req.body },
      res,
    );
  });
  app.all("/api/matches/basketball", (req, res) => {
    void basketballMatches({ method: req.method }, res);
  });
  app.all("/api/matches/summary", (req, res) => {
    void summary({ method: req.method, query: toFlatQuery(req.query) }, res);
  });

  return app;
}

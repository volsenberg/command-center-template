import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { config } from "./config/env";
import { getDb } from "./db/sqlite";
import { createGatewayAuthMiddleware } from "./middleware/auth.middleware";
import {
  apiSecurityHeaders,
  createStrictCorsMiddleware,
} from "./middleware/security";
import dashboardRoutes from "./routes/dashboard.routes";
import provincesRoutes from "./routes/provinces.routes";

export function createApp(options?: { requireGatewayAuth?: boolean }) {
  const app = express();

  app.disable("x-powered-by");
  app.use(createStrictCorsMiddleware());
  app.use(apiSecurityHeaders);

  // Health check / readiness probe
  app.get("/health", (_req, res) => {
    try {
      getDb().prepare("SELECT 1").get();
      res.json({
        status: "ok",
        service: "command-center-backend",
        database: "sqlite",
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: "degraded",
        service: "command-center-backend",
        database: "unreachable",
      });
    }
  });

  // Enforce read-only HTTP methods on /api
  app.use("/api", (req, res, next) => {
    if (
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      req.method !== "OPTIONS"
    ) {
      res.setHeader("Allow", "GET, HEAD, OPTIONS");
      res.status(405).json({ error: "Method Not Allowed" });
      return;
    }
    next();
  });

  // Optional HMAC gateway authentication
  app.use(
    "/api",
    createGatewayAuthMiddleware({
      required: options?.requireGatewayAuth,
    }),
  );

  // Domain API routers
  app.use("/api", dashboardRoutes);
  app.use("/api", provincesRoutes);

  // 404 fallback
  app.use((_req, res) => {
    res.status(404).json({ error: "Endpoint not found" });
  });

  // Generic error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[command-center-backend] Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

const isMainModule =
  typeof require !== "undefined" && require.main === module;

if (isMainModule) {
  // Initialize & auto-seed portable SQLite DB before accepting traffic
  getDb();
  const app = createApp();
  app.listen(config.port, config.host, () => {
    console.log(
      `[command-center-backend] Listening on http://${config.host}:${config.port} (db=${config.sqliteDbPath}, gatewayAuth=${config.requireGatewayAuth})`,
    );
  });
}

export default createApp;

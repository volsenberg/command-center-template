import fs from "node:fs";
import path from "node:path";

function loadEnvIfPresent(filePath: string): void {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line
      .slice(eqIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

// Load backend/.env first, falling back to monorepo root .env
loadEnvIfPresent(path.resolve(process.cwd(), ".env"));
loadEnvIfPresent(path.resolve(process.cwd(), "..", ".env"));

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseNonNegativeInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function resolveDefaultDbPath(): string {
  const configured = process.env.SQLITE_DB_PATH?.trim();
  if (configured) {
    return path.resolve(process.cwd(), configured);
  }
  const rootCandidate = path.resolve(process.cwd(), "db", "command-center.sqlite");
  if (fs.existsSync(path.dirname(rootCandidate))) {
    return rootCandidate;
  }
  return path.resolve(process.cwd(), "..", "db", "command-center.sqlite");
}

export const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  host: process.env.HOST || "127.0.0.1",
  port: parsePositiveInt(process.env.PORT, 3003),
  sqliteDbPath: resolveDefaultDbPath(),
  trustProxyHops: parseNonNegativeInt(process.env.TRUST_PROXY_HOPS, 0),
  trustRealIpHeader: process.env.TRUST_REAL_IP_HEADER === "true",
  corsAllowedOrigins: (process.env.CORS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  gatewaySecret: process.env.GATEWAY_SECRET ?? "",
  requireGatewayAuth: process.env.REQUIRE_GATEWAY_AUTH === "true",
} as const;

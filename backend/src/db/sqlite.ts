import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { config } from "../config/env";
import { seedSqliteDatabase } from "./seed-data";

const globalForSqlite = globalThis as typeof globalThis & {
  __commandCenterSqlite?: DatabaseSync;
};

function resolveSchemaPath(): string {
  const candidates = [
    path.resolve(process.cwd(), "db", "schema.sql"),
    path.resolve(process.cwd(), "..", "db", "schema.sql"),
    path.resolve(__dirname, "..", "..", "..", "db", "schema.sql"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(
    `SQLite schema.sql not found. Checked: ${candidates.join(", ")}`,
  );
}

export function initializeDatabase(db: DatabaseSync): void {
  const schemaSql = fs.readFileSync(resolveSchemaPath(), "utf8");
  db.exec(schemaSql);

  const countRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM program_allocations")
    .get() as { cnt?: number } | undefined;

  if (!countRow || Number(countRow.cnt) === 0) {
    console.log(
      "[command-center-backend] Empty SQLite database detected — seeding sample dataset...",
    );
    seedSqliteDatabase(db);
    console.log("[command-center-backend] Sample dataset seeded successfully.");
  }
}

export function getDb(): DatabaseSync {
  if (globalForSqlite.__commandCenterSqlite) {
    return globalForSqlite.__commandCenterSqlite;
  }

  const dbPath = config.sqliteDbPath;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA synchronous = NORMAL;");
  db.exec("PRAGMA busy_timeout = 5000;");

  initializeDatabase(db);
  globalForSqlite.__commandCenterSqlite = db;
  return db;
}

export function closeDb(): void {
  if (globalForSqlite.__commandCenterSqlite) {
    globalForSqlite.__commandCenterSqlite.close();
    globalForSqlite.__commandCenterSqlite = undefined;
  }
}

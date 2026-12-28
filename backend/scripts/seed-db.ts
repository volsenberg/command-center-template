import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { config } from "../src/config/env";
import { seedSqliteDatabase } from "../src/db/seed-data";

function main(): void {
  const dbPath = config.sqliteDbPath;
  const schemaPath = path.resolve(__dirname, "..", "..", "db", "schema.sql");

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA journal_mode = WAL;");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    db.exec(schemaSql);
    seedSqliteDatabase(db);

    const allocCount = (
      db.prepare("SELECT COUNT(*) AS cnt FROM program_allocations").get() as {
        cnt: number;
      }
    ).cnt;
    const siteCount = (
      db.prepare("SELECT COUNT(*) AS cnt FROM field_sites").get() as {
        cnt: number;
      }
    ).cnt;

    console.log(
      `Seeded SQLite database at ${dbPath} (${allocCount} allocations, ${siteCount} field sites).`,
    );
  } finally {
    db.close();
  }
}

main();

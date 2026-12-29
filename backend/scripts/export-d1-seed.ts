import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { config } from "../src/config/env";
import { seedSqliteDatabase } from "../src/db/seed-data";

const TABLES = [
  "program_allocations",
  "program_indicators",
  "contract_summaries",
  "funding_sources",
  "field_deployments",
  "field_sites",
] as const;

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "0";
  return `'${String(value).replace(/'/g, "''")}'`;
}

function main(): void {
  const outputArg = process.argv[2];
  const outputPath = outputArg
    ? path.resolve(process.cwd(), outputArg)
    : path.resolve(__dirname, "..", "..", "db", "d1-seed.sql");

  const dbPath = config.sqliteDbPath;
  const schemaPath = path.resolve(__dirname, "..", "..", "db", "schema.sql");

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);

  try {
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    db.exec(schemaSql);

    const existing = (
      db.prepare("SELECT COUNT(*) AS cnt FROM program_allocations").get() as {
        cnt: number;
      }
    ).cnt;
    if (existing === 0) {
      seedSqliteDatabase(db);
    }

    const lines: string[] = [
      "-- Generated Cloudflare D1 seed SQL from portable SQLite database",
      "-- Apply schema first (without PRAGMA), then run this seed file.",
    ];

    let totalRows = 0;
    for (const table of TABLES) {
      lines.push(`DELETE FROM ${table};`);
      const rows = db
        .prepare(`SELECT * FROM ${table}`)
        .all() as Record<string, unknown>[];
      if (rows.length === 0) continue;

      const cols = Object.keys(rows[0]).filter((c) => c !== "id");
      const batchSize = 25;
      for (let i = 0; i < rows.length; i += batchSize) {
        const chunk = rows.slice(i, i + batchSize);
        const values = chunk
          .map(
            (row) => `(${cols.map((col) => sqlLiteral(row[col])).join(",")})`,
          )
          .join(",");
        lines.push(
          `INSERT INTO ${table} (${cols.join(",")}) VALUES ${values};`,
        );
      }
      totalRows += rows.length;
    }

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, `${lines.join("\n")}\n`, "utf8");
    console.log(
      `Exported ${totalRows} rows (${lines.length} SQL statements) to ${outputPath}`,
    );
  } finally {
    db.close();
  }
}

main();

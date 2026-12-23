#!/usr/bin/env node
/**
 * Безопасный CLI-скрипт нормализации штаба (staff) и судейского корпуса (referees, assistants).
 *
 * По умолчанию работает в режиме DRY-RUN (ничего не изменяет).
 * Использование:
 *   DATABASE_URL="postgres://..." node scripts/cleanup_staff_officials.mjs
 *   DATABASE_URL="postgres://..." node scripts/cleanup_staff_officials.mjs --apply
 *   DATABASE_URL="postgres://..." node scripts/cleanup_staff_officials.mjs --apply --fill-missing-city
 */
import pg from "pg";
import {
  BASE_STAFF_OFFICIALS_REASONS,
  STAFF_OFFICIALS_REASON_LABELS,
  buildStaffOfficialsBackupTableName,
  buildStaffOfficialsCleanupPlan
} from "./cleanup_staff_officials_core.mjs";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const fillMissingCity = args.has("--fill-missing-city");
const trimRefArg = process.argv.find((a) => a.startsWith("--trim-ref="));
const trimAsstArg = process.argv.find((a) => a.startsWith("--trim-asst="));
const trimRefBioMax = trimRefArg ? Math.max(200, Number(trimRefArg.split("=")[1]) || 700) : 700;
const trimAsstBioMax = trimAsstArg ? Math.max(150, Number(trimAsstArg.split("=")[1]) || 450) : 450;

const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
if (!dbUrl) {
  console.error("Ошибка: не задана переменная окружения DATABASE_URL.");
  process.exit(1);
}

const reasons = [...BASE_STAFF_OFFICIALS_REASONS];
if (fillMissingCity) reasons.push("assistants:city_missing");

const pool = new pg.Pool({ connectionString: dbUrl, max: 2 });

async function main() {
  const [teamsRes, staffRes, refRes, asstRes] = await Promise.all([
    pool.query("SELECT id, pos, data FROM teams ORDER BY pos, id"),
    pool.query("SELECT id, pos, data FROM staff ORDER BY pos, id"),
    pool.query("SELECT id, pos, data FROM referees ORDER BY pos, id"),
    pool.query("SELECT id, pos, data FROM assistants ORDER BY pos, id")
  ]);

  const plan = buildStaffOfficialsCleanupPlan({
    teams: teamsRes.rows,
    staff: staffRes.rows,
    referees: refRes.rows,
    assistants: asstRes.rows,
    trimRefBioMax,
    trimAsstBioMax,
    reasons,
    includeItems: true,
    maxItems: 50
  });

  console.log(`Режим: ${apply ? "APPLY (запись в PostgreSQL)" : "DRY-RUN (только просмотр)"}`);
  console.log(`Всего правок: ${plan.updateCount}`);
  console.log("По таблицам:", plan.countsByTable);
  console.log("По типам правок:");
  for (const [k, v] of Object.entries(plan.reasonCounts)) {
    console.log(`  - ${STAFF_OFFICIALS_REASON_LABELS[k] || k}: ${v}`);
  }

  for (const sample of plan.items.slice(0, 10)) {
    console.log(`\n[${sample.table}:${sample.action}] ${sample.name} (${sample.subtitle})`);
    for (const d of sample.diffs) {
      console.log(`  ${d.field}: ${d.before} -> ${d.after}`);
    }
  }

  if (!apply || !plan.toUpdate.length) {
    if (!apply) {
      console.log("\nНичего не изменено. Чтобы применить правки, добавьте флаг --apply.");
    }
    return;
  }

  const byTable = { staff: [], referees: [], assistants: [] };
  for (const entry of plan.toUpdate) {
    byTable[entry.table].push(entry);
  }

  const client = await pool.connect();
  const backupTables = {};
  const rollbackSql = [];
  const savedAt = Date.now();
  try {
    await client.query("BEGIN");
    for (const table of ["staff", "referees", "assistants"]) {
      const entries = byTable[table];
      if (!entries.length) continue;

      const updateIds = entries.filter((x) => x.action === "update").map((x) => x.id);
      if (updateIds.length) {
        const bName = buildStaffOfficialsBackupTableName(table);
        backupTables[table] = bName;
        await client.query(`CREATE TABLE ${bName} (id text PRIMARY KEY, pos integer NOT NULL, data jsonb NOT NULL)`);
        await client.query(
          `INSERT INTO ${bName} (id, pos, data) SELECT id, pos, data FROM ${table} WHERE id = ANY($1::text[])`,
          [updateIds]
        );
        rollbackSql.push(`UPDATE ${table} t SET data = b.data FROM ${bName} b WHERE t.id = b.id;`);
      }

      const insertIds = entries.filter((x) => x.action === "insert").map((x) => x.id);
      if (insertIds.length) {
        rollbackSql.push(`DELETE FROM ${table} WHERE id IN (${insertIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(", ")});`);
      }

      const ids = entries.map((x) => x.id);
      const positions = entries.map((x) => x.pos);
      const payloads = entries.map((x) => JSON.stringify(x.next));
      await client.query(
        `INSERT INTO ${table} (id, pos, data)
         SELECT u.id, u.pos, u.data::jsonb
         FROM unnest($1::text[], $2::integer[], $3::text[]) AS u(id, pos, data)
         ON CONFLICT (id) DO UPDATE SET pos = EXCLUDED.pos, data = EXCLUDED.data`,
        [ids, positions, payloads]
      );
    }

    await client.query(
      `INSERT INTO meta (key, value) VALUES ('saved_at', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [String(savedAt)]
    );
    await client.query("COMMIT");
    console.log("\nГотово! Изменения применены в одной транзакции.");
    if (Object.keys(backupTables).length) console.log("Резервные таблицы:", backupTables);
    if (rollbackSql.length) {
      console.log("SQL для отката:\n" + rollbackSql.join("\n"));
    }
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Ошибка транзакции, изменения отменены:", err?.message || err);
    process.exitCode = 1;
  } finally {
    client.release();
  }
}

main()
  .catch((err) => {
    console.error("Сбой скрипта:", err?.message || err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

#!/usr/bin/env node
/**
 * Безопасная очистка шаблонных и завышенных описаний игроков в PostgreSQL (Вариант 2).
 *
 * Особенности:
 * - По умолчанию работает в режиме DRY-RUN (ничего не меняет, только показывает отчёт и примеры).
 * - С флагом --apply создаёт бэкап-таблицу только изменяемых строк и обновляет всё одной транзакцией.
 * - НЕ добавляет рейтингов и НЕ трогает реальные индивидуальные досье звёзд.
 * - С дополнительным флагом --trim-long аккуратно подрезает сверхдлинные тексты (>360/260/320/280 симв.)
 *   (например, «простыни» по 3 000–4 600 символов у резервистов РПЛ), предварительно сохраняя оригинал в бэкапе.
 *
 * Использование:
 *   DATABASE_URL="postgresql://..." node scripts/cleanup_player_templates.mjs
 *   DATABASE_URL="postgresql://..." node scripts/cleanup_player_templates.mjs --apply
 *   DATABASE_URL="postgresql://..." node scripts/cleanup_player_templates.mjs --apply --trim-long
 */

import pg from "pg";
import { buildCleanupBackupTableName, buildCleanupPlan } from "./cleanup_player_templates_core.mjs";

const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply");
const TRIM_LONG = args.has("--trim-long");
const DATABASE_URL = String(process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim();

if (!DATABASE_URL) {
  console.error("Ошибка: не задана переменная окружения DATABASE_URL.");
  process.exit(1);
}

function buildSslConfig(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const mode = u.searchParams.get("sslmode");
    if (mode && mode !== "disable") return { rejectUnauthorized: false };
    if (!mode && /\.(neon\.tech|supabase\.co|supabase\.com|render\.com|railway\.app|rds\.amazonaws\.com|aivencloud\.com)$/i.test(u.hostname)) {
      return { rejectUnauthorized: false };
    }
  } catch {}
  return false;
}

function stripSslMode(rawUrl) {
  try {
    const u = new URL(rawUrl);
    u.searchParams.delete("sslmode");
    u.searchParams.delete("uselibpqcompat");
    return u.toString();
  } catch {
    return rawUrl;
  }
}

async function main() {
  const client = new pg.Client({
    connectionString: stripSslMode(DATABASE_URL),
    ssl: buildSslConfig(DATABASE_URL),
    connectionTimeoutMillis: 15000
  });

  await client.connect();
  try {
    const res = await client.query(`
      SELECT p.id, p.pos, p.team_id, p.data, coalesce(t.comp, 'FREE') AS comp, coalesce(t.name, 'Без клуба') AS team_name
      FROM players p
      LEFT JOIN teams t ON t.id = p.team_id
      ORDER BY p.pos, p.id
    `);

    const plan = buildCleanupPlan(res.rows, { trimLong: TRIM_LONG });

    console.log(`Режим: ${APPLY ? "APPLY (запись в БД)" : "DRY-RUN (только просмотр)"}`);
    console.log(`Обрезка длинных досье (--trim-long): ${TRIM_LONG ? "ВКЛ" : "ВЫКЛ"}`);
    console.log(`Всего игроков: ${plan.totalPlayers}`);
    console.log(`Будет обновлено игроков: ${plan.updateCount}`);
    console.log("По типам правок:", JSON.stringify(plan.reasonCounts, null, 2));
    console.log("По лигам:", JSON.stringify(plan.byComp, null, 2));

    console.log("\nПримеры (до → после):");
    for (const item of plan.samples) {
      console.log(`\n• ${item.name} (${item.team}, ${item.comp}) [${item.changes.join(", ")}]`);
      if (item.styleBefore !== null) {
        console.log(`  style ДО:    ${item.styleBefore}`);
        console.log(`  style ПОСЛЕ: ${item.styleAfter}`);
      }
      if (item.formBefore !== null) {
        console.log(`  form ДО:     ${item.formBefore}`);
        console.log(`  form ПОСЛЕ:  ${item.formAfter}`);
      }
    }

    if (!APPLY) {
      console.log("\nНичего не изменено. Чтобы применить правки, запустите с флагом --apply");
      return;
    }
    if (!plan.updateCount) {
      console.log("\nНет строк для обновления.");
      return;
    }

    const backupTable = buildCleanupBackupTableName();

    await client.query("BEGIN");
    await client.query(`CREATE TABLE ${backupTable} (id text PRIMARY KEY, pos integer NOT NULL, data jsonb NOT NULL)`);

    const ids = plan.toUpdate.map((x) => x.id);
    await client.query(
      `INSERT INTO ${backupTable} (id, pos, data) SELECT id, pos, data FROM players WHERE id = ANY($1::text[])`,
      [ids]
    );

    const CHUNK = 250;
    for (let i = 0; i < plan.toUpdate.length; i += CHUNK) {
      const part = plan.toUpdate.slice(i, i + CHUNK);
      const pIds = part.map((x) => x.id);
      const pData = part.map((x) => JSON.stringify(x.next));
      await client.query(
        `UPDATE players AS p
         SET data = u.data::jsonb
         FROM unnest($1::text[], $2::text[]) AS u(id, data)
         WHERE p.id = u.id`,
        [pIds, pData]
      );
    }

    await client.query("COMMIT");
    console.log(`\nГотово! Обновлено строк: ${plan.updateCount}`);
    console.log(`Резервная копия сохранена в таблице: ${backupTable}`);
    console.log(`\nОткат (если понадобится):`);
    console.log(`  UPDATE players p SET data = b.data FROM ${backupTable} b WHERE p.id = b.id;`);
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((e) => {
  console.error("Ошибка выполнения:", e?.message || e);
  process.exit(1);
});

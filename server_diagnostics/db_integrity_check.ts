// Общие read-only проверки целостности БД в памяти (для вкладки «Автотесты» и фонового мониторинга).
// Не обращается к диску и не требует наличия data/db.json — одинаково работает с PostgreSQL.

export interface DbIntegrityCheckDef {
  id: string;
  name: string;
  run: (ctx: any) => void;
}

export interface DbIntegrityIssue {
  id: string;
  name: string;
  message: string;
}

export interface DbIntegrityAuditResult {
  ok: boolean;
  checkedAt: number;
  checksRun: number;
  issues: DbIntegrityIssue[];
  summary: string;
}

function failCheck(msg: string): never {
  throw new Error(msg);
}

export const DB_INTEGRITY_CHECK_DEFS: DbIntegrityCheckDef[] = [
  {
    id: "teams_dup_ids",
    name: "Нет дубликатов ID среди клубов (db.teams)",
    run: (ctx) => {
      const teams = ctx?.db?.teams;
      if (!Array.isArray(teams) || teams.length === 0) {
        failCheck("Список команд пуст");
      }
      const ids = teams.map((t: any) => t?.id).filter(Boolean);
      if (new Set(ids).size !== ids.length) {
        failCheck("Обнаружены дубликаты ID клубов");
      }
    },
  },
  {
    id: "players_dup_ids",
    name: "Нет дубликатов ID среди игроков (db.players)",
    run: (ctx) => {
      const players = ctx?.db?.players || [];
      const ids = players.map((p: any) => p?.id).filter(Boolean);
      if (new Set(ids).size !== ids.length) {
        failCheck("Обнаружены дубликаты ID игроков");
      }
    },
  },
  {
    id: "fixtures_dup_ids",
    name: "Нет дубликатов ID среди матчей (db.fixtures)",
    run: (ctx) => {
      const fixtures = ctx?.db?.fixtures || [];
      const ids = fixtures.map((f: any) => f?.id).filter(Boolean);
      if (new Set(ids).size !== ids.length) {
        failCheck("Обнаружены дубликаты ID матчей");
      }
    },
  },
  {
    id: "team_bad_budgets",
    name: "Нет клубов с NaN или отрицательным бюджетом",
    run: (ctx) => {
      const bad = (ctx?.db?.teams || []).filter(
        (t: any) =>
          t?.budget !== undefined &&
          (Number.isNaN(Number(t.budget)) || !Number.isFinite(Number(t.budget)) || Number(t.budget) < 0)
      );
      if (bad.length > 0) {
        failCheck(`Проблемные бюджеты: ${bad.slice(0, 3).map((t: any) => t?.name || t?.id).join(", ")}`);
      }
    },
  },
  {
    id: "fixture_bad_scores",
    name: "Все завершённые матчи имеют корректный числовой счёт hg/ag >= 0",
    run: (ctx) => {
      const bad = (ctx?.db?.fixtures || []).filter(
        (f: any) =>
          f?.status === "done" &&
          (typeof f.hg !== "number" ||
            typeof f.ag !== "number" ||
            !Number.isFinite(f.hg) ||
            !Number.isFinite(f.ag) ||
            f.hg < 0 ||
            f.ag < 0)
      );
      if (bad.length > 0) {
        failCheck(`Матчи с битым счётом: ${bad.slice(0, 3).map((f: any) => f?.id).join(", ")}`);
      }
    },
  },
  {
    id: "orphan_fixtures",
    name: "Нет «сиротских» матчей со ссылкой на несуществующие клубы",
    run: (ctx) => {
      const teamIds = new Set((ctx?.db?.teams || []).map((t: any) => t?.id));
      const bad = (ctx?.db?.fixtures || []).filter(
        (f: any) =>
          f &&
          ((f.home && !teamIds.has(f.home) && !String(f.home).startsWith("nt_")) ||
            (f.away && !teamIds.has(f.away) && !String(f.away).startsWith("nt_")))
      );
      if (bad.length > 0) {
        failCheck(`Найдены матчи с неизвестным клубом: ${bad.slice(0, 3).map((f: any) => f?.id).join(", ")}`);
      }
    },
  },
  {
    id: "squad_dup_players",
    name: "Нет дубликатов игроков в заявках клубов (db.squads)",
    run: (ctx) => {
      const dups: string[] = [];
      for (const [tid, list] of Object.entries(ctx?.db?.squads || {}) as any[]) {
        if (Array.isArray(list) && new Set(list).size !== list.length) dups.push(tid);
      }
      if (dups.length > 0) {
        failCheck(`Дубликаты в заявках: ${dups.slice(0, 5).join(", ")}`);
      }
    },
  },
  {
    id: "lineup_dup_players",
    name: "Нет дубликатов игроков в сохранённых составах (db.lineups)",
    run: (ctx) => {
      const dups: string[] = [];
      for (const [key, lu] of Object.entries(ctx?.db?.lineups || {}) as any[]) {
        const all = [
          ...(Array.isArray(lu?.starters) ? lu.starters : []),
          ...(Array.isArray(lu?.bench) ? lu.bench : []),
        ];
        if (new Set(all).size !== all.length) dups.push(key);
      }
      if (dups.length > 0) {
        failCheck(`Дубликаты в составах: ${dups.slice(0, 5).join(", ")}`);
      }
    },
  },
  {
    id: "self_loans",
    name: "Нет игроков в аренде у самого себя (loanFrom === teamId)",
    run: (ctx) => {
      const bad = (ctx?.db?.players || []).filter((p: any) => p?.loanFrom && p.loanFrom === p.teamId);
      if (bad.length > 0) {
        failCheck(`Самоаренды: ${bad.slice(0, 3).map((p: any) => p?.name || p?.id).join(", ")}`);
      }
    },
  },
  {
    id: "missing_id_or_name",
    name: "Все клубы и игроки имеют непустые id и name",
    run: (ctx) => {
      const badTeams = (ctx?.db?.teams || []).filter((t: any) => !t?.id || !String(t?.name || "").trim());
      const badPlayers = (ctx?.db?.players || []).filter((p: any) => !p?.id || !String(p?.name || "").trim());
      if (badTeams.length > 0 || badPlayers.length > 0) {
        failCheck(`Без id/name: клубов ${badTeams.length}, игроков ${badPlayers.length}`);
      }
    },
  },
  {
    id: "fnl_table_consistency",
    name: "Таблица ФНЛ: корректность И/В/Н/П/О и сортировки",
    run: (ctx) => {
      if (typeof ctx?.getAvailableSeasons !== "function" || typeof ctx?.getTableForSeason !== "function") {
        return;
      }
      const seasons = ctx.getAvailableSeasons();
      const rows = ctx.getTableForSeason("fnl", seasons[0] || "2026/27");
      if (!Array.isArray(rows) || rows.length === 0) {
        failCheck("Таблица ФНЛ пуста");
      }
      for (let i = 0; i < rows.length; i++) {
        const r: any = rows[i];
        if (r.p !== r.w + r.d + r.l) failCheck(`Несовпадение игр у ${r.name}`);
        if (r.pts !== r.w * 3 + r.d) failCheck(`Несовпадение очков у ${r.name}`);
        if (i > 0) {
          const prev: any = rows[i - 1];
          const ordered =
            prev.pts > r.pts ||
            (prev.pts === r.pts && prev.gf - prev.ga > r.gf - r.ga) ||
            (prev.pts === r.pts && prev.gf - prev.ga === r.gf - r.ga && prev.gf >= r.gf);
          if (!ordered) failCheck(`Нарушен порядок ФНЛ: ${prev.name} и ${r.name}`);
        }
      }
    },
  },
];

export function runDbIntegrityAudit(ctx: any): DbIntegrityAuditResult {
  const checkedAt = Date.now();
  const issues: DbIntegrityIssue[] = [];

  for (const def of DB_INTEGRITY_CHECK_DEFS) {
    try {
      def.run(ctx);
    } catch (e: any) {
      issues.push({
        id: def.id,
        name: def.name,
        message: String(e?.message || e || "Неизвестная ошибка проверки").slice(0, 240),
      });
    }
  }

  const ok = issues.length === 0;
  const summary = ok
    ? `Все ${DB_INTEGRITY_CHECK_DEFS.length} проверок целостности БД пройдены`
    : issues
        .slice(0, 4)
        .map((x) => `• ${x.name}: ${x.message}`)
        .join("\n") + (issues.length > 4 ? `\n…и ещё ${issues.length - 4}` : "");

  return {
    ok,
    checkedAt,
    checksRun: DB_INTEGRITY_CHECK_DEFS.length,
    issues,
    summary,
  };
}

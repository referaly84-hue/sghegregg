import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assignFormationSlots,
  computeLoanUntil,
  computeMatchRatings,
  computeMatchRatingsWithAI,
  determineSuperCupTeams,
  evaluatePositionFit,
  formationSlots,
  getAvailableSeasons,
  getCupWinnerForSeason,
  getLineup,
  getPreviousSeason,
  getSuperCupVenue,
  getTableForSeason,
  normalizeLoanUntil,
  parseTransfermarktPastedText,
  resolveMatchSubRules,
} from "../server.ts";
import {
  buildClubBankSummary,
  classifyTxCategory,
  type ClubBankContext,
} from "../server_club_bank.ts";

describe("Standings & seasons", () => {
  it("computes previous season correctly", () => {
    assert.equal(getPreviousSeason("2026/27"), "2025/26");
    assert.equal(getPreviousSeason("2027/28"), "2026/27");
  });

  it("returns available seasons list including current season", () => {
    const seasons = getAvailableSeasons();
    assert.ok(Array.isArray(seasons) && seasons.length >= 1);
  });

  it("builds sorted standings table with consistent W/D/L and points math", () => {
    const seasons = getAvailableSeasons();
    const rows = getTableForSeason("rpl", seasons[0] || "2026/27");
    assert.ok(Array.isArray(rows) && rows.length > 0);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      assert.equal(r.p, r.w + r.d + r.l, `Matches played mismatch for ${r.name}`);
      assert.equal(r.pts, r.w * 3 + r.d, `Points mismatch for ${r.name}`);
      if (i > 0) {
        const prev = rows[i - 1];
        assert.ok(
          prev.pts > r.pts ||
            (prev.pts === r.pts && prev.gf - prev.ga > r.gf - r.ga) ||
            (prev.pts === r.pts && prev.gf - prev.ga === r.gf - r.ga && prev.gf >= r.gf),
          `Standings order broken between ${prev.name} and ${r.name}`
        );
      }
    }
  });
});

describe("Cup bracket & SuperCup", () => {
  it("determines two distinct SuperCup participants", () => {
    const sc = determineSuperCupTeams("2026/27");
    assert.ok(sc.homeId && sc.awayId);
    assert.notEqual(sc.homeId, sc.awayId);
    assert.ok(sc.homeName && sc.awayName);
  });

  it("returns a non-empty SuperCup venue", () => {
    const venue = getSuperCupVenue("2026/27");
    assert.ok(venue && String(venue).trim().length > 0);
  });

  it("handles cup winner lookup without throwing", () => {
    const winner = getCupWinnerForSeason("2025/26");
    assert.ok(winner === null || typeof winner === "string" || typeof winner === "object");
  });
});

describe("Substitution rules (resolveMatchSubRules)", () => {
  it("defaults official matches to 5 subs / 3 windows", () => {
    const rules = resolveMatchSubRules({ comp: "rpl" });
    assert.equal(rules.maxSubs, 5);
    assert.equal(rules.maxWindows, 3);
    assert.equal(rules.unlimitedSubs, false);
    assert.equal(rules.unlimitedWindows, false);
  });

  it("respects custom sub limits and expands bench capacity", () => {
    const rules = resolveMatchSubRules({ comp: "friendly_match", conditions: "до 8 замен в 4 окнах" });
    assert.equal(rules.maxSubs, 8);
    assert.equal(rules.maxWindows, 4);
    assert.ok(rules.maxBench >= 13, "Bench should accommodate elevated sub count");
  });

  it("supports unlimited substitutions", () => {
    const rules = resolveMatchSubRules({ comp: "friendly_match", friendlySubFormat: "unlimited" });
    assert.equal(rules.maxSubs, null);
    assert.equal(rules.unlimitedSubs, true);
    assert.ok(rules.maxBench >= 25);
  });

  it("supports disabled substitutions (0 subs)", () => {
    const rules = resolveMatchSubRules({ comp: "friendly_match", conditions: "без замен" });
    assert.equal(rules.maxSubs, 0);
    assert.match(rules.promptSummary, /ЗАПРЕЩЕНЫ/);
  });
});

describe("Transfermarkt parser (parseTransfermarktPastedText)", () => {
  it("returns empty result on blank input", () => {
    const res = parseTransfermarktPastedText("   ");
    assert.deepEqual(res.players, []);
    assert.equal(res.clubName, "");
  });

  it("parses HTML squad table rows with number, name, position, birth date and nation", () => {
    const html = `
      <table class="items">
        <tr class="odd">
          <td class="zentriert"><div class="rn_nummer">10</div></td>
          <td class="posrela">
            <table class="inline-table">
              <tr><td class="hauptlink"><a href="/profil/spieler/12345">Иван Петров</a></td></tr>
              <tr><td>Атакующий полузащитник</td></tr>
            </table>
          </td>
          <td class="zentriert">15.05.2001 (25)</td>
          <td class="zentriert"><img class="flaggenrahmen" title="Россия" alt="Россия" /></td>
        </tr>
        <tr class="even">
          <td class="zentriert"><div class="rn_nummer">1</div></td>
          <td class="posrela">
            <table class="inline-table">
              <tr><td class="hauptlink"><a href="/profil/spieler/67890">Алексей Смирнов</a></td></tr>
              <tr><td>Вратарь</td></tr>
            </table>
          </td>
          <td class="zentriert">02.11.1998 (28)</td>
          <td class="zentriert"><img class="flaggenrahmen" title="Беларусь" alt="Беларусь" /></td>
        </tr>
      </table>
    `;
    const res = parseTransfermarktPastedText(html);
    assert.equal(res.players.length, 2);
    assert.equal(res.players[0].name, "Иван Петров");
    assert.equal(res.players[0].number, 10);
    assert.ok(res.players[0].pos, "Position should be normalized");
    assert.equal(res.players[1].name, "Алексей Смирнов");
    assert.equal(res.players[1].number, 1);
    assert.equal(res.players[1].pos, "ВР");
  });
});

describe("Loans & lineup utilities", () => {
  it("normalizes ISO and DD.MM.YYYY loan dates", () => {
    assert.equal(normalizeLoanUntil("2027-06-30"), "2027-06-30");
    assert.equal(normalizeLoanUntil("30.06.2027"), "2027-06-30");
    assert.equal(normalizeLoanUntil("not-a-date"), null);
    assert.equal(normalizeLoanUntil(""), null);
  });

  it("computes 1-year and 2-year loan end dates", () => {
    assert.equal(computeLoanUntil({ season: "2026/27", baseDate: "2026-08-01" }), "2027-06-30");
    assert.equal(computeLoanUntil({ season: "2026/27", baseDate: "2026-08-01", transferType: "loan_2" }), "2028-06-30");
  });

  it("scores exact and secondary position fit higher than mismatch", () => {
    const exact = evaluatePositionFit({ pos: "ЦП", altPositions: ["АП"] }, "ЦП");
    const alt = evaluatePositionFit({ pos: "ЦП", altPositions: ["АП"] }, "АП");
    const wrong = evaluatePositionFit({ pos: "ВР" }, "ЦФ");
    assert.equal(exact.cost, 0);
    assert.ok(alt.cost > 0 && alt.cost < wrong.cost);
  });

  it("generates 11 formation slots and assigns starters cleanly", () => {
    const slots = formationSlots("4-3-3");
    assert.equal(slots.length, 11);
    assert.equal(slots[0], "ВР");
    const ids = slots.map((_: string, idx: number) => `p${idx}`);
    const posLookup = Object.fromEntries(slots.map((pos: string, idx: number) => [`p${idx}`, pos]));
    const assigned = assignFormationSlots("4-3-3", ids, undefined, posLookup);
    assert.equal(assigned.entries.length, 11);
    assert.equal(Object.keys(assigned.byPid).length, 11);
  });
});

describe("Budget & club bank calculations", () => {
  it("classifies budget transaction categories accurately", () => {
    assert.equal(classifyTxCategory({ type: "transfer_in", description: "Покупка игрока" }), "transfers");
    assert.equal(classifyTxCategory({ type: "fine_kdk", description: "Штраф КДК" }), "fines");
    assert.equal(classifyTxCategory({ type: "away_logistics", description: "Выездной перелёт" }), "logistics");
    assert.equal(classifyTxCategory({ type: "match_bonus", description: "Премия за победу" }), "bonuses");
    assert.equal(classifyTxCategory({ type: "sponsor_payout", description: "Спонсорский бонус" }), "sponsors");
  });

  it("computes free balance after committed bonuses and caps goals safely", () => {
    const mockDb: any = {
      budgetHistory: [
        { id: "1", teamId: "t1", amount: 5_000_000, type: "sponsor_payout", createdAt: "2026-08-01T10:00:00Z" },
        { id: "2", teamId: "t1", amount: -1_000_000, type: "transfer_out", createdAt: "2026-08-02T10:00:00Z" },
      ],
      clubBank: {
        t1: {
          cardTheme: "vlf",
          hideBalance: false,
          currency: "EUR",
          spendingLimits: { transfers: 3_000_000, logistics: 500_000, bonuses: 500_000 },
          goals: [
            { id: "g1", title: "Новый форвард", targetAmount: 4_000_000, savedAmount: 3_500_000, icon: "⚽", category: "transfers", createdAt: "2026-08-01" },
          ],
          notes: {},
        },
      },
    };
    const mockCtx: ClubBankContext = {
      getDb: () => mockDb,
      save: () => {},
      team: (id) => (id === "t1" ? { id: "t1", name: "Тест ФК", budget: 4_000_000 } : null),
      tn: () => "Тест ФК",
      compName: (id) => id,
      needClub: (_req: any, _res: any, next: any) => next(),
      fail: () => {},
      uid: () => "u1",
      getSponsorsSummary: () => ({}),
      getAwaySummary: () => ({}),
      getFinesSummary: () => ({}),
      getBonusesSummary: () => ({ committedTotal: 1_500_000 }),
    };

    const summary = buildClubBankSummary(mockCtx, "t1");
    assert.ok(summary);
    assert.equal(summary.balance, 4_000_000);
    // Goal savedAmount (3.5M) must be capped to free balance after 1.5M committed bonuses (2.5M)
    assert.equal(summary.goals[0].savedAmount, 2_500_000);
  });
});

describe("No formula ratings or deterministic bot lineups", () => {
  it("computeMatchRatings returns null rating and unavailable source when AI rating is absent", () => {
    const sampleMatch = {
      stats: {
        players: {
          p_a: { pid: "p_a", n: "Игрок А", t: "t_home", pos: "ЦФ", g: 2, a: 0, sv: 0, tk: 1, yc: 0, rc: 0, min: 90, started: true },
          p_b: { pid: "p_b", n: "Игрок Б", t: "t_away", pos: "ВР", g: 0, a: 0, sv: 4, tk: 0, yc: 0, rc: 0, min: 90, started: true },
        },
        teams: { home: { g: 2 }, away: { g: 0 } },
      },
    };
    const sampleFixture = { id: "fx_test_ratings", home: "t_home", away: "t_away", hg: 2, ag: 0 };
    const rows = computeMatchRatings(sampleMatch, sampleFixture, "Хозяева", "Гости");
    assert.equal(rows.length, 2);
    for (const r of rows) {
      assert.equal(r.rating, null);
      assert.equal(r.source, "unavailable");
    }
  });

  it("computeMatchRatingsWithAI does not synthesize formula ratings when LLM is skipped or unavailable", async () => {
    const sampleMatch = {
      stats: {
        players: {
          p_a: { pid: "p_a", n: "Игрок А", t: "t_home", pos: "ЦФ", g: 1, a: 1, sv: 0, tk: 0, yc: 0, rc: 0, min: 90, started: true },
        },
        teams: { home: { g: 1 }, away: { g: 0 } },
      },
    };
    const sampleFixture = { id: "fx_test_ai_ratings", home: "t_home", away: "t_away", hg: 1, ag: 0 };
    const res = await computeMatchRatingsWithAI(sampleMatch, sampleFixture, "Хозяева", "Гости", { skipLLM: true });
    assert.equal(res.source, "unavailable");
    assert.equal(res.ratings[0]?.rating, null);
  });

  it("getLineup returns pendingAiLineup for an unowned club without a saved lineup", () => {
    const fx = { id: "__test_fx_pending_ai__", home: "__nonexistent_bot_club__", away: "__nonexistent_bot_club_2__", comp: "rpl" };
    const lineup = getLineup(fx, fx.home, "h");
    assert.equal(lineup.pendingAiLineup, true);
    assert.equal(lineup.aiGenerated, false);
    assert.deepEqual(lineup.starters, []);
  });
});


// Event normalization/splitting, deriveState, rescore, period/light simulation, shot map, stats, queue & live match loop
// Extracted from server.ts (73 top-level statements).

import { settlePredictionsForFixture } from "./server_ads_predictions.ts";
import { getAwayLogisticsMatchImpact, isAwayOrTravelFixture, saveFixtureLogisticsAiEvalFromMatch } from "./server_away_logistics.ts";
import { advanceSeasonalTournament } from "./server_camps_tournaments.ts";
import { processMatchFinesAndFairPlay } from "./server_fines_fairplay.ts";
import { settleMatchBonuses } from "./server_match_bonuses.ts";
import { updateMoraleAfterMatch } from "./server_player_morale.ts";
import { updateRelationshipsAfterMatch } from "./server_relationships.ts";
import { saveFixtureStadiumAiEvalFromMatch, settleMatchdayStadium } from "./server_stadium_activities.ts";
import { auditAiMatchRepetition, buildDisciplinaryProfile, buildRefereeControversyPlan, diversifyMatchEvents, inflectRuClub, inflectRuPerson, resolveMatchCommentatorBooth } from "./src/broadcast_engine.ts";
import { computeStaffTeamImpact } from "./server_tactics_fatigue.ts";
import type { ServerContext } from "./server_types.ts";
import crypto2 from "crypto";

export function registerMatchEngineModule(__srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    AI_MAX_LATE_MS: { enumerable: true, configurable: true, get: () => AI_MAX_LATE_MS },
    KNOCKOUT_COMPS: { enumerable: true, configurable: true, get: () => KNOCKOUT_COMPS },
    REQUIRED_STAFF_ROLES: { enumerable: true, configurable: true, get: () => REQUIRED_STAFF_ROLES },
    STAFF_ROLE_LIST: { enumerable: true, configurable: true, get: () => STAFF_ROLE_LIST },
    applyLightStats: { enumerable: true, configurable: true, get: () => applyLightStats },
    beginLive: { enumerable: true, configurable: true, get: () => beginLive },
    buildLiveStatsPayload: { enumerable: true, configurable: true, get: () => buildLiveStatsPayload },
    buildMatchLightResponseSchema: { enumerable: true, configurable: true, get: () => buildMatchLightResponseSchema },
    buildMatchPeriodResponseSchema: { enumerable: true, configurable: true, get: () => buildMatchPeriodResponseSchema },
    buildMatchShotMap: { enumerable: true, configurable: true, get: () => buildMatchShotMap },
    computeLightMatchProfile: { enumerable: true, configurable: true, get: () => computeLightMatchProfile },
    computeStats: { enumerable: true, configurable: true, get: () => computeStats },
    enqueue: { enumerable: true, configurable: true, get: () => enqueue },
    extractCanonicalMatchPayload: { enumerable: true, configurable: true, get: () => extractCanonicalMatchPayload },
    fakePeriod: { enumerable: true, configurable: true, get: () => fakePeriod },
    finish: { enumerable: true, configurable: true, get: () => finish },
    fullSim: { enumerable: true, configurable: true, get: () => fullSim },
    genLight: { enumerable: true, configurable: true, get: () => genLight },
    genPeriod: { enumerable: true, configurable: true, get: () => genPeriod },
    indexNames: { enumerable: true, configurable: true, get: () => indexNames },
    isAutoFx: { enumerable: true, configurable: true, get: () => isAutoFx },
    isLightFx: { enumerable: true, configurable: true, get: () => isLightFx },
    isOwnedByOtherInstance: { enumerable: true, configurable: true, get: () => isOwnedByOtherInstance },
    live: { enumerable: true, configurable: true, get: () => live },
    normalizeEvents: { enumerable: true, configurable: true, get: () => normalizeEvents },
    pushLive: { enumerable: true, configurable: true, get: () => pushLive },
    queue: { enumerable: true, configurable: true, get: () => queue, set: (v: any) => { queue = v; } },
    reclaimStaleMatches: { enumerable: true, configurable: true, get: () => reclaimStaleMatches },
    reconcileLightGoals: { enumerable: true, configurable: true, get: () => reconcileLightGoals },
    rescore: { enumerable: true, configurable: true, get: () => rescore },
    resolve: { enumerable: true, configurable: true, get: () => resolve },
    resumeLive: { enumerable: true, configurable: true, get: () => resumeLive },
    runMatch: { enumerable: true, configurable: true, get: () => runMatch },
    running: { enumerable: true, configurable: true, get: () => running, set: (v: any) => { running = v; } },
    shootout: { enumerable: true, configurable: true, get: () => shootout },
    startLive: { enumerable: true, configurable: true, get: () => startLive },
    systemReadinessProblems: { enumerable: true, configurable: true, get: () => systemReadinessProblems },
    techProblems: { enumerable: true, configurable: true, get: () => techProblems },
    timers: { enumerable: true, configurable: true, get: () => timers },
  });

var PRE_TYPES = new Set("commentator_intro tactical_note stat_display fact crowd incident lineup walkout anthem coin_toss photo warmup kickoff_buildup".split(" "));

var TYPES = new Set(("kickoff possession pass dribble tackle duel foul yellow red shot save miss post goal own_goal penalty offside corner freekick injury sub var ref_error incident cooling_break kit_issue verbal_warning highlight fact halftime fulltime " + [...PRE_TYPES].join(" ")).split(" "));

var NONACT_TYPES = /* @__PURE__ */ new Set([...PRE_TYPES, "var", "incident", "cooling_break", "highlight", "kit_issue", "verbal_warning", "fact"]);

var MATCH_EVENT_TYPE_ENUM = Array.from(TYPES);

function buildMatchEventItemSchema() {
  return {
    type: "object",
    properties: {
      min: { type: "integer" },
      sec: { type: "integer" },
      team: { type: "string", enum: ["home", "away", "none"] },
      type: { type: "string", enum: MATCH_EVENT_TYPE_ENUM },
      players: { type: "array", items: { type: "string" } },
      text: { type: "string" },
      speaker: { type: "string" },
      person: { type: "string" },
      role: { type: "string", enum: ["head", "staff"] },
      xg: { type: "number" },
      shot_zone: { type: "string" },
      goal_target: { type: "string" }
    },
    required: ["min", "sec", "team", "type", "players", "text"]
  };
}

function buildQaArraySchema() {
  return {
    type: "array",
    items: {
      type: "object",
      properties: {
        question: { type: "string" },
        answer: { type: "string" }
      },
      required: ["question", "answer"]
    }
  };
}

function buildEnergySpentSchema() {
  return {
    type: "array",
    items: {
      type: "object",
      properties: {
        playerName: { type: "string" },
        spent: { type: "integer" },
        reason: { type: "string" }
      },
      required: ["playerName", "spent"]
    }
  };
}

function buildMatchPeriodResponseSchema(ctx: any, a: number, b: number) {
  const mf = ctx?.matchFormat || __srvCtx.resolveMatchFormat({});
  const totalMin = mf.totalMinutes || 90;
  const breakMins: number[] = Array.isArray(mf.breakMinutes) ? mf.breakMinutes : [45];
  const isBreakEnd = breakMins.includes(b);
  const isFinal = b >= totalMin;
  const isEt = !!ctx?.isExtraTimePhase;
  const supportsVar = ctx?.supportsVar !== false;

  const stateProps: Record<string, any> = {
    chosen_scenario: { type: "string" },
    voice_continuity_note: { type: "string" },
    halftime_adjustments: { type: "string" },
    momentum_note: { type: "string" },
    halftime_digest: { type: "array", items: { type: "string" } },
    key_moments: { type: "array", items: { type: "string" } }
  };

  if (!isEt && a === 1) {
    stateProps.away_logistics_eval = {
      type: "object",
      properties: {
        away: {
          type: "object",
          properties: {
            energyDelta: { type: "integer" },
            powerMod: { type: "number" },
            homeEdgeMitigation: { type: "number" },
            impactSummary: { type: "string" },
            firstHalfEffect: { type: "string" },
            secondHalfEffect: { type: "string" }
          }
        }
      }
    };
    stateProps.stadium_eval = {
      type: "object",
      properties: {
        totalAttendance: { type: "integer" },
        awayFans: { type: "integer" },
        atmosphereSummary: { type: "string" }
      }
    };
  }

  const needsPart1Interviews = !isEt && (a === 1 || ((isBreakEnd || isFinal) && (!ctx?._interviewsPart1?.preMatchHome || !ctx?._interviewsPart1?.halftimePlayerHome)));
  if (needsPart1Interviews) {
    stateProps.interviews_part1 = {
      type: "object",
      properties: {
        preMatchHome: buildQaArraySchema(),
        preMatchAway: buildQaArraySchema(),
        halftimePlayerHome: {
          type: "object",
          properties: {
            playerName: { type: "string" },
            qa: buildQaArraySchema()
          },
          required: ["playerName", "qa"]
        },
        halftimePlayerAway: {
          type: "object",
          properties: {
            playerName: { type: "string" },
            qa: buildQaArraySchema()
          },
          required: ["playerName", "qa"]
        }
      }
    };
  }

  if (isFinal) {
    stateProps.energy_spent = buildEnergySpentSchema();
    stateProps.referee_eval = {
      type: "object",
      properties: {
        rating: { type: "number" },
        summary: { type: "string" }
      },
      required: ["rating", "summary"]
    };
    if (supportsVar) {
      stateProps.var_eval = {
        type: "object",
        properties: {
          rating: { type: "number" },
          avarRating: { type: "number" },
          summary: { type: "string" }
        },
        required: ["rating", "summary"]
      };
    }
    stateProps.assistants_eval = {
      type: "object",
      properties: {
        rating: { type: "number" },
        summary: { type: "string" }
      },
      required: ["rating", "summary"]
    };
    stateProps.interviews_post = {
      type: "object",
      properties: {
        postMatchHome: buildQaArraySchema(),
        postMatchAway: buildQaArraySchema()
      },
      required: ["postMatchHome", "postMatchAway"]
    };
    stateProps.ratings = {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          rating: { type: "number" },
          note: { type: "string" }
        },
        required: ["id", "name", "rating"]
      }
    };
    stateProps.motmId = { type: "string" };
    stateProps.motmInterview = {
      type: "object",
      properties: {
        headline: { type: "string" },
        qa: buildQaArraySchema(),
        mood: { type: "string", enum: ["tense", "irritated", "proud", "blunt", "refusal", "fired_up"] }
      },
      required: ["headline", "qa", "mood"]
    };
  }

  return {
    type: "object",
    properties: {
      events: { type: "array", items: buildMatchEventItemSchema() },
      digest: { type: "array", items: { type: "string" } },
      state_at_end: {
        type: "object",
        properties: stateProps,
        required: ["momentum_note"]
      }
    },
    required: ["events", "digest", "state_at_end"]
  };
}

function buildMatchLightResponseSchema(supportsVar: boolean) {
  const sideStatsSchema = {
    type: "object",
    properties: {
      shots: { type: "integer" },
      shots_on_target: { type: "integer" },
      xg: { type: "number" },
      corners: { type: "integer" },
      fouls: { type: "integer" },
      offsides: { type: "integer" },
      tackles: { type: "integer" },
      possession: { type: "integer" }
    },
    required: ["shots", "shots_on_target", "xg", "corners", "fouls", "possession"]
  };
  const props: Record<string, any> = {
    events: { type: "array", items: buildMatchEventItemSchema() },
    digest: { type: "array", items: { type: "string" } },
    stats: {
      type: "object",
      properties: {
        home: sideStatsSchema,
        away: sideStatsSchema
      },
      required: ["home", "away"]
    },
    energy_spent: buildEnergySpentSchema(),
    referee_eval: {
      type: "object",
      properties: {
        rating: { type: "number" },
        summary: { type: "string" }
      },
      required: ["rating", "summary"]
    },
    assistants_eval: {
      type: "object",
      properties: {
        rating: { type: "number" },
        summary: { type: "string" }
      }
    },
    stadium_eval: {
      type: "object",
      properties: {
        totalAttendance: { type: "integer" },
        awayFans: { type: "integer" },
        atmosphereSummary: { type: "string" }
      }
    },
    note: { type: "string" }
  };
  if (supportsVar) {
    props.var_eval = {
      type: "object",
      properties: {
        rating: { type: "number" },
        avarRating: { type: "number" },
        summary: { type: "string" }
      }
    };
  }
  return {
    type: "object",
    properties: props,
    required: ["events", "stats", "note"]
  };
}

var EVENT_TYPE_ALIASES: Record<string, string> = {
  prematch_lineups: "lineup",
  prematch_lineup: "lineup",
  lineups: "lineup",
  starting_lineups: "lineup",
  prematch_atmosphere: "crowd",
  atmosphere: "crowd",
  fans: "crowd",
  choreo: "crowd",
  pyro: "crowd",
  postmatch_crowd: "crowd",
  prematch_referee_check: "commentator_intro",
  prematch_referee: "commentator_intro",
  referee_check: "commentator_intro",
  referee_intro: "commentator_intro",
  prematch_intro: "commentator_intro",
  broadcast_intro: "commentator_intro",
  commentary_intro: "commentator_intro",
  intro: "commentator_intro",
  studio: "commentator_intro",
  prematch_weather: "commentator_intro",
  prematch_analysis: "tactical_note",
  prematch_tactics: "tactical_note",
  tactics: "tactical_note",
  tactical: "tactical_note",
  analysis: "tactical_note",
  postmatch_note: "tactical_note",
  prematch_stats: "stat_display",
  stats: "stat_display",
  h2h: "stat_display",
  standings: "stat_display",
  prematch_warmup: "warmup",
  warm_up: "warmup",
  prematch_walkout: "walkout",
  tunnel: "walkout",
  players_out: "walkout",
  prematch_anthem: "anthem",
  national_anthem: "anthem",
  prematch_coin_toss: "coin_toss",
  toss: "coin_toss",
  prematch_photo: "photo",
  team_photo: "photo",
  prematch_buildup: "kickoff_buildup",
  throw_in: "pass",
  throwin: "pass",
  throw: "pass",
  goal_kick: "pass",
  goalkick: "pass",
  restart: "pass",
  cross: "pass",
  key_pass: "pass",
  through_ball: "pass",
  long_ball: "pass",
  backpass: "pass",
  build_up: "possession",
  buildup: "possession",
  attack: "possession",
  counter: "possession",
  counterattack: "possession",
  transition: "possession",
  aerial: "duel",
  aerial_duel: "duel",
  header_duel: "duel",
  challenge: "duel",
  battle: "duel",
  "50_50": "duel",
  sprint: "duel",
  pressing: "duel",
  interception: "tackle",
  clearance: "tackle",
  block: "tackle",
  blocked_shot: "tackle",
  recovery: "tackle",
  recover: "tackle",
  dispossess: "tackle",
  skill: "dribble",
  nutmeg: "dribble",
  take_on: "dribble",
  free_kick: "freekick",
  fk: "freekick",
  direct_freekick: "freekick",
  indirect_freekick: "freekick",
  kick_off: "kickoff",
  start: "kickoff",
  second_half_start: "kickoff",
  half_time: "halftime",
  ht: "halftime",
  break: "halftime",
  halftime_whistle: "halftime",
  full_time: "fulltime",
  ft: "fulltime",
  final_whistle: "fulltime",
  fulltime_whistle: "fulltime",
  match_end: "fulltime",
  end: "fulltime",
  yellow_card: "yellow",
  yc: "yellow",
  booking: "yellow",
  caution: "yellow",
  red_card: "red",
  rc: "red",
  second_yellow: "red",
  sent_off: "red",
  ejection: "red",
  substitution: "sub",
  change: "sub",
  woodwork: "post",
  crossbar: "post",
  bar: "post",
  chance: "highlight",
  big_chance: "highlight",
  danger: "highlight",
  moment: "highlight",
  header: "shot",
  volley: "shot",
  attempt: "shot",
  penalty_kick: "penalty",
  pen: "penalty",
  penalty_miss: "miss",
  missed_penalty: "miss",
  wide: "miss",
  over: "miss",
  penalty_saved: "save",
  saved: "save",
  gk_save: "save",
  var_check: "var",
  var_review: "var",
  video_review: "var",
  disallowed_goal: "var",
  goal_disallowed: "var",
  cancelled_goal: "var",
  goal_cancelled: "var",
  canceled_goal: "var",
  goal_canceled: "var",
  no_goal: "var",
  var_disallowed: "var",
  var_no_goal: "var",
  var_offside: "offside",
  offside_goal: "offside",
  goal_offside: "offside",
  penalty_goal: "goal",
  header_goal: "goal",
  freekick_goal: "goal",
  direct_goal: "goal",
  scored: "goal",
  og: "own_goal",
  owngoal: "own_goal",
  own_goal_scored: "own_goal",
  referee_error: "ref_error",
  ref_mistake: "ref_error",
  water_break: "cooling_break",
  hydration_break: "cooling_break",
  warning: "verbal_warning",
  trivia: "fact",
  fun_fact: "fact",
  stat_fact: "fact",
  fact_note: "fact",
  interesting_fact: "fact",
  story_fact: "fact"
};

function normalizeEventType(rawType: any) {
  let t = String(rawType || "").toLowerCase().trim().replace(/[\s-]+/g, "_");
  if (EVENT_TYPE_ALIASES[t]) return EVENT_TYPE_ALIASES[t];
  if (TYPES.has(t)) return t;
  if (t.startsWith("prematch") || t.startsWith("pre_")) return "commentator_intro";
  if (t.startsWith("postmatch") || t.startsWith("post_")) return "tactical_note";
  return t;
}

function parseEventMinSec(e: any) {
  const rawSec = e.sec !== void 0 && e.sec !== null && e.sec !== "" ? e.sec : e.second !== void 0 && e.second !== null && e.second !== "" ? e.second : e.seconds;
  let sec = __srvCtx.clamp(Math.round(+rawSec) || 0, 0, 59);
  const rawVal = e.min !== void 0 && e.min !== null && e.min !== "" ? e.min : e.minute !== void 0 && e.minute !== null && e.minute !== "" ? e.minute : e.time;
  if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
    return { min: Math.round(rawVal), sec };
  }
  const s = String(rawVal ?? "").trim();
  if (!s) return { min: Number.NaN, sec };
  const clock = s.match(/^(-?\d{1,3}):(\d{2})$/);
  if (clock) {
    return { min: Number(clock[1]), sec: __srvCtx.clamp(Number(clock[2]), 0, 59) };
  }
  const added = s.match(/^(\d{1,3})\s*\+\s*(\d{1,2})'?$/);
  if (added) {
    return { min: Number(added[1]) + Number(added[2]), sec };
  }
  const simple = s.replace(/['’′\s]/g, "").match(/^(-?\d{1,3})$/);
  if (simple) {
    return { min: Number(simple[1]), sec };
  }
  return { min: Number.NaN, sec };
}

var SUB_MAX_PLAYERS = 5;

var SUB_MAX_WINDOWS = 3;

function subWindows(times: number[]) {
  let w = 0, last = -1e9;
  for (const t of [...times].sort((a, b) => a - b)) {
    if (t - last > 90) w++;
    last = t;
  }
  return w;
}

function indexNames(ctx: any) {
  return Object.entries(ctx.names).map(([pid, n]) => ({ pid, side: ctx.pidSide[pid], full: __srvCtx.norm(n), last: __srvCtx.norm(n).split(" ").pop() || "" }));
}

function resolve(idx: Array<{ pid: string; side: any; full: string; last: string }>, name: string, side: any) {
  const n = __srvCtx.norm(name);
  if (!n) return null;
  const pick = (c: Array<{ pid: string; side: any; full: string; last: string }>) => {
    if (c.length > 1 && side) c = c.filter((x) => x.side === side);
    return c.length === 1 ? c[0].pid : null;
  };
  let r = pick(idx.filter((x) => x.full === n));
  if (r) return r;
  r = pick(idx.filter((x) => x.full.includes(n) || n.includes(x.full)));
  if (r) return r;
  const last = n.split(" ").pop();
  return pick(idx.filter((x) => x.last === last));
}

function deriveState(events: any[], ctx: any, note?: any) {
  const st = {
    score: [0, 0] as [number, number],
    scorers: [] as string[],
    yellows: { home: [] as string[], away: [] as string[] } as Record<string, string[]>,
    reds: [] as string[],
    off: [] as string[],
    subs: { home: 0, away: 0 } as Record<string, number>,
    subT: { home: [] as number[], away: [] as number[] } as Record<string, number[]>,
    slots: { home: 0, away: 0 },
    ins: [] as string[],
    legOnPitch: { home: 0, away: 0 },
    fhStats: "",
    refSummary: "",
    note: note || "",
    last: events.slice(-8).map((e: any) => `${e.min}' ${e.text}`)
  };
  const onPitchIds: Record<"home" | "away", Set<string>> = {
    home: new Set<string>(ctx?.lineup?.home?.starters || []),
    away: new Set<string>(ctx?.lineup?.away?.starters || [])
  };
  let shH = 0, shA = 0, svH = 0, svA = 0, corH = 0, corA = 0, flH = 0, flA = 0, postH = 0, postA = 0;
  let penCnt = 0, varCnt = 0, refErrCnt = 0;
  const refHighlights: string[] = [];
  for (const e of events) {
    if (e.type === "shot" || e.type === "penalty") {
      if (e.team === "home") shH++;
      else if (e.team === "away") shA++;
    } else if (e.type === "save") {
      if (e.team === "home") svH++;
      else if (e.team === "away") svA++;
    } else if (e.type === "corner") {
      if (e.team === "home") corH++;
      else if (e.team === "away") corA++;
    } else if (e.type === "foul") {
      if (e.team === "home") flH++;
      else if (e.team === "away") flA++;
    } else if (e.type === "post") {
      if (e.team === "home") postH++;
      else if (e.team === "away") postA++;
    }
    if (e.type === "penalty" || e.type === "pen_goal" || e.type === "pen_miss") {
      penCnt++;
      if (refHighlights.length < 4) refHighlights.push(`${e.min}' пенальти`);
    } else if (e.type === "var") {
      varCnt++;
      if (refHighlights.length < 4) refHighlights.push(`${e.min}' VAR: ${String(e.text || "").trim().slice(0, 70)}`);
    } else if (e.type === "ref_error") {
      refErrCnt++;
      if (refHighlights.length < 4) refHighlights.push(`${e.min}' ошибка судьи: ${String(e.text || "").trim().slice(0, 70)}`);
    }
    if (e.type === "goal" || e.type === "own_goal") {
      st.score[e.team === "home" ? 0 : 1]++;
      const tName = ctx.sides?.[e.team]?.name || (e.team === "home" ? "Хозяева" : "Гости");
      const pName = (e.pids?.[0] && ctx.names?.[e.pids[0]]) || e.players?.[0] || "";
      st.scorers.push(`${e.min}' ${pName ? pName + " " : ""}(${e.type === "own_goal" ? "автогол -> " : ""}${tName})`);
    }
    const nm = (i: number) => ctx.names[e.pids?.[i]];
    if (e.type === "yellow") {
      if (e.team === "home" || e.team === "away") {
        if (nm(0)) st.yellows[e.team]?.push(nm(0));
        else if (e.person) st.yellows[e.team]?.push(e.person);
      }
    }
    if (e.type === "red") {
      if (nm(0)) {
        st.reds.push(nm(0));
        st.off.push(nm(0));
        const sd = ctx?.pidSide?.[e.pids?.[0]] || e.team;
        if ((sd === "home" || sd === "away") && e.pids?.[0]) onPitchIds[sd as "home" | "away"].delete(e.pids[0]);
      } else if (e.person) {
        st.reds.push(e.person);
        st.off.push(e.person);
      }
    }
    if (e.type === "sub") {
      if (e.team === "home" || e.team === "away") {
        st.subs[e.team]++;
        st.subT[e.team]?.push(e.min * 60 + (e.sec || 0));
      }
      if (nm(1)) st.off.push(nm(1));
      if (nm(0)) st.ins.push(nm(0));
      const sd = (e.team === "home" || e.team === "away") ? e.team : (ctx?.pidSide?.[e.pids?.[0]] || ctx?.pidSide?.[e.pids?.[1]]);
      if (sd === "home" || sd === "away") {
        let inP = e.pids?.[0], outP = e.pids?.[1];
        if (inP && outP && onPitchIds[sd as "home" | "away"].has(inP) && !onPitchIds[sd as "home" | "away"].has(outP)) {
          [inP, outP] = [outP, inP];
        }
        if (outP) onPitchIds[sd as "home" | "away"].delete(outP);
        if (inP) onPitchIds[sd as "home" | "away"].add(inP);
      }
    }
    if (e.type === "injury" && nm(0) && (e.out_days === void 0 || e.out_days > 0)) {
      st.off.push(nm(0));
      const sd = ctx?.pidSide?.[e.pids?.[0]] || e.team;
      if ((sd === "home" || sd === "away") && e.pids?.[0]) onPitchIds[sd as "home" | "away"].delete(e.pids[0]);
    }
  }
  st.slots = { home: subWindows(st.subT.home), away: subWindows(st.subT.away) };
  st.legOnPitch = {
    home: [...onPitchIds.home].filter((pid) => __srvCtx.isCtxPidLegionnaire(ctx, pid)).length,
    away: [...onPitchIds.away].filter((pid) => __srvCtx.isCtxPidLegionnaire(ctx, pid)).length
  };
  if (shH || shA || svH || svA || corH || corA || flH || flA) {
    st.fhStats = `удары ${shH}:${shA}, сейвы вратарей ${svH}:${svA}, угловые ${corH}:${corA}, фолы ${flH}:${flA}${postH || postA ? `, каркас ворот ${postH}:${postA}` : ""}`;
  }
  const ycTotal = (st.yellows.home?.length || 0) + (st.yellows.away?.length || 0);
  const rcTotal = st.reds?.length || 0;
  st.refSummary = `фолы ${flH + flA}, ЖК ${ycTotal}, КК ${rcTotal}, пенальти ${penCnt}, проверок VAR ${varCnt}, судейских ошибок ${refErrCnt}${refHighlights.length ? ` (${refHighlights.join("; ")})` : ""}`;
  const actorFreq = new Map<string, number>();
  for (const e of events) {
    if (!e || e.min < 0 || !["shot", "pass", "dribble"].includes(e.type)) continue;
    const nm0 = (e.pids?.[0] && ctx?.names?.[e.pids[0]]) || e.players?.[0] || "";
    if (nm0) actorFreq.set(nm0, (actorFreq.get(nm0) || 0) + 1);
  }
  const topActors = [...actorFreq.entries()].filter(([, c]) => c >= 2).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([n, c]) => `${n} (${c})`);
  if (topActors.length > 0) {
    (st as any).aiVarietyHint = `уже часто задействовались: ${topActors.join(", ")} — во 2-й части переключи акценты на других игроков, фланги, свежие замены и новые способы атак без повторения одних и тех же связок`;
  }
  return st;
}

function isDisallowedGoalText(txt: string) {
  const s = String(txt || "");
  const cancelRe = /(?:гол[а-яё]*\s+(?:не\s+засчитан|отмен[её]н|отменя[ею]т[а-яё]*)|(?:не\s+засчитыва[а-яё]+|отменя[а-яё]+)\s+(?:гол|взятие\s+ворот)|взятие\s+ворот\s+(?:отменено|не\s+засчитано)|(?:гол|мяч)\s+(?:отмен[её]н|не\s+засчитан)|нет\s+гола|сч[её]т\s+оста[её]тся\s+прежним|сч[её]т\s+не\s+изменился|(?:отмен[её]н|не\s+засчитан)\s+из-за\s+(?:офсайда|фола|руки|игры\s+рукой))/i;
  const confirmRe = /(?:(?:гол|взятие\s+ворот)\s+(?:подтвержд|засчитан|в\s+силе)|подтвержда[а-яё]+\s+гол|оста[её]т[а-яё]*\s+гол\s+в\s+силе)/i;
  return cancelRe.test(s) && !confirmRe.test(s);
}

function isVarConcludedText(txt: string) {
  const s = String(txt || "");
  if (!s) return false;
  return /(?:решени[ея]\s+принят|вердикт|окончательн[а-яё]*\s+решени|отмен[её]н|отменя[ею]т|не\s+засчитан|не\s+засчитыва|подтвержд|засчитан|в\s+силе|назначен\s+пенальти|пенальти\s+назначен|пенальти\s+не\s+будет|нет\s+пенальти|указ[аы]вает\s+на\s+точку|став[ия]т\s+на\s+точку|игра\s+продолж|спорный\s+мяч|красная\s+отмен|красную\s+карточку\s+отмен|оста[её]т[а-яё]*\s+первоначальн|гол\s+засчитан|нет\s+гола)/i.test(s);
}

function isComplexVarText(txt: string) {
  const s = String(txt || "");
  return /(?:монит|экран|бровк|лини[ияюей]|миллиметр|погранич|сложн|спорн|красн|удален|пенальти|рукой|игр[аеу]\s+рукой|долг|затягива|офсайд|напряжен)/i.test(s);
}

var SHOT_OUTCOME_TYPES = new Set(["goal", "own_goal", "save", "miss", "post", "tackle", "var", "offside", "highlight"]);

function computeLiveEventDelayMs(e: any, nx: any, settings: any) {
  if (!nx) return 1500;
  const secPerMin = Math.max(0.5, Number(settings?.secPerMin) || 7);
  const dm = Math.max(0, (nx.min * 60 + (nx.sec || 0) - (e.min * 60 + (e.sec || 0))) / 60);
  let d = __srvCtx.clamp(dm * secPerMin * 1e3, Math.min(900, secPerMin * 1e3), 2e4);
  const eIsOngoingVar = !!(e.varPause || (e.type === "var" && !isVarConcludedText(e.text || "")));
  if (eIsOngoingVar) {
    const scale = __srvCtx.clamp(secPerMin / 7, 0.25, 2.2);
    const complex = isComplexVarText(`${e.text || ""} ${nx.text || ""}`) || dm >= 2.1;
    const nxIsMidVar = !!(nx.varPause || (nx.type === "var" && !isVarConcludedText(nx.text || "")) || (["commentator_intro", "crowd", "tactical_note", "verbal_warning", "fact"].includes(nx.type) && dm < 1.3));
    if (nxIsMidVar && dm < 1.35) {
      const midFloor = Math.round(4800 * scale);
      const midMax = Math.round(9200 * scale);
      d = __srvCtx.clamp(Math.max(midFloor, dm * secPerMin * 1e3 * 1.1), midFloor, midMax);
    } else if (dm < 1.35) {
      const finFloor = Math.round((complex ? 8200 : 6200) * scale);
      const finMax = Math.round((complex ? 14000 : 10500) * scale);
      d = __srvCtx.clamp(Math.max(finFloor, dm * secPerMin * 1e3 * 1.35), finFloor, finMax);
    } else {
      const varFloor = Math.round((complex ? 15500 : 9500) * scale);
      const varMax = Math.round((complex ? 36000 : 24000) * scale);
      const varScaled = dm * secPerMin * 1e3 * (complex ? 1.25 : 1.1);
      d = __srvCtx.clamp(Math.max(varFloor, varScaled), varFloor, varMax);
    }
  } else {
    // Keep genuine broadcast suspense between key anticipatory actions and their resolution even at high speed (e.g. secPerMin=0.5)
    const suspenseScale = __srvCtx.clamp(secPerMin / 7, 0.35, 1.8);
    if (e.type === "shot" && SHOT_OUTCOME_TYPES.has(nx.type)) {
      const isBigShot = Number(e.xg || 0) >= 0.25 || /пенальти|точк|один\s+на\s+один|выход|девятк|под\s+перекладин/i.test(e.text || "");
      const target = Math.round((isBigShot ? 3600 : 2700) * suspenseScale);
      d = Math.max(d, __srvCtx.clamp(target, isBigShot ? 2100 : 1650, isBigShot ? 5200 : 4000));
    } else if (e.type === "penalty" && ["shot", "goal", "own_goal", "save", "miss", "post"].includes(nx.type)) {
      const target = Math.round(3200 * suspenseScale);
      d = Math.max(d, __srvCtx.clamp(target, 1900, 4600));
    } else if ((e.type === "highlight" || e.type === "freekick" || e.type === "corner") && ["shot", "highlight", "goal", "own_goal", "save", "miss", "post", "var", "offside", "penalty"].includes(nx.type) && dm <= 1.2) {
      const target = Math.round(2300 * suspenseScale);
      d = Math.max(d, __srvCtx.clamp(target, 1350, 3500));
    } else if (e.type === "foul" && (nx.type === "red" || nx.type === "penalty")) {
      const target = Math.round(2200 * suspenseScale);
      d = Math.max(d, __srvCtx.clamp(target, 1300, 3200));
    } else if (e.type === "foul" && nx.type === "yellow") {
      const target = Math.round(1450 * suspenseScale);
      d = Math.max(d, __srvCtx.clamp(target, 950, 2200));
    } else if (e.type === "pen_shootout_start" && String(nx.type || "").startsWith("pen_shootout_")) {
      const target = Math.round(3200 * suspenseScale);
      d = Math.max(d, __srvCtx.clamp(target, 1800, 4800));
    } else if (String(e.type || "").startsWith("pen_shootout_") && String(nx.type || "").startsWith("pen_shootout_")) {
      const target = Math.round(4200 * suspenseScale);
      d = Math.max(d, __srvCtx.clamp(target, 2100, 6800));
    }
  }
  if (e.type === "halftime") d = Math.max(d, (Number(settings?.breakSec) || 60) * 1e3);
  return Math.round(d);
}

function isStaffPersonSuspended(ctx: any, side: "home" | "away" | null, personName: string): boolean {
  if (!side || !personName || ctx?.intraSquad) return false;
  const compId = String(ctx?.compId || "");
  if (compId === __srvCtx.FRIENDLY_COMP || compId === "national" || compId === "national_u21") return false;
  const tid = ctx?.sides?.[side]?.id;
  if (!tid) return false;
  const dd = (__srvCtx.db.staffDiscipline || {})[__srvCtx.discKey(tid, personName)];
  if (!dd) return false;
  const dComp = __srvCtx.normDiscComp(ctx?.compId);
  if (__srvCtx.isTournamentCompId(dComp)) {
    return !!(dComp && (dd.byComp?.[dComp]?.banLeft || 0) > 0);
  }
  return (dd.banLeft || 0) > 0 || !!(dComp && (dd.byComp?.[dComp]?.banLeft || 0) > 0);
}

function resolveCoachOrStaff(ctx: any, rawName: string, teamHint: "home" | "away" | null): { side: "home" | "away"; name: string; role: "head" | "staff" } | null {
  const want = __srvCtx.norm(rawName);
  if (!want || want === __srvCtx.norm("Не назначен")) return null;
  const sidesToCheck: ("home" | "away")[] = teamHint ? [teamHint] : ["home", "away"];
  for (const tm of sidesToCheck) {
    const cx = ctx?.coaches?.[tm];
    if (!cx) continue;
    const headName = String(cx.coach?.name || "").trim();
    const staffNames = (cx.staff || []).map((x: any) => String(x?.name || "").trim()).filter(Boolean);
    const allEntries: Array<{ name: string; role: "head" | "staff" }> = [];
    if (headName && __srvCtx.norm(headName) !== __srvCtx.norm("Не назначен")) allEntries.push({ name: headName, role: "head" });
    for (const sn of staffNames) {
      if (__srvCtx.norm(sn) !== __srvCtx.norm("Не назначен") && (!headName || __srvCtx.norm(sn) !== __srvCtx.norm(headName))) {
        allEntries.push({ name: sn, role: "staff" });
      }
    }
    const exact = allEntries.find((x) => __srvCtx.norm(x.name) === want);
    if (exact) return { side: tm, ...exact };
    if (want.length >= 4) {
      const partial = allEntries.find((x) => __srvCtx.norm(x.name).includes(want) || want.includes(__srvCtx.norm(x.name)));
      if (partial) return { side: tm, ...partial };
      const wantLast = want.split(" ").pop() || "";
      if (wantLast.length >= 4) {
        const byLast = allEntries.filter((x) => (__srvCtx.norm(x.name).split(" ").pop() || "") === wantLast);
        if (byLast.length === 1) return { side: tm, ...byLast[0] };
      }
    }
  }
  return null;
}

function estimateContextualXg(ev: any, combinedText: string, outcomeType?: string): number {
  const explicitXg = Number(ev?.xg);
  if (Number.isFinite(explicitXg) && explicitXg >= 0.02 && explicitXg <= 0.96) {
    return +explicitXg.toFixed(2);
  }
  const sz = String(ev?.shot_zone || ev?.shotZone || "").toLowerCase();
  if (sz === "penalty") return 0.76;
  if (sz === "six_yard") return 0.52;
  if (sz === "box_center") return 0.30;
  if (sz === "box_left" || sz === "box_right") return 0.17;
  if (sz === "freekick") return 0.07;
  if (sz.startsWith("outside_")) return 0.05;

  const t = String(combinedText || "");
  if (/(?:пуст[ыа-яё]*\s+(?:ворот|створ|угол)|с\s+(?:1|2|3|двух|тр[её]х|метра|пары\s+метров)\s|в\s+упор|из\s+вратарской|на\s+ленточке)/i.test(t)) return 0.68;
  if (/(?:пенальти|11-метров|с\s+точки)/i.test(t)) return 0.76;
  if (/(?:один\s+на\s+один|выход\s+один)/i.test(t)) return 0.45;
  if (/из-за\s+штрафн|за\s+пределами\s+штрафн|дальн[а-яё]*\s+удар|с\s+(?:2[0-9]|3[0-5])\s+метров/i.test(t)) return 0.06;
  if (/штрафн|с\s+линии\s+вратар|с\s+близк[а-яё]*\s+расстоян|головой/i.test(t)) return 0.25;

  const ot = String(outcomeType || ev?.type || "");
  if (ot === "goal") return 0.28;
  if (ot === "save") return 0.16;
  if (ot === "post") return 0.14;
  if (ot === "miss") return 0.09;
  return 0.12;
}

function splitAttackTextIntoPhases(rawText: string, gkNamesLower: string[], actorName = "") {
  const txt = String(rawText || "").trim();
  if (!txt) return null;

  const rawSentences: string[] = [];
  const sentRe = /[^.!?\u2026]+(?:[.!?\u2026]+|$)/g;
  let sm: RegExpExecArray | null;
  while ((sm = sentRe.exec(txt)) !== null) {
    const piece = sm[0].trim();
    if (piece) rawSentences.push(piece);
  }
  if (!rawSentences.length) return null;

  const isDisallowedOrStop = (s: string) =>
    /(?:отмен|не\s+засчит|нет\s+гола|офсайд|вне\s+игры|проверя|вар(?![а-яё])|var(?![a-z])|флажок|свисток)/i.test(s);
  const isGoalOut = (s: string) =>
    !isDisallowedOrStop(s) &&
    /(?:^|[^\wа-яё])(?:г+о+о*л+(?:[!.\s]|$)|мяч\s+(?:в\s+сетк|вонзается|влетает|в\s+ворот|пересекает\s+линию)|взятие\s+ворот|сч[её]т\s+открыт|открывает\s+сч[её]т|сравнивает\s+сч[её]т|удваивает\s+преимущество|делает\s+сч[её]т\s+\d+:\d+|выводит\s+[^.!?\n]{1,35}\s+впер[её]д|\b\d{1,2}\s*:\s*\d{1,2}\b)/i.test(s);
  const isSaveMissPostOut = (s: string) =>
    /(?:сейв|спасени[ея]|спас(?:ает)?\s+(?:ворота|команд)|вытаскива|переводит\s+на\s+угловой|париру|отби[лв]|отража|фиксиру|накрыва|в\s+руки\s+вратар|прямо\s+в\s+руки|щитком|штанга|перекладин|каркас\s+ворот|крестовин|мимо(?:\s+(?:ворот|створ|цели|стойки)|[!.\s]|$)|выше\s+(?:ворот|перекладины|створ)|рядом\s+со\s+штангой|внешнюю\s+сторону\s+сетки|за\s+лицевую|не\s+попадает\s+в\s+створ)/i.test(s);
  const hasGkName = (s: string) => {
    if (!gkNamesLower.length) return false;
    const low = __srvCtx.norm(s);
    return gkNamesLower.some((g) => g.length >= 3 && low.includes(g));
  };
  const hasStrikeVerb = (s: string) =>
    /(?:бь[её]т|пробива|выстрелива|удар|заряжает|стреляет|прикладыва|лупит|крутит|подсекает|замыкает|расстрелива|наносит|вылетает\s+один\s+на\s+один|вколачива|провер[яе]т\s+вратар)/i.test(s);
  const hasBallFlightVerb = (s: string) =>
    /(?:мяч|снаряд)\s+(?:летит|нес[её]тся|устремля|закручива|опускается|ныряет|свистит|стелется|идёт|взмыва)/i.test(s);
  const isKeeperReact = (s: string) =>
    !isGoalOut(s) &&
    !isSaveMissPostOut(s) &&
    (/(?:вратар|голкипер|кипер|в\s+броске|в\s+прыжке|в\s+шпагате|бросается|тянется|не\s+доста[её]т|не\s+дотягива|не\s+успева[ею]т|складывается|взглядом\s+провож|замер\s+на\s+ленточк|на\s+линии\s+ворот|замер\s+на\s+линии|выбрасывает\s+рук|бессилен|отыгран)/i.test(s) ||
      (hasGkName(s) && /(?:брос|прыж|тян|доста|успе|замер|провож|стоит|летит|вытян|на\s+линии|на\s+ленточк|сокращ|выходит\s+из\s+ворот|готовится)/i.test(s)));
  const isFlight = (s: string) =>
    !isGoalOut(s) &&
    !isSaveMissPostOut(s) &&
    !isKeeperReact(s) &&
    (hasBallFlightVerb(s) ||
      (!hasStrikeVerb(s) && /(?:по\s+(?:высокой|крутой|уходящей)\s+дуге|в\s+(?:верхний|нижний|дальний|ближний)\s+угол|в\s+девятк|под\s+(?:перекладин|штангу|крестовин))/i.test(s)));
  const isStrike = (s: string) =>
    !isGoalOut(s) &&
    !isSaveMissPostOut(s) &&
    !isKeeperReact(s) &&
    !hasBallFlightVerb(s) &&
    hasStrikeVerb(s);

  const classify = (s: string): "strike" | "flight" | "keeper" | "outcome" | "other" => {
    if (isGoalOut(s) || isSaveMissPostOut(s)) return "outcome";
    if (isKeeperReact(s)) return "keeper";
    if (isFlight(s)) return "flight";
    if (isStrike(s)) return "strike";
    return "other";
  };

  const countWords = (s: string) => (s.match(/[а-яёa-z]{2,}/gi) || []).length;
  const finishSentence = (s: string, cap = false) => {
    let r = s.trim();
    if (!r) return "";
    if (cap) r = r.charAt(0).toUpperCase() + r.slice(1);
    if (!/[.!?\u2026]$/.test(r)) r += ".";
    return r;
  };
  const cleanDetachedStart = (s: string, allowActorSub: boolean) => {
    let r = s.trim();
    r = r.replace(/^(?:Но|Однако|И|А)\s+/i, "");
    if (allowActorSub && actorName && /^Он(?=\s+[а-яё])/i.test(r)) {
      r = `${actorName} ${r.replace(/^Он\s+/i, "")}`;
    }
    return finishSentence(r, true);
  };

  // Split ONLY complete sentences, or unambiguous independent clauses joined by ', но ' / ', однако ' / '; ' where left side is a strike and right side is keeper/outcome
  const segments: string[] = [];
  for (const rawS of rawSentences) {
    const coordMatch = rawS.match(/^(.{18,}?)(?:;\s+|,\s+(?:но|однако)\s+|,\s+(?:а\s+затем|после\s+чего)\s+)(.{18,})$/i);
    if (coordMatch) {
      const left = coordMatch[1].trim();
      const right = coordMatch[2].trim();
      const lKind = classify(left);
      const rKind = classify(right);
      if (
        countWords(left) >= 3 &&
        countWords(right) >= 3 &&
        (lKind === "strike" || lKind === "flight") &&
        (rKind === "outcome" || rKind === "keeper")
      ) {
        segments.push(finishSentence(left, false), cleanDetachedStart(right, false));
        continue;
      }
    }
    segments.push(rawS);
  }

  const strike: string[] = [];
  const flight: string[] = [];
  const keeper: string[] = [];
  const outcome: string[] = [];

  let phaseOrder = 0; // 0: strike/buildup, 1: flight, 2: keeper, 3: outcome
  for (const seg of segments) {
    const kind = classify(seg);
    if (kind === "outcome") {
      phaseOrder = 3;
      outcome.push(seg);
    } else if (kind === "keeper") {
      if (phaseOrder >= 3) {
        outcome.push(seg);
      } else {
        phaseOrder = 2;
        keeper.push(seg);
      }
    } else if (kind === "flight") {
      if (phaseOrder >= 3) {
        outcome.push(seg);
      } else if (phaseOrder >= 2) {
        keeper.push(seg);
      } else {
        phaseOrder = 1;
        flight.push(seg);
      }
    } else if (kind === "strike") {
      if (phaseOrder >= 3) {
        outcome.push(seg);
      } else if (phaseOrder === 0) {
        strike.push(seg);
      } else if (phaseOrder === 1) {
        flight.push(seg);
      } else {
        keeper.push(seg);
      }
    } else {
      if (phaseOrder === 3) outcome.push(seg);
      else if (phaseOrder === 2) keeper.push(seg);
      else if (phaseOrder === 1) flight.push(seg);
      else strike.push(seg);
    }
  }

  // Merge tiny intermediate scraps (< 24 chars or < 4 words) so we never emit broken fragments
  const mergeTiny = (parts: string[], target: string[]) => {
    if (!parts.length) return;
    const joined = parts.join(" ").trim();
    if (joined.length < 24 || countWords(joined) < 4) {
      target.push(...parts);
      parts.length = 0;
    }
  };
  if (flight.length && !keeper.length && outcome.length) {
    // Wait: if flight is solid (>= 24 chars & >= 4 words), keep it; only merge if tiny
    mergeTiny(flight, strike.length ? strike : outcome);
  } else {
    mergeTiny(flight, strike.length ? strike : outcome);
  }
  if (keeper.length) {
    const kJoined = keeper.join(" ").trim();
    if (kJoined.length < 24 || countWords(kJoined) < 4) {
      outcome.unshift(...keeper);
      keeper.length = 0;
    }
  }

  // Clean detached beginnings on secondary buckets
  if (flight.length) flight[0] = cleanDetachedStart(flight[0], false);
  if (keeper.length) keeper[0] = cleanDetachedStart(keeper[0], false);
  if (outcome.length && (strike.length || flight.length || keeper.length)) {
    outcome[0] = cleanDetachedStart(outcome[0], true);
  }

  const outJoined = outcome.join(" ").trim();
  if (outJoined && (outJoined.length < 16 || countWords(outJoined) < 3)) {
    // Do not detach strike/flight/keeper if doing so would leave a 1-2 word outcome stub
    return null;
  }

  return { strike, flight, keeper, outcome };
}

function splitAndSanitizeAttackEvents(out: any[], ctx: any, a: number, b: number, totalMin: number, breakMins: number[]) {
  if (!Array.isArray(out) || !out.length) return out;
  const gkNamesSet = new Set<string>();
  if (ctx?.pos && ctx?.names) {
    for (const [pid, posVal] of Object.entries(ctx.pos)) {
      if (posVal === "ВР") {
        const full = String(ctx.names[pid] || "").trim();
        if (full) {
          gkNamesSet.add(__srvCtx.norm(full));
          for (const part of full.split(/\s+/)) {
            if (part.length >= 3) gkNamesSet.add(__srvCtx.norm(part));
          }
        }
      }
    }
  }
  const gkNamesLower = [...gkNamesSet];
  const minAllowedSec = a > 0 ? a * 60 : -20 * 60;
  const maxAllowedMin = (breakMins.includes(b) || b >= totalMin) ? b + 9 : b + 2;
  const maxAllowedSec = maxAllowedMin * 60 + 55;
  const tOf = (e: any) => (Number(e?.min) || 0) * 60 + (Number(e?.sec) || 0);
  const setT = (e: any, rawT: number) => {
    const t = __srvCtx.clamp(Math.round(rawT), minAllowedSec, maxAllowedSec);
    e.min = Math.floor(t / 60);
    e.sec = ((t % 60) + 60) % 60;
  };
  const RESOLUTION_SET = new Set(["goal", "own_goal", "save", "miss", "post", "tackle", "offside", "var"]);
  const GOAL_RESOLUTION_SET = new Set(["goal", "own_goal", "offside", "var"]);
  const OUTCOME_TYPES = new Set(["goal", "own_goal", "save", "miss", "post"]);
  const isStopWord = (s: string) => /(?:отмен|не\s+засчит|офсайд|вар(?![а-яё])|var(?![a-z])|флажок|проверя)/i.test(s || "");

  const arr = out;
  for (let i = 0; i < arr.length; i++) {
    const cur = arr[i];
    if (!cur || cur.min < 0) continue;

    if (cur.type === "shot") {
      const tCur = tOf(cur);
      let resIdx = -1;
      let hasGoalRes = false;
      let hasHlBetween = false;
      for (let j = i + 1; j < arr.length; j++) {
        const nx = arr[j];
        if (tOf(nx) - tCur > 45 || nx.type === "shot" || nx.type === "kickoff") break;
        if (nx.type === "highlight") hasHlBetween = true;
        if (RESOLUTION_SET.has(nx.type) || nx.disallowedGoal) {
          resIdx = j;
          hasGoalRes = GOAL_RESOLUTION_SET.has(nx.type) || !!nx.disallowedGoal;
          break;
        }
      }
      const phases = splitAttackTextIntoPhases(cur.text, gkNamesLower, cur.players?.[0] || "");
      if (!phases) continue;
      const hasOutcome = phases.outcome.length > 0;
      if (hasOutcome && !hasGoalRes && resIdx < 0 && /(?:г+о+о*л+[!]|мяч\s+(?:в\s+сетке|в\s+воротах))/i.test(phases.outcome.join(" "))) {
        continue;
      }
      if (phases.strike.length > 0 && (phases.flight.length > 0 || phases.keeper.length > 0 || (hasOutcome && resIdx >= 0))) {
        cur.text = phases.strike.join(" ");
        const beats: any[] = [];
        if (!hasHlBetween) {
          // Keep speaker ONLY on cur (the first beat); never spam speaker onto follow-up highlight beats
          if (phases.flight.length > 0) {
            beats.push({ min: cur.min, sec: cur.sec, team: cur.team, type: "highlight", players: [], pids: [], text: phases.flight.join(" ") });
          }
          if (phases.keeper.length > 0) {
            beats.push({ min: cur.min, sec: cur.sec, team: cur.team, type: "highlight", players: [], pids: [], text: phases.keeper.join(" ") });
          }
        }
        if (beats.length > 0) {
          const nextEv = arr[i + 1];
          const tNext = nextEv && nextEv.min >= 0 ? tOf(nextEv) : Math.min(maxAllowedSec, tCur + beats.length * 2 + 2);
          const avail = Math.max(0, tNext - tCur);
          for (let k = 0; k < beats.length; k++) {
            const dt = avail >= beats.length + 1
              ? Math.round(((k + 1) * avail) / (beats.length + 1))
              : Math.min(avail, k + 1);
            setT(beats[k], tCur + dt);
          }
          arr.splice(i + 1, 0, ...beats);
          i += beats.length;
        }
      } else if (hasOutcome && resIdx >= 0 && (phases.flight.length > 0 || phases.keeper.length > 0)) {
        cur.text = [...phases.flight, ...phases.keeper].join(" ");
      }
      continue;
    }

    if (cur.type === "highlight" && !cur.disallowedGoal && !isStopWord(cur.text)) {
      const tCur = tOf(cur);
      const hasFollowRes = arr.slice(i + 1).some((nx) => tOf(nx) - tCur <= 35 && (RESOLUTION_SET.has(nx.type) || nx.disallowedGoal));
      if (!hasFollowRes) continue;
      const phases = splitAttackTextIntoPhases(cur.text, gkNamesLower, cur.players?.[0] || "");
      if (!phases) continue;
      const preOnly = [...phases.strike, ...phases.flight];
      if (phases.flight.length > 0 && phases.keeper.length > 0) {
        cur.text = phases.flight.join(" ");
        const keeperEv: any = { min: cur.min, sec: cur.sec, team: cur.team, type: "highlight", players: [], pids: [], text: phases.keeper.join(" ") };
        const nextEv = arr[i + 1];
        const tNext = nextEv && nextEv.min >= 0 ? tOf(nextEv) : Math.min(maxAllowedSec, tCur + 4);
        const avail = Math.max(0, tNext - tCur);
        setT(keeperEv, tCur + (avail >= 2 ? Math.floor(avail / 2) : avail));
        arr.splice(i + 1, 0, keeperEv);
        i += 1;
      } else if (phases.outcome.length > 0 && (preOnly.length > 0 || phases.keeper.length > 0)) {
        cur.text = [...preOnly, ...phases.keeper].join(" ");
      }
      continue;
    }

    if (OUTCOME_TYPES.has(cur.type) && !cur.disallowedGoal && !isStopWord(cur.text)) {
      const tCur = tOf(cur);
      let hadVarRecently = false;
      let recentShotIdx = -1;
      for (let j = i - 1; j >= 0; j--) {
        const pv = arr[j];
        if (pv.min < 0 || tCur - tOf(pv) > 45 || pv.type === "kickoff" || pv.type === "halftime") break;
        if (pv.type === "var" || pv.varPause) { hadVarRecently = true; break; }
        if (recentShotIdx < 0 && OUTCOME_TYPES.has(pv.type)) break;
        if ((pv.type === "shot" || pv.type === "penalty") && tCur - tOf(pv) <= 30) {
          recentShotIdx = j;
          break;
        }
      }
      if (hadVarRecently) continue;
      const shooterForPronoun = cur.type === "save"
        ? (cur.players?.[1] || "")
        : (cur.type !== "own_goal" ? (cur.players?.[0] || "") : "");
      const phases = splitAttackTextIntoPhases(cur.text, gkNamesLower, shooterForPronoun);
      if (!phases || phases.outcome.length === 0) continue;
      const hasPreBeats = phases.strike.length > 0 || phases.flight.length > 0 || phases.keeper.length > 0;
      if (!hasPreBeats) continue;

      let existingHlCount = 0;
      const scanStart = recentShotIdx >= 0 ? recentShotIdx + 1 : Math.max(0, i - 3);
      for (let j = scanStart; j < i; j++) {
        if (arr[j]?.type === "highlight" && tCur - tOf(arr[j]) <= 25) existingHlCount++;
      }

      const fullEpisodeText = cur.text;
      const firstSpeaker = cur.speaker ? String(cur.speaker) : "";
      const preBeats: any[] = [];
      if (recentShotIdx < 0 && phases.strike.length > 0) {
        const attackTeam = cur.type === "save"
          ? (cur.team === "home" ? "away" : cur.team === "away" ? "home" : "none")
          : cur.team;
        let shotPids: any[] = [];
        let shotPlayers: any[] = [];
        if (cur.type === "save") {
          if (cur.pids?.[1]) {
            shotPids = [cur.pids[1]];
            shotPlayers = cur.players?.[1] ? [cur.players[1]] : [];
          }
        } else if (cur.type !== "own_goal") {
          if (cur.pids?.[0]) {
            shotPids = [cur.pids[0]];
            shotPlayers = cur.players?.[0] ? [cur.players[0]] : [];
          }
        }
        preBeats.push({
          min: cur.min,
          sec: cur.sec,
          team: attackTeam,
          type: "shot",
          players: shotPlayers,
          pids: shotPids,
          xg: estimateContextualXg(cur, fullEpisodeText, cur.type),
          ...(cur.shot_zone ? { shot_zone: cur.shot_zone } : {}),
          ...(cur.goal_target ? { goal_target: cur.goal_target } : {}),
          text: phases.strike.join(" ")
        });
      }
      const hlTeam = cur.type === "save"
        ? (cur.team === "home" ? "away" : cur.team === "away" ? "home" : "none")
        : cur.team;
      if (phases.flight.length > 0 && existingHlCount === 0) {
        preBeats.push({ min: cur.min, sec: cur.sec, team: hlTeam, type: "highlight", players: [], pids: [], text: phases.flight.join(" ") });
      }
      if (phases.keeper.length > 0 && existingHlCount < 2) {
        preBeats.push({ min: cur.min, sec: cur.sec, team: hlTeam, type: "highlight", players: [], pids: [], text: phases.keeper.join(" ") });
      }

      if (preBeats.length > 0) {
        // Assign speaker ONLY to the very first beat of the sequence; remove speaker from cur so it isn't spammed 3-4 times
        if (firstSpeaker) {
          preBeats[0].speaker = firstSpeaker;
          delete cur.speaker;
        }
        cur.text = phases.outcome.join(" ");

        // Place preBeats strictly inside the existing window [tPrev .. tCur] without ever pushing later events forward
        const prevEv = i > 0 ? arr[i - 1] : null;
        const tPrev = prevEv && prevEv.min >= 0 ? tOf(prevEv) : minAllowedSec;
        const availGap = Math.max(0, tCur - tPrev);
        if (availGap >= preBeats.length + 1) {
          const step = Math.min(3, Math.max(1, Math.floor(availGap / (preBeats.length + 1))));
          for (let k = 0; k < preBeats.length; k++) {
            setT(preBeats[k], Math.max(tPrev + 1, tCur - (preBeats.length - k) * step));
          }
        } else if (availGap > 0) {
          for (let k = 0; k < preBeats.length; k++) {
            const dt = Math.floor((k * availGap) / preBeats.length);
            setT(preBeats[k], tPrev + dt);
          }
        } else {
          for (let k = 0; k < preBeats.length; k++) {
            setT(preBeats[k], tCur);
          }
        }
        arr.splice(i, 0, ...preBeats);
        i += preBeats.length;
      }
    }
  }

  for (let i = 1; i < arr.length; i++) {
    if (arr[i].min < 0 || arr[i - 1].min < 0) continue;
    if (tOf(arr[i]) < tOf(arr[i - 1])) {
      setT(arr[i], tOf(arr[i - 1]));
    }
  }
  return arr;
}

var CRITICAL_EVENT_TYPES = /* @__PURE__ */ new Set(["goal", "own_goal", "red", "penalty", "var"]);

function normalizeEvents(raw: any, a: number, b: number, ctx: any, prev: any[], minEv = 3, opts?: { strictLegionSub?: boolean; lenient?: boolean }) {
  if (!Array.isArray(raw) || raw.length < minEv) throw new Error("\u0441\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u0430\u043B\u043E \u0441\u043E\u0431\u044B\u0442\u0438\u0439");
  const idx = indexNames(ctx), probs: string[] = [], fatalProbs: string[] = [], unknown = /* @__PURE__ */ new Set<string>();
  const st = deriveState(prev, ctx);
  const off = new Set(st.off.map(__srvCtx.norm));
  const subs: Record<string, number> = { ...st.subs };
  const subT: Record<string, number[]> = { home: [...st.subT.home], away: [...st.subT.away] };
  const mf = ctx?.matchFormat || __srvCtx.resolveMatchFormat({});
  const totalMin = mf.totalMinutes || 90;
  const breakMins: number[] = Array.isArray(mf.breakMinutes) ? mf.breakMinutes : [45];
  let out: any[] = [], nextPreMin = -14;
  for (const e of raw) {
    if (!e || typeof e !== "object") continue;
    let type = normalizeEventType(e.type);
    let { min, sec } = parseEventMinSec(e);
    if (!Number.isFinite(min)) {
      if (PRE_TYPES.has(type) && a === 1) {
        min = nextPreMin;
        nextPreMin = Math.min(-1, nextPreMin + 1);
      } else if (type === "kickoff") {
        min = a;
      } else if (type === "halftime") {
        min = breakMins.find((bm) => bm >= a - 1 && bm <= b + 5) ?? b;
      } else if (type === "fulltime") {
        min = totalMin;
      } else {
        if (CRITICAL_EVENT_TYPES.has(type)) fatalProbs.push(`у события ${type} отсутствует минута`);
        probs.push("\u043D\u0435\u0442 \u043C\u0438\u043D\u0443\u0442\u044B");
        continue;
      }
    }
    const rawPlayersSource = Array.isArray(e.players) ? e.players : (Array.isArray(e.actors) ? e.actors : (e.player != null ? (Array.isArray(e.player) ? e.player : [e.player]) : []));
    const normalizedPlayerNames: string[] = [];
    for (const rp of rawPlayersSource) {
      if (typeof rp === "string") {
        for (const piece of rp.split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean)) normalizedPlayerNames.push(piece);
      } else if (rp && typeof rp === "object") {
        const objName = String(rp.name || rp.fullName || rp.player || "").trim();
        if (objName) normalizedPlayerNames.push(objName);
      }
    }
    const rawTeamVal = String(e.team ?? "").trim();
    const rawTeamLow = __srvCtx.norm(rawTeamVal);
    const hNorm = __srvCtx.norm(ctx?.sides?.home?.name || "");
    const aNorm = __srvCtx.norm(ctx?.sides?.away?.name || "");
    let canonicalRawTeam: string = rawTeamVal;
    if (rawTeamLow === "home" || rawTeamLow === "h" || (hNorm && (rawTeamLow === hNorm || rawTeamLow.includes(hNorm) || hNorm.includes(rawTeamLow)))) canonicalRawTeam = "home";
    else if (rawTeamLow === "away" || rawTeamLow === "a" || (aNorm && (rawTeamLow === aNorm || rawTeamLow.includes(aNorm) || aNorm.includes(rawTeamLow)))) canonicalRawTeam = "away";
    else if (rawTeamLow === "none" || rawTeamLow === "neutral" || rawTeamLow === "") canonicalRawTeam = "none";
    if (!TYPES.has(type)) {
      type = min < 0 ? "commentator_intro" : normalizedPlayerNames.length ? "duel" : "highlight";
    }
    if (min <= 0 && a === 1 && PRE_TYPES.has(type)) {
      min = min === 0 ? -1 : __srvCtx.clamp(min, -20, -1);
    } else if (min < 0) {
      if (!PRE_TYPES.has(type)) {
        if (a === 1 && !["goal", "own_goal", "yellow", "red", "sub", "penalty", "var"].includes(type)) {
          type = "commentator_intro";
          min = __srvCtx.clamp(min, -20, -1);
        } else {
          if (CRITICAL_EVENT_TYPES.has(type)) fatalProbs.push(`у события ${type} некорректная минута`);
          probs.push("\u043D\u0435\u0442 \u043C\u0438\u043D\u0443\u0442\u044B");
          continue;
        }
      } else if (a !== 1) {
        continue;
      } else {
        min = __srvCtx.clamp(min, -20, -1);
      }
    } else if (min < a - 1 || min > b + 10) {
      if (CRITICAL_EVENT_TYPES.has(type)) fatalProbs.push(`событие ${type} на минуте ${min} вне периода ${a}–${b}`);
      continue;
    }
    const pids: string[] = [], names: string[] = [];
    const unmatchedPlayers: string[] = [];
    for (const n of normalizedPlayerNames) {
      const pid = resolve(idx, n, ["home", "away"].includes(canonicalRawTeam) && !["save", "sub", "foul", "tackle", "own_goal"].includes(type) ? canonicalRawTeam : null);
      if (pid) {
        pids.push(pid);
        names.push(ctx.names[pid]);
      } else if (n) {
        unknown.add(n);
        unmatchedPlayers.push(n);
      }
    }
    let team2: string = ["home", "away", "none"].includes(canonicalRawTeam) ? canonicalRawTeam : "";
    if (!team2) team2 = pids[0] ? (ctx.pidSide[pids[0]] || "none") : "none";
    if (type === "own_goal") {
      if (pids[0] && ctx.pidSide[pids[0]] && team2 === ctx.pidSide[pids[0]]) {
        team2 = ctx.pidSide[pids[0]] === "home" ? "away" : "home";
      }
      if (team2 !== "home" && team2 !== "away") {
        fatalProbs.push("\u0430\u0432\u0442\u043E\u0433\u043E\u043B \u0431\u0435\u0437 \u043A\u043E\u043C\u0430\u043D\u0434\u044B");
        continue;
      }
    }
    const evText = String(e.text ?? e.commentary ?? e.description ?? e.desc ?? e.message ?? e.msg ?? e.narrative ?? "").trim().slice(0, 500);
    const supportsVar = ctx?.supportsVar !== false;
    let disallowedGoal = false;
    if ((type === "goal" || type === "own_goal") && isDisallowedGoalText(evText)) {
      type = (supportsVar && /вар|var|монитор|видео/i.test(evText)) ? "var" : /офсайд|вне\s+игры/i.test(evText) ? "offside" : "highlight";
      disallowedGoal = true;
    } else if (["var", "offside", "ref_error", "highlight"].includes(type) && isDisallowedGoalText(evText)) {
      disallowedGoal = true;
    }
    if (!supportsVar && type === "var") {
      if (disallowedGoal || /офсайд|вне\s+игры/i.test(evText)) {
        type = "offside";
        disallowedGoal = true;
      } else {
        continue;
      }
    }
    // Resolve coach/staff cards or verbal warnings (either via e.person or fallback if AI put coach/staff in e.players; also resolve player if AI mistakenly put a bench player in e.person)
    let cardPerson = null, cardRole = null;
    if ((type === "yellow" || type === "red" || type === "verbal_warning") && !pids[0]) {
      const tmHint = ["home", "away"].includes(team2) ? (team2 as "home" | "away") : null;
      if (e.person) {
        const asPlayerPid = resolve(idx, e.person, tmHint);
        if (asPlayerPid) {
          pids.push(asPlayerPid);
          names.push(ctx.names[asPlayerPid]);
          if (team2 === "none" && ctx.pidSide[asPlayerPid]) team2 = ctx.pidSide[asPlayerPid];
        }
      }
      if (!pids[0] && (e.person || e.role || unmatchedPlayers.length > 0)) {
        const candidateStr = String(e.person || unmatchedPlayers[0] || "").trim();
        const staffHit = candidateStr ? resolveCoachOrStaff(ctx, candidateStr, tmHint) : null;
        if (staffHit) {
          cardPerson = staffHit.name;
          cardRole = staffHit.role;
          team2 = staffHit.side;
          if (!e.person && unmatchedPlayers[0]) unknown.delete(unmatchedPlayers[0]);
          if (isStaffPersonSuspended(ctx, staffHit.side, staffHit.name)) {
            probs.push(`${staffHit.name} \u0434\u0438\u0441\u043A\u0432\u0430\u043B\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u043D \u0438 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u043D\u0430 \u0441\u043A\u0430\u043C\u0435\u0439\u043A\u0435`);
            continue;
          }
        } else if (e.person || e.role) {
          if (type === "yellow" || type === "red") {
            probs.push(`\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043B\u0438\u0446\u0443 \u0432\u043D\u0435 \u0441\u043F\u0438\u0441\u043A\u0430 \u0442\u0440\u0435\u043D\u0435\u0440\u043E\u0432/\u0448\u0442\u0430\u0431\u0430: ${e.person || e.role}`);
            continue;
          }
        }
      }
    }
    const actor = type === "sub" || type === "save" ? null : pids[0];
    if (actor && off.has(__srvCtx.norm(ctx.names[actor])) && !["yellow", "red", "injury", "foul"].includes(type) && !NONACT_TYPES.has(type)) {
      if (!CRITICAL_EVENT_TYPES.has(type)) continue;
      probs.push(`${ctx.names[actor]} \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u043F\u043E\u0441\u043B\u0435 \u0443\u0445\u043E\u0434\u0430 \u0441 \u043F\u043E\u043B\u044F`);
    }
    const outDays = type === "injury" ? e.out_days !== void 0 ? isNaN(+e.out_days) ? 14 : __srvCtx.clamp(Math.round(+e.out_days), 0, 240) : 14 : void 0;
    if (type === "red" && pids[0]) off.add(__srvCtx.norm(ctx.names[pids[0]]));
    if (type === "red" && cardPerson) off.add(__srvCtx.norm(cardPerson));
    if (type === "injury" && pids[0] && (outDays === void 0 || outDays > 0)) off.add(__srvCtx.norm(ctx.names[pids[0]]));
    if (type === "sub") {
      if (team2 === "home" || team2 === "away") {
        const subRules = ctx?.subRules;
        const maxSubs = subRules ? subRules.maxSubs : SUB_MAX_PLAYERS;
        const maxWin = subRules ? subRules.maxWindows : SUB_MAX_WINDOWS;
        const tt = [...subT[team2], min * 60 + sec];
        if ((maxSubs != null && subs[team2] + 1 > maxSubs) || (maxWin != null && subWindows(tt) > maxWin)) continue;
        subs[team2]++;
        subT[team2].push(min * 60 + sec);
      }
      if (pids[1]) off.add(__srvCtx.norm(ctx.names[pids[1]]));
    }
    const ev: any = { min, sec, team: team2, type, players: names, pids, text: evText };
    if (typeof e.speaker === "string" && e.speaker.trim()) {
      ev.speaker = e.speaker.trim().slice(0, 36);
    }
    if (disallowedGoal) ev.disallowedGoal = true;
    if (type === "shot" || type === "penalty") ev.xg = __srvCtx.clamp(+e.xg || (type === "penalty" ? 0.76 : 0.08), 0.01, 0.95);
    if (type === "shot" || type === "penalty" || type === "goal" || type === "save" || type === "miss" || type === "post" || type === "freekick") {
      const sz = String(e.shot_zone ?? e.shotZone ?? "").trim().toLowerCase();
      if (["six_yard", "box_center", "box_left", "box_right", "outside_center", "outside_left", "outside_right", "penalty", "freekick"].includes(sz)) {
        ev.shot_zone = sz;
      }
      const gt = String(e.goal_target ?? e.goalTarget ?? "").trim().toLowerCase();
      if (["top_left", "top_center", "top_right", "mid_left", "mid_center", "mid_right", "low_left", "low_center", "low_right", "post_left", "post_right", "crossbar", "wide_left", "wide_right", "over"].includes(gt)) {
        ev.goal_target = gt;
      }
    }
    if (type === "injury") ev.out_days = outDays;
    if (type === "red") {
      const bm = Math.round(+e.ban_matches);
      ev.ban_matches = Number.isFinite(bm) && bm >= 1 ? __srvCtx.clamp(bm, 1, 20) : 1;
      const bd = Math.round(+e.ban_days);
      if (Number.isFinite(bd) && bd > 0) ev.ban_days = __srvCtx.clamp(bd, 1, 730);
      if (e.ban_all === true || e.ban_all === "true") ev.ban_all = true;
    }
    if (cardPerson) {
      ev.person = cardPerson;
      ev.role = cardRole;
      ev.players = [];
    }
    out.push(ev);
  }
  out = out.map((e, i) => ({ e, i })).sort((x, y) => x.e.min * 60 + x.e.sec - (y.e.min * 60 + y.e.sec) || x.i - y.i).map((x) => x.e);
  // Enforce on-pitch state, forbid subbing in already red-carded/injured players, enforce legionnaire limits, and tag bench cards
  {
    const limBySide: Record<"home" | "away", number | null> = {
      home: ctx?.legionLimitBySide?.home ?? ((ctx?.compId === "rpl" || ctx?.compId === "fnl") && !ctx?.intraSquad ? __srvCtx.getRplLegionLimit(__srvCtx.S()).onPitch : null),
      away: ctx?.legionLimitBySide?.away ?? ((ctx?.compId === "rpl" || ctx?.compId === "fnl") && !ctx?.intraSquad ? __srvCtx.getRplLegionLimit(__srvCtx.S()).onPitch : null)
    };
    const pitchBySide: Record<"home" | "away", Set<string>> = {
      home: new Set<string>(ctx?.lineup?.home?.starters || []),
      away: new Set<string>(ctx?.lineup?.away?.starters || [])
    };
    const benchSetBySide: Record<"home" | "away", Set<string>> = {
      home: new Set<string>(ctx?.lineup?.home?.bench || []),
      away: new Set<string>(ctx?.lineup?.away?.bench || [])
    };
    const subbedInSoFar = new Set<string>();
    const offPitchSoFar = new Set<string>();
    for (const pe of (prev || [])) {
      if (!pe) continue;
      if (pe.type === "red" && pe.pids?.[0]) {
        const sd = ctx?.pidSide?.[pe.pids[0]] || pe.team;
        if (sd === "home" || sd === "away") pitchBySide[sd as "home" | "away"].delete(pe.pids[0]);
        offPitchSoFar.add(pe.pids[0]);
      } else if (pe.type === "injury" && pe.pids?.[0] && (pe.out_days === void 0 || pe.out_days > 0)) {
        const sd = ctx?.pidSide?.[pe.pids[0]] || pe.team;
        if (sd === "home" || sd === "away") pitchBySide[sd as "home" | "away"].delete(pe.pids[0]);
        offPitchSoFar.add(pe.pids[0]);
      } else if (pe.type === "sub") {
        const sd = (pe.team === "home" || pe.team === "away") ? pe.team : (ctx?.pidSide?.[pe.pids?.[0]] || ctx?.pidSide?.[pe.pids?.[1]]);
        if (sd === "home" || sd === "away") {
          let inP = pe.pids?.[0], outP = pe.pids?.[1];
          if (inP && outP && pitchBySide[sd as "home" | "away"].has(inP) && !pitchBySide[sd as "home" | "away"].has(outP)) {
            [inP, outP] = [outP, inP];
          }
          if (outP) { pitchBySide[sd as "home" | "away"].delete(outP); offPitchSoFar.add(outP); }
          if (inP) { pitchBySide[sd as "home" | "away"].add(inP); subbedInSoFar.add(inP); }
        }
      }
    }
    const cancelledSubIndices = new Set<number>();
    const droppedSubbedInPids = new Set<string>();
    const criticalAfterIdx = (fromIdx: number, pid: string) => {
      for (let k = fromIdx + 1; k < out.length; k++) {
        const evk = out[k];
        if (["goal", "own_goal", "red", "yellow", "penalty"].includes(evk.type) && Array.isArray(evk.pids) && evk.pids.includes(pid)) {
          return true;
        }
      }
      return false;
    };
    for (let idx2 = 0; idx2 < out.length; idx2++) {
      const cur = out[idx2];
      if (!cur || cancelledSubIndices.has(idx2) || cur._legionChecked) continue;
      if ((cur.type === "yellow" || cur.type === "red" || cur.type === "verbal_warning") && cur.pids?.[0] && !cur.person) {
        const sd = (cur.team === "home" || cur.team === "away") ? cur.team : ctx?.pidSide?.[cur.pids[0]];
        if ((sd === "home" || sd === "away") && !pitchBySide[sd as "home" | "away"].has(cur.pids[0]) && benchSetBySide[sd as "home" | "away"].has(cur.pids[0]) && !subbedInSoFar.has(cur.pids[0])) {
          cur.benchCard = true;
        }
      }
      if (cur.type === "red" && cur.pids?.[0]) {
        const sd = ctx?.pidSide?.[cur.pids[0]] || cur.team;
        if (sd === "home" || sd === "away") pitchBySide[sd as "home" | "away"].delete(cur.pids[0]);
        offPitchSoFar.add(cur.pids[0]);
        continue;
      }
      if (cur.type === "injury" && cur.pids?.[0] && (cur.out_days === void 0 || cur.out_days > 0)) {
        const sd = ctx?.pidSide?.[cur.pids[0]] || cur.team;
        if (sd === "home" || sd === "away") pitchBySide[sd as "home" | "away"].delete(cur.pids[0]);
        offPitchSoFar.add(cur.pids[0]);
        continue;
      }
      if (cur.type !== "sub") continue;
      const sdRaw = (cur.team === "home" || cur.team === "away") ? cur.team : (ctx?.pidSide?.[cur.pids?.[0]] || ctx?.pidSide?.[cur.pids?.[1]]);
      if (sdRaw !== "home" && sdRaw !== "away") continue;
      const sd: "home" | "away" = sdRaw;
      const sideLim = limBySide[sd];
      if (sideLim == null) {
        let inP = cur.pids?.[0], outP = cur.pids?.[1];
        if (inP && outP && pitchBySide[sd].has(inP) && !pitchBySide[sd].has(outP)) {
          [inP, outP] = [outP, inP];
          cur.pids = [inP, outP];
          cur.players = [ctx.names?.[inP], ctx.names?.[outP]].filter(Boolean);
        }
        if (inP && (offPitchSoFar.has(inP) || subbedInSoFar.has(inP))) {
          cancelledSubIndices.add(idx2);
          continue;
        }
        if (outP) { pitchBySide[sd].delete(outP); offPitchSoFar.add(outP); }
        if (inP) { pitchBySide[sd].add(inP); subbedInSoFar.add(inP); }
        continue;
      }
      const groupIdxs: number[] = [idx2];
      for (let k = idx2 + 1; k < out.length; k++) {
        const ek = out[k];
        if (ek.min !== cur.min) break;
        if (ek.type === "red" || (ek.type === "injury" && (ek.out_days === void 0 || ek.out_days > 0))) {
          const sk = (ek.team === "home" || ek.team === "away") ? ek.team : (ctx?.pidSide?.[ek.pids?.[0]]);
          if (sk === sd) break;
        }
        if (ek.type === "sub") {
          const sk = (ek.team === "home" || ek.team === "away") ? ek.team : (ctx?.pidSide?.[ek.pids?.[0]] || ctx?.pidSide?.[ek.pids?.[1]]);
          if (sk === sd) groupIdxs.push(k);
        }
      }
      if (groupIdxs.length > 1 && idx2 !== groupIdxs[0]) continue;
      const groupItems = groupIdxs.map((gi) => {
        const evg = out[gi];
        let inP = evg.pids?.[0], outP = evg.pids?.[1];
        if (inP && outP && pitchBySide[sd].has(inP) && !pitchBySide[sd].has(outP)) {
          [inP, outP] = [outP, inP];
          evg.pids = [inP, outP];
          evg.players = [ctx.names?.[inP], ctx.names?.[outP]].filter(Boolean);
        }
        const delta = (inP && __srvCtx.isCtxPidLegionnaire(ctx, inP) ? 1 : 0) - (outP && __srvCtx.isCtxPidLegionnaire(ctx, outP) ? 1 : 0);
        return { gi, evg, inP, outP, delta };
      }).sort((x, y) => x.delta - y.delta || x.gi - y.gi);

      for (const item of groupItems) {
        if (item.inP && (offPitchSoFar.has(item.inP) || subbedInSoFar.has(item.inP))) {
          cancelledSubIndices.add(item.gi);
          continue;
        }
        const curLeg = [...pitchBySide[sd]].filter((pid) => __srvCtx.isCtxPidLegionnaire(ctx, pid)).length;
        const nextLeg = curLeg + item.delta;
        if (nextLeg > sideLim) {
          const tName = ctx?.sides?.[sd]?.name || (sd === "home" ? "Хозяева" : "Гости");
          const inNm = (item.inP && ctx?.names?.[item.inP]) || item.evg.players?.[0] || "легионер";
          const outNm = (item.outP && ctx?.names?.[item.outP]) || item.evg.players?.[1] || "игрок";
          if (opts?.strictLegionSub || (item.inP && criticalAfterIdx(item.gi, item.inP))) {
            fatalProbs.push(`превышен лимит легионеров на поле у «${tName}» после замены на ${item.evg.min}' (${inNm} вместо ${outNm}): ${nextLeg}/${sideLim}`);
          } else {
            cancelledSubIndices.add(item.gi);
            if (item.inP) droppedSubbedInPids.add(item.inP);
          }
        } else {
          if (item.outP) { pitchBySide[sd].delete(item.outP); offPitchSoFar.add(item.outP); }
          if (item.inP) { pitchBySide[sd].add(item.inP); subbedInSoFar.add(item.inP); }
        }
      }
      for (const gi of groupIdxs) {
        if (gi !== idx2) out[gi]._legionChecked = true;
      }
    }
    for (const e of out) delete e._legionChecked;
    if (cancelledSubIndices.size > 0) {
      out = out.filter((ev, gi) => {
        if (cancelledSubIndices.has(gi)) return false;
        if (droppedSubbedInPids.size > 0 && Array.isArray(ev.pids) && ev.pids.some((pid: string) => droppedSubbedInPids.has(pid))) {
          return false;
        }
        return true;
      });
    }
  }
  // Discipline realism guard: track both players and coach/staff/bench actors, enforce 2nd-yellow -> red, and prevent spurious straight reds
  if (minEv > 0) {
    const alreadyRedNames = new Set((st.reds || []).map((x) => __srvCtx.norm(x)));
    const ycNamesSoFar = new Set([...(st.yellows?.home || []), ...(st.yellows?.away || [])].map((x) => __srvCtx.norm(x)));
    let straightRedsInSlice = 0;
    const extraSecondYellowReds: Array<{ afterIdx: number; ev: any }> = [];
    for (let i = 0; i < out.length; i++) {
      const cur = out[i];
      const actorDisplay = cur.person || cur.players?.[0] || "";
      const actorKey = actorDisplay ? __srvCtx.norm(actorDisplay) : "";
      if (cur.type === "yellow") {
        if (!actorKey) continue;
        if (alreadyRedNames.has(actorKey)) {
          cur.type = "incident";
          continue;
        }
        if (ycNamesSoFar.has(actorKey)) {
          // 2nd yellow: ensure a matching red follows nearby; if AI forgot the red event, synthesize it cleanly
          const tCur = cur.min * 60 + (cur.sec || 0);
          const hasFollowingRed = out.slice(i + 1).some((nx) => {
            if (nx.type !== "red") return false;
            const nxKey = __srvCtx.norm(nx.person || nx.players?.[0] || "");
            return nxKey === actorKey && (nx.min * 60 + (nx.sec || 0) - tCur) <= 120;
          });
          if (!hasFollowingRed) {
            const redEv: any = {
              min: cur.min,
              sec: Math.min(59, (cur.sec || 0) + 3),
              team: cur.team,
              type: "red",
              players: cur.person ? [] : [...(cur.players || [])],
              pids: [...(cur.pids || [])],
              ban_matches: 1,
              text: `Вторая жёлтая карточка — удаление! ${actorDisplay} отправляется в раздевалку.`
            };
            if (cur.person) {
              redEv.person = cur.person;
              redEv.role = cur.role;
            }
            if (cur.benchCard) redEv.benchCard = true;
            extraSecondYellowReds.push({ afterIdx: i, ev: redEv });
            alreadyRedNames.add(actorKey);
          }
        } else {
          ycNamesSoFar.add(actorKey);
        }
        continue;
      }
      if (cur.type !== "red") continue;
      if (actorKey && alreadyRedNames.has(actorKey)) {
        cur.type = "incident";
        continue;
      }
      const isSecondYellow = !!(actorKey && ycNamesSoFar.has(actorKey)) || /втор(?:ая|ую|ой)\s+ж[её]лт/i.test(cur.text || "");
      const isExtremeBrawl = /драк|удар\s+в\s+лиц|плевок|нападен/i.test(cur.text || "");
      const isSeriousStaffMisconduct = !!(cur.person && /оскорбл|мат(?:ом|а)|нецензур|брос[а-яё]*\s+(?:бутылк|манишк|предмет)|выбеж|вышел\s+на\s+поле|выскоч[а-яё]*\s+на\s+поле|оттолкнул|агрессив[а-яё]*\s+.*судь/i.test(cur.text || ""));
      if (!isSecondYellow && !isExtremeBrawl) {
        const allowCoachStraightRed = !!(cur.person && (ctx?.isDerby || ctx?.isFinal || ctx?.isRivalry || isSeriousStaffMisconduct));
        if (straightRedsInSlice >= 1 || (cur.person && !allowCoachStraightRed)) {
          cur.type = "yellow";
          delete cur.ban_matches;
          delete cur.ban_days;
          delete cur.ban_all;
          const actorLabel = cur.person || cur.players?.[0] || "нарушитель";
          if (cur.person) {
            cur.text = `${actorLabel} чересчур бурно реагирует на эпизод у бровки, но арбитр ограничивается жёлтой карточкой.`;
          } else if (cur.benchCard) {
            cur.text = `Жёлтая карточка со скамейки: ${actorLabel} получает строгое предупреждение за эмоции в технической зоне.`;
          } else {
            const yellowVariants = [
              `Жёсткий стык! ${actorLabel} играет на грани фола, но арбитр ограничивается жёлтой карточкой.`,
              `${actorLabel} срывает эпизод грубым нарушением — рефери после паузы достаёт жёлтую карточку и оставляет игрока на поле.`,
              `Арбитр гасит страсти жёлтой карточкой: ${actorLabel} получает строгое предупреждение за этот эпизод.`,
              `${actorLabel} опасно действует в единоборстве — судья выписывает жёлтую карточку, не доводя дело до удаления.`
            ];
            cur.text = yellowVariants[(Number(cur.min || 0) + i) % yellowVariants.length];
          }
          if (actorKey) ycNamesSoFar.add(actorKey);
          continue;
        }
        straightRedsInSlice++;
      }
      if (actorKey) alreadyRedNames.add(actorKey);
    }
    if (extraSecondYellowReds.length > 0) {
      for (let k = extraSecondYellowReds.length - 1; k >= 0; k--) {
        const item = extraSecondYellowReds[k];
        out.splice(item.afterIdx + 1, 0, item.ev);
      }
    }
  }
  // Prevent unrealistic ref_error flooding: allow at most 2 referee mistakes across the whole match (3 in extra time)
  {
    const prevErrCount = (prev || []).filter((pe: any) => pe?.type === "ref_error").length;
    const maxRefErrorsTotal = ctx?.isExtraTimePhase ? 3 : 2;
    let errLeft = Math.max(0, maxRefErrorsTotal - prevErrCount);
    for (const cur of out) {
      if (cur.type !== "ref_error") continue;
      if (errLeft > 0) {
        if (cur.team !== "home" && cur.team !== "away") {
          cur.team = cur.pids?.[0] && (ctx?.pidSide?.[cur.pids[0]] === "home" || ctx?.pidSide?.[cur.pids[0]] === "away")
            ? ctx.pidSide[cur.pids[0]]
            : "home";
        }
        errLeft--;
      } else {
        cur.type = "highlight";
      }
    }
  }
  // Neutralize any goal/own_goal event that is subsequently cancelled by VAR/offside/ref_error within 4 minutes
  for (let i = 0; i < out.length; i++) {
    const cur = out[i];
    if (cur.type !== "goal" && cur.type !== "own_goal") continue;
    const t0 = cur.min * 60 + (cur.sec || 0);
    for (let j = i + 1; j < out.length; j++) {
      const nxt = out[j];
      const t1 = nxt.min * 60 + (nxt.sec || 0);
      if (t1 - t0 > 240) break;
      if (nxt.type === "goal" || nxt.type === "own_goal" || nxt.type === "kickoff") break;
      if (["var", "offside", "ref_error", "foul", "highlight"].includes(nxt.type) && isDisallowedGoalText(nxt.text)) {
        cur.type = "highlight";
        cur.disallowedGoal = true;
        nxt.disallowedGoal = true;
        if (!/отмен|не\s+засчит|провер/i.test(cur.text)) {
          cur.text = `${cur.text} (${ctx?.supportsVar !== false ? "взятие ворот проверяется арбитрами" : "боковой арбитр поднимает флажок"})`;
        }
        break;
      }
    }
  }
  if (minEv > 0 && out.length > 0) {
    out = splitAndSanitizeAttackEvents(out, ctx, a, b, totalMin, breakMins);
  }
  // Check for goal-scored commentary inside non-goal events without an accompanying goal/cancellation
  if (minEv > 0) {
    const goalClaimRe = /(?:^|[^\wа-яё])г+о+о*л+[!]|(?:мяч\s+(?:в\s+сетке|вонзается\s+в\s+сетку|влетает\s+в\s+сетку|в\s+воротах|пересекает\s+линию\s+ворот)|открывает\s+сч[её]т|сравнивает\s+сч[её]т|удваивает\s+преимущество|делает\s+сч[её]т\s+\d+:\d+|выводит\s+[^.!?\n]{1,40}\s+впер[её]д)/i;
    const notScoredRe = /(?:отмен|не\s+засчит|нет\s+гола|офсайд|вне\s+игры|внешн[а-яё]+\s+сторон|мимо|выше\s+ворот|рядом\s+со\s+штангой|штанга|перекладин|сейв|спас|вытаск|парир|отби|накры|блокир|заблокир|на\s+угловой|проверя|вар(?![а-яё])|var(?![a-z])|оста[её]тся\s+прежним|не\s+изменился|чуть\s+было|едва\s+не|мог\s+забить)/i;
    for (let i = 0; i < out.length; i++) {
      const ev = out[i];
      if (ev.min < 0 || ["goal", "own_goal", "halftime", "fulltime", "kickoff", "crowd", "tactical_note", "stat_display", "commentator_intro", "fact"].includes(ev.type)) continue;
      if (goalClaimRe.test(ev.text) && !notScoredRe.test(ev.text)) {
        const t0 = ev.min * 60 + (ev.sec || 0);
        const hasNearbyGoalOrCancel = out.some((other) => {
          const dt = Math.abs((other.min * 60 + (other.sec || 0)) - t0);
          return dt <= 120 && (other.type === "goal" || other.type === "own_goal" || other.disallowedGoal);
        });
        if (!hasNearbyGoalOrCancel) {
          fatalProbs.push(`событие ${ev.min}' (${ev.type}) описывает гол без события type='goal' (если гол не забит или отменён — не пиши о голе)`);
        }
      }
    }
    // Verify halftime/fulltime/goal score mentions match actual goal/own_goal count
    let runH = st.score[0], runA = st.score[1];
    for (const ev of out) {
      if (ev.type === "goal" || ev.type === "own_goal") {
        if (ev.team === "home") runH++;
        else if (ev.team === "away") runA++;
      }
      if (ev.min >= 0 && ["goal", "own_goal", "halftime", "fulltime"].includes(ev.type)) {
        if (ev.type === "fulltime" && /сери[яи]\s+пенальти|по\s+пенальти/i.test(ev.text)) continue;
        const scRe = /(?:сч[её]т[а-яё]*\s+|побед[а-яё]*[^.!?\n]{0,30}|ничь[а-яё]*[^.!?\n]{0,15}|вед[её]т[^.!?\n]{0,25}|уступа[а-яё]*[^.!?\n]{0,25}|при\s+сч[её]те\s+|—\s*|^\s*)(\d{1,2})\s*:\s*(\d{1,2})(?![:\d])/gi;
        const foundScores: Array<{ full: string; x: number; y: number }> = [];
        let sm;
        while ((sm = scRe.exec(ev.text)) !== null) {
          const x = Number(sm[1]), y = Number(sm[2]);
          if (x <= 15 && y <= 15) foundScores.push({ full: sm[0], x, y });
        }
        if (foundScores.length > 0) {
          const hasExactCurrentScore = foundScores.some((s) => (s.x === runH && s.y === runA) || (s.x === runA && s.y === runH));
          if (!hasExactCurrentScore) {
            if (ev.type === "halftime" || ev.type === "fulltime" || opts?.lenient) {
              const lastSc = foundScores[foundScores.length - 1];
              if (runH !== runA && /ничь/i.test(lastSc.full)) {
                ev.text = `${ev.text.trim()} Текущий счёт — ${runH}:${runA}.`;
              } else {
                ev.text = ev.text.replace(lastSc.full, lastSc.full.replace(/\d{1,2}\s*:\s*\d{1,2}/, `${runH}:${runA}`));
              }
            } else {
              const badSc = foundScores[0];
              fatalProbs.push(`в событии ${ev.min}' (${ev.type}) указан счёт ${badSc.x}:${badSc.y}, хотя по событиям goal/own_goal счёт ${runH}:${runA}`);
            }
          }
        }
      }
    }
  }
  if (minEv > 0 && !opts?.lenient && out.length > 0) {
    const aiRepProbs = auditAiMatchRepetition(out, prev, ctx);
    for (const rp of aiRepProbs) fatalProbs.push(rp);
  }
  {
    const g = out.filter((x) => x.type === "goal" || x.type === "own_goal");
    const tot = st.score[0] + st.score[1] + g.length;
    const maxGoalsAllowed = 15;
    if (tot > maxGoalsAllowed) fatalProbs.push(`сумма голов за матч (${tot}) превышает допустимый максимум 15 (строго не более 15 голов суммарно)`);
  }
  if (unknown.size > 4) probs.push("\u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0435 \u0438\u0433\u0440\u043E\u043A\u0438 (\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439 \u0442\u043E\u043B\u044C\u043A\u043E \u0438\u0433\u0440\u043E\u043A\u043E\u0432 \u0438\u0437 \u0441\u043E\u0441\u0442\u0430\u0432\u043E\u0432): " + [...unknown].slice(0, 6).join(", "));
  if (fatalProbs.length > 0) throw new Error([...new Set(fatalProbs)].slice(0, 4).join("; "));
  const maxMinorProbs = out.length >= 15 ? 8 : 4;
  if (probs.length > maxMinorProbs) throw new Error([...new Set(probs)].slice(0, 6).join("; "));
  if (!out.length && minEv > 0) throw new Error("\u043D\u0435\u0442 \u0432\u0430\u043B\u0438\u0434\u043D\u044B\u0445 \u0441\u043E\u0431\u044B\u0442\u0438\u0439");
  if ((minEv > 0 || b >= 1) && out.length > 0) {
    out = diversifyMatchEvents(out, prev, ctx);
  }
  // Enforce realistic match-clock waiting time for ongoing VAR checks when there is no intermediate live commentary beat
  if (ctx?.supportsVar !== false && minEv > 0 && out.length > 1) {
    const maxAllowedMin = (breakMins.includes(b) || b >= totalMin) ? b + 9 : b + 2;
    const maxAllowedSec = maxAllowedMin * 60 + 50;
    for (let i = 0; i < out.length - 1; i++) {
      const cur = out[i];
      const nxt = out[i + 1];
      if (cur.min < 0 || nxt.min < 0 || cur.type !== "var" || isVarConcludedText(cur.text)) continue;
      if (nxt.type === "kickoff") continue;
      const tCur = cur.min * 60 + (cur.sec || 0);
      const tNxt = nxt.min * 60 + (nxt.sec || 0);
      const curGap = tNxt - tCur;
      const complex = isComplexVarText(`${cur.text || ""} ${nxt.text || ""}`);
      const isMidVarBeat =
        (nxt.type === "var" && !isVarConcludedText(nxt.text)) ||
        ["commentator_intro", "crowd", "tactical_note", "verbal_warning", "fact"].includes(nxt.type);
      const minGap = isMidVarBeat ? 25 : (complex ? 95 : 65);
      if (curGap < minGap) {
        const lastT = out[out.length - 1].min * 60 + (out[out.length - 1].sec || 0);
        const shift = Math.max(0, Math.min(minGap - curGap, maxAllowedSec - lastT));
        if (shift > 0) {
          for (let j = i + 1; j < out.length; j++) {
            const nj = out[j].min * 60 + (out[j].sec || 0) + shift;
            out[j].min = Math.floor(nj / 60);
            out[j].sec = nj % 60;
          }
        }
      }
    }
  }
  if (ctx?.isExtraTimePhase && ctx?.extraTimeRule?.goldenGoal) {
    const ggIdx = out.findIndex((e) => e.type === "goal" || e.type === "own_goal");
    if (ggIdx >= 0) {
      const ggEv = out[ggIdx];
      out = out.slice(0, ggIdx + 1);
      out.push({ min: ggEv.min, sec: Math.min(59, (ggEv.sec || 0) + 6), team: "none", type: "fulltime", players: [], pids: [], text: "ЗОЛОТОЙ ГОЛ! Финальный свисток немедленно завершает матч!" });
      return out;
    }
  }
  const lastMin = out.length ? out[out.length - 1].min : totalMin;
  if (breakMins.includes(b) && !out.some((e) => e.type === "halftime") && !out.some((e) => e.type === "fulltime")) {
    const bNum = breakMins.indexOf(b) + 1;
    const htMsg = ctx?.isExtraTimePhase
      ? "Перерыв между таймами дополнительного времени."
      : (mf.periodsCount > 2 ? `Перерыв после ${bNum}-го тайма.` : "\u0421\u0432\u0438\u0441\u0442\u043E\u043A \u2014 \u043F\u0435\u0440\u0435\u0440\u044B\u0432.");
    out.push({ min: Math.max(b, lastMin), sec: 59, team: "none", type: "halftime", players: [], pids: [], text: htMsg });
  }
  if (b >= totalMin && !out.some((e) => e.type === "fulltime")) {
    out.push({ min: Math.max(totalMin, lastMin), sec: 59, team: "none", type: "fulltime", players: [], pids: [], text: ctx?.isExtraTimePhase ? "Свисток об окончании дополнительного времени!" : "\u0424\u0438\u043D\u0430\u043B\u044C\u043D\u044B\u0439 \u0441\u0432\u0438\u0441\u0442\u043E\u043A!" });
  }
  return out;
}

function rescore(events: any[]) {
  let h = 0, a = 0;
  for (const e of events) {
    if (e.type === "goal" || e.type === "own_goal") {
      if (e.team === "home") h++;
      else if (e.team === "away") a++;
    }
    e.score = [h, a];
  }
  return [h, a];
}

function fakePeriod(_a: any, _b: any, _ctx: any, _prev: any): any[] {
  throw Object.assign(new Error("ИИ сейчас недоступен: резервная шаблонная генерация матча отключена."), {
    noLLM: true,
    status: 503
  });
}

function extractCanonicalMatchPayload(r: any) {
  const root = r && typeof r === "object" && !Array.isArray(r) ? r : {};
  const rawEvents = Array.isArray(r)
    ? r
    : (root.events || root.match_events || root.timeline || root.data?.events || root.match?.events || []);
  const rawState = (root.state_at_end && typeof root.state_at_end === "object" ? root.state_at_end : null)
    || (root.state && typeof root.state === "object" ? root.state : null)
    || (root.data?.state_at_end && typeof root.data.state_at_end === "object" ? root.data.state_at_end : null)
    || {};
  const chosenScenario = String(rawState.chosen_scenario ?? root.chosen_scenario ?? "").trim();
  const voiceContinuityNote = String(rawState.voice_continuity_note ?? rawState.voiceContinuityNote ?? root.voice_continuity_note ?? "").trim();
  const halftimeAdjustments = String(rawState.halftime_adjustments ?? root.halftime_adjustments ?? "").trim();
  const rawDigest = rawState.halftime_digest ?? rawState.halftime_summary ?? rawState.first_half_summary ?? root.digest ?? root.halftime_digest ?? root.halftime_summary;
  const halftimeDigest = Array.isArray(rawDigest)
    ? rawDigest.map((x: any) => String(x || "").trim()).filter(Boolean).slice(0, 5)
    : (typeof rawDigest === "string" && rawDigest.trim()
        ? rawDigest.split(/\n+|\s*;\s*/).map((x) => x.replace(/^\d+[.)]\s*/, "").trim()).filter(Boolean).slice(0, 5)
        : []);
  const rawKm = rawState.key_moments ?? root.key_moments;
  const keyMoments = Array.isArray(rawKm)
    ? rawKm.map((x: any) => String(x || "").trim()).filter(Boolean).slice(0, 8)
    : [];
  const momentumNote = String(rawState.momentum_note ?? root.momentum_note ?? root.note ?? "").trim();
  const rawEnergySpent = rawState.energy_spent ?? rawState.fatigue_report ?? root.energy_spent ?? root.fatigue_report ?? null;
  let energySpent: any = null;
  if (Array.isArray(rawEnergySpent)) {
    const energyMap: Record<string, { spent: number; reason?: string }> = {};
    for (const item of rawEnergySpent) {
      if (!item || typeof item !== "object") continue;
      const pName = String(item.playerName || item.name || item.player || "").trim();
      if (!pName) continue;
      const spentVal = Number(item.spent ?? item.fatigue ?? item.value);
      energyMap[pName] = {
        spent: Number.isFinite(spentVal) ? spentVal : 0,
        ...(item.reason ? { reason: String(item.reason).trim() } : {})
      };
    }
    energySpent = Object.keys(energyMap).length ? energyMap : null;
  } else if (rawEnergySpent && typeof rawEnergySpent === "object") {
    energySpent = rawEnergySpent;
  }
  const refereeEval = rawState.referee_eval ?? rawState.refereeEval ?? root.referee_eval ?? root.refereeEval ?? null;
  const varEval = rawState.var_eval ?? rawState.varEval ?? root.var_eval ?? root.varEval ?? null;
  const assistantsEval = rawState.assistants_eval ?? rawState.assistantsEval ?? root.assistants_eval ?? root.assistantsEval ?? null;
  const awayLogisticsEval = rawState.away_logistics_eval ?? rawState.awayLogisticsEval ?? root.away_logistics_eval ?? null;
  const stadiumEval = rawState.stadium_eval ?? rawState.stadiumEval ?? root.stadium_eval ?? root.stadiumEval ?? null;
  const interviewsPart1 = rawState.interviews_part1 ?? rawState.interviewsPart1 ?? root.interviews_part1 ?? null;
  const interviewsPost = rawState.interviews_post ?? rawState.interviewsPost ?? root.interviews_post ?? null;
  const rawRatings = rawState.ratings ?? rawState.player_ratings ?? rawState.playerRatings ?? root.ratings ?? root.player_ratings ?? root.playerRatings;
  const ratings = Array.isArray(rawRatings) ? rawRatings : null;
  const motmId = String(rawState.motmId ?? rawState.motm_id ?? root.motmId ?? root.motm_id ?? "").trim() || null;
  const motmInterview = rawState.motmInterview ?? rawState.motm_interview ?? interviewsPost?.motmInterview ?? interviewsPost?.motm_interview ?? interviewsPost?.motm ?? root.motmInterview ?? root.motm_interview ?? null;
  return {
    rawEvents: Array.isArray(rawEvents) ? rawEvents : [],
    stats: root.stats ?? root.data?.stats ?? null,
    note: momentumNote,
    stateAtEnd: {
      chosen_scenario: chosenScenario,
      voice_continuity_note: voiceContinuityNote,
      halftime_digest: halftimeDigest,
      halftime_adjustments: halftimeAdjustments,
      momentum_note: momentumNote,
      key_moments: keyMoments,
      energy_spent: energySpent,
      referee_eval: refereeEval,
      var_eval: varEval,
      assistants_eval: assistantsEval,
      away_logistics_eval: awayLogisticsEval,
      stadium_eval: stadiumEval,
      interviews_part1: interviewsPart1,
      interviews_post: interviewsPost,
      ratings,
      motmId,
      motmInterview
    }
  };
}

async function genPeriod(a: number, b: number, ctx: any, prev: any[], note: any, depth = 0, onAtomicSuccess?: (seg: { a: number; b: number; events: any[]; note: string; fallback?: boolean; energyReport?: any; refereeReport?: any; varReport?: any; assistantsReport?: any }) => Promise<void> | void, partInfo?: { partNum: number; totalParts: number }): Promise<any> {
  const sys = __srvCtx.db.settings.systemPrompt || __srvCtx.SYS_DEFAULT;
  if (!__srvCtx.hasLLM()) {
    throw Object.assign(new Error("ИИ сейчас недоступен: не настроены ключи нейросети, генерация матча невозможна."), {
      noLLM: true,
      status: 503
    });
  }
  let issues = "", lastErr = "", lastErrorObj: any = null;
  const maxAttempts = 2;
  const periodSchema = buildMatchPeriodResponseSchema(ctx, a, b);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const st = prev.length ? deriveState(prev, ctx, note) : null;
      const user = __srvCtx.buildUser(ctx, a, b, st, issues, "full", partInfo);
      if (!ctx.prompt1) ctx.prompt1 = user;
      const r = await __srvCtx.llmJSON(sys, user, { task: "match", temp: 0.9, max: 3e4, schema: periodSchema });
      const payload = extractCanonicalMatchPayload(r);
      const rawEvents = payload.rawEvents;
      const mf = ctx?.matchFormat || __srvCtx.resolveMatchFormat({});
      const totalMin = mf.totalMinutes || 90;
      const breakMins: number[] = Array.isArray(mf.breakMinutes) ? mf.breakMinutes : [45];
      const isGoldenGoalDone = !!(ctx?.isExtraTimePhase && ctx?.extraTimeRule?.goldenGoal && rawEvents.some((x) => ["goal", "own_goal"].includes(normalizeEventType(x?.type))) && rawEvents.some((x) => normalizeEventType(x?.type) === "fulltime"));
      const evs = normalizeEvents(rawEvents, a, b, ctx, prev, 3, { strictLegionSub: false, lenient: attempt + 1 >= maxAttempts });
      if (!isGoldenGoalDone) {
        const [scH, scA] = rescore(prev.concat(evs));
        const lastEvMin = evs.length ? Math.max(b, Number(evs[evs.length - 1].min) || b) : b;
        if (breakMins.includes(b) && !evs.some((x) => x.type === "halftime")) {
          evs.push({ min: Math.max(b, lastEvMin), sec: 59, team: "none", type: "halftime", players: [], pids: [], text: `Свисток на перерыв — ${scH}:${scA}.` });
        }
        if (b >= totalMin && !evs.some((x) => x.type === "fulltime")) {
          evs.push({ min: Math.max(totalMin, lastEvMin), sec: 59, team: "none", type: "fulltime", players: [], pids: [], text: `${ctx?.isExtraTimePhase ? "Свисток об окончании дополнительного времени!" : "Финальный свисток!"} Итог: ${scH}:${scA}.` });
        }
      }
      const chosenScenario = payload.stateAtEnd.chosen_scenario;
      const halftimeAdjustments = payload.stateAtEnd.halftime_adjustments;
      const digestItems = payload.stateAtEnd.halftime_digest;
      if (chosenScenario) ctx.chosenScenario = chosenScenario;
      if (payload.stateAtEnd.voice_continuity_note) ctx.voiceContinuityNote = payload.stateAtEnd.voice_continuity_note;
      if (halftimeAdjustments) ctx.halftimeAdjustments = halftimeAdjustments;
      if (payload.stateAtEnd.key_moments.length) ctx.keyMoments = payload.stateAtEnd.key_moments;
      if (digestItems.length) {
        ctx.halftimeDigest = digestItems;
      } else if (breakMins.includes(b) && (!Array.isArray(ctx.halftimeDigest) || !ctx.halftimeDigest.length)) {
        const fbDigest = [chosenScenario, halftimeAdjustments, payload.stateAtEnd.momentum_note].filter(Boolean);
        if (fbDigest.length) ctx.halftimeDigest = fbDigest;
      }
      if (!ctx.isExtraTimePhase && a === 1) {
        const liveFix = __srvCtx.fx(ctx.fid) || {
          id: ctx.fid,
          home: ctx.sides?.home?.id,
          away: ctx.sides?.away?.id,
          date: ctx.date,
          time: ctx.time,
          comp: ctx.compId,
          neutralField: !!ctx.neutralField
        };
        saveFixtureLogisticsAiEvalFromMatch(__srvCtx.getLogisticsCtx(), liveFix, payload.stateAtEnd.away_logistics_eval, ctx.weather);
        const savedStadEval = saveFixtureStadiumAiEvalFromMatch(__srvCtx.getStadiumActCtx(), liveFix, payload.stateAtEnd.stadium_eval);
        if (savedStadEval) {
          ctx.stadiumAiEval = savedStadEval;
        }
        if (ctx.sides?.home?.id && ctx.sides?.away?.id) {
          ctx.awayLogistics = {
            home: getAwayLogisticsMatchImpact(__srvCtx.getLogisticsCtx(), liveFix, ctx.sides.home.id),
            away: getAwayLogisticsMatchImpact(__srvCtx.getLogisticsCtx(), liveFix, ctx.sides.away.id)
          };
          for (const side of ["home", "away"] as const) {
            if (ctx.awayLogistics[side]?.isAwayTravel && liveFix[side]) {
              const fatCalc = __srvCtx.computePlayerFatigue(liveFix[side], liveFix);
              if (!ctx.fatigue) ctx.fatigue = { home: {}, away: {} };
              if (!ctx.fatigue[side]) ctx.fatigue[side] = {};
              for (const pid of [...(ctx.lineup?.[side]?.starters || []), ...(ctx.lineup?.[side]?.bench || [])]) {
                ctx.fatigue[side][pid] = fatCalc.forPlayer(pid);
              }
            }
          }
        }
      }
      if (!ctx.isExtraTimePhase && payload.stateAtEnd.interviews_part1 && typeof payload.stateAtEnd.interviews_part1 === "object") {
        ctx._interviewsPart1 = {
          ...(ctx._interviewsPart1 && typeof ctx._interviewsPart1 === "object" ? ctx._interviewsPart1 : {}),
          ...payload.stateAtEnd.interviews_part1
        };
        const recapBits: string[] = [];
        for (const [labelSide, rawHt] of [
          [ctx.sides?.home?.name || "Хозяева", ctx._interviewsPart1.halftimePlayerHome],
          [ctx.sides?.away?.name || "Гости", ctx._interviewsPart1.halftimePlayerAway]
        ] as const) {
          if (rawHt && typeof rawHt === "object") {
            const pNm = String(rawHt.playerName || rawHt.name || "").trim();
            const firstQa = Array.isArray(rawHt.qa) ? rawHt.qa.find((item: any) => String(item?.answer || item?.a || item?.text || "").trim()) : null;
            const firstAns = String(firstQa?.answer || firstQa?.a || firstQa?.text || rawHt.quote || "").trim();
            if (pNm || firstAns) recapBits.push(`${labelSide}${pNm ? ` (${pNm})` : ""}: «${firstAns.slice(0, 180)}»`);
          }
        }
        if (recapBits.length) ctx.halftimeInterviewRecap = recapBits.join(" | ");
      }
      if (payload.stateAtEnd.interviews_post && typeof payload.stateAtEnd.interviews_post === "object") {
        ctx._interviewsPart2 = {
          ...(ctx._interviewsPart2 && typeof ctx._interviewsPart2 === "object" ? ctx._interviewsPart2 : {}),
          ...payload.stateAtEnd.interviews_post
        };
      }
      if (b >= totalMin && (Array.isArray(payload.stateAtEnd.ratings) || payload.stateAtEnd.motmId || payload.stateAtEnd.motmInterview)) {
        ctx._matchRatingsData = {
          ratings: Array.isArray(payload.stateAtEnd.ratings) ? payload.stateAtEnd.ratings : [],
          motmId: payload.stateAtEnd.motmId || null,
          motmInterview: payload.stateAtEnd.motmInterview || null
        };
      }
      const normAsstEval = b >= totalMin ? __srvCtx.normalizeJudgeEvalPayload(payload.stateAtEnd.assistants_eval, { maxSummaryLen: 260 }) : null;
      if (normAsstEval) {
        ctx._assistantsEval = normAsstEval;
      }
      const rawEnergy = b >= totalMin ? payload.stateAtEnd.energy_spent : null;
      const rawRefEval = b >= totalMin ? __srvCtx.normalizeJudgeEvalPayload(payload.stateAtEnd.referee_eval) : null;
      const rawVarEval = b >= totalMin && ctx.supportsVar !== false ? __srvCtx.normalizeJudgeEvalPayload(payload.stateAtEnd.var_eval, { allowAvar: true }) : null;
      const out = { a, b, events: evs, note: payload.stateAtEnd.momentum_note || note, fallback: false, energyReport: rawEnergy, refereeReport: rawRefEval, varReport: rawVarEval, assistantsReport: normAsstEval };
      if (onAtomicSuccess) await onAtomicSuccess(out);
      return out;
    } catch (e: any) {
      lastErr = e.message;
      lastErrorObj = e;
      issues = e.message;
      if (e.noLLM || e.capped || e.authInvalid || e.daily || e.quotaExhausted || e.systemUnready || e.status === 429 || e.status === 401 || e.status === 403 || e.status === 503) {
        throw e;
      }
      if (e.truncated) {
        // Hit MAX_TOKENS: stop retrying the same [a, b] slice and bisect immediately
        break;
      }
      if (attempt + 1 < maxAttempts) {
        await __srvCtx.sleep(1500);
      }
    }
  }
  if (b - a >= 14 && depth < 2) {
    const mid = Math.floor((a + b) / 2);
    const r1 = await genPeriod(a, mid, ctx, prev, note, depth + 1, onAtomicSuccess, partInfo);
    const r2 = await genPeriod(mid + 1, b, ctx, prev.concat(r1.events), r1.note, depth + 1, onAtomicSuccess, partInfo);
    return { a, b, events: r1.events.concat(r2.events), note: r2.note, fallback: !!(r1.fallback || r2.fallback), energyReport: r2.energyReport || r1.energyReport || null, refereeReport: r2.refereeReport || r1.refereeReport || null, varReport: r2.varReport || r1.varReport || null, assistantsReport: r2.assistantsReport || r1.assistantsReport || null };
  }
  throw Object.assign(new Error(`ИИ не вернул корректный период ${a}–${b}: ${lastErr}`), {
    status: lastErrorObj?.status,
    daily: lastErrorObj?.daily,
    authInvalid: lastErrorObj?.authInvalid,
    quotaExhausted: lastErrorObj?.quotaExhausted,
    truncated: !!lastErrorObj?.truncated
  });
}

var LIGHT_SYS_ADD = `

═══ РЕЖИМ СВОДКИ МАТЧА (ПЕРЕОПРЕДЕЛЯЕТ РАЗДЕЛ 2 ПРОМТА ПРО SHOT->GOAL И РАЗДЕЛ 11) ═══
Это матч нижней лиги или медиалиги: поминутная хроника, прематч (раздел 0) и послематчевые реплики не нужны. Учитывай ВСЕ входные данные (профили, стиль и форму игроков, место в таблице, тренеров, схемы, конкретные тактические установки, тренировочный процесс, речь тренера, погоду, газон, мотивацию, целевой сценарий матча), но верни только итог одним JSON: {"events":[...],"stats":{...},"energy_spent":{...},"referee_eval":{"rating":число_2_0_10_0,"summary":"..."},"var_eval":{"rating":число_2_0_10_0,"avarRating":число_2_0_10_0,"summary":"..."},"assistants_eval":{"rating":число_2_0_10_0,"summary":"..."},"stadium_eval":{"totalAttendance":целое,"awayFans":целое,"atmosphereSummary":"..."},"note":"..."}.
events — только значимые события всего матча (по указанному во входных данных формату времени): все голы и автоголы (players: [автор, ассистент, если есть]), пенальти, жёлтые и красные карточки (включая редкие карточки тренеру/штабу через "person" + "role": "head"|"staff", "players": [] или запасному на скамейке через "players": ["Имя со скамейки"]), травмы, замены, ошибки судьи/VAR, событие fulltime в конце основного времени. Не более 30 событий, text — одна короткая строка. Поля min/sec/team/type/players/text — как в разделе 11. Никаких pass/dribble/shot/save/possession — голы указываются сразу событием "goal" или "own_goal" БЕЗ отдельного "shot".
ОБЯЗАТЕЛЬНО: строго соблюдай заданный во входных данных целевой счёт и количество голов каждой команды (НИ В КОЕМ СЛУЧАЕ не своди матчи к 1:1, если целевой счёт иной!). Передай характер и нерв именно этого матча по турнирной мотивации (битва за 1-е место/вылет, дерби, товарищеский матч), а не усреднённый шаблон.
stats — {"home":{"shots":int,"shots_on_target":int,"xg":число,"corners":int,"fouls":int,"offsides":int,"tackles":int,"possession":int},"away":{...}}. Цифры согласованы с событиями: удары в створ не меньше голов, удары не меньше ударов в створ, фолов не меньше карточек, владение двух команд в сумме 100.
energy_spent — {"Имя Фамилия":{"spent":целое_0_60,"reason":"кратко за какую работу"}} для каждого участника матча по реальной работе на поле (ВР: 3–11%, спокойный ЦЗ: 10–18%, обычный полевой: 18–28%, высокий прессинг/рывки: 30–46%, выход в конце: 3–14%).
referee_eval — {"rating":число_2_0_10_0,"summary":"одно предложение оценки работы судьи от ИИ (2.0–10.0) в этом матче"}.
var_eval — {"rating":число_2_0_10_0,"avarRating":число_2_0_10_0,"summary":"одно предложение оценки работы видеоассистентов ВАР от ИИ (если VAR включён в этом матче)"}.
assistants_eval — {"rating":число_2_0_10_0,"summary":"короткая оценка работы помощников судьи"}.
stadium_eval — живая оценка трибун и посещаемости на основе афиши, погоды, цены билетов, шоу и работы с болельщиками (без фиксированных +%).
note — одно предложение об игре, отражающее реальный ход, сценарий и итоговый счёт матча. Счёт движок считает по событиям goal/own_goal.`;

function lightRand() {
  return crypto2.randomBytes(4).readUInt32BE(0) / 4294967296;
}

function samplePoisson(lambda: number, maxVal = 6): number {
  const L = Math.exp(-__srvCtx.clamp(lambda, 0.05, 5.5));
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.max(1e-9, lightRand());
  } while (p > L && k <= maxVal + 1);
  return __srvCtx.clamp(k - 1, 0, maxVal);
}

function inferTacticalProfileModifiers(lineup: any) {
  const byAdmin = !!lineup?.byAdmin;
  const cleanTac = __srvCtx.sanitizeTacticalTextForSim(lineup?.tactics || "", { byAdmin });
  const cleanTr = __srvCtx.sanitizeTacticalTextForSim(lineup?.training || "", { byAdmin });
  const txt = `${cleanTac} ${cleanTr}`.toLowerCase().trim();
  const fmParts = String(lineup?.formation || "4-3-3").split("-").map((x) => Number(x)).filter((n) => Number.isFinite(n) && n > 0);
  const defLine = fmParts.length >= 2 ? fmParts[0] : 4;
  const fwdLine = fmParts.length >= 2 ? fmParts[fmParts.length - 1] : 3;

  let attackMod = 0;
  let defenseMod = 0;
  let possMod = 0;
  let tempoPush = 0;
  const labels: string[] = [];

  if (defLine >= 5) {
    defenseMod += 0.25;
    attackMod -= 0.12;
    possMod -= 2;
    tempoPush -= 0.04;
    labels.push(`плотная оборона (${defLine} защитников)`);
  } else if (defLine === 3) {
    attackMod += 0.18;
    defenseMod -= 0.12;
    tempoPush += 0.04;
  }
  if (fwdLine >= 3 && defLine <= 4) {
    attackMod += 0.12;
  }

  if (txt) {
    const highPress = /(?:высок[а-яё]*\s+прессинг|контрпрессинг|давлен[а-яё]*|душить\s+в\s+прессинг|прессингуем)/i.test(txt);
    const ultraAtt = /(?:атакующ[а-яё]*|в\s+атак[уе]|ва-банк|навал|агрессивн[а-яё]*|быстр[а-яё]*\s+гол|штурм|смело\s+впер[её]д|играем\s+первым\s+номером)/i.test(txt);
    const lowBlock = /(?:низк[а-яё]*\s+блок|автобус|от\s+оборон|глубок[а-яё]*\s+оборон|суши[тьм]|на\s+удержан|компактно\s+сзади|плотно\s+в\s+защит|беречь\s+ворота|играем\s+от\s+печки)/i.test(txt);
    const counter = /(?:контратак|вторым\s+номером|быстр[а-яё]*\s+выход|заброс[а-яё]*\s+за\s+спин|вертикальн)/i.test(txt);
    const possStyle = /(?:контрол[ья]\s+мяч|владен[а-яё]*|коротк[а-яё]*\s+пас|тики-?так|комбинацион|через\s+контроль|дорожить\s+мячом)/i.test(txt);
    const wingOrCross = /(?:фланг|навес|кросс|стандарты|углов|дальн[а-яё]*\s+удар|реализац)/i.test(txt);

    if (highPress) {
      attackMod += 0.25;
      defenseMod -= 0.14;
      possMod += 3.5;
      tempoPush += 0.08;
      labels.push("высокий прессинг");
    }
    if (ultraAtt) {
      attackMod += 0.3;
      defenseMod -= 0.22;
      possMod += 2.5;
      tempoPush += 0.1;
      labels.push("акцент на атаку");
    }
    if (lowBlock) {
      defenseMod += 0.34;
      attackMod -= 0.2;
      possMod -= 5.5;
      tempoPush -= 0.1;
      labels.push("низкий блок / игра от обороны");
    }
    if (counter) {
      attackMod += 0.12;
      possMod -= 3.5;
      labels.push("быстрые контратаки");
    }
    if (possStyle) {
      possMod += 5.5;
      attackMod += 0.1;
      labels.push("контроль мяча и пас");
    }
    if (wingOrCross) {
      attackMod += 0.14;
      labels.push("акцент на фланги/стандарты");
    }
  }
  return {
    attackMod: __srvCtx.clamp(attackMod, -0.4, 0.55),
    defenseMod: __srvCtx.clamp(defenseMod, -0.35, 0.55),
    possMod: __srvCtx.clamp(possMod, -9, 9),
    tempoPush: __srvCtx.clamp(tempoPush, -0.15, 0.18),
    summary: labels.slice(0, 2).join(", ")
  };
}

function computeLightMatchProfile(ctx: any) {
  const compId = String(ctx?.compId || "");
  let standingsRows: any[] = [];
  try {
    if (compId) standingsRows = __srvCtx.table(compId, ctx?.date) || [];
  } catch {
    standingsRows = [];
  }
  const sideMetrics = (s: "home" | "away") => {
    const tid = ctx?.sides?.[s]?.id;
    const starters: string[] = ctx?.lineup?.[s]?.starters || [];
    const ratings: number[] = [];
    const attRatings: number[] = [];
    const defRatings: number[] = [];
    let fitPen = 0;
    let fatPen = 0;
    const teamPow = __srvCtx.getTeamPowerScore(tid);
    for (const pid of starters) {
      const p = __srvCtx.player(pid);
      const mvRaw = Number(p?.marketValue || 0);
      const mvMln = mvRaw >= 1000 ? mvRaw / 1e6 : mvRaw;
      const mvBonus = mvMln > 0 ? __srvCtx.clamp(Math.log10(1 + mvMln) * 2.2, 0, 3.2) : 0;
      const safePerf = Number(p?.avgRating || (Number(p?.rating) > 0 && Number(p?.rating) <= 10.5 ? p?.rating : 0));
      const perfBonus = Number(p?.matches) > 0 && safePerf > 0 ? __srvCtx.clamp((safePerf - 6.6) * 2.5, -1.5, 2.5) : 0;
      const gaBonus = Math.min(2.0, ((Number(p?.goals) || 0) * 0.25 + (Number(p?.assists) || 0) * 0.18));
      const r = teamPow + mvBonus + perfBonus + gaBonus;
      ratings.push(r);
      const pos = String(ctx?.pos?.[pid] || p?.pos || "");
      const grp = __srvCtx.GROUP[pos] || "mid";
      if (grp === "fwd" || pos === "АП") attRatings.push(r);
      else if (grp === "def" || grp === "gk") defRatings.push(r);
      const sev = ctx?.slotFit?.[pid]?.severity;
      if (sev === "critical") fitPen += 1.6;
      else if (sev === "forced") fitPen += 0.55;
      const fatLv = ctx?.fatigue?.[s]?.[pid]?.level;
      if (fatLv === "exhausted") fatPen += 1.05;
      else if (fatLv === "tired") fatPen += 0.45;
    }
    const basePow = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : teamPow;
    const attPow = attRatings.length ? attRatings.reduce((a, b) => a + b, 0) / attRatings.length : basePow;
    const defPow = defRatings.length ? defRatings.reduce((a, b) => a + b, 0) / defRatings.length : basePow;
    const row = standingsRows.find((x) => x.id === tid);
    let formBonus = 0;
    if (row && row.p >= 2) {
      const ppg = row.pts / Math.max(1, row.p);
      formBonus += __srvCtx.clamp((ppg - 1.35) * 1.4, -1.6, 1.8);
      const recent = Array.isArray(row.form) ? row.form.slice(-4) : [];
      for (const res of recent) {
        if (res === "В") formBonus += 0.25;
        else if (res === "П") formBonus -= 0.25;
      }
    }
    const coach = ctx?.coaches?.[s]?.coach;
    const staffList = Array.isArray(ctx?.coaches?.[s]?.staff) ? ctx.coaches[s].staff : [];
    const staffImpact = ctx?.staffImpact?.[s] || computeStaffTeamImpact({
      coach,
      staff: staffList,
      bannedNames: ctx?.staffBans?.[s]
    }, { db: __srvCtx.db });
    const coachBonus = Number(staffImpact?.powerMod || 0);
    const logImpact = ctx?.awayLogistics?.[s];
    const logPowerMod = logImpact?.isAwayTravel ? Number(logImpact.powerMod || 0) : 0;
    const bonusImpact = ctx?.matchBonuses?.[s];
    const bonusPowerMod = bonusImpact?.hasBonus ? Number(bonusImpact.powerMod || 0) : 0;
    const psyImpact = ctx?.psychology?.[s];
    const psyPowerMod = psyImpact ? Number(psyImpact.powerMod || 0) : 0;
    const tacMod = inferTacticalProfileModifiers(ctx?.lineup?.[s]);
    const effPow = basePow - Math.min(6, fitPen * 0.65) - Math.min(5, fatPen * 0.6) + formBonus + coachBonus + logPowerMod + bonusPowerMod + psyPowerMod;
    return {
      pow: +effPow.toFixed(1),
      att: +(attPow + (staffImpact?.attMod || 0) * 8 + (bonusImpact?.attackMod || 0) * 8 + (psyImpact?.attMod || 0) * 8 + tacMod.attackMod * 6).toFixed(1),
      def: +(defPow + (staffImpact?.defMod || 0) * 8 + (bonusImpact?.defenseMod || 0) * 8 + (psyImpact?.defMod || 0) * 8 + tacMod.defenseMod * 6).toFixed(1),
      fitPen,
      fatPen,
      tacMod,
      staffImpact
    };
  };

  const mH = sideMetrics("home");
  const mA = sideMetrics("away");
  const subTierH = Number(ctx?.sides?.home?.subTier || 1);
  const subTierA = Number(ctx?.sides?.away?.subTier || 1);
  const tierEdgeH = (subTierA - subTierH) * 4.0;
  const powDiff = (mH.pow - mA.pow) + tierEdgeH;
  const attEdgeH = (mH.att - mA.def) * 0.035;
  const attEdgeA = (mA.att - mH.def) * 0.035;
  const awayMitigation = ctx?.awayLogistics?.away?.isAwayTravel ? Number(ctx.awayLogistics.away.homeEdgeMitigation || 0) : 0;
  const homeEdge = ctx?.neutralField ? 0 : __srvCtx.clamp(0.24 - awayMitigation, 0.08, 0.30);

  // Tempo & openness roll combines natural variety with coaches' tactical intentions
  const uTempo = lightRand();
  const rawTempoMod = uTempo < 0.22 ? 0.72 + lightRand() * 0.16 : uTempo > 0.78 ? 1.24 + lightRand() * 0.34 : 0.92 + lightRand() * 0.26;
  const tempoMod = __srvCtx.clamp(rawTempoMod + mH.tacMod.tempoPush + mA.tacMod.tempoPush + (mH.staffImpact?.tempoMod || 0) + (mA.staffImpact?.tempoMod || 0), 0.62, 1.65);
  const tilt = (lightRand() - 0.5) * 0.38;

  const mf = ctx?.matchFormat || __srvCtx.resolveMatchFormat({});
  const durFactor = __srvCtx.clamp((mf.totalMinutes || 90) / 90, 0.15, 2.0);
  const maxLamH = Math.abs(subTierA - subTierH) >= 3 ? 3.5 : 3.1;
  const maxLamA = Math.abs(subTierA - subTierH) >= 3 ? 3.5 : 3.0;
  const baseLambdaH = __srvCtx.clamp((1.16 + powDiff * 0.08 + attEdgeH + homeEdge + tilt) * tempoMod * durFactor, 0.25, maxLamH);
  const baseLambdaA = __srvCtx.clamp((1.08 - powDiff * 0.08 + attEdgeA - (homeEdge * 0.35) - tilt) * tempoMod * durFactor, 0.2, maxLamA);

  let targetH = samplePoisson(baseLambdaH, 8);
  let targetA = samplePoisson(baseLambdaA, 8);
  // Keep blowouts >5:0 very rare and >7:0 ultra-rare, and strictly cap total goals <= 15
  if (Math.abs(targetH - targetA) > 7 && lightRand() < 0.85) {
    if (targetH > targetA) targetH = targetA + 6 + (lightRand() < 0.35 ? 1 : 0);
    else targetA = targetH + 6 + (lightRand() < 0.35 ? 1 : 0);
  } else if (Math.abs(targetH - targetA) > 5 && lightRand() < 0.55) {
    if (targetH > targetA) targetH = targetA + 4 + (lightRand() < 0.4 ? 1 : 0);
    else targetA = targetH + 4 + (lightRand() < 0.4 ? 1 : 0);
  }
  while (targetH + targetA > 15) {
    if (targetH >= targetA && targetH > 0) targetH--;
    else if (targetA > 0) targetA--;
    else break;
  }

  const tacPossDiff = mH.tacMod.possMod - mA.tacMod.possMod + ((mH.staffImpact?.possMod || 0) - (mA.staffImpact?.possMod || 0));
  const possH = __srvCtx.clamp(Math.round(50 + powDiff * 1.45 + tacPossDiff + (ctx?.neutralField ? 0 : 3) + (lightRand() - 0.5) * 14), 32, 68);
  const sotH = Math.max(targetH, targetH + Math.max(1, Math.round((Math.floor(lightRand() * 4) + (possH >= 50 ? 2 : 1)) * Math.sqrt(durFactor))));
  const sotA = Math.max(targetA, targetA + Math.max(1, Math.round((Math.floor(lightRand() * 4) + (possH < 50 ? 2 : 1)) * Math.sqrt(durFactor))));
  const shH = Math.max(sotH + 1, sotH + Math.max(1, Math.round((3 + Math.floor(lightRand() * 7) + Math.max(0, Math.round(mH.tacMod.attackMod * 4))) * durFactor)));
  const shA = Math.max(sotA + 1, sotA + Math.max(1, Math.round((3 + Math.floor(lightRand() * 7) + Math.max(0, Math.round(mA.tacMod.attackMod * 4))) * durFactor)));
  const xgH = +__srvCtx.clamp(targetH * 0.48 + (sotH - targetH) * 0.14 + (shH - sotH) * 0.04 + 0.12 * durFactor, Math.max(0.12, targetH * 0.35), 5.5).toFixed(2);
  const xgA = +__srvCtx.clamp(targetA * 0.48 + (sotA - targetA) * 0.14 + (shA - sotA) * 0.04 + 0.12 * durFactor, Math.max(0.12, targetA * 0.35), 5.5).toFixed(2);

  const diffGoals = targetH - targetA;
  let scenarioHint = "упорная ничья";
  if (targetH === 0 && targetA === 0) scenarioHint = "плотная тактическая борьба и безголевая ничья 0:0";
  else if (diffGoals === 0) scenarioHint = targetH >= 2 ? "результативная открытая ничья" : "ничья в равной борьбе";
  else if (diffGoals >= 3) scenarioHint = "крупная победа хозяев";
  else if (diffGoals === 2) scenarioHint = "уверенная победа хозяев";
  else if (diffGoals === 1) scenarioHint = "напряжённая победа хозяев с минимальным перевесом";
  else if (diffGoals <= -3) scenarioHint = "крупная выездная победа гостей";
  else if (diffGoals === -2) scenarioHint = "уверенная выездная победа гостей";
  else scenarioHint = "трудовая победа гостей с разницей в один мяч";

  const hName = ctx?.sides?.home?.name || "Хозяева";
  const aName = ctx?.sides?.away?.name || "Гости";
  let favoriteNote = `равные шансы, небольшое преимущество домашнего поля у «${hName}»`;
  if (ctx?.neutralField && Math.abs(powDiff) < 1.2) favoriteNote = "нейтральное поле, равные по силам соперники";
  else if (powDiff >= 2.2) favoriteNote = `«${hName}» заметный фаворит по силе состава и готовности`;
  else if (powDiff <= -2.2) favoriteNote = `«${aName}» заметный фаворит по силе состава и текущей форме`;
  else if (powDiff > 0.8) favoriteNote = `лёгкий перевес на стороне «${hName}»`;
  else if (powDiff < -0.8) favoriteNote = `лёгкий перевес на стороне «${aName}»`;

  const tacBits: string[] = [];
  if (mH.tacMod.summary) tacBits.push(`«${hName}»: ${mH.tacMod.summary}`);
  if (mA.tacMod.summary) tacBits.push(`«${aName}»: ${mA.tacMod.summary}`);

  const psyBits: string[] = [];
  if (ctx?.psychology?.home?.promptSummary) psyBits.push(`«${hName}»: ${ctx.psychology.home.promptSummary}`);
  if (ctx?.psychology?.away?.promptSummary) psyBits.push(`«${aName}»: ${ctx.psychology.away.promptSummary}`);

  return {
    powH: mH.pow,
    attH: mH.att,
    defH: mH.def,
    powA: mA.pow,
    attA: mA.att,
    defA: mA.def,
    targetH,
    targetA,
    possH,
    shH,
    sotH,
    xgH,
    shA,
    sotA,
    xgA,
    scenarioHint,
    favoriteNote,
    tacticalHint: tacBits.join("; "),
    psychologyHint: psyBits.join(" | ")
  };
}

function reconcileLightGoals(events: any[], rawStats: any, rawNote: string, ctx: any, prof: any) {
  let out = Array.isArray(events) ? events.map((e) => ({ ...e })) : [];
  const offPids = new Set<string>();
  const subbedInPids = new Set<string>();
  for (const e of out) {
    if (e.type === "red" && e.pids?.[0]) offPids.add(e.pids[0]);
    if (e.type === "injury" && e.pids?.[0] && (e.out_days === void 0 || e.out_days > 0)) offPids.add(e.pids[0]);
    if (e.type === "sub") {
      if (e.pids?.[1]) offPids.add(e.pids[1]);
      if (e.pids?.[0]) subbedInPids.add(e.pids[0]);
    }
  }
  const adjustSide = (side: "home" | "away", target: number) => {
    const goalIdxs: number[] = [];
    out.forEach((e, i) => {
      if ((e.type === "goal" || e.type === "own_goal") && e.team === side) goalIdxs.push(i);
    });
    if (goalIdxs.length > target) {
      const toRemove = new Set(goalIdxs.slice(target));
      out = out.filter((_, i) => !toRemove.has(i));
    } else if (goalIdxs.length < target) {
      const need = target - goalIdxs.length;
      const poolIds = [...(ctx?.lineup?.[side]?.starters || []), ...[...subbedInPids].filter((pid) => ctx?.pidSide?.[pid] === side)]
        .filter((pid) => pid && !offPids.has(pid) && ctx?.pos?.[pid] !== "ВР");
      const fallbackPool = (ctx?.lineup?.[side]?.starters || []).filter((pid: string) => ctx?.pos?.[pid] !== "ВР");
      const cands = poolIds.length ? poolIds : fallbackPool.length ? fallbackPool : (ctx?.lineup?.[side]?.starters || []);
      const weighted: string[] = [];
      for (const pid of cands) {
        const pos = String(ctx?.pos?.[pid] || "");
        const grp = __srvCtx.GROUP[pos] || "mid";
        const w = grp === "fwd" ? 5 : pos === "АП" ? 4 : grp === "mid" ? 2 : 1;
        for (let k = 0; k < w; k++) weighted.push(pid);
      }
      const pickScorer = () => (weighted.length ? weighted[Math.floor(lightRand() * weighted.length)] : cands[0]) || null;
      const mfLight = ctx?.matchFormat || __srvCtx.resolveMatchFormat({});
      const totalLightMin = mfLight.totalMinutes || 90;
      const usedMins = new Set(out.filter((e) => e.min > 0 && e.min < totalLightMin).map((e) => Number(e.min)));
      for (let g = 0; g < need; g++) {
        let min = __srvCtx.clamp(2 + Math.floor(lightRand() * Math.max(2, totalLightMin - 3)), 2, Math.max(2, totalLightMin - 1));
        for (let t = 0; t < 15 && usedMins.has(min); t++) min = __srvCtx.clamp(2 + Math.floor(lightRand() * Math.max(2, totalLightMin - 2)), 2, Math.max(2, totalLightMin - 1));
        usedMins.add(min);
        const sec = Math.floor(lightRand() * 55);
        const scorer = pickScorer();
        const assisterPool = cands.filter((pid: string) => pid !== scorer);
        const assister = assisterPool.length && lightRand() < 0.72 ? assisterPool[Math.floor(lightRand() * assisterPool.length)] : null;
        const pls = [scorer, assister].filter(Boolean) as string[];
        const scorerName = scorer ? ctx?.names?.[scorer] || scorer : ctx?.sides?.[side]?.name || "Игрок";
        const assistTxt = assister ? ` с передачи ${ctx?.names?.[assister] || assister}` : "";
        out.push({
          min,
          sec,
          team: side,
          type: "goal",
          players: pls.map((pid) => ctx?.names?.[pid] || pid),
          pids: pls,
          text: `ГОЛ! ${scorerName} поражает ворота соперника${assistTxt}!`
        });
      }
    }
  };

  adjustSide("home", prof.targetH);
  adjustSide("away", prof.targetA);

  if (!out.some((e) => e.type === "kickoff")) {
    out.unshift({ min: 1, sec: 0, team: "none", type: "kickoff", players: [], pids: [], text: "Стартовый свисток! Матч начался." });
  }
  out = out
    .filter((e) => e.type !== "fulltime")
    .sort((a, b) => (Number(a.min) * 60 + Number(a.sec || 0)) - (Number(b.min) * 60 + Number(b.sec || 0)));
  const mfEnd = ctx?.matchFormat || __srvCtx.resolveMatchFormat({});
  const totalEndMin = mfEnd.totalMinutes || 90;
  const firstBreakMin = mfEnd.breakMinutes?.[0] ?? 45;
  let htH = 0, htA = 0;
  for (const e of out) {
    if (e.type === "halftime") {
      e.text = `Перерыв! Счёт к перерыву ${htH}:${htA}.`;
      break;
    }
    if (Number(e.min || 0) <= firstBreakMin && (e.type === "goal" || e.type === "own_goal")) {
      if (e.team === "home") htH++;
      else if (e.team === "away") htA++;
    }
  }
  const lastMin = out.length ? Math.max(totalEndMin, Number(out[out.length - 1].min || totalEndMin)) : totalEndMin;
  out.push({ min: lastMin, sec: 59, team: "none", type: "fulltime", players: [], pids: [], text: `Финальный свисток! Итоговый счёт ${prof.targetH}:${prof.targetA}.` });

  const stats = rawStats && typeof rawStats === "object" ? { ...rawStats } : {
    home: { shots: prof.shH, shots_on_target: prof.sotH, xg: prof.xgH, corners: 4 + Math.floor(lightRand() * 4), fouls: 10 + Math.floor(lightRand() * 6), offsides: Math.floor(lightRand() * 3), tackles: 12 + Math.floor(lightRand() * 8), possession: prof.possH },
    away: { shots: prof.shA, shots_on_target: prof.sotA, xg: prof.xgA, corners: 3 + Math.floor(lightRand() * 4), fouls: 10 + Math.floor(lightRand() * 6), offsides: Math.floor(lightRand() * 3), tackles: 12 + Math.floor(lightRand() * 8), possession: 100 - prof.possH }
  };
  for (const [side, tg, defSot, defSh, defXg] of [
    ["home", prof.targetH, prof.sotH, prof.shH, prof.xgH],
    ["away", prof.targetA, prof.sotA, prof.shA, prof.xgA]
  ] as const) {
    const stSide = { ...(stats[side] || {}) };
    stSide.shots_on_target = Math.max(tg, Number.isFinite(+stSide.shots_on_target) ? Math.round(+stSide.shots_on_target) : defSot);
    stSide.shots = Math.max(stSide.shots_on_target, Number.isFinite(+stSide.shots) ? Math.round(+stSide.shots) : defSh);
    if (!Number.isFinite(+stSide.xg)) stSide.xg = defXg;
    stats[side] = stSide;
  }
  const hName = ctx?.sides?.home?.name || "Хозяева";
  const aName = ctx?.sides?.away?.name || "Гости";
  const note = rawNote && !/\b1\s*:\s*1\b/.test(rawNote)
    ? rawNote
    : `${hName} — ${aName} ${prof.targetH}:${prof.targetA}: ${prof.scenarioHint}.`;
  return { events: out, stats, note };
}

function buildExtraTimePeriods(regTotalMin: number, tieRule: ReturnType<typeof __srvCtx.resolveMatchTieBreakerRule>): Array<[number, number]> {
  const ep = tieRule.extraPeriodsCount === 1 ? 1 : 2;
  const epm = __srvCtx.clamp(Math.round(tieRule.extraPeriodMinutes || 15), 3, 30);
  if (ep === 1) return [[regTotalMin + 1, regTotalMin + epm]];
  return [
    [regTotalMin + 1, regTotalMin + epm],
    [regTotalMin + epm + 1, regTotalMin + epm * 2]
  ];
}

function buildExtraTimeContext(ctx: any, tieRule: ReturnType<typeof __srvCtx.resolveMatchTieBreakerRule>, regTotalMin: number) {
  const ep = tieRule.extraPeriodsCount === 1 ? 1 : 2;
  const epm = __srvCtx.clamp(Math.round(tieRule.extraPeriodMinutes || 15), 3, 30);
  const etTotal = ep * epm;
  const periodStarts = ep === 2 ? [regTotalMin + 1, regTotalMin + epm + 1] : [regTotalMin + 1];
  const breakMinutes = ep === 2 ? [regTotalMin + epm] : [];
  return {
    ...ctx,
    isExtraTimePhase: true,
    regularTotalMinutes: regTotalMin,
    extraTimeRule: tieRule,
    tieBreakerRule: tieRule,
    matchFormat: {
      mode: `et_${ep}x${epm}`,
      periodsCount: ep,
      periodMinutes: epm,
      totalMinutes: regTotalMin + etTotal,
      periodStarts,
      breakMinutes,
      isCustom: true,
      label: `Доп. время ${tieRule.extraFormatLabel}`,
      promptSummary: `Дополнительное время ${tieRule.extraFormatLabel}${tieRule.goldenGoal ? " (правило золотого гола)" : ""}`
    }
  };
}

function prepareEventsForExtraTime(events: any[], regTotalMin: number, tieRule: ReturnType<typeof __srvCtx.resolveMatchTieBreakerRule>) {
  const copy = [...(events || [])];
  const ftIdx = copy.findIndex((x) => x.type === "fulltime");
  const breakEv = {
    min: ftIdx >= 0 ? Math.max(regTotalMin, Number(copy[ftIdx]?.min) || regTotalMin) : regTotalMin,
    sec: 59,
    team: "none",
    type: "halftime",
    isExtraTimeBreak: true,
    players: [],
    pids: [],
    text: `Основное время завершено вничью — впереди дополнительное время (${tieRule.extraFormatLabel}${tieRule.goldenGoal ? ", правило золотого гола" : ""}).`
  };
  if (ftIdx >= 0) {
    return [...copy.slice(0, ftIdx), breakEv];
  }
  return [...copy, breakEv];
}

async function genLight(ctx: any) {
  const mf = ctx?.matchFormat || __srvCtx.resolveMatchFormat({});
  const totalMin = mf.totalMinutes || 90;
  const tieRule = ctx.tieBreakerRule || __srvCtx.resolveMatchTieBreakerRule({ comp: ctx.compId, intraSquad: ctx.intraSquad, friendlyConditions: ctx.friendlyConditions });
  const runEtAfterLight = async (baseRes: { events: any[]; stats: any; note: string; energyReport: any; refereeReport: any; varReport?: any; fallback?: boolean }) => {
    const [regH, regA] = rescore(baseRes.events);
    if (regH !== regA || !tieRule.hasExtraTime) return baseRes;
    let combinedEvents = prepareEventsForExtraTime(baseRes.events, totalMin, tieRule);
    const etCtx = buildExtraTimeContext(ctx, tieRule, totalMin);
    const etPeriods = buildExtraTimePeriods(totalMin, tieRule);
    const preEtLen = combinedEvents.length;
    ctx.playedExtraTime = true;
    ctx.regularTotalMinutes = totalMin;
    ctx.extraTotalMinutes = tieRule.extraTotalMinutes;
    let outNote = baseRes.note;
    let outEnergy = baseRes.energyReport;
    let outRefEval = baseRes.refereeReport;
    let outVarEval = baseRes.varReport || null;
    let outFallback = !!baseRes.fallback;
    for (const [etA, etB] of etPeriods) {
      const seg = await genPeriod(etA, etB, etCtx, combinedEvents, outNote, 0);
      combinedEvents = combinedEvents.concat(seg.events);
      outNote = seg.note || outNote;
      if (seg.energyReport) outEnergy = seg.energyReport;
      if (seg.refereeReport) outRefEval = seg.refereeReport;
      if (seg.varReport) outVarEval = seg.varReport;
      outFallback = outFallback || !!seg.fallback;
      if (tieRule.goldenGoal && combinedEvents.slice(preEtLen).some((x) => x.type === "goal" || x.type === "own_goal")) {
        break;
      }
    }
    if (![...combinedEvents].reverse().some((x) => x.type === "fulltime")) {
      const lastM = combinedEvents.length ? Number(combinedEvents[combinedEvents.length - 1].min) || (totalMin + tieRule.extraTotalMinutes) : (totalMin + tieRule.extraTotalMinutes);
      combinedEvents.push({ min: Math.max(totalMin + tieRule.extraTotalMinutes, lastM), sec: 59, team: "none", type: "fulltime", players: [], pids: [], text: "Свисток об окончании дополнительного времени!" });
    }
    return { events: combinedEvents, stats: baseRes.stats, note: outNote, energyReport: outEnergy, refereeReport: outRefEval, varReport: outVarEval, fallback: outFallback };
  };
  if (!__srvCtx.hasLLM()) {
    throw Object.assign(new Error("ИИ сейчас недоступен: не настроены ключи нейросети, генерация сводки матча невозможна."), {
      noLLM: true,
      status: 503
    });
  }
  const prof = computeLightMatchProfile(ctx);
  ctx.lightProfile = prof;
  const sys = (__srvCtx.db.settings.systemPrompt || __srvCtx.SYS_DEFAULT) + LIGHT_SYS_ADD;
  let issues = "", lastErr = "", lastErrorObj: any = null;
  const lightSchema = buildMatchLightResponseSchema(ctx.supportsVar !== false);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const user = __srvCtx.buildUser(ctx, 1, totalMin, null, issues, "light") + "\n\nВерни сводку в режиме сводки: JSON {events, stats, energy_spent, referee_eval, var_eval, stadium_eval, note}.";
      if (!ctx.prompt1) ctx.prompt1 = user;
      const r = await __srvCtx.llmJSON(sys, user, { task: "match-light", temp: 0.9, max: 16e3, schema: lightSchema });
      const payload = extractCanonicalMatchPayload(r);
      const liveFixLight = __srvCtx.fx(ctx.fid) || {
        id: ctx.fid,
        home: ctx.sides?.home?.id,
        away: ctx.sides?.away?.id,
        date: ctx.date,
        time: ctx.time,
        comp: ctx.compId,
        neutralField: !!ctx.neutralField
      };
      const savedStadLight = saveFixtureStadiumAiEvalFromMatch(__srvCtx.getStadiumActCtx(), liveFixLight, payload.stateAtEnd.stadium_eval);
      if (savedStadLight) ctx.stadiumAiEval = savedStadLight;
      const rawEvents = payload.rawEvents;
      let events = normalizeEvents(rawEvents, 1, totalMin, ctx, [], 0, { strictLegionSub: attempt === 0, lenient: attempt > 0 });
      let stats = payload.stats || null;
      let note = payload.note || "";
      const [gotH, gotA] = rescore(events);
      if (gotH !== prof.targetH || gotA !== prof.targetA) {
        if (attempt === 0) {
          throw new Error(`Счёт по событиям goal/own_goal получился ${gotH}:${gotA}, а по сценарию матча должен быть ровно ${prof.targetH}:${prof.targetA}`);
        }
        const fixed = reconcileLightGoals(events, stats, note, ctx, prof);
        events = fixed.events;
        stats = fixed.stats;
        note = fixed.note;
      }
      const rawEnergy = payload.stateAtEnd.energy_spent;
      const rawRefEval = __srvCtx.normalizeJudgeEvalPayload(payload.stateAtEnd.referee_eval);
      const rawVarEval = ctx.supportsVar !== false ? __srvCtx.normalizeJudgeEvalPayload(payload.stateAtEnd.var_eval, { allowAvar: true }) : null;
      const normAsstLight = __srvCtx.normalizeJudgeEvalPayload(payload.stateAtEnd.assistants_eval, { maxSummaryLen: 260 });
      if (normAsstLight) ctx._assistantsEval = normAsstLight;
      return await runEtAfterLight({ events, stats, note, energyReport: rawEnergy, refereeReport: rawRefEval, varReport: rawVarEval });
    } catch (e: any) {
      lastErr = e.message;
      lastErrorObj = e;
      issues = e.message;
      if (e.noLLM || e.capped || e.authInvalid || e.daily || e.quotaExhausted || e.systemUnready || e.status === 429 || e.status === 401 || e.status === 403) {
        throw e;
      }
    }
  }
  throw Object.assign(new Error(`ИИ не вернул сводку матча: ${lastErr}`), {
    status: lastErrorObj?.status,
    daily: lastErrorObj?.daily,
    authInvalid: lastErrorObj?.authInvalid,
    quotaExhausted: lastErrorObj?.quotaExhausted,
    truncated: !!lastErrorObj?.truncated
  });
}

function applyLightStats(st: any, ls: any, ctx: any) {
  if (!ls) return;
  const n = (v: any, lo: number, hi: number) => Number.isFinite(+v) && v !== null && v !== "" ? __srvCtx.clamp(Math.round(+v), lo, hi) : null;
  for (const s of ["home", "away"]) {
    const o = ls[s];
    if (!o) continue;
    const T = st.teams[s];
    const sot = n(o.shots_on_target, 0, 30), sh = n(o.shots, 0, 40);
    if (sot !== null) T.sot = Math.max(sot, T.g);
    T.sh = Math.max(sh !== null ? sh : T.sh, T.sot);
    const xg = +o.xg;
    if (Number.isFinite(xg)) T.xg = +__srvCtx.clamp(xg, 0, 6).toFixed(2);
    const co = n(o.corners, 0, 25);
    if (co !== null) T.co = co;
    const fo = n(o.fouls, 0, 40);
    if (fo !== null) T.fo = Math.max(fo, T.yc + T.rc);
    const of = n(o.offsides, 0, 15);
    if (of !== null) T.off = of;
    const tk = n(o.tackles, 0, 50);
    if (tk !== null) T.tk = tk;
  }
  for (const s of ["home", "away"]) {
    const o = s === "home" ? "away" : "home";
    st.teams[s].sv = Math.max(0, st.teams[o].sot - st.teams[o].g);
    const gk = Object.keys(st.players).find((pid) => ctx.pidSide[pid] === s && ctx.pos[pid] === "\u0412\u0420" && ctx.lineup[s].starters.includes(pid));
    if (gk) st.players[gk].sv = st.teams[s].sv;
  }
  const ph = n(ls.home?.possession, 25, 75);
  if (ph !== null) st.poss = [ph, 100 - ph];
}

function applyMatchEnergyToStats(st: any, m: any, f: any) {
  if (!st || !st.players) return;
  const ctx = m?.ctx || {};
  const events = Array.isArray(m?.events) ? m.events : [];
  const rawReport = m?.energyReport || m?.energy_spent || null;
  const aiByPid = new Map<string, { spent: number; reason: string }>();
  if (rawReport && ctx?.names) {
    const idx = indexNames(ctx);
    const activeIdx = idx.filter((x) => (st.players[x.pid]?.min || 0) > 0);
    const ingestEntry = (nameOrPid: string, val: any, sideHint: string | null = null) => {
      if (val == null) return;
      const cleaned = String(nameOrPid || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
      let pid: string | null = st.players[nameOrPid]
        ? nameOrPid
        : resolve(activeIdx, nameOrPid, sideHint) ||
          (cleaned && cleaned !== nameOrPid ? resolve(activeIdx, cleaned, sideHint) : null) ||
          resolve(idx, nameOrPid, sideHint) ||
          (cleaned && cleaned !== nameOrPid ? resolve(idx, cleaned, sideHint) : null);
      if (!pid) return;
      const rawNum = typeof val === "number" || typeof val === "string"
        ? Number(val)
        : Number(val?.spent ?? val?.energySpent ?? val?.energy_spent ?? val?.fatigue ?? (val?.remaining !== void 0 ? 100 - Number(val.remaining) : NaN));
      if (!Number.isFinite(rawNum)) return;
      const reason = typeof val === "object" && val !== null
        ? String(val.reason || val.work || val.note || val.comment || "").trim().slice(0, 140)
        : "";
      aiByPid.set(pid, { spent: rawNum, reason });
    };
    if (Array.isArray(rawReport)) {
      for (const item of rawReport) {
        if (!item) continue;
        ingestEntry(String(item.pid || item.id || item.player || item.name || ""), item, item.side || null);
      }
    } else if (typeof rawReport === "object") {
      if (rawReport.home && typeof rawReport.home === "object" && !Array.isArray(rawReport.home)) {
        for (const [k, v] of Object.entries(rawReport.home)) ingestEntry(k, v, "home");
      }
      if (rawReport.away && typeof rawReport.away === "object" && !Array.isArray(rawReport.away)) {
        for (const [k, v] of Object.entries(rawReport.away)) ingestEntry(k, v, "away");
      }
      for (const [k, v] of Object.entries(rawReport)) {
        if (k === "home" || k === "away") continue;
        ingestEntry(k, v, null);
      }
    }
  }
  const actMap: Record<string, { passes: number; dribbles: number; tackles: number; duels: number; shots: number; saves: number; fouls: number }> = {};
  for (const e of events) {
    const p0 = e?.pids?.[0];
    if (!p0) continue;
    const rec = actMap[p0] ||= { passes: 0, dribbles: 0, tackles: 0, duels: 0, shots: 0, saves: 0, fouls: 0 };
    if (e.type === "pass") rec.passes++;
    else if (e.type === "dribble") rec.dribbles++;
    else if (e.type === "tackle") rec.tackles++;
    else if (e.type === "duel") rec.duels++;
    else if (e.type === "shot" || e.type === "goal") rec.shots++;
    else if (e.type === "save") rec.saves++;
    else if (e.type === "foul") rec.fouls++;
  }
  const wd = f?.weatherDetails || {};
  const temp = Number(wd?.temp);
  const weatherMod = (Number.isFinite(temp) && temp >= 27 ? 3 : 0) + (wd?.pitch === "heavy" || wd?.condition === "rain" || wd?.condition === "snow" ? 2.5 : 0);
  const schedMin = Math.max(5, Number(ctx?.matchFormat?.totalMinutes || __srvCtx.resolveMatchFormat(f).totalMinutes || 90));
  for (const [pid, ps] of Object.entries(st.players) as any[]) {
    if (!ps || !(ps.min > 0)) continue;
    const pos = String(ctx?.pos?.[pid] || __srvCtx.player(pid)?.pos || "").trim();
    const isGk = pos === "ВР";
    const mins = Math.max(1, Math.round(ps.min));
    const minFrac = __srvCtx.clamp(mins / schedMin, 0.08, 1.25);
    const ai = aiByPid.get(pid);
    if (ai) {
      const maxCap = isGk ? 18 : mins <= 25 ? 24 : mins <= 55 ? 40 : 58;
      const minCap = isGk ? 2 : mins <= 20 ? 2 : 5;
      ps.energySpent = __srvCtx.clamp(Math.round(ai.spent), minCap, maxCap);
      ps.energyReason = ai.reason || (isGk ? "оценка ИИ: вратарская нагрузка" : "оценка ИИ по объёму работы в матче");
      ps.energySource = "ai";
      continue;
    }
    if (isGk) {
      const sv = Number(ps.sv || actMap[pid]?.saves || 0);
      const gkActs = (actMap[pid]?.passes || 0) * 0.15;
      ps.energySpent = __srvCtx.clamp(Math.round((4 + sv * 0.65 + gkActs) * Math.min(1.1, Math.max(0.25, minFrac))), 2, 15);
      ps.energyReason = sv >= 5 ? `активная игра в воротах (${sv} сейвов)` : "спокойная игра в воротах";
      ps.energySource = "events";
      continue;
    }
    const act = actMap[pid] || { passes: 0, dribbles: 0, tackles: 0, duels: 0, shots: 0, saves: 0, fouls: 0 };
    const baseByPos = pos === "ЦЗ" ? 13.5 : pos === "ЛЗ" || pos === "ПЗ" || pos === "ОП" ? 17 : pos === "ЦП" || pos === "АП" ? 18 : 17;
    const work = act.tackles * 1.0 + act.duels * 0.8 + act.dribbles * 0.85 + act.shots * 0.65 + act.fouls * 0.55 + act.passes * 0.25 + (Number(ps.tk || 0) * 0.4);
    const rawSpent = (baseByPos + work + weatherMod) * minFrac;
    ps.energySpent = __srvCtx.clamp(Math.round(rawSpent), mins <= 20 ? 2 : 6, 48);
    ps.energyReason = ps.energySpent >= 30 ? "высокая беговая нагрузка и борьба" : ps.energySpent <= 16 ? "экономная игра без лишних рывков" : "средний объём работы";
    ps.energySource = "events";
  }
}

function shotMapHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function inferShotSpatialData(params: {
  shotEv: any;
  outcomeEv: any;
  outcome: "goal" | "save" | "post" | "miss" | "blocked";
  idx: number;
  min: number;
  sec: number;
  attSide: "home" | "away";
  xg: number;
  isPenalty: boolean;
  isFreekick: boolean;
}) {
  const { shotEv, outcomeEv, outcome, idx, min, sec, attSide, xg, isPenalty, isFreekick } = params;
  const sTxt = String(shotEv?.text || "").trim();
  const oTxt = String(outcomeEv?.text || "").trim();
  const combined = `${sTxt} ${oTxt}`.toLowerCase();
  const h1 = shotMapHash(`${idx}:${min}:${sec}:${attSide}:p1:${combined.slice(0, 48)}`);
  const h2 = shotMapHash(`${idx}:${min}:${sec}:${attSide}:p2:${outcome}`);
  const h3 = shotMapHash(`${idx}:${min}:${sec}:${attSide}:g1:${oTxt.slice(0, 48)}`);
  const h4 = shotMapHash(`${idx}:${min}:${sec}:${attSide}:g2:${sTxt.slice(0, 48)}`);

  const rawShotZone = String(outcomeEv?.shot_zone || shotEv?.shot_zone || "").trim().toLowerCase();
  const rawGoalTarget = String(outcomeEv?.goal_target || shotEv?.goal_target || "").trim().toLowerCase();

  let pitchZone = rawShotZone;
  let pitchZoneLabel = "Штрафная";
  let pitchX = 50;
  let pitchY = 20;

  const hasLeft = /слева|левого\s+фланга|левый\s+край|левом\s+фланге|левый\s+полуфланг|с\s+левой\s+стороны|левого\s+угла/i.test(combined);
  const hasRight = /справа|правого\s+фланга|правый\s+край|правом\s+фланге|правый\s+полуфланг|с\s+правой\s+стороны|правого\s+угла/i.test(combined);
  const sideHint: "left" | "right" | "center" = hasLeft && !hasRight ? "left" : hasRight && !hasLeft ? "right" : "center";

  const isTextPenalty = isPenalty || /пенальт|11-?метров|одиннадцатиметров|с\s+точки\b/i.test(combined);
  const isTextFreekick = !isTextPenalty && (isFreekick || /со\s+штрафн|прямым\s+ударом\s+со\s+штрафн|стандарта\s+пробил|стенк/i.test(combined));
  const isSixYard = /вратарск|в\s+упор|с\s+пары\s+метров|с\s+метра|с\s+двух\s+метров|на\s+линии\s+вратарской|пустые\s+ворота|замкнул\s+прострел|добиван/i.test(combined) || (!isTextPenalty && xg >= 0.45);
  const isOutside = /из-?за\s+штрафн|из-?за\s+пределов\s+штрафн|издали|дальн(?:им|ий)|с\s+дистанции|с\s+2[2-9]\s*м|с\s+3[0-5]\s*м|из-?за\s+дуги|из-?за\s+линии\s+штрафн/i.test(combined) || (!isTextPenalty && !isSixYard && xg <= 0.065 && !/в\s+штрафн|головой/i.test(combined));
  const isSharpAngle = /острого\s+угла|с\s+угла\s+вратарской|лицевой\s+линии/i.test(combined);
  const isBoxEdge = /линии\s+штрафной|с\s+дуги\s+штрафной|полукруга|радиуса\s+штрафной/i.test(combined);
  const isHeader = /головой|со\s+второго\s+этажа|навес/i.test(combined);

  if (!pitchZone) {
    if (isTextPenalty) pitchZone = "penalty";
    else if (isTextFreekick) pitchZone = "freekick";
    else if (isSixYard) pitchZone = "six_yard";
    else if (isOutside) pitchZone = sideHint === "left" ? "outside_left" : sideHint === "right" ? "outside_right" : "outside_center";
    else if (sideHint === "left") pitchZone = "box_left";
    else if (sideHint === "right") pitchZone = "box_right";
    else pitchZone = "box_center";
  }

  switch (pitchZone) {
    case "penalty":
      pitchX = +(49.4 + h1 * 1.2).toFixed(1);
      pitchY = 21.0;
      pitchZoneLabel = "Пенальти (11 м)";
      break;
    case "freekick":
      pitchX = +(sideHint === "left" ? 24 + h1 * 14 : sideHint === "right" ? 62 + h1 * 14 : 37 + h1 * 26).toFixed(1);
      pitchY = +(35 + h2 * 16).toFixed(1);
      pitchZoneLabel = "Штрафной удар";
      break;
    case "six_yard":
      pitchX = +(sideHint === "left" ? 37 + h1 * 6 : sideHint === "right" ? 57 + h1 * 6 : 41 + h1 * 18).toFixed(1);
      pitchY = +(4.2 + h2 * 5.8).toFixed(1);
      pitchZoneLabel = "Вратарская";
      break;
    case "outside_left":
      pitchX = +(19 + h1 * 17).toFixed(1);
      pitchY = +(34 + h2 * 20).toFixed(1);
      pitchZoneLabel = "Дальний удар (левый полуфланг)";
      break;
    case "outside_right":
      pitchX = +(64 + h1 * 17).toFixed(1);
      pitchY = +(34 + h2 * 20).toFixed(1);
      pitchZoneLabel = "Дальний удар (правый полуфланг)";
      break;
    case "outside_center":
      pitchX = +(36 + h1 * 28).toFixed(1);
      pitchY = +(34 + h2 * 21).toFixed(1);
      pitchZoneLabel = "Дальний удар (центр)";
      break;
    case "box_left":
      if (isSharpAngle) {
        pitchX = +(22 + h1 * 9).toFixed(1);
        pitchY = +(8 + h2 * 10).toFixed(1);
        pitchZoneLabel = "Острый угол слева";
      } else {
        pitchX = +(24 + h1 * 14).toFixed(1);
        pitchY = +(12 + h2 * 15).toFixed(1);
        pitchZoneLabel = "Штрафная (левый край)";
      }
      break;
    case "box_right":
      if (isSharpAngle) {
        pitchX = +(69 + h1 * 9).toFixed(1);
        pitchY = +(8 + h2 * 10).toFixed(1);
        pitchZoneLabel = "Острый угол справа";
      } else {
        pitchX = +(62 + h1 * 14).toFixed(1);
        pitchY = +(12 + h2 * 15).toFixed(1);
        pitchZoneLabel = "Штрафная (правый край)";
      }
      break;
    default:
      if (isBoxEdge) {
        pitchX = +(sideHint === "left" ? 34 + h1 * 8 : sideHint === "right" ? 58 + h1 * 8 : 39 + h1 * 22).toFixed(1);
        pitchY = +(27.5 + h2 * 4.5).toFixed(1);
        pitchZoneLabel = "Линия штрафной";
      } else if (isSharpAngle) {
        const goLeft = sideHint === "left" || (sideHint === "center" && h1 < 0.5);
        pitchX = +(goLeft ? 23 + h1 * 8 : 69 + h1 * 8).toFixed(1);
        pitchY = +(8 + h2 * 10).toFixed(1);
        pitchZoneLabel = goLeft ? "Острый угол слева" : "Острый угол справа";
      } else {
        pitchX = +(37 + h1 * 26).toFixed(1);
        pitchY = +(isHeader ? 9.5 + h2 * 9.5 : 12 + h2 * 15).toFixed(1);
        pitchZoneLabel = isHeader ? "Штрафная (головой)" : "Центр штрафной";
      }
      break;
  }

  // Goal frame coordinate space (0..100 x 0..100):
  // Left post X=18, Right post X=82, Crossbar Y=24, Goal line Y=82
  let goalTarget = rawGoalTarget;
  let goalX = 50;
  let goalY = 54;
  let goalZoneLabel = "По центру";

  const txtLeft = /влев|лев(?:ый|ую|ой|ом)\s+(?:угол|девят|нижн|штанг|от\s+ворот)|мимо\s+левой/i.test(combined);
  const txtRight = /вправ|прав(?:ый|ую|ой|ом)\s+(?:угол|девят|нижн|штанг|от\s+ворот)|мимо\s+правой/i.test(combined);
  const txtNear = /ближн(?:ий|юю|ем)\s+(?:угол|девят|штанг)/i.test(combined);
  const txtFar = /дальн(?:ий|юю|ем)\s+(?:угол|девят|штанг)/i.test(combined);
  const txtTop = /девятк|верхн(?:ий|юю|ем)|под\s+перекладин|под\s+самую\s+планк|верхом/i.test(combined);
  const txtLow = /нижн(?:ий|юю|ем)|низом|шест[её]рк|в\s+притир|под\s+штанг|у\s+земли|по\s+газону/i.test(combined);
  const txtCenter = /по\s+центру|прямо\s+в\s+(?:вратар|кипер|руки|корпус|грудь)|во\s+вратаря/i.test(combined);
  const isHeroicSaveText = /м[её]ртв|невероятн|сумасшедш|фантаст|кончиками\s+пальц|вытянул|из\s+девят|под\s+самую\s+перекладин|в\s+красивом\s+прыж|в\s+отчаянном\s+броск|шпагат/i.test(combined);
  const isRoutineSaveText = /уверенно\s+(?:забрал|выбирает|фиксир)|спокойно\s+(?:поймал|гасит|ловит|накры)|в\s+руки|в\s+перчатк|намертво|без\s+отскок|накрыл\s+(?:мяч|на\s+грудь)|накрывает\s+(?:на\s+грудь|телом)|фиксирует|в\s+корпус|прямо\s+во\s+вратаря|по\s+центру|кулаками\s+вынос/i.test(combined);

  let tgtSide: "left" | "right" | "center" = "center";
  if (txtLeft && !txtRight) tgtSide = "left";
  else if (txtRight && !txtLeft) tgtSide = "right";
  else if (txtNear) tgtSide = pitchX < 46 ? "left" : pitchX > 54 ? "right" : (h3 < 0.5 ? "left" : "right");
  else if (txtFar) tgtSide = pitchX < 46 ? "right" : pitchX > 54 ? "left" : (h3 < 0.5 ? "right" : "left");

  if (outcome === "blocked") {
    goalX = +(36 + h3 * 28).toFixed(1);
    goalY = +(58 + h4 * 18).toFixed(1);
    goalZoneLabel = "Заблокирован до створа";
  } else if (outcome === "miss") {
    const isOver = rawGoalTarget === "over" || /выше\s+(?:ворот|перекладин)|над\s+перекладин|на\s+трибун|свечой|перебросил\s+ворота/i.test(combined);
    if (rawGoalTarget === "wide_left" || (!isOver && txtLeft)) {
      goalTarget = "wide_left";
      goalX = +(6 + h3 * 8.5).toFixed(1);
      goalY = +(24 + h4 * 52).toFixed(1);
      goalZoneLabel = "Мимо (влево)";
    } else if (rawGoalTarget === "wide_right" || (!isOver && txtRight)) {
      goalTarget = "wide_right";
      goalX = +(85.5 + h3 * 8.5).toFixed(1);
      goalY = +(24 + h4 * 52).toFixed(1);
      goalZoneLabel = "Мимо (вправо)";
    } else if (isOver || h3 < 0.44) {
      goalTarget = "over";
      goalX = +(22 + h4 * 56).toFixed(1);
      goalY = +(6 + h3 * 13).toFixed(1);
      goalZoneLabel = "Выше ворот";
    } else if (h3 < 0.72) {
      goalTarget = "wide_left";
      goalX = +(7 + h4 * 7.5).toFixed(1);
      goalY = +(25 + h3 * 50).toFixed(1);
      goalZoneLabel = "Мимо (влево)";
    } else {
      goalTarget = "wide_right";
      goalX = +(85.5 + h4 * 7.5).toFixed(1);
      goalY = +(25 + h3 * 50).toFixed(1);
      goalZoneLabel = "Мимо (вправо)";
    }
  } else if (outcome === "post") {
    const isCross = rawGoalTarget === "crossbar" || /перекладин|верхнюю\s+планк/i.test(combined);
    const isCornerFrame = /крестовин/i.test(combined);
    if (isCornerFrame) {
      const leftCorner = tgtSide === "left" || (tgtSide === "center" && h3 < 0.5);
      goalTarget = leftCorner ? "post_left" : "post_right";
      goalX = leftCorner ? 18.5 : 81.5;
      goalY = 24.5;
      goalZoneLabel = leftCorner ? "Левая крестовина" : "Правая крестовина";
    } else if (isCross) {
      goalTarget = "crossbar";
      goalX = +(25 + h3 * 50).toFixed(1);
      goalY = 24.0;
      goalZoneLabel = "Перекладина";
    } else if (rawGoalTarget === "post_left" || tgtSide === "left" || (tgtSide === "center" && rawGoalTarget !== "post_right" && h3 < 0.5)) {
      goalTarget = "post_left";
      goalX = 18.0;
      goalY = +(29 + h4 * 46).toFixed(1);
      goalZoneLabel = "Левая штанга";
    } else {
      goalTarget = "post_right";
      goalX = 82.0;
      goalY = +(29 + h4 * 46).toFixed(1);
      goalZoneLabel = "Правая штанга";
    }
  } else {
    // Goal or Save: inside goal mouth X: 19.5..80.5, Y: 26..80
    if (!goalTarget) {
      let sideSlot: "left" | "center" | "right" = tgtSide;
      if (sideSlot === "center" && !txtCenter) {
        if (outcome === "save") {
          if (isRoutineSaveText) sideSlot = "center";
          else if (isHeroicSaveText || h3 < 0.72) sideSlot = h3 < 0.36 ? "left" : "right";
          else sideSlot = "center";
        } else {
          // Goal without explicit direction tends to corners realistically
          sideSlot = h3 < 0.42 ? "left" : h3 < 0.84 ? "right" : "center";
        }
      }
      let heightSlot: "top" | "mid" | "low" = txtTop ? "top" : txtLow ? "low" : "mid";
      if (!txtTop && !txtLow) {
        if (outcome === "save") {
          if (isHeroicSaveText) heightSlot = h4 < 0.62 ? "top" : "low";
          else if (isRoutineSaveText) heightSlot = "mid";
          else heightSlot = h4 < 0.32 ? "top" : h4 < 0.68 ? "low" : "mid";
        } else {
          heightSlot = h4 < 0.34 ? "top" : h4 < 0.78 ? "low" : "mid";
        }
      }
      goalTarget = `${heightSlot}_${sideSlot}`;
    }

    const [vKey, hKey] = goalTarget.includes("_") ? goalTarget.split("_") : ["mid", "center"];
    if (hKey === "left") goalX = +(20.5 + h3 * 12).toFixed(1);
    else if (hKey === "right") goalX = +(67.5 + h3 * 12).toFixed(1);
    else goalX = +(41 + h3 * 18).toFixed(1);

    if (vKey === "top") goalY = +(26.5 + h4 * 12).toFixed(1);
    else if (vKey === "low") goalY = +(65 + h4 * 14).toFixed(1);
    else goalY = +(43 + h4 * 17).toFixed(1);

    const zMap: Record<string, string> = {
      top_left: "Левая девятка",
      top_center: "Под перекладину",
      top_right: "Правая девятка",
      mid_left: "Левый угол",
      mid_center: "По центру ворот",
      mid_right: "Правый угол",
      low_left: "Левый нижний угол",
      low_center: "По центру низом",
      low_right: "Правый нижний угол"
    };
    goalZoneLabel = zMap[goalTarget] || "В створ ворот";
  }

  // Post-shot threat (PSxG) & Goalkeeper save difficulty
  const onTarget = outcome === "goal" || outcome === "save";
  let psxg = 0;
  let saveDifficulty: "heroic" | "hard" | "routine" | null = null;
  if (onTarget) {
    const edgeDist = __srvCtx.clamp(Math.abs(goalX - 50) / 31, 0, 1);
    const isTopZone = goalY <= 40;
    const isCornerZone = edgeDist >= 0.45;
    const baseThreat = xg * (edgeDist < 0.25 ? 0.68 : 0.92 + edgeDist * 0.48)
      + (isTopZone && isCornerZone ? 0.14 : isCornerZone ? 0.06 : 0);
    psxg = +__srvCtx.clamp(baseThreat, 0.03, 0.96).toFixed(2);
    if (outcome === "save") {
      if (isHeroicSaveText && psxg < 0.26) psxg = 0.26;
      if (psxg >= 0.28 || (isTopZone && isCornerZone && xg >= 0.12) || isHeroicSaveText) {
        saveDifficulty = "heroic";
      } else if (psxg >= 0.14 || isCornerZone) {
        saveDifficulty = "hard";
      } else {
        saveDifficulty = "routine";
      }
    }
  }

  return {
    pitchX,
    pitchY,
    pitchZone,
    pitchZoneLabel,
    goalX,
    goalY,
    goalTarget,
    goalZoneLabel,
    onTarget,
    psxg,
    saveDifficulty
  };
}

function buildMatchShotMap(events: any[], ctx: any) {
  const activeGk: Record<"home" | "away", string | null> = { home: null, away: null };
  const gkMeta: Record<string, { id: string; name: string; side: "home" | "away"; shotsFaced: number; saves: number; goalsConceded: number; heroSaves: number; hardSaves: number; routineSaves: number; xgFaced: number; psxgFaced: number; zoneSaves: { corners: number; center: number; top: number; low: number } }> = {};

  const ensureGk = (pid: string | null | undefined, side: "home" | "away") => {
    if (!pid) return null;
    if (!gkMeta[pid]) {
      gkMeta[pid] = {
        id: pid,
        name: ctx?.names?.[pid] || "Вратарь",
        side: (ctx?.pidSide?.[pid] === "home" || ctx?.pidSide?.[pid] === "away") ? ctx.pidSide[pid] : side,
        shotsFaced: 0,
        saves: 0,
        goalsConceded: 0,
        heroSaves: 0,
        hardSaves: 0,
        routineSaves: 0,
        xgFaced: 0,
        psxgFaced: 0,
        zoneSaves: { corners: 0, center: 0, top: 0, low: 0 }
      };
    }
    return gkMeta[pid];
  };

  for (const s of ["home", "away"] as const) {
    const starters = Array.isArray(ctx?.lineup?.[s]?.starters) ? ctx.lineup[s].starters : [];
    const gkPid = starters.find((pid: string) => ctx?.pos?.[pid] === "\u0412\u0420") || starters[0] || null;
    if (gkPid) {
      activeGk[s] = gkPid;
      if (ctx?.pos?.[gkPid] === "\u0412\u0420") ensureGk(gkPid, s);
    }
  }

  const shots: any[] = [];
  let open: { s: "home" | "away"; pid: string | null; xg: number; ev: any; isPenalty: boolean; isFreekick: boolean } | null = null;
  let pendingPenaltySide: "home" | "away" | null = null;
  let pendingPenaltyTime = -1;
  let lastFkSide: "home" | "away" | null = null;
  let lastFkTime = -1;

  const pushShot = (params: {
    idx: number;
    attSide: "home" | "away";
    shooterPid: string | null;
    gkPid: string | null;
    outcome: "goal" | "save" | "post" | "miss" | "blocked";
    shotEv: any;
    outcomeEv: any;
    xg: number;
    isPenalty: boolean;
    isFreekick: boolean;
  }) => {
    const evRef = params.outcomeEv || params.shotEv;
    const min = Number(evRef?.min ?? params.shotEv?.min ?? 0);
    const sec = Number(evRef?.sec ?? params.shotEv?.sec ?? 0);
    const defSide: "home" | "away" = params.attSide === "home" ? "away" : "home";
    const resolvedGkPid = params.gkPid || activeGk[defSide] || null;
    const spatial = inferShotSpatialData({
      shotEv: params.shotEv,
      outcomeEv: params.outcomeEv,
      outcome: params.outcome,
      idx: params.idx,
      min,
      sec,
      attSide: params.attSide,
      xg: params.xg,
      isPenalty: params.isPenalty,
      isFreekick: params.isFreekick
    });

    const shooterName = (params.shooterPid && ctx?.names?.[params.shooterPid])
      || (params.shotEv?.players?.[0])
      || (params.outcome !== "save" ? params.outcomeEv?.players?.[0] : params.outcomeEv?.players?.[1])
      || "Игрок";
    const gkName = (resolvedGkPid && ctx?.names?.[resolvedGkPid])
      || (params.outcome === "save" ? params.outcomeEv?.players?.[0] : null)
      || "Вратарь";

    const shotItem = {
      id: `sh_${params.idx}_${min}_${sec}`,
      min,
      sec,
      side: params.attSide,
      defSide,
      outcome: params.outcome,
      shooterId: params.shooterPid || null,
      shooterName,
      gkId: resolvedGkPid,
      gkName,
      xg: +__srvCtx.clamp(params.xg, 0.01, 0.96).toFixed(2),
      psxg: spatial.psxg,
      onTarget: spatial.onTarget,
      isPenalty: params.isPenalty,
      isFreekick: params.isFreekick,
      pitchX: spatial.pitchX,
      pitchY: spatial.pitchY,
      pitchZone: spatial.pitchZone,
      pitchZoneLabel: spatial.pitchZoneLabel,
      goalX: spatial.goalX,
      goalY: spatial.goalY,
      goalTarget: spatial.goalTarget,
      goalZoneLabel: spatial.goalZoneLabel,
      saveDifficulty: spatial.saveDifficulty,
      text: String(params.outcomeEv?.text || params.shotEv?.text || "").trim(),
      shotText: String(params.shotEv?.text || "").trim()
    };
    shots.push(shotItem);

    if (spatial.onTarget && resolvedGkPid) {
      const gkRec = ensureGk(resolvedGkPid, defSide);
      if (gkRec) {
        gkRec.shotsFaced++;
        gkRec.xgFaced = +(gkRec.xgFaced + shotItem.xg).toFixed(2);
        gkRec.psxgFaced = +(gkRec.psxgFaced + spatial.psxg).toFixed(2);
        if (params.outcome === "save") {
          gkRec.saves++;
          if (spatial.saveDifficulty === "heroic") gkRec.heroSaves++;
          else if (spatial.saveDifficulty === "hard") gkRec.hardSaves++;
          else gkRec.routineSaves++;
          if (Math.abs(spatial.goalX - 50) >= 14) gkRec.zoneSaves.corners++;
          else gkRec.zoneSaves.center++;
          if (spatial.goalY <= 40) gkRec.zoneSaves.top++;
          else if (spatial.goalY >= 64) gkRec.zoneSaves.low++;
        } else if (params.outcome === "goal") {
          gkRec.goalsConceded++;
        }
      }
    }
  };

  (Array.isArray(events) ? events : []).forEach((e, i) => {
    if (!e || Number(e.min) < 0) return;
    if (String(e.type || "").startsWith("pen_shootout")) return;
    const tSec = Number(e.min || 0) * 60 + Number(e.sec || 0);
    const s = e.team as "home" | "away" | string;
    const ok = s === "home" || s === "away";
    const sKey: "home" | "away" = s === "away" ? "away" : "home";
    const o: "home" | "away" = s === "home" ? "away" : "home";
    const p0 = e.pids?.[0] || null;
    const p1 = e.pids?.[1] || null;

    if (e.type === "sub" && ok) {
      if (p0 && (ctx?.pos?.[p0] === "\u0412\u0420" || p1 === activeGk[sKey])) {
        activeGk[sKey] = p0;
        ensureGk(p0, sKey);
      }
      return;
    }
    if ((e.type === "red" || e.type === "injury") && p0 && (p0 === activeGk.home || p0 === activeGk.away)) {
      const sd: "home" | "away" = (ctx?.pidSide?.[p0] === "home" || ctx?.pidSide?.[p0] === "away") ? ctx.pidSide[p0] : (p0 === activeGk.home ? "home" : "away");
      if (activeGk[sd] === p0) activeGk[sd] = null;
      return;
    }
    if (e.type === "var" && /отмен|не\s+назнач/i.test(String(e.text || ""))) {
      pendingPenaltySide = null;
      return;
    }
    if (e.type === "penalty" && ok) {
      pendingPenaltySide = s;
      pendingPenaltyTime = tSec;
      return;
    }
    if (e.type === "freekick" && ok) {
      lastFkSide = s;
      lastFkTime = tSec;
      return;
    }

    if (e.type === "shot" && ok) {
      if (open) {
        pushShot({
          idx: i,
          attSide: open.s,
          shooterPid: open.pid,
          gkPid: activeGk[open.s === "home" ? "away" : "home"],
          outcome: "blocked",
          shotEv: open.ev,
          outcomeEv: null,
          xg: open.xg,
          isPenalty: open.isPenalty,
          isFreekick: open.isFreekick
        });
      }
      const isPen = pendingPenaltySide === s && Math.abs(tSec - pendingPenaltyTime) <= 180;
      if (isPen) pendingPenaltySide = null;
      const isFk = !isPen && lastFkSide === s && Math.abs(tSec - lastFkTime) <= 25 && !/навес|подач|розыгрыш/i.test(String(e.text || ""));
      open = {
        s,
        pid: p0,
        xg: Number(e.xg) || (isPen ? 0.76 : 0.08),
        ev: e,
        isPenalty: isPen,
        isFreekick: isFk
      };
      return;
    }

    if (e.type === "goal" && ok) {
      const isPen = open ? open.isPenalty : (pendingPenaltySide === s && Math.abs(tSec - pendingPenaltyTime) <= 180);
      if (isPen) pendingPenaltySide = null;
      const isFk = open ? open.isFreekick : (!isPen && lastFkSide === s && Math.abs(tSec - lastFkTime) <= 25 && !/навес|подач|розыгрыш/i.test(String(e.text || "")));
      pushShot({
        idx: i,
        attSide: open ? open.s : s,
        shooterPid: open?.pid || p0,
        gkPid: activeGk[o],
        outcome: "goal",
        shotEv: open?.ev || null,
        outcomeEv: e,
        xg: open ? open.xg : (Number(e.xg) || (isPen ? 0.76 : 0.30)),
        isPenalty: isPen,
        isFreekick: isFk
      });
      open = null;
      return;
    }

    if (e.type === "save" && ok) {
      let gkPid = (p0 && ctx?.pos?.[p0] === "\u0412\u0420") ? p0 : (p1 && ctx?.pos?.[p1] === "\u0412\u0420") ? p1 : activeGk[sKey];
      if (!gkPid) gkPid = activeGk[sKey];
      const shooterPid = open?.pid || ((p1 && p1 !== gkPid && ctx?.pos?.[p1] !== "\u0412\u0420") ? p1 : (p0 && p0 !== gkPid && ctx?.pos?.[p0] !== "\u0412\u0420" ? p0 : null));
      const isPen = open ? open.isPenalty : (pendingPenaltySide === o && Math.abs(tSec - pendingPenaltyTime) <= 180);
      if (isPen) pendingPenaltySide = null;
      const isFk = open ? open.isFreekick : (!isPen && lastFkSide === o && Math.abs(tSec - lastFkTime) <= 25);
      pushShot({
        idx: i,
        attSide: open ? open.s : o,
        shooterPid,
        gkPid,
        outcome: "save",
        shotEv: open?.ev || null,
        outcomeEv: e,
        xg: open ? open.xg : (Number(e.xg) || (isPen ? 0.76 : 0.14)),
        isPenalty: isPen,
        isFreekick: isFk
      });
      open = null;
      return;
    }

    if ((e.type === "miss" || e.type === "post") && ok) {
      const isPen = open ? open.isPenalty : (pendingPenaltySide === s && Math.abs(tSec - pendingPenaltyTime) <= 180);
      if (isPen) pendingPenaltySide = null;
      const isFk = open ? open.isFreekick : (!isPen && lastFkSide === s && Math.abs(tSec - lastFkTime) <= 25);
      pushShot({
        idx: i,
        attSide: open ? open.s : s,
        shooterPid: open?.pid || p0,
        gkPid: activeGk[o],
        outcome: e.type,
        shotEv: open?.ev || null,
        outcomeEv: e,
        xg: open ? open.xg : (Number(e.xg) || (isPen ? 0.76 : 0.06)),
        isPenalty: isPen,
        isFreekick: isFk
      });
      open = null;
      return;
    }

    if (e.type === "own_goal") {
      if (open) {
        pushShot({
          idx: i,
          attSide: open.s,
          shooterPid: open.pid,
          gkPid: activeGk[open.s === "home" ? "away" : "home"],
          outcome: "blocked",
          shotEv: open.ev,
          outcomeEv: null,
          xg: open.xg,
          isPenalty: open.isPenalty,
          isFreekick: open.isFreekick
        });
        open = null;
      }
      return;
    }
  });

  const trailingOpen = open as { s: "home" | "away"; pid: string | null; xg: number; ev: any; isPenalty: boolean; isFreekick: boolean } | null;
  if (trailingOpen) {
    pushShot({
      idx: (events?.length || 0),
      attSide: trailingOpen.s,
      shooterPid: trailingOpen.pid,
      gkPid: activeGk[trailingOpen.s === "home" ? "away" : "home"],
      outcome: "blocked",
      shotEv: trailingOpen.ev,
      outcomeEv: null,
      xg: trailingOpen.xg,
      isPenalty: trailingOpen.isPenalty,
      isFreekick: trailingOpen.isFreekick
    });
  }

  const gkBySide: Record<"home" | "away", any[]> = { home: [], away: [] };
  for (const g of Object.values(gkMeta)) {
    const side = g.side === "away" ? "away" : "home";
    const savePct = g.shotsFaced > 0 ? Math.round((g.saves / g.shotsFaced) * 100) : 100;
    const goalsPrevented = +(g.psxgFaced - g.goalsConceded).toFixed(2);
    gkBySide[side].push({ ...g, savePct, goalsPrevented });
  }
  for (const s of ["home", "away"] as const) {
    gkBySide[s].sort((a, b) => b.shotsFaced - a.shotsFaced || b.saves - a.saves);
  }

  const zonesBySide = {
    home: { sixYard: 0, box: 0, outside: 0, setPiece: 0 },
    away: { sixYard: 0, box: 0, outside: 0, setPiece: 0 }
  };
  for (const sh of shots) {
    const zb = zonesBySide[sh.side as "home" | "away"];
    if (!zb) continue;
    if (sh.isPenalty || sh.isFreekick) zb.setPiece++;
    else if (sh.pitchZone === "six_yard") zb.sixYard++;
    else if (String(sh.pitchZone || "").startsWith("outside")) zb.outside++;
    else zb.box++;
  }

  return {
    shots,
    goalkeepers: gkBySide,
    zones: zonesBySide
  };
}

function computeStats(events: any[], ctx: any, opts: any = null) {
  const mk = () => ({ g: 0, sh: 0, sot: 0, xg: 0, fo: 0, co: 0, yc: 0, rc: 0, staffYc: 0, staffRc: 0, tk: 0, sv: 0, off: 0, penF: 0, penA: 0, refF: 0, refA: 0, sub: 0 });
  const t: Record<string, ReturnType<typeof mk>> = { home: mk(), away: mk() }, P: Record<string, any> = {}, posT: Record<string, number> = { home: 0, away: 0 };
  const staffCards: Array<{ side: string; teamId: string; person: string; role: string; type: string; min: number }> = [];
  const pl = (pid: any): any => {
    if (!pid) return {};
    return P[pid] ||= { id: pid, n: ctx.names[pid], t: ctx.pidTeam[pid], side: ctx.pidSide[pid], min: 0, g: 0, a: 0, og: 0, yc: 0, rc: 0, tk: 0, sv: 0, sh: 0, xg: 0, ff: 0, fa: 0, cs: 0 };
  };
  const start: Record<string, number> = {}, end: Record<string, number> = {}, subbedInPids = /* @__PURE__ */ new Set<string>();
  for (const s of ["home", "away"]) {
    for (const pid of ctx.lineup[s].starters) start[pid] = 0;
  }
  const ftEv = events.find((x: any) => x.type === "fulltime");
  const isFinal = Boolean(ftEv || opts?.final);
  let maxPositiveMin = 0;
  let hasStarted = false;
  for (const ev of events) {
    const evMin = Number(ev?.min);
    if (Number.isFinite(evMin) && evMin >= 0) {
      if (evMin > maxPositiveMin) maxPositiveMin = evMin;
      hasStarted = true;
    }
    if (ev?.type === "kickoff") hasStarted = true;
  }
  const schedMin = Math.max(5, Number(ctx?.matchFormat?.totalMinutes || 90));
  const lastMin = ftEv
    ? Math.max(schedMin, Number(ftEv.min) || schedMin)
    : isFinal
      ? Math.max(schedMin, maxPositiveMin)
      : (hasStarted ? maxPositiveMin : 0);
  const POSS_BASE_WEIGHT: Record<string, number> = {
    possession: 18,
    dribble: 13,
    pass: 12,
    corner: 9,
    freekick: 9,
    tackle: 7,
    shot: 6
  };
  const ACTIVE_POSS_TYPES = /* @__PURE__ */ new Set(["possession", "pass", "dribble", "corner", "freekick"]);
  const STOPPAGE_TYPES = /* @__PURE__ */ new Set(["halftime", "fulltime", "var", "injury", "cooling_break", "kit_issue", "incident"]);
  let open: { s: string; pid: any } | null = null;
  events.forEach((e: any, i: number) => {
    const s = String(e.team || ""), o = s === "home" ? "away" : "home", ok = s === "home" || s === "away", T = ok ? t[s] : null, To = ok ? t[o] : null;
    if (ok && POSS_BASE_WEIGHT[e.type] && T) {
      posT[s] += POSS_BASE_WEIGHT[e.type];
      const nxEv = events[i + 1];
      if (nxEv && ACTIVE_POSS_TYPES.has(e.type) && !STOPPAGE_TYPES.has(nxEv.type)) {
        const dt = (Number(nxEv.min || 0) * 60 + Number(nxEv.sec || 0)) - (Number(e.min || 0) * 60 + Number(e.sec || 0));
        if (dt > 0) posT[s] += __srvCtx.clamp(dt, 2, 22);
      }
    }
    const p0 = e.pids?.[0], p1 = e.pids?.[1];
    switch (e.type) {
      case "shot":
        if (ok && T) {
          T.sh++;
          T.xg += e.xg || 0.08;
          open = { s, pid: p0 };
          const x = pl(p0);
          if (x.sh !== void 0) {
            x.sh++;
            x.xg += e.xg || 0.08;
          }
        }
        break;
      case "penalty":
        if (ok && T && To) {
          T.penF++;
          To.penA++;
        }
        break;
      case "goal":
        if (ok && T) {
          T.g++;
          T.sot++;
          if (!open) {
            T.sh++;
            T.xg += 0.3;
          }
          pl(p0).g++;
          if (p1) pl(p1).a++;
          if (!open && p0) {
            pl(p0).sh++;
          }
        }
        open = null;
        break;
      case "own_goal":
        if (ok && T) {
          T.g++;
          const ogPid = [p0, p1].find((pid) => pid && ctx?.pidSide?.[pid] === o) || p0;
          if (ogPid) {
            const px = pl(ogPid);
            if (px.og !== void 0) px.og++;
          }
        }
        open = null;
        break;
      case "save":
        if (ok && T && To) {
          T.sv++;
          if (!open) {
            To.sh++;
            To.xg += 0.1;
          }
          To.sot++;
          let gkPid = (p0 && ctx.pos?.[p0] === "ВР") ? p0 : (p1 && ctx.pos?.[p1] === "ВР") ? p1 : null;
          if (!gkPid) {
            const activeGk = Object.keys(start).find((pid) => ctx.pidSide?.[pid] === s && ctx.pos?.[pid] === "ВР" && end[pid] === void 0);
            if (activeGk) gkPid = activeGk;
          }
          if (gkPid) pl(gkPid).sv++;
          const shooterPid = (p1 && p1 !== gkPid && ctx.pos?.[p1] !== "ВР") ? p1 : (p0 && p0 !== gkPid && ctx.pos?.[p0] !== "ВР" ? p0 : null);
          if (!open && shooterPid) pl(shooterPid).sh++;
        }
        open = null;
        break;
      case "miss":
      case "post":
        if (ok && T && !open) {
          T.sh++;
          T.xg += 0.05;
          if (p0) pl(p0).sh++;
        }
        open = null;
        break;
      case "foul":
        if (ok && T) {
          T.fo++;
          if (p0) pl(p0).ff++;
          if (p1) pl(p1).fa++;
        }
        break;
      case "yellow":
        if (ok && T) {
          T.yc++;
          if (p0) {
            const px = pl(p0);
            px.yc++;
            if (e.benchCard || (start[p0] === void 0 && !subbedInPids.has(p0))) px.benchCard = true;
          } else if (e.person) {
            T.staffYc++;
            staffCards.push({ side: s, teamId: ctx?.sides?.[s]?.id || "", person: e.person, role: e.role || "staff", type: "yellow", min: Number(e.min) || 0 });
          }
        }
        break;
      case "red":
        if (ok && T) {
          T.rc++;
          if (p0) {
            const px = pl(p0);
            px.rc++;
            if (e.benchCard || (start[p0] === void 0 && !subbedInPids.has(p0))) {
              px.benchCard = true;
            } else {
              end[p0] = e.min;
            }
          } else if (e.person) {
            T.staffRc++;
            staffCards.push({ side: s, teamId: ctx?.sides?.[s]?.id || "", person: e.person, role: e.role || "staff", type: "red", min: Number(e.min) || 0 });
          }
        }
        break;
      case "corner":
        if (ok && T) T.co++;
        break;
      case "offside":
        if (ok && T) T.off++;
        break;
      case "tackle":
        if (ok && T) {
          T.tk++;
          if (p0) pl(p0).tk++;
        }
        break;
      case "ref_error":
        if (ok && T && To) {
          T.refF++;
          To.refA++;
        }
        break;
      case "sub":
        if (ok && T) {
          T.sub++;
          if (p1) end[p1] = e.min;
          if (p0) {
            start[p0] = e.min;
            subbedInPids.add(p0);
            if (P[p0]) delete P[p0].benchCard;
          }
        }
        break;
    }
  });
  for (const pid of Object.keys(start)) {
    const x = pl(pid);
    const rawMin = Math.max(0, (end[pid] ?? lastMin) - start[pid]);
    x.min = subbedInPids.has(pid) ? Math.max(1, rawMin) : rawMin;
    x.started = !subbedInPids.has(pid) && start[pid] === 0;
  }
  for (const side of ["home", "away"]) {
    const conc = t[side === "home" ? "away" : "home"].g;
    if (conc === 0 && (isFinal || lastMin >= Math.round(schedMin * 0.66))) {
      for (const pid of Object.keys(start)) {
        if (ctx.pidSide[pid] === side && ctx.pos[pid] === "\u0412\u0420" && end[pid] === void 0) pl(pid).cs = 1;
      }
    }
  }
  for (const side of ["home", "away"]) t[side].xg = +t[side].xg.toFixed(2);
  for (const x of Object.values(P) as any[]) x.xg = +x.xg.toFixed(2);
  const tot = posT.home + posT.away;
  const rawHomePoss = tot > 0 ? Math.round(posT.home / tot * 100) : 50;
  const poss = [tot > 0 ? __srvCtx.clamp(rawHomePoss, 18, 82) : 50];
  poss.push(100 - poss[0]);
  const shotMap = buildMatchShotMap(events, ctx);
  return { teams: t, players: P, poss, staffCards, shotMap };
}

function buildLiveStatsPayload(m: any, f: any) {
  if (!m || !f || !m.ctx) return {};
  const evSlice = m.events.slice(0, f.pos);
  const rawStats = computeStats(evSlice, m.ctx, { final: false });
  const cleanPlayers: Record<string, any> = {};
  for (const [pid, ps] of Object.entries(rawStats.players || {}) as any[]) {
    const { maxSpeed: _drop, ...rest } = ps || {};
    const pPos = m.ctx?.pos?.[pid] || __srvCtx.player(pid)?.pos || rest.pos;
    cleanPlayers[pid] = { ...rest, sv: pPos === "\u0412\u0420" ? (rest.sv || 0) : 0 };
  }
  const stats = { ...rawStats, players: cleanPlayers };
  const rawRatings = __srvCtx.computeMatchRatings({ ...m, events: evSlice, stats }, f, __srvCtx.tn(f.home), __srvCtx.tn(f.away));
  const ratingsList = rawRatings.map((r: any) => {
    const { maxSpeed: _drop, ...rest } = r || {};
    const rPos = rest.pos || __srvCtx.player(rest.playerId || rest.id)?.pos;
    return { ...rest, saves: rPos === "\u0412\u0420" ? (rest.saves || 0) : 0 };
  });
  return {
    stats,
    ratings: Object.fromEntries(ratingsList.map((r: any) => [r.playerId || r.id, r]))
  };
}

var live: Record<string, { clients: Set<any> }> = {};

var timers: Record<string, ReturnType<typeof setTimeout>> = {};

var fullSim = (_f: any) => true;

var AUTO_COMPS = /* @__PURE__ */ new Set(["rpl", "fnl", "cup", "supercup", "playoff", "playoff_rpl_fnl", "friendly_match", "national", "national_u21"]);

var isMediaFx = (f: any) => String(f.comp || "").startsWith("media") || String(f.playoffTieId || "").startsWith("media");

var isAutoFx = (f: any) => (AUTO_COMPS.has(f.comp) || __srvCtx.isTournamentCompId(f.comp)) && !isMediaFx(f);

var isLightFx = (f: any) => !isAutoFx(f) && (/^(2la|2lb|media)/.test(String(f.comp || "")) || isMediaFx(f));

var AI_MAX_LATE_MS = 6 * 36e5;

var queue: Array<{ id: string; manual: boolean }> = [];

var running = 0;

var STAFF_ROLE_LIST = ["head", "assistant", "gk", "fitness", "set_pieces", "attack", "analyst", "doctor"];

var REQUIRED_STAFF_ROLES = ["head", "assistant", "gk", "fitness", "doctor"];

var KNOCKOUT_COMPS = ["cup", "supercup", "playoff"];

function systemReadinessProblems(f: any, tid: string, _side?: "home" | "away") {
  const out: string[] = [];
  if (!f) return out;
  const minPlayers = __srvCtx.resolveMinMatchPlayers ? __srvCtx.resolveMinMatchPlayers(f) : (f?.noRestrictions ? 1 : 11);
  if (!tid || !__srvCtx.team(tid)) {
    out.push("команда не найдена в базе");
    return out;
  }
  if (__srvCtx.isIntraSquad(f)) {
    const intraPool = __srvCtx.intraSquadClubPlayers(tid).filter((p) => p && (f.noRestrictions || (__srvCtx.isAvail(p, f.date, f.comp, tid) && !__srvCtx.loanBusyWith(p.id, f.date, tid))));
    const uniqCount = new Set(intraPool.map((p) => p.id)).size;
    const minIntra = f.noRestrictions ? 2 : minPlayers * 2;
    if (uniqCount < minIntra) {
      out.push(`недостаточно доступных игроков в базе для спарринга (${uniqCount} из ${minIntra})`);
    }
    return out;
  }
  const ntType = __srvCtx.ntTypeOfTid(tid);
  const tmObj = __srvCtx.team(tid);
  if (ntType || tmObj?.nationalForeign) {
    // Check current national team pool (after optional ensure in auto-start/buildCtx)
    const sqAvail = __srvCtx.squadOf(tid).filter((p) => p && (f.noRestrictions || __srvCtx.isAvail(p, f.date, f.comp, tid)));
    if (sqAvail.length > 0 && sqAvail.length < minPlayers) {
      out.push(`недостаточно доступных игроков сборной (${sqAvail.length} из ${minPlayers})`);
    } else if (sqAvail.length === 0 && (!Array.isArray(__srvCtx.db?.players) || __srvCtx.db.players.length < minPlayers)) {
      out.push(`база игроков не подключена или пуста (нужно минимум ${minPlayers} игроков)`);
    }
    return out;
  }
  const dbRoster = __srvCtx.rosterOf(tid);
  const availRoster = f.noRestrictions
    ? dbRoster
    : dbRoster.filter((p) => p && __srvCtx.isAvail(p, f.date, f.comp, tid) && !__srvCtx.loanBusyWith(p.id, f.date, tid));
  if (availRoster.length < minPlayers) {
    out.push(`в базе недостаточно доступных игроков команды (${availRoster.length} из ${minPlayers})`);
  }
  return out;
}

function techProblems(f: any, tid: string, side?: "home" | "away") {
  const out: string[] = [];
  if (f?.noRestrictions) return out;
  if (!tid || !__srvCtx.team(tid)) return out;
  if (!__srvCtx.isClubOwned(tid)) return out;
  const minPlayers = __srvCtx.resolveMinMatchPlayers ? __srvCtx.resolveMinMatchPlayers(f) : 11;
  if (__srvCtx.isIntraSquad(f)) {
    const uniqCount = new Set(__srvCtx.intraSquadClubPlayers(tid).map((p) => p.id)).size;
    if (uniqCount < minPlayers * 2) out.push(`недостаточно игроков в команде для спарринга (нужно минимум ${minPlayers * 2})`);
  } else {
    // Only evaluate missing squad registration as an owner tech-defeat problem when the club actually has players in DB
    const dbRoster = __srvCtx.rosterOf(tid);
    const hasReadyRosterInDb = __srvCtx.ntTypeOfTid(tid) || dbRoster.filter((p) => p && __srvCtx.isAvail(p, f.date, f.comp, tid)).length >= minPlayers;
    if (hasReadyRosterInDb) {
      const regAvail = __srvCtx.squadOf(tid).filter((p) => p && __srvCtx.isAvail(p, f.date, f.comp, tid) && !__srvCtx.loanBusyWith(p.id, f.date, tid));
      if ((!__srvCtx.ntTypeOfTid(tid) && !__srvCtx.db.squads[tid]) || regAvail.length < minPlayers) {
        out.push("\u043D\u0435 \u043F\u043E\u0434\u0430\u043D\u0430 \u0437\u0430\u044F\u0432\u043A\u0430");
      }
    }
  }
  const miss = REQUIRED_STAFF_ROLES.filter((r) => !__srvCtx.hasStaffRole(tid, r));
  if (miss.length) out.push(`\u043D\u0435 \u0443\u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u043E\u0432\u0430\u043D \u0442\u0440\u0435\u043D\u0435\u0440\u0441\u043A\u0438\u0439 \u0448\u0442\u0430\u0431 (\u043D\u0435\u0442: ${miss.map((r) => __srvCtx.STAFF_ROLES[r]?.title || r).join(", ")})`);
  if (!__srvCtx.db.lineups[__srvCtx.lineupKey(f, tid, side)]) out.push("\u043D\u0435 \u043F\u043E\u0434\u0430\u043D \u0441\u043E\u0441\u0442\u0430\u0432 \u043D\u0430 \u043C\u0430\u0442\u0447");
  const travelCheck = isAwayOrTravelFixture(__srvCtx.getLogisticsCtx(), f, tid);
  if (travelCheck.needsTravel && !__srvCtx.db.awayLogistics?.[`${f.id}:${tid}`]?.confirmedAt) {
    out.push("не организован выезд на матч (неявка команды)");
  }
  return out;
}

var OWNER_STALE_MS = 24e4;
var activeGenTokens = /* @__PURE__ */ new Set<string>();
var claimingIds = /* @__PURE__ */ new Set<string>();

function isOwnedByOtherInstance(f: any) {
  if (!__srvCtx.pgActive || !f || !f._ownerId || f._ownerId === __srvCtx.INSTANCE_ID) return false;
  return Date.now() - Number(f._ownerAt || 0) < OWNER_STALE_MS;
}

function syncFixtureFromRemote(f: any, remote: any) {
  if (!f || !remote || typeof remote !== "object") return;
  for (const k of ["status", "hg", "ag", "final", "pen", "st", "pos", "hold", "motm", "err", "note", "fallback", "aiCalls", "genProgress", "_ownerId", "_ownerAt"]) {
    if (remote[k] !== void 0) f[k] = remote[k];
  }
  __srvCtx.pgMarkFixtureSynced(f.id, f);
}

function enqueue(id: string, force = false, manual = true) {
  const f = __srvCtx.fx(id);
  if (!f || f.status !== "scheduled") return;
  if (__srvCtx.getSeasonBreakBlockReason(f)) return;
  if (isOwnedByOtherInstance(f)) return;
  if (queue.some((j) => j.id === id)) return;
  if (f.comp === "national" || f.comp === "national_u21") {
    const ntType = f.ntTeamType === "u21" || f.comp === "national_u21" ? "u21" : "main";
    __srvCtx.ensureRussiaNationalSquadForSim?.(ntType);
    const homeTeam = __srvCtx.team(f.home);
    const awayTeam = __srvCtx.team(f.away);
    if (homeTeam?.nationalForeign) __srvCtx.ensureForeignNationalTeam?.(homeTeam.name, ntType === "u21");
    if (awayTeam?.nationalForeign) __srvCtx.ensureForeignNationalTeam?.(awayTeam.name, ntType === "u21");
  }
  // Never run LLM or trigger 0:3 tech-defeat when DB roster / data is missing (< MIN_MATCH_PLAYERS)
  const sysPr = {
    home: systemReadinessProblems(f, f.home, "home"),
    away: systemReadinessProblems(f, f.away, "away")
  };
  if (sysPr.home.length || sysPr.away.length) {
    const parts: string[] = [];
    if (sysPr.home.length) parts.push(`${__srvCtx.sideDisplayName(f, "home")}: ${sysPr.home.join(", ")}`);
    if (sysPr.away.length) parts.push(`${__srvCtx.sideDisplayName(f, "away")}: ${sysPr.away.join(", ")}`);
    f.err = `Невозможно запустить генерацию (нет данных/игроков в БД): ${parts.join(" · ")}`;
    if (!manual) f.noAuto = true;
    __srvCtx.save("fixtures");
    return;
  }
  if (!force && __srvCtx.isTechDefeatEnabledForFixture(f)) {
    if (manual || Date.now() >= __srvCtx.realAt(f).getTime()) {
      const pr = { home: techProblems(f, f.home, "home"), away: techProblems(f, f.away, "away") };
      if (pr.home.length || pr.away.length) {
        const applied = __srvCtx.applyTechDefeat(f, pr);
        if (!applied && !manual) {
          f.noAuto = true;
          __srvCtx.save("fixtures");
        }
        return;
      }
    } else {
      const pr = { home: techProblems(f, f.home, "home"), away: techProblems(f, f.away, "away") };
      if (pr.home.length || pr.away.length) {
        return;
      }
    }
  }
  f.status = "queued";
  f.err = "";
  if (manual) {
    f.autoRetries = 0;
    f.autoRetryAt = 0;
    f.noAuto = false;
  }
  if (!__srvCtx.pgActive) __srvCtx.save("fixtures");
  queue.push({ id, manual });
  pumpQ();
}

function pumpQ() {
  while (running < (+__srvCtx.db.settings.aiParallel || 2) && queue.length) {
    running++;
    const job = queue.shift()!;
    runMatch(job.id, { manual: job.manual }).catch((e) => console.error("runMatch", e)).finally(() => {
      running--;
      pumpQ();
    });
  }
}

async function runMatch(id: string, opts: { manual?: boolean } = {}) {
  const f = __srvCtx.fx(id);
  if (!f) return;
  if (__srvCtx.getSeasonBreakBlockReason(f)) {
    if (f.status === "queued") {
      f.status = "scheduled";
      __srvCtx.save("fixtures");
    }
    return;
  }
  if (f.status !== "scheduled" && f.status !== "queued") return;
  if (__srvCtx.pgActive) {
    claimingIds.add(id);
    let claim: any;
    try {
      claim = await __srvCtx.pgTryClaimFixture(id, __srvCtx.INSTANCE_ID, { allowStatuses: ["scheduled", "queued"], staleMs: OWNER_STALE_MS });
    } finally {
      claimingIds.delete(id);
    }
    if (!claim.claimed) {
      if (claim.remote) {
        syncFixtureFromRemote(f, claim.remote);
        if (claim.remote.status === "done") {
          const rm = await __srvCtx.pgFetchMatch(id);
          if (rm) __srvCtx.mcache.set(id, rm);
          __srvCtx.invalidateAgg();
        }
      }
      return;
    }
  }
  const curBefore = __srvCtx.fx(id);
  if (!curBefore || curBefore.status === "done" || curBefore.status === "live") return;
  const priorAiCalls = Number(f.aiCalls || 0);
  const genStartedAt = Date.now();
  const genToken = __srvCtx.uid();
  f._genToken = genToken;
  f._ownerId = __srvCtx.INSTANCE_ID;
  f._ownerAt = Date.now();
  f.status = "generating";
  f.err = "";
  f.hold = null;
  activeGenTokens.add(genToken);
  persistFixtureFast(f);
  const mfForCap = __srvCtx.resolveMatchFormat(f);
  const tbForCap = __srvCtx.resolveMatchTieBreakerRule(f);
  const baseCap = +__srvCtx.db.settings.maxAiCalls || 12;
  const minCapNeeded = mfForCap.periodsCount + (tbForCap.hasExtraTime ? tbForCap.extraPeriodsCount + 2 : 0) + 4;
  const store = { ai: true, calls: 0, cap: Math.max(baseCap, minCapNeeded) };
  const heartbeatTimer = setInterval(() => {
    const cf = __srvCtx.fx(id);
    if (!cf || cf._genToken !== genToken || cf.status !== "generating") return;
    const nowBeat = Date.now();
    cf._ownerAt = nowBeat;
    if (cf.genProgress && typeof cf.genProgress === "object") {
      cf.genProgress = { ...cf.genProgress, updatedAt: nowBeat };
    } else {
      cf.genProgress = {
        upToMin: 0,
        totalMin: mfForCap.totalMinutes || 90,
        completedChunks: 0,
        totalChunks: mfForCap.periodsCount || 2,
        nextFromMin: 1,
        updatedAt: nowBeat
      };
    }
    if (__srvCtx.pgActive) __srvCtx.pgRefreshOwner(id, __srvCtx.INSTANCE_ID);
  }, 25e3);
  heartbeatTimer.unref?.();
  try {
  await __srvCtx.aiCtx.run(store, async () => {
    const stillValid = () => {
      const cf = __srvCtx.fx(id);
      return !!cf && cf._genToken === genToken && cf.status === "generating";
    };
    let aiCallsBase = 0;
    try {
      const light = isLightFx(f);
      const maybeSaved = !light && ((f.genProgress?.upToMin || 0) > 0 || __srvCtx.mcache.has(id) || !__srvCtx.pgActive)
        ? await __srvCtx.ensureMatch(id, true)
        : null;
      if (!stillValid()) return;
      const savedTotalMin = maybeSaved?.ctx?.matchFormat?.totalMinutes || __srvCtx.resolveMatchFormat(f).totalMinutes || 90;
      const canResumeCp = Boolean(
        !light &&
        maybeSaved &&
        maybeSaved.partial === true &&
        maybeSaved.ctx &&
        maybeSaved.ctx.sides?.home?.id === f.home &&
        maybeSaved.ctx.sides?.away?.id === f.away &&
        Array.isArray(maybeSaved.events) &&
        maybeSaved.events.length > 0 &&
        Number(maybeSaved.upToMin) > 0 &&
        Number(maybeSaved.upToMin) < savedTotalMin
      );
      const savedCp = canResumeCp && maybeSaved ? maybeSaved : null;
      const ctx = savedCp ? savedCp.ctx : await __srvCtx.buildCtx(f);
      if (!stillValid()) return;
      let events = savedCp ? savedCp.events.slice() : [];
      let note = savedCp ? String(savedCp.note || "") : "";
      let fallback = savedCp ? !!savedCp.fallback : false;
      let lightStats = null;
      let energyReport: any = savedCp ? (savedCp.energyReport || null) : null;
      let refereeReport: any = savedCp ? (__srvCtx.normalizeJudgeEvalPayload(savedCp.refereeReport) || null) : null;
      let varReport: any = savedCp ? (__srvCtx.normalizeJudgeEvalPayload(savedCp.varReport, { allowAvar: true }) || null) : null;
      let assistantsReport: any = savedCp ? (__srvCtx.normalizeJudgeEvalPayload(savedCp.assistantsReport, { maxSummaryLen: 260 }) || null) : null;
      let upToMin = savedCp ? (Number(savedCp.upToMin) || 0) : 0;
      aiCallsBase = savedCp ? Number(savedCp.aiCalls || priorAiCalls || 0) : 0;
      f.aiCalls = aiCallsBase;
      if (!canResumeCp && f.genProgress) {
        f.genProgress = null;
      }
      if (light) {
        const r = await genLight(ctx);
        events = r.events;
        lightStats = r.stats;
        note = r.note;
        energyReport = r.energyReport || null;
        refereeReport = r.refereeReport || null;
        varReport = r.varReport || null;
        fallback = !!r.fallback;
      } else {
        const mf = ctx.matchFormat || __srvCtx.resolveMatchFormat(f);
        const totalMin = mf.totalMinutes || 90;
        const periods = __srvCtx.buildMatchFormatPeriods(mf, false);
        const onSegmentSuccess = async (seg: { a: number; b: number; events: any[]; note: string; fallback?: boolean; energyReport?: any; refereeReport?: any; varReport?: any; assistantsReport?: any }) => {
          if (!stillValid()) return;
          events = events.concat(seg.events);
          note = seg.note;
          if (seg.energyReport) energyReport = seg.energyReport;
          if (seg.refereeReport) refereeReport = seg.refereeReport;
          if (seg.varReport) varReport = seg.varReport;
          if (seg.assistantsReport) assistantsReport = seg.assistantsReport;
          fallback = fallback || !!seg.fallback;
          upToMin = Math.max(upToMin, Number(seg.b) || 0);
          const totalCalls = aiCallsBase + store.calls;
          f.aiCalls = totalCalls;
          if (upToMin < totalMin) {
            f.genProgress = {
              upToMin,
              totalMin,
              completedChunks: periods.filter(([, pb]) => pb <= upToMin).length,
              totalChunks: periods.length,
              nextFromMin: upToMin + 1,
              updatedAt: Date.now()
            };
            await __srvCtx.putMatchNow(id, {
              partial: true,
              version: 1,
              upToMin,
              events,
              ctx,
              note,
              fallback,
              energyReport,
              refereeReport,
              varReport,
              assistantsReport,
              aiCalls: totalCalls,
              updatedAt: Date.now()
            });
            persistFixtureFast(f);
          }
        };
        for (let idx = 0; idx < periods.length; idx++) {
          const [a2, b] = periods[idx];
          if (!stillValid()) return;
          if (b <= upToMin) continue;
          const segStart = a2 <= upToMin ? upToMin + 1 : a2;
          if (segStart > b) continue;
          f._ownerAt = Date.now();
          __srvCtx.pgRefreshOwner(id, __srvCtx.INSTANCE_ID);
          await genPeriod(segStart, b, ctx, events, note, 0, onSegmentSuccess, { partNum: idx + 1, totalParts: periods.length });
        }
        const [regH, regA] = rescore(events);
        const tieRule = ctx.tieBreakerRule || __srvCtx.resolveMatchTieBreakerRule(f);
        if (regH === regA && tieRule.hasExtraTime && stillValid()) {
          events = prepareEventsForExtraTime(events, totalMin, tieRule);
          const etCtx = buildExtraTimeContext(ctx, tieRule, totalMin);
          const etPeriods = buildExtraTimePeriods(totalMin, tieRule);
          const preEtLen = events.length;
          ctx.playedExtraTime = true;
          ctx.regularTotalMinutes = totalMin;
          ctx.extraTotalMinutes = tieRule.extraTotalMinutes;
          for (const [etA, etB] of etPeriods) {
            if (!stillValid()) return;
            f._ownerAt = Date.now();
            __srvCtx.pgRefreshOwner(id, __srvCtx.INSTANCE_ID);
            await genPeriod(etA, etB, etCtx, events, note, 0, async (seg) => {
              if (!stillValid()) return;
              events = events.concat(seg.events);
              note = seg.note;
              if (seg.energyReport) energyReport = seg.energyReport;
              if (seg.refereeReport) refereeReport = seg.refereeReport;
              if (seg.varReport) varReport = seg.varReport;
              fallback = fallback || !!seg.fallback;
              f.aiCalls = aiCallsBase + store.calls;
            });
            if (tieRule.goldenGoal && events.slice(preEtLen).some((x) => x.type === "goal" || x.type === "own_goal")) {
              break;
            }
          }
          if (etCtx.chosenScenario) ctx.chosenScenario = etCtx.chosenScenario;
          if (etCtx.voiceContinuityNote) ctx.voiceContinuityNote = etCtx.voiceContinuityNote;
          if (etCtx.halftimeAdjustments) ctx.halftimeAdjustments = etCtx.halftimeAdjustments;
          if (etCtx.halftimeDigest) ctx.halftimeDigest = etCtx.halftimeDigest;
          if (etCtx._interviewsPart2) ctx._interviewsPart2 = etCtx._interviewsPart2;
          if (etCtx._matchRatingsData) ctx._matchRatingsData = etCtx._matchRatingsData;
          if (![...events].reverse().some((x) => x.type === "fulltime")) {
            const lastEtMin = events.length ? Number(events[events.length - 1].min) || (totalMin + tieRule.extraTotalMinutes) : (totalMin + tieRule.extraTotalMinutes);
            events.push({ min: Math.max(totalMin + tieRule.extraTotalMinutes, lastEtMin), sec: 59, team: "none", type: "fulltime", players: [], pids: [], text: "Свисток об окончании дополнительного времени!" });
          }
        }
      }
      if (!stillValid()) return;
      events.forEach((e, i) => e.i = i);
      const [h, a] = rescore(events);
      f.aiCalls = aiCallsBase + store.calls;
      f.err = "";
      f.genProgress = null;
      f.autoRetries = 0;
      f.autoRetryAt = 0;
      f.final = [h, a];
      f.hg = 0;
      f.ag = 0;
      f.pos = 0;
      f.fallback = !!fallback;
      f._ownerId = __srvCtx.INSTANCE_ID;
      f._ownerAt = Date.now();
      let interviews: any = null;
      try {
        if (!light) {
          const assembled = __srvCtx.assembleMatchInterviewsFromParts({
            fixture: f,
            events,
            ctx,
            part1: ctx._interviewsPart1,
            part2: ctx._interviewsPart2,
            ratingsData: ctx._matchRatingsData,
            finalScore: [h, a]
          });
          interviews = assembled.interviews;
        } else {
          interviews = await __srvCtx.generateMatchInterviewsWithAI({ fixture: f, events, ctx, light, lightStats, finalScore: [h, a] });
        }
      } catch (ivErr: any) {
        console.warn("match interviews fallback:", ivErr?.message || ivErr);
      }
      const aiRatingsPayload = ctx._matchRatingsData && Array.isArray(ctx._matchRatingsData.ratings) && ctx._matchRatingsData.ratings.length > 0
        ? ctx._matchRatingsData
        : null;
      assistantsReport = __srvCtx.normalizeJudgeEvalPayload(assistantsReport || ctx._assistantsEval, { maxSummaryLen: 260 }) || null;
      refereeReport = __srvCtx.normalizeJudgeEvalPayload(refereeReport) || null;
      varReport = __srvCtx.fixtureSupportsVar(f) ? (__srvCtx.normalizeJudgeEvalPayload(varReport, { allowAvar: true }) || null) : null;
      if (refereeReport) f.refereeReport = { ...refereeReport };
      if (varReport) f.varReport = { ...varReport };
      if (assistantsReport) f.assistantsReport = { ...assistantsReport };
      await __srvCtx.putMatchNow(id, {
        events,
        ctx,
        fallback,
        light,
        lightStats,
        energyReport,
        refereeReport,
        varReport,
        ...(assistantsReport ? { assistantsReport } : {}),
        ...(aiRatingsPayload ? { aiMatchRatings: aiRatingsPayload } : {}),
        ...(interviews ? { interviews } : {}),
        ...(interviews?.motm?.playerId ? { aiMotmId: interviews.motm.playerId } : {}),
        ...(interviews?.motm?.quote ? {
          aiMotmInterview: {
            headline: interviews.motm.headline,
            quote: interviews.motm.quote,
            qa: Array.isArray(interviews.motm.qa) ? interviews.motm.qa : [],
            tacticsComment: "",
            mood: interviews.motm.mood || "blunt"
          }
        } : {})
      });
      if (!stillValid()) return;
      __srvCtx.stabilityCtrl?.recordGenerationSuccess({
        fixture: f,
        ms: Date.now() - genStartedAt,
        fallback: !!fallback,
      });
      if (light) {
        f.pos = events.length;
        if (note) f.note = note;
        persistFixtureFast(f);
        await finish(id);
        return;
      }
      const targetMs = __srvCtx.realAt(f).getTime();
      const startAt = opts.manual ? Date.now() : Number.isFinite(targetMs) ? Math.max(Date.now(), targetMs) : Date.now();
      const waitMs = startAt - Date.now();
      if (waitMs > 1e3) {
        if (waitMs > 2147483647) {
          f.status = "scheduled";
          f.hold = null;
          f._genToken = null;
          f._ownerId = null;
          f._ownerAt = 0;
          persistFixtureFast(f);
          return;
        }
        f.hold = startAt;
        persistFixtureFast(f);
        if (timers[id]) clearTimeout(timers[id]);
        timers[id] = setTimeout(() => beginLive(id), waitMs);
      } else {
        beginLive(id);
      }
    } catch (e: any) {
      if (!stillValid()) return;
      const rawErrStr = String(e?.message || e);
      const isLeaked = !!(e?.leaked || /reported\s+as\s+leaked|key\s+was\s+leaked|\bleaked\b/i.test(rawErrStr));
      const allProvidersBlockedNow = __srvCtx.areAllProvidersAuthBlocked(Date.now());
      const isTemporaryCooldown = !!e?.temporaryCooldown;
      const isAuthErr = !!(e?.authInvalid || isLeaked || e?.status === 401 || e?.status === 403);
      const isFatalAuth = allProvidersBlockedNow && !isTemporaryCooldown && (isAuthErr || e?.status === 402 || e?.billingInvalid);
      const isQuotaOrAuth = !!(e?.daily || e?.quotaExhausted || e?.status === 429 || isAuthErr);
      const errText = isTemporaryCooldown
        ? "Временная пауза ключей ИИ (лимит запросов / перегрузка). Автоповтор запустится автоматически."
        : (e?.status === 429 || e?.daily || e?.quotaExhausted)
          ? "Превышена квота ИИ (429 RESOURCE_EXHAUSTED). Повторный запрос выполнится автоматически."
          : isAuthErr
            ? (isLeaked
                ? "API-ключ заблокирован как скомпрометированный (403 PERMISSION_DENIED: leaked). Замените ключ в настройках."
                : "Ошибка API-ключа ИИ (401/403). Проверьте ключи в secrets.json или в настройках администратора.")
            : __srvCtx.extractReadableGeminiMessage(rawErrStr);
      if (isQuotaOrAuth) {
        console.warn("матч не удалось сгенерировать:", errText);
      } else {
        console.error("матч не удалось сгенерировать:", errText);
      }
      f.aiCalls = aiCallsBase + store.calls;
      f.status = "scheduled";
      f._genToken = null;
      f._ownerId = null;
      f._ownerAt = 0;
      f.err = errText;
      if (!opts.manual) {
        f.autoRetries = (f.autoRetries || 0) + 1;
        if (e.noLLM || isFatalAuth || e.systemUnready) {
          f.noAuto = true;
          f.autoRetryAt = 0;
        } else {
          f.noAuto = false;
          const backoffMs = e?.retryAfterMs
            ? __srvCtx.clamp(Number(e.retryAfterMs), 12e3, 90e3)
            : (e?.daily || e?.quotaExhausted)
              ? 90e3
              : Math.min(60e3, 15e3 * f.autoRetries);
          f.autoRetryAt = Date.now() + backoffMs;
        }
      }
      persistFixtureFast(f);
      __srvCtx.stabilityCtrl?.recordGenerationFailure({
        fixture: f,
        errText,
        rawError: rawErrStr,
        allProvidersBlocked: allProvidersBlockedNow,
        quotaOrAuth: isQuotaOrAuth,
      });
    }
  });
  } finally {
    clearInterval(heartbeatTimer);
    activeGenTokens.delete(genToken);
    const cf = __srvCtx.fx(id);
    if (cf && cf._genToken === genToken && cf.status === "generating" && !cf.hold && !timers[id]) {
      cf.status = "scheduled";
      cf._genToken = null;
      cf._ownerId = null;
      cf._ownerAt = 0;
      if (!cf.err) cf.err = "Генерация прервана до завершения.";
      persistFixtureFast(cf);
    }
  }
}

function persistFixtureFast(fixture: any) {
  if (!fixture) return;
  if (__srvCtx.pgActive && fixture.id && typeof __srvCtx.pgWriteFixtureNow === "function") {
    const fxPos = (__srvCtx.db?.fixtures || []).indexOf(fixture);
    void __srvCtx.pgWriteFixtureNow(fixture.id, fixture, fxPos >= 0 ? fxPos : 0);
    return;
  }
  __srvCtx.saveNow(false, "fixtures");
}

function beginLive(id: string) {
  if (timers[id]) {
    clearTimeout(timers[id]);
    delete timers[id];
  }
  const f = __srvCtx.fx(id);
  if (!f || f.status !== "generating" || !__srvCtx.getMatch(id)) return;
  f.hold = null;
  f.status = "live";
  f._ownerId = __srvCtx.INSTANCE_ID;
  f._ownerAt = Date.now();
  persistFixtureFast(f);
  startLive(id);
}

function startLive(id: string) {
  if (timers[id]) {
    clearTimeout(timers[id]);
    delete timers[id];
  }
  const f = __srvCtx.fx(id), m = __srvCtx.getMatch(id);
  if (!f || !m || !Array.isArray(m.events) || f.status === "done") return;
  f._ownerId = __srvCtx.INSTANCE_ID;
  f._ownerAt = Date.now();
  let lastOwnerPing = Date.now();
  let lastLiveSaveAt = Date.now();
  live[id] ||= { clients: /* @__PURE__ */ new Set() };
  if (f.pos === 0) {
    const motStart = __srvCtx.getMatchOfTheTourInfo(f);
    const motStartLine = motStart.isMatchOfTheTour ? `⭐ <b>МАТЧ ТУРА${motStart.reason ? ` · ${__srvCtx.esc(motStart.reason)}` : ""}</b>\n` : "";
    const closedStartLine = __srvCtx.isClosedFriendly(f) ? `🔒 <b>ЗАКРЫТЫЙ МАТЧ (только в боте для команд)</b>\n` : "";
    const showPreLine = m.ctx?.stadiumActivity?.showHighlights ? `\n🎭 <b>На арене:</b> ${__srvCtx.esc(m.ctx.stadiumActivity.showHighlights)}` : "";
    __srvCtx.tgMatchBroadcast(f, f?.comp || "rpl", `${closedStartLine}${motStartLine}🏟 <b>${__srvCtx.esc(__srvCtx.sideDisplayName(f, "home"))} — ${__srvCtx.esc(__srvCtx.sideDisplayName(f, "away"))}</b>
${__srvCtx.esc(__srvCtx.compName(f))}, ${__srvCtx.esc(__srvCtx.roundLabel(f))}${showPreLine}
Трансляция началась${__srvCtx.db.settings.siteUrl ? `: ${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}/#/match/${id}` : ""}`, { ruleKey: "liveMatchEvents", kind: "match_start" });
    if (__srvCtx.tgSendMatchInterviews(f, m, "preMatch")) {
      __srvCtx.save("fixtures");
    }
  }
  const step = () => {
    const curF = __srvCtx.fx(id);
    if (!curF || curF.status !== "live") {
      if (timers[id]) {
        clearTimeout(timers[id]);
        delete timers[id];
      }
      return;
    }
    const now = Date.now();
    curF._ownerAt = now;
    if (now - lastOwnerPing >= 25e3) {
      lastOwnerPing = now;
      __srvCtx.pgRefreshOwner(id, __srvCtx.INSTANCE_ID);
    }
    if (curF.pos >= m.events.length) {
      if (timers[id]) {
        clearTimeout(timers[id]);
        delete timers[id];
      }
      void finish(id);
      return;
    }
    const e = m.events[curF.pos++];
    if (e && e.i == null) e.i = curF.pos - 1;
    curF.hg = e.score[0];
    curF.ag = e.score[1];
    const hasWatchers = (live[id]?.clients?.size || 0) > 0;
    const liveSnap = hasWatchers && (Number(e?.min) >= 0 || curF.pos === 1 || e?.type === "halftime" || e?.type === "fulltime")
      ? buildLiveStatsPayload(m, curF)
      : {};
    pushLive(id, { type: "event", e, ...liveSnap });
    __srvCtx.tgEvent(curF, e);
    let sentHalftimeIv = false;
    const htMinThr = (() => { const bm = __srvCtx.resolveMatchFormat(curF).breakMinutes; return bm.length ? bm[0] + 1 : Infinity; })();
    if (e.type === "halftime" || (Number(e.min) >= htMinThr && !curF.tgInterviewsSent?.halftime && !m.light)) {
      sentHalftimeIv = __srvCtx.tgSendMatchInterviews(curF, m, "halftime");
    }
    const isKeyLiveEvent = sentHalftimeIv || e.type === "goal" || e.type === "own_goal" || e.type === "red" || e.type === "pen_goal" || e.type === "halftime" || e.type === "fulltime";
    if (isKeyLiveEvent || now - lastLiveSaveAt >= 15e3) {
      lastLiveSaveAt = now;
      persistFixtureFast(curF);
    }
    const nx = m.events[curF.pos];
    const d = computeLiveEventDelayMs(e, nx, __srvCtx.db.settings);
    timers[id] = setTimeout(step, d);
  };
  step();
}

function pushLive(id: string, obj: any) {
  const l = live[id];
  if (!l || !l.clients.size) return;
  const msgId = obj?.type === "event" && Number.isFinite(Number(obj?.e?.i)) ? `id: ${Number(obj.e.i)}\n` : "";
  const s = msgId + "data: " + JSON.stringify(obj) + "\n\n";
  for (const r of [...l.clients]) {
    if (r.writableEnded || r.destroyed) {
      l.clients.delete(r);
      continue;
    }
    try {
      r.write(s);
      r.flush?.();
    } catch {
      l.clients.delete(r);
    }
  }
}

var finishingMatches = new Set<string>();

async function finish(id: string, opts: { recovery?: boolean } = {}) {
  if (finishingMatches.has(id)) return;
  if (timers[id]) {
    clearTimeout(timers[id]);
    delete timers[id];
  }
  const f = __srvCtx.fx(id);
  const m = __srvCtx.getMatch(id) || (__srvCtx.pgActive ? await __srvCtx.ensureMatch(id) : null);
  if (!f || !m || f.status === "done") return;
  const isRecovery = !!opts?.recovery;
  finishingMatches.add(id);
  try {
  const finishMf = __srvCtx.resolveMatchFormat(f);
  const finishHtThr = finishMf.breakMinutes.length ? finishMf.breakMinutes[0] + 1 : Infinity;
  if (!isRecovery && !m.light && Array.isArray(m.events) && (f.pos || 0) < m.events.length) {
    for (let idx = f.pos || 0; idx < m.events.length; idx++) {
      const ev = m.events[idx];
      __srvCtx.tgEvent(f, ev);
      if (ev?.type === "halftime" || (Number(ev?.min) >= finishHtThr && !f.tgInterviewsSent?.halftime)) {
        __srvCtx.tgSendMatchInterviews(f, m, "halftime");
      }
    }
  }
  if (Array.isArray(m.events) && m.events.length > 0) {
    const [rh, ra] = rescore(m.events);
    f.final = [rh, ra];
    f.hg = rh;
    f.ag = ra;
    f.pos = m.events.length;
  } else if (Array.isArray(f.final) && f.final.length >= 2) {
    f.hg = Number(f.final[0]) || 0;
    f.ag = Number(f.final[1]) || 0;
  } else {
    f.hg = Number(f.hg) || 0;
    f.ag = Number(f.ag) || 0;
    f.final = [f.hg, f.ag];
  }
  f.hold = null;
  f._genToken = null;
  f.err = "";
  f.genProgress = null;
  if (isRecovery && m.stats && m.stats.teams) {
    f.st = m.stats;
  } else {
    f.st = computeStats(m.events, m.ctx, { final: true });
    if (m.light) applyLightStats(f.st, m.lightStats, m.ctx);
    applyMatchEnergyToStats(f.st, m, f);
    m.stats = f.st;
  }
  const hadPenBefore = !!f.pen;
  const tbFinish = __srvCtx.resolveMatchTieBreakerRule(f);
  const needsPoPen = needsPlayoffTieShootout(f);
  if (!isRecovery && !f.pen && ((f.hg === f.ag && tbFinish.hasShootout) || tbFinish.alwaysShootout || needsPoPen)) {
    f.pen = await shootoutWithAI(f, m, { kicksPerSide: tbFinish.shootoutKicks });
  }
  if (!isRecovery) __srvCtx.checkPlayoffShootout(f, m);
  if (!isRecovery && !hadPenBefore && f.pen?.kicks?.length) {
    if (f.status === "live" && !m.light) {
      const resumeIdx = Array.isArray(m.events) ? m.events.length : 0;
      appendShootoutEventsToMatch(f, m, false);
      f.pos = resumeIdx;
      await __srvCtx.putMatchNow(id, m);
      persistFixtureFast(f);
      if (timers[id]) clearTimeout(timers[id]);
      timers[id] = setTimeout(() => {
        if (__srvCtx.fx(id)?.status === "live") startLive(id);
      }, 2200);
      return;
    }
    appendShootoutEventsToMatch(f, m, true);
  }
  const HName = __srvCtx.sideDisplayName(f, "home"), AName = __srvCtx.sideDisplayName(f, "away");
  const cH = __srvCtx.getCoachForTeam(f.home), cA = __srvCtx.getCoachForTeam(f.away);
  if (!(isRecovery && Array.isArray(m.ratings) && m.ratings.length > 0)) {
    const aiRatingRes = await __srvCtx.computeMatchRatingsWithAI(m, f, HName, AName, { skipLLM: false });
    m.ratings = aiRatingRes.ratings;
    m.ratingsSource = aiRatingRes.source;
    if (aiRatingRes.aiMotmId) m.aiMotmId = aiRatingRes.aiMotmId;
    const existingIvMotmSamePlayer = m.interviews?.motm?.qa?.length && (!aiRatingRes.aiMotmId || String(m.interviews.motm.playerId) === String(aiRatingRes.aiMotmId));
    if (existingIvMotmSamePlayer) {
      m.aiMotmInterview = {
        headline: m.interviews.motm.headline,
        quote: m.interviews.motm.quote,
        qa: m.interviews.motm.qa,
        tacticsComment: "",
        mood: m.interviews.motm.mood || "blunt"
      };
    } else if (aiRatingRes.aiMotmInterview) {
      m.aiMotmInterview = aiRatingRes.aiMotmInterview;
    } else if (!m.aiMotmInterview && m.interviews?.motm?.quote) {
      m.aiMotmInterview = {
        headline: m.interviews.motm.headline,
        quote: m.interviews.motm.quote,
        qa: Array.isArray(m.interviews.motm.qa) ? m.interviews.motm.qa : [],
        tacticsComment: "",
        mood: m.interviews.motm.mood || "blunt"
      };
    }
  }
  if (!(isRecovery && m.motm)) {
    m.motm = __srvCtx.getMatchMotm(m, f, HName, AName, cH, cA);
  }
  if (m.motm) f.motm = { pid: m.motm.pid, name: m.motm.name, pos: m.motm.pos, teamId: m.motm.teamId, teamName: m.motm.teamName, rating: m.motm.rating };
  if (!m.interviews) {
    if (!isRecovery && __srvCtx.hasLLM() && m.light) {
      try {
        m.interviews = await __srvCtx.generateMatchInterviewsWithAI({
          fixture: f,
          events: m.events || [],
          ctx: m.ctx || {},
          light: !!m.light,
          lightStats: m.lightStats,
          finalScore: [Number(f.hg ?? 0), Number(f.ag ?? 0)]
        });
      } catch (ivErr: any) {
        console.warn("finish AI interviews error:", ivErr?.message || ivErr);
      }
    }
    if (!m.interviews) {
      m.interviews = null;
    }
  } else if (m.motm && !isRecovery) {
    m.interviews.motm = {
      playerId: m.motm.pid,
      playerName: m.motm.name,
      pos: m.motm.pos,
      teamId: m.motm.teamId,
      teamName: m.motm.teamName,
      teamLogo: m.motm.teamLogo,
      rating: m.motm.rating,
      headline: m.motm.headline,
      quote: m.motm.interview?.quote || m.interviews.motm?.quote || "",
      qa: __srvCtx.normalizeQaList(m.motm.interview?.qa, 1, 4).length ? __srvCtx.normalizeQaList(m.motm.interview?.qa, 1, 4) : (m.interviews.motm?.qa || []),
      tacticsComment: "",
      mood: m.motm.interview?.mood || m.motm.mood || "blunt"
    };
  }
  if (!isRecovery) await __srvCtx.putMatchNow(id, m);
  f.status = "done";
  if (Array.isArray(m.events) && m.events.length > 0) {
    let htH = 0, htA = 0;
    const hasHtMarker = m.events.some((ev: any) => ev.type === "halftime");
    const firstBreakMin = finishMf.breakMinutes?.[0] ?? finishMf.totalMinutes;
    for (const ev of m.events) {
      if (ev.type === "halftime") break;
      if (!hasHtMarker && Number(ev.min || 0) > firstBreakMin) break;
      if (ev.type === "goal" || ev.type === "own_goal") {
        if (ev.team === "home") htH++;
        else if (ev.team === "away") htA++;
      }
    }
    f.ht = [htH, htA];
    const lateGoalCut = Math.round((finishMf.totalMinutes || 90) * 0.83);
    f.lateGoal75 = m.events.some((ev: any) => (ev.type === "goal" || ev.type === "own_goal") && Number(ev.min || 0) >= lateGoalCut);
  }
  let settledStadium: any = null;
  const runSafe = (label: string, fn: () => any) => {
    try {
      return fn();
    } catch (err: any) {
      console.error(`finish(${id}) ${label}:`, err?.message || err);
      return null;
    }
  };
  runSafe("predictions", () => settlePredictionsForFixture(__srvCtx.getAdsCtx(), f));
  runSafe("refereeStats", () => __srvCtx.updateRefereeStats(f, m.events, m));
  runSafe("finesAndFairPlay", () => processMatchFinesAndFairPlay(__srvCtx.getFinesCtx(), f, m));
  runSafe("matchBonuses", () => settleMatchBonuses(__srvCtx.getBonusesCtx(), f, m));
  settledStadium = runSafe("stadium", () => settleMatchdayStadium(__srvCtx.getStadiumActCtx(), f, m));
  runSafe("morale", () => updateMoraleAfterMatch(__srvCtx.getMoraleCtx(), f, m));
  runSafe("relationships", () => updateRelationshipsAfterMatch(__srvCtx.getRelationshipsCtx(), f, m));
  if (!isRecovery) runSafe("drama", () => __srvCtx.evaluateClubDramaAfterMatch(__srvCtx.getDramaCtx(), f, m));
  if (f.comp === "cup") runSafe("advanceCup", () => __srvCtx.advanceCup());
  if (String(f.comp || "").startsWith("tournament_")) runSafe("advanceTournament", () => advanceSeasonalTournament(__srvCtx.getCampsCtx(), f.comp));
  const isFriendlyMatch = f.comp === __srvCtx.FRIENDLY_COMP;
  const isNationalMatch = f.comp === "national" || f.comp === "national_u21";
  const skipClubDisc = isFriendlyMatch || isNationalMatch;
  const linkedNt = __srvCtx.findLinkedNationalMatchByFixture(f);
  if (linkedNt) {
    linkedNt.m.status = "done";
    linkedNt.m.hg = f.hg;
    linkedNt.m.ag = f.ag;
    linkedNt.m.pen = f.pen || null;
    linkedNt.m.fixtureId = f.id;
  }
  const matchComp = __srvCtx.normDiscComp(f.comp);
  const isTrnMatch = __srvCtx.isTournamentCompId(matchComp);
  if (!skipClubDisc && matchComp) {
    const servedPids = new Set<string>();
    const servePlayerBan = (p: any) => {
      if (!p || servedPids.has(p.id)) return;
      servedPids.add(p.id);
      if (p.banByComp?.[matchComp]?.left > 0) {
        p.banByComp[matchComp].left--;
        if (p.banByComp[matchComp].left <= 0) delete p.banByComp[matchComp];
      }
      if (!isTrnMatch && (p.banLeft || 0) > 0) {
        p.banLeft--;
        if (p.banLeft <= 0 && !(p.banUntil && f.date && p.banUntil >= f.date)) {
          p.banReason = "";
          p.banLabel = "";
        }
      }
    };
    for (const s of ["home", "away"]) {
      for (const pid of Object.keys(m.ctx?.names || {})) {
        if (m.ctx.pidSide[pid] !== s) continue;
        const p = __srvCtx.player(pid);
        if (p && !m.ctx.lineup[s].starters.includes(pid) && !m.ctx.lineup[s].bench.includes(pid)) {
          servePlayerBan(p);
        }
      }
      for (const p of __srvCtx.squadOf(f[s])) {
        if (!f.st.players[p.id]) servePlayerBan(p);
      }
      for (const d of Object.values(__srvCtx.db.staffDiscipline || {}) as any[]) {
        if (d.tid !== f[s]) continue;
        if (d.byComp?.[matchComp]?.banLeft > 0) {
          d.byComp[matchComp].banLeft--;
          if (d.byComp[matchComp].banLeft <= 0) {
            d.byComp[matchComp].banLeft = 0;
            d.byComp[matchComp].reason = "";
          }
        }
        if (!isTrnMatch && (d.banLeft || 0) > 0) {
          d.banLeft--;
          if (d.banLeft <= 0) d.reason = "";
        }
      }
    }
  }
  for (const e of m.events || []) {
    if (e.person && (e.type === "yellow" || e.type === "red")) {
      if (skipClubDisc || !matchComp) continue;
      const tid = f[e.team];
      if (!tid) continue;
      const d = __srvCtx.getDisc(tid, e.person);
      const dc = d.byComp[matchComp] ||= { yc: 0, banLeft: 0, reason: "" };
      if (e.type === "yellow") {
        dc.yc = (dc.yc || 0) + 1;
        if (dc.yc % 4 === 0) {
          dc.banLeft = Math.max(dc.banLeft || 0, 1);
          dc.reason = "перебор жёлтых карточек";
        }
      } else {
        dc.banLeft = Math.max(dc.banLeft || 0, e.ban_matches || 1);
        dc.reason = String(e.text || "удаление").slice(0, 100);
      }
      continue;
    }
    const p = __srvCtx.player(e.pids?.[0]);
    if (!p) continue;
    if (e.type === "injury" && (e.out_days === void 0 || e.out_days > 0)) {
      const days = e.out_days || 14;
      p.out = { until: __srvCtx.addDays(f.date || "", days), days, label: __srvCtx.daysLabel(days), reason: e.text.slice(0, 120) };
    }
    if (skipClubDisc || !matchComp) continue;
    if (e.type === "red") {
      if (!isTrnMatch && e.ban_days) {
        p.banUntil = __srvCtx.addDays(f.date || "", e.ban_days);
        p.banLabel = __srvCtx.daysLabel(e.ban_days);
        p.banReason = "прямая красная карточка";
      } else if (!isTrnMatch && e.ban_all) {
        p.banLeft = Math.max(p.banLeft || 0, e.ban_matches || 1);
        p.banReason = "прямая красная карточка (все турниры)";
        p.banLabel = `${p.banLeft} ${__srvCtx.ruPlural(p.banLeft, "матч", "матча", "матчей")}`;
      } else {
        p.banByComp ||= {};
        const cur = p.banByComp[matchComp] || { left: 0, reason: "", label: "" };
        const bm = e.ban_matches || 1;
        cur.left = Math.max(cur.left || 0, bm);
        cur.reason = /вторая\s+ж[её]лтая|2-я\s+ж[её]лтая|две\s+ж[её]лтые/i.test(String(e.text || ""))
          ? "удаление (две жёлтые карточки)"
          : "прямая красная карточка";
        cur.label = `${cur.left} ${__srvCtx.ruPlural(cur.left, "матч", "матча", "матчей")}`;
        p.banByComp[matchComp] = cur;
      }
    }
    if (e.type === "yellow") {
      p.ycByComp ||= {};
      p.ycByComp[matchComp] = (p.ycByComp[matchComp] || 0) + 1;
      if (p.ycByComp[matchComp] % 4 === 0) {
        p.banByComp ||= {};
        const cur = p.banByComp[matchComp] || { left: 0, reason: "", label: "" };
        cur.left = Math.max(cur.left || 0, 1);
        if (!cur.reason) cur.reason = "перебор жёлтых карточек";
        cur.label = `${cur.left} ${__srvCtx.ruPlural(cur.left, "матч", "матча", "матчей")}`;
        p.banByComp[matchComp] = cur;
      }
    }
  }
  if (!isRecovery) runSafe("pruneLineups", () => __srvCtx.pruneUnavailableFromSavedLineups());
  __srvCtx.invalidateAgg();
  runSafe("advanceCup2", () => __srvCtx.advanceCup());
  if (__srvCtx.pgActive) {
    const fxPos = (__srvCtx.db.fixtures || []).indexOf(f);
    await __srvCtx.pgWriteFixtureNow(id, f, fxPos >= 0 ? fxPos : 0);
  }
  if (!isRecovery) {
    if (__srvCtx.pgActive) await __srvCtx.pgFlush(() => __srvCtx.db);
    else __srvCtx.saveNow(false, ["fixtures", "players", "lineups", "cupState2026", "staffDiscipline", "settings"]);
  }
  if (!isRecovery && !skipClubDisc) __srvCtx.checkForeignInterestAfterMatch(__srvCtx.db, m, f).then((newOffers) => {
    __srvCtx.save(["foreignOffers", "transfers"]);
    if (newOffers && newOffers.length > 0) {
      for (const o of newOffers) {
        const oKindLabel = o.type === "loan" ? "аренду" : "полноценный трансфер";
        __srvCtx.tgComp(f?.comp || "rpl", `🌍 <b>Трансферный интерес из-за рубежа!</b>
Клуб «${__srvCtx.esc(o.buyerClub)}» (${__srvCtx.esc(o.buyerCountry)}) предлагает ${oKindLabel} по игроку <b>${__srvCtx.esc(o.playerName)}</b> («${__srvCtx.esc(o.clubName)}») на сумму <b>${__srvCtx.esc(o.fee)}</b>!
<i>«${__srvCtx.esc(o.scoutReport)}»</i>`, { ruleKey: "transfersAndNews", kind: "foreign_offer", onlyMatchTv: true });
      }
    }
  }).catch((err) => console.error("Ошибка проверки скаутов:", err));
  const st = f.st;
  if (!isRecovery && !hadPenBefore && !f.tgShootoutSent && f.pen?.kicks?.length) {
    __srvCtx.tgShootout(f);
  }
  let lightHighlights = "";
  if (m.light && Array.isArray(m.events) && m.events.length > 0) {
    const keyEvs = m.events.filter((ev: any) => ["goal", "own_goal", "red", "second_yellow", "penalty_miss"].includes(ev.type));
    if (keyEvs.length) {
      lightHighlights = "\n" + keyEvs.map((ev: any) => `${__srvCtx.TGI[ev.type] || "•"} ${ev.min}' ${__srvCtx.esc(ev.text || ev.players?.[0] || "")}`).join("\n");
    }
  }
  const motEnd = __srvCtx.getMatchOfTheTourInfo(f);
  const motEndLine = motEnd.isMatchOfTheTour ? `⭐ <b>МАТЧ ТУРА${motEnd.reason ? ` · ${__srvCtx.esc(motEnd.reason)}` : ""}</b>\n` : "";
  const closedEndLine = __srvCtx.isClosedFriendly(f) ? `🔒 <i>Закрытый формат (только в боте команд)</i>\n` : "";
  const attRec = f.attendance || settledStadium;
  const attLine = attRec && (attRec.total || attRec.totalAttendance)
    ? `\n👥 <b>Посещаемость:</b> ${Number(attRec.total ?? attRec.totalAttendance).toLocaleString("ru-RU")} / ${Number(attRec.capacity || 0).toLocaleString("ru-RU")} зрит. (${attRec.pct ?? attRec.fillPct ?? 0}%) · 🚌 <b>Гостевых болельщиков:</b> ${Number(attRec.awayFans || 0).toLocaleString("ru-RU")}${attRec.showHighlights ? `\n🎭 <b>Шоу на стадионе:</b> ${__srvCtx.esc(attRec.showHighlights)}` : ""}`
    : "";
  if (!isRecovery) {
    __srvCtx.tgMatchBroadcast(f, f?.comp || "rpl", `${closedEndLine}${motEndLine}🏁 <b>Итог: ${__srvCtx.esc(HName)} ${f.hg}:${f.ag} ${__srvCtx.esc(AName)}</b>${f.pen ? ` (пен. ${f.pen.hg}:${f.pen.ag})` : ""}
Владение ${st.poss[0]}–${st.poss[1]}, удары ${st.teams.home.sh}–${st.teams.away.sh}, xG ${st.teams.home.xg}–${st.teams.away.xg}${attLine}${lightHighlights}${__srvCtx.db.settings.siteUrl ? `
${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}/#/match/${id}` : ""}`, { ruleKey: "liveMatchEvents", kind: "match_final" });
    if (__srvCtx.tgSendMatchInterviews(f, m, "postMatch")) {
      __srvCtx.save("fixtures");
    }
    pushLive(id, { type: "end" });
    delete timers[id];
    void __srvCtx.maybeSendRoundAwardsToTg(f);
  }
  __srvCtx.maybeAutoStartSeasonBreak();
  } finally {
    finishingMatches.delete(id);
  }
}

function sanitizeShootoutText(txt: string): string {
  let s = String(txt || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  s = s.replace(/кончиками\s+пальцев/gi, "вытянутой перчаткой");
  s = s.replace(/^(?:Сейв!|Сейв\b[,!.:—-]*\s*)/i, "Блестящее спасение вратаря! ");
  s = s.replace(/\s+Сейв!$/i, " Надёжная игра голкипера!");
  return s.trim();
}

function needsPlayoffTieShootout(f: any): boolean {
  if (!f) return false;
  const isTrnPo = String(f.comp || "").startsWith("tournament_") && !!f.tournamentPlayoff;
  const isCupRplTwoLeg = f.comp === "cup" && f.cupPath === "rpl_playoff" && (Number(f.leg) === 1 || Number(f.leg) === 2);
  if (f.comp !== "playoff" && f.comp !== "playoff_rpl_fnl" && !isTrnPo && !isCupRplTwoLeg) return false;
  if (isCupRplTwoLeg) {
    if (Number(f.leg) !== 2) return false;
    const leg1 = (__srvCtx.db.fixtures || []).find((x: any) => x.comp === "cup" && x.season === f.season && x.tieId === f.tieId && Number(x.leg) === 1);
    if (!leg1 || (leg1.status !== "done" && leg1.hg === null)) return false;
    const teamH = f.home;
    const aggH = (leg1.home === teamH ? (leg1.hg || 0) : (leg1.ag || 0)) + (f.hg || 0);
    const aggA = (leg1.home === teamH ? (leg1.ag || 0) : (leg1.hg || 0)) + (f.ag || 0);
    return aggH === aggA;
  }
  if (f.playoffLeg === 2) {
    const leg1 = (__srvCtx.db.fixtures || []).find((x: any) => x.season === f.season && x.playoffTieId === f.playoffTieId && x.playoffLeg === 1);
    if (!leg1 || (leg1.status !== "done" && leg1.hg === null)) return false;
    const aggH = (leg1.ag || 0) + (f.hg || 0);
    const aggA = (leg1.hg || 0) + (f.ag || 0);
    return aggH === aggA;
  }
  if (!f.playoffLeg || (f.playoffLeg === 1 && String(f.playoffTieId || "").startsWith("media"))) {
    return (f.hg ?? 0) === (f.ag ?? 0);
  }
  return false;
}

function buildFallbackShootoutKick(
  f: any,
  side: "home" | "away",
  roundNum: number,
  hPart: any,
  aPart: any,
  hTakenIdx: number,
  aTakenIdx: number,
  hName: string,
  aName: string,
  r: () => number,
  curH: number,
  curA: number,
  kickNum: number
) {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(r() * arr.length)];
  const isHome = side === "home";
  const takers = isHome ? hPart.takers : aPart.takers;
  const oppGk = isHome ? aPart.gk : hPart.gk;
  const idx = isHome ? hTakenIdx : aTakenIdx;
  const taker = takers[idx % takers.length] || { id: null, name: isHome ? `Игрок «${hName}»` : `Игрок «${aName}»`, pos: "ЦФ" };
  const tName = taker.name || "Игрок";
  const gkName = oppGk?.name || "вратарь";
  const teamName = isHome ? hName : aName;
  const takerPerf = Number(taker.avgRating || (Number(taker.rating) > 0 && Number(taker.rating) <= 10.5 ? taker.rating : 0));
  const gkPerf = Number(oppGk?.avgRating || (Number(oppGk?.rating) > 0 && Number(oppGk?.rating) <= 10.5 ? oppGk.rating : 0));
  const formBonus = (takerPerf > 0 ? (takerPerf - 6.7) * 0.025 : 0) - (gkPerf > 0 ? (gkPerf - 6.7) * 0.02 : 0) + Math.min(0.03, (Number(taker.goals) || 0) * 0.004);
  const posBonus = taker.pos === "ЦФ" || taker.pos === "АП" ? 0.04 : taker.pos === "ЦЗ" || taker.pos === "ВР" ? -0.05 : 0;
  const scoreProb = __srvCtx.clamp(0.76 + formBonus + posBonus, 0.64, 0.85);
  const roll = r();
  let outcome: "goal" | "saved" | "post" | "miss" = "goal";
  let scored = false;
  let nextH = curH;
  let nextA = curA;
  if (roll < scoreProb) {
    scored = true;
    outcome = "goal";
    if (isHome) nextH++;
    else nextA++;
  } else {
    const missRoll = r();
    if (missRoll < 0.62) outcome = "saved";
    else if (missRoll < 0.82) outcome = "post";
    else outcome = "miss";
  }
  let text = "";
  if (outcome === "goal") {
    text = pick([
      `${tName} хладнокровно разводит мяч и ${gkName} по разным углам — точный удар низом в левый угол!`,
      `${tName} мощно пробивает под перекладину — ${gkName} угадал направление, но дотянуться шансов не было!`,
      `${tName} уверенно реализует 11-метровый, отправляя мяч в правую девятку ворот ${gkName}!`,
      `Пауза перед ударом — и ${tName} мягко направляет мяч в угол, пока ${gkName} валится в противоположную сторону!`,
      `${tName} бьёт впритирку со штангой — ${gkName} в броске цепляет мяч перчаткой, но тот всё равно в сетке!`
    ]);
  } else if (outcome === "saved") {
    text = pick([
      `${gkName} вытягивается в струнку и вытаскивает тяжёлый удар ${tName} из нижнего угла!`,
      `${tName} пробил в правый угол, но ${gkName} заранее прочитал замысел и намертво зафиксировал мяч!`,
      `Реакция вратаря! ${gkName} успевает выставить ногу после удара ${tName} по центру ворот и выручает команду!`,
      `${gkName} выигрывает дуэль нервов у ${tName}, в эффектном прыжке отбивая мяч в сторону от штанги!`
    ]);
  } else if (outcome === "post") {
    text = pick([
      `Каркас ворот! ${tName} отправляет ${gkName} в другой угол, но мяч со звоном сотрясает штангу и отскакивает в поле!`,
      `Перекладина! ${tName} целил в самую девятку, но взял чуть выше — мяч отскакивает от каркаса!`
    ]);
  } else {
    text = pick([
      `Выше ворот! ${tName} вложился в удар на силу, но мяч улетел на трибуну за воротами!`,
      `Неточно! ${tName} бьёт с подъёма, и мяч проносится в сантиметрах от внешней стороны штанги!`
    ]);
  }
  return {
    kickNum,
    round: roundNum,
    side,
    teamId: f[side],
    teamName,
    takerPid: taker.id || null,
    takerName: tName,
    gkPid: oppGk?.id || null,
    gkName,
    scored,
    outcome,
    scoreAfter: [nextH, nextA] as [number, number],
    text
  };
}

function shootout(f: any, m: any = null, opts?: { kicksPerSide?: number }) {
  const r = __srvCtx.rng(`${f.id}_${f.hg ?? 0}_${f.ag ?? 0}_pen`);
  const matchObj = m || __srvCtx.getMatch(f.id) || null;
  const hPart = __srvCtx.getShootoutParticipants(f, matchObj, "home", r);
  const aPart = __srvCtx.getShootoutParticipants(f, matchObj, "away", r);
  const hName = __srvCtx.tn(f.home), aName = __srvCtx.tn(f.away);
  const kicksPerSide = __srvCtx.clamp(Math.round(Number(opts?.kicksPerSide) || __srvCtx.resolveMatchTieBreakerRule(f).shootoutKicks || 5), 1, 10);
  let h = 0, a = 0;
  let hTaken = 0, aTaken = 0;
  const kicks: any[] = [];
  const executeKick = (side: "home" | "away", roundNum: number) => {
    const k = buildFallbackShootoutKick(
      f,
      side,
      roundNum,
      hPart,
      aPart,
      side === "home" ? hTaken++ : hTaken,
      side === "away" ? aTaken++ : aTaken,
      hName,
      aName,
      r,
      h,
      a,
      kicks.length + 1
    );
    h = k.scoreAfter[0];
    a = k.scoreAfter[1];
    kicks.push(k);
  };
  for (let roundNum = 1; roundNum <= kicksPerSide; roundNum++) {
    executeKick("home", roundNum);
    const homeRemAfterH = kicksPerSide - hTaken;
    const awayRemAfterH = kicksPerSide - aTaken;
    if (h - a > awayRemAfterH || a - h > homeRemAfterH) break;
    executeKick("away", roundNum);
    const homeRemAfterA = kicksPerSide - hTaken;
    const awayRemAfterA = kicksPerSide - aTaken;
    if (h - a > awayRemAfterA || a - h > homeRemAfterA) break;
  }
  let sdRound = kicksPerSide + 1;
  while (h === a && sdRound <= kicksPerSide + 15) {
    executeKick("home", sdRound);
    executeKick("away", sdRound);
    sdRound++;
  }
  if (h === a) {
    executeKick("home", sdRound);
    if (h === a) {
      const last = kicks[kicks.length - 1];
      h++;
      if (last) {
        last.scored = true;
        last.outcome = "goal";
        last.scoreAfter = [h, a];
        last.text = `${last.takerName} точным ударом под перекладину приносит победу своей команде в затянувшейся серии!`;
      }
    }
  }
  return { hg: h, ag: a, winner: h > a ? "home" : "away", kicks };
}

async function shootoutWithAI(f: any, m: any = null, opts?: { kicksPerSide?: number }) {
  if (!__srvCtx.hasLLM()) return shootout(f, m, opts);
  const r = __srvCtx.rng(`${f.id}_${f.hg ?? 0}_${f.ag ?? 0}_pen`);
  const matchObj = m || __srvCtx.getMatch(f.id) || null;
  const hPart = __srvCtx.getShootoutParticipants(f, matchObj, "home", r);
  const aPart = __srvCtx.getShootoutParticipants(f, matchObj, "away", r);
  const hName = __srvCtx.sideDisplayName(f, "home");
  const aName = __srvCtx.sideDisplayName(f, "away");
  const kicksPerSide = __srvCtx.clamp(Math.round(Number(opts?.kicksPerSide) || __srvCtx.resolveMatchTieBreakerRule(f).shootoutKicks || 5), 1, 10);
  const booth = matchObj?.ctx?.commentatorBooth || resolveMatchCommentatorBooth(f, { homeName: hName, awayName: aName, comp: f.comp });
  const boothNote = booth?.label ? `Комментатор матча: ${booth.label}.` : "";
  const voiceNote = matchObj?.ctx?.voiceContinuityNote ? `Стиль эфира: ${matchObj.ctx.voiceContinuityNote}` : "";
  const fmtPool = (part: any) => {
    const list = (part?.takers || []).slice(0, 11).map((p: any) => `${p.id || ""} | ${p.name} (${p.pos || "ПЗ"})`);
    return `Вратарь: ${part?.gk?.id || ""} | ${part?.gk?.name || "вратарь"}\nБьющие по порядку приоритета:\n${list.join("\n")}`;
  };
  const sys = `Ты режиссёр и комментатор футбольной трансляции. Разыграй драматичную, живую и реалистичную серию послематчевых пенальти.
Верни строго один JSON-объект:
{
  "kicks": [
    {
      "round": 1,
      "side": "home" | "away",
      "takerId": "id игрока из списка или пусто",
      "takerName": "Имя Фамилия",
      "outcome": "goal" | "saved" | "post" | "miss",
      "text": "1-2 ярких предложения комментатора про разбег, паузу, угол удара, реакцию вратаря и нерв трибун"
    }
  ]
}
ПРАВИЛА:
1. В каждом раунде строго чередуй "home", затем "away" (начиная с round=1). Базовая серия — по ${kicksPerSide} ударов, но ОСТАНАВЛИВАЙСЯ СРАЗУ, как только одна команда досрочно гарантировала победу (разрыв больше оставшихся ударов соперника).
2. Если после ${kicksPerSide} раундов ничья — продолжай до первого преимущества по итогам равного раунда (round=${kicksPerSide + 1} и далее).
3. Используй ТОЛЬКО игроков и вратарей из переданных списков; в первых раундах бей лучшими исполнителями, без повторов одного и того же бьющего до тех пор, пока не пройдут все полевые.
4. Реалистичный процент реализации (~70-80% голов, 1-3 промаха/сейва за серию). Разные сюжеты: развод вратаря, удар в девятку, штанга, паненка, тяжёлый прыжок кипера.
5. ЗАПРЕЩЕНО писать однословную заглушку «Сейв!» и штамп «кончиками пальцев». Пиши естественным живым русским языком футбольного ТВ.`;

  const user = `Матч: ${hName} ${f.hg ?? 0}:${f.ag ?? 0} ${aName} (${__srvCtx.compName(f)}, ${__srvCtx.roundLabel(f)})
${boothNote} ${voiceNote}

Хозяева (${hName}):
${fmtPool(hPart)}

Гости (${aName}):
${fmtPool(aPart)}`;

  try {
    const res = await __srvCtx.llmJSON(sys, user, { task: "shootout", temp: 0.9, max: 6000 });
    const rawKicks = Array.isArray(res?.kicks) ? res.kicks : Array.isArray(res) ? res : [];
    if (!rawKicks.length) return shootout(f, m, opts);

    const resolveAiKick = (side: "home" | "away", roundNum: number, aiRaw: any, curH: number, curA: number, kickNum: number, takenIdx: number) => {
      if (!aiRaw || typeof aiRaw !== "object") {
        return buildFallbackShootoutKick(f, side, roundNum, hPart, aPart, side === "home" ? takenIdx : 0, side === "away" ? takenIdx : 0, hName, aName, r, curH, curA, kickNum);
      }
      const isHome = side === "home";
      const takers = isHome ? hPart.takers : aPart.takers;
      const oppGk = isHome ? aPart.gk : hPart.gk;
      const rawPid = String(aiRaw.takerId || aiRaw.takerPid || "").trim();
      const rawName = String(aiRaw.takerName || aiRaw.taker || "").trim().toLowerCase();
      const matchedTaker = (rawPid && takers.find((t: any) => String(t.id) === rawPid))
        || (rawName && takers.find((t: any) => String(t.name || "").trim().toLowerCase() === rawName))
        || takers[takenIdx % takers.length]
        || { id: null, name: aiRaw.takerName || (isHome ? `Игрок «${hName}»` : `Игрок «${aName}»`), pos: "ЦФ" };
      const rawOut = String(aiRaw.outcome || "").trim().toLowerCase();
      const outcome: "goal" | "saved" | "post" | "miss" =
        rawOut === "saved" || rawOut === "save" ? "saved"
        : rawOut === "post" || rawOut === "bar" || rawOut === "woodwork" ? "post"
        : rawOut === "miss" || rawOut === "missed" || rawOut === "over" || rawOut === "wide" ? "miss"
        : rawOut === "goal" || rawOut === "scored" ? "goal"
        : (aiRaw.scored === false ? "saved" : "goal");
      const scored = outcome === "goal";
      const nextH = curH + (scored && isHome ? 1 : 0);
      const nextA = curA + (scored && !isHome ? 1 : 0);
      let text = sanitizeShootoutText(String(aiRaw.text || aiRaw.commentary || ""));
      if (text.length < 18) {
        const fbK = buildFallbackShootoutKick(f, side, roundNum, hPart, aPart, isHome ? takenIdx : 0, !isHome ? takenIdx : 0, hName, aName, r, curH, curA, kickNum);
        text = fbK.text;
      }
      return {
        kickNum,
        round: roundNum,
        side,
        teamId: f[side],
        teamName: isHome ? hName : aName,
        takerPid: matchedTaker.id || null,
        takerName: matchedTaker.name || "Игрок",
        gkPid: oppGk?.id || null,
        gkName: oppGk?.name || "вратарь",
        scored,
        outcome,
        scoreAfter: [nextH, nextA] as [number, number],
        text
      };
    };

    const hQueue = rawKicks.filter((x: any) => String(x?.side || "").toLowerCase() === "home");
    const aQueue = rawKicks.filter((x: any) => String(x?.side || "").toLowerCase() === "away");
    let h = 0, a = 0;
    let hTaken = 0, aTaken = 0;
    const kicks: any[] = [];

    const pushAiOrFb = (side: "home" | "away", roundNum: number) => {
      const takenIdx = side === "home" ? hTaken++ : aTaken++;
      const aiRaw = side === "home" ? hQueue.shift() : aQueue.shift();
      const k = resolveAiKick(side, roundNum, aiRaw, h, a, kicks.length + 1, takenIdx);
      h = k.scoreAfter[0];
      a = k.scoreAfter[1];
      kicks.push(k);
    };

    for (let roundNum = 1; roundNum <= kicksPerSide; roundNum++) {
      pushAiOrFb("home", roundNum);
      if (h - a > kicksPerSide - aTaken || a - h > kicksPerSide - hTaken) break;
      pushAiOrFb("away", roundNum);
      if (h - a > kicksPerSide - aTaken || a - h > kicksPerSide - hTaken) break;
    }

    let sdRound = kicksPerSide + 1;
    while (h === a && sdRound <= kicksPerSide + 15) {
      pushAiOrFb("home", sdRound);
      pushAiOrFb("away", sdRound);
      sdRound++;
    }
    if (h === a) {
      pushAiOrFb("home", sdRound);
      if (h === a) {
        const last = kicks[kicks.length - 1];
        h++;
        if (last) {
          last.scored = true;
          last.outcome = "goal";
          last.scoreAfter = [h, a];
          last.text = `${last.takerName} точным ударом под перекладину приносит победу своей команде в затянувшейся серии!`;
        }
      }
    }
    return { hg: h, ag: a, winner: h > a ? "home" : "away", kicks };
  } catch (err: any) {
    console.warn("shootoutWithAI fallback:", err?.message || err);
    return shootout(f, m, opts);
  }
}

function appendShootoutEventsToMatch(f: any, m: any, emitLive = false) {
  if (!m || !Array.isArray(m.events) || !f?.pen?.kicks?.length) return;
  if (m.events.some((ev: any) => String(ev.type || "").startsWith("pen_shootout"))) return;
  const hScore = f.hg ?? 0;
  const aScore = f.ag ?? 0;
  const ftEv = [...m.events].reverse().find((ev: any) => ev.type === "fulltime");
  const schedMin = __srvCtx.resolveMatchFormat(f).totalMinutes || 90;
  const baseMin = ftEv ? Math.max(schedMin, Number(ftEv.min) || schedMin) : schedMin;
  const playedEt = !!(m?.ctx?.playedExtraTime || (__srvCtx.resolveMatchTieBreakerRule(f).hasExtraTime && baseMin > schedMin));
  const phaseLabel = playedEt ? "Дополнительное время" : "Основное время";
  const introText = hScore === aScore
    ? `${phaseLabel} завершилось вничью (${hScore}:${aScore}). Победитель определится в серии послематчевых пенальти!`
    : `Матч завершён со счётом ${hScore}:${aScore}, но по регламенту встречи проводится послематчевая серия пенальти!`;
  let idx = m.events.length;
  let clockSec = baseMin * 60 + 59 + 20;
  const startEv = {
    i: idx++,
    min: Math.floor(clockSec / 60),
    sec: clockSec % 60,
    team: "none",
    type: "pen_shootout_start",
    players: [],
    pids: [],
    score: [hScore, aScore],
    penKickLabel: "Серия",
    text: introText
  };
  m.events.push(startEv);
  if (emitLive) pushLive(f.id, { type: "event", e: startEv });
  for (const k of f.pen.kicks) {
    clockSec += 35;
    const evType = k.scored ? "pen_shootout_goal" : k.outcome === "saved" ? "pen_shootout_save" : "pen_shootout_miss";
    const statusLabel = k.scored ? "ГОЛ" : k.outcome === "saved" ? "СЕЙВ" : k.outcome === "post" ? "ШТАНГА" : "ПРОМАХ";
    const ev = {
      i: idx++,
      min: Math.floor(clockSec / 60),
      sec: clockSec % 60,
      team: k.side,
      type: evType,
      players: [k.takerName, k.gkName].filter(Boolean),
      pids: [k.takerPid, k.gkPid].filter(Boolean),
      score: [hScore, aScore],
      penScore: k.scoreAfter,
      penKickLabel: `Пен. ${k.round}`,
      text: `Удар ${k.round} (${k.teamName}) · ${statusLabel}! ${k.text} (Счёт серии: ${k.scoreAfter[0]}:${k.scoreAfter[1]})`
    };
    m.events.push(ev);
    if (emitLive) pushLive(f.id, { type: "event", e: ev });
  }
  f.pos = m.events.length;
}

function reclaimStaleMatches(now = Date.now()) {
  let reclaimed = 0;
  let touched = false;
  for (const f of __srvCtx.db?.fixtures || []) {
    if (!f) continue;
    if (isOwnedByOtherInstance(f)) continue;
    if (f.status === "queued") {
      const inLocalQueue = queue.some((j) => j.id === f.id);
      if (!inLocalQueue && !claimingIds.has(f.id)) {
        f.status = "scheduled";
        f.hold = null;
        f._genToken = null;
        f._ownerId = null;
        f._ownerAt = 0;
        reclaimed++;
        touched = true;
      }
    } else if (f.status === "generating") {
      if (f.hold) {
        const mSaved = __srvCtx.getMatch(f.id);
        if (mSaved?.events?.length && !mSaved?.partial) {
          if (f.hold <= now && !timers[f.id]) {
            beginLive(f.id);
            touched = true;
          }
        } else if (now - Number(f.genProgress?.updatedAt || f._ownerAt || 0) > OWNER_STALE_MS) {
          f.status = "scheduled";
          f.hold = null;
          f._genToken = null;
          f._ownerId = null;
          f._ownerAt = 0;
          if (!f.err) f.err = "Ожидание запуска трансляции истекло без данных матча — статус сброшен.";
          reclaimed++;
          touched = true;
        }
      } else {
        const hasActiveLocalToken = !!(f._genToken && activeGenTokens.has(f._genToken));
        const lastBeat = Number(f.genProgress?.updatedAt || f._ownerAt || 0);
        const isStale = lastBeat <= 0 || (now - lastBeat > OWNER_STALE_MS);
        const isOrphanedLocal = !hasActiveLocalToken && (!__srvCtx.pgActive || f._ownerId === __srvCtx.INSTANCE_ID || !f._ownerId);
        if (!hasActiveLocalToken && (isOrphanedLocal || isStale)) {
          f.status = "scheduled";
          f.hold = null;
          f._genToken = null;
          f._ownerId = null;
          f._ownerAt = 0;
          if (!f.err) f.err = "Предыдущая генерация была прервана или зависла — статус сброшен.";
          reclaimed++;
          touched = true;
        } else if (hasActiveLocalToken && isStale && now - lastBeat > OWNER_STALE_MS * 2) {
          f.status = "scheduled";
          f.hold = null;
          f._genToken = null;
          f._ownerId = null;
          f._ownerAt = 0;
          if (!f.err) f.err = "Генерация превысила лимит времени и была сброшена.";
          reclaimed++;
          touched = true;
        }
      }
    }
  }
  if (touched) __srvCtx.save("fixtures");
  return reclaimed;
}

function resumeLive() {
  reclaimStaleMatches(Date.now());
  let touched = false;
  for (const f of __srvCtx.db.fixtures) {
    if (!["live", "generating", "queued"].includes(f.status)) continue;
    if (isOwnedByOtherInstance(f)) continue;
    if (f.status === "live" && __srvCtx.getMatch(f.id)) {
      f._ownerId = __srvCtx.INSTANCE_ID;
      f._ownerAt = Date.now();
      __srvCtx.pgRefreshOwner(f.id, __srvCtx.INSTANCE_ID);
      startLive(f.id);
      touched = true;
    } else if (f.status === "generating" && f.hold && __srvCtx.getMatch(f.id)?.events?.length) {
      const fid = f.id;
      const waitMs = Math.max(0, f.hold - Date.now());
      if (waitMs > 2147483647) {
        f.status = "scheduled";
        f.hold = null;
        f._ownerId = null;
        f._ownerAt = 0;
        touched = true;
      } else {
        f._ownerId = __srvCtx.INSTANCE_ID;
        f._ownerAt = Date.now();
        __srvCtx.pgRefreshOwner(f.id, __srvCtx.INSTANCE_ID);
        if (timers[fid]) clearTimeout(timers[fid]);
        timers[fid] = setTimeout(() => beginLive(fid), waitMs);
        touched = true;
      }
    } else {
      f.status = "scheduled";
      f.hold = null;
      f._genToken = null;
      f._ownerId = null;
      f._ownerAt = 0;
      touched = true;
    }
  }
  if (touched) __srvCtx.save("fixtures");
}
}

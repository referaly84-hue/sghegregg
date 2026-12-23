// @ts-nocheck
import "dotenv/config";
import crypto2 from "crypto";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  COMMENTATORS,
  getCommentatorById,
  resolveMatchCommentatorBooth,
  pubCommentatorBooth,
  buildDisciplinaryProfile,
  buildRefereeControversyPlan,
  buildMatchFacts,
  buildCommentatorPromptBlock,
  auditAiMatchRepetition,
  diversifyMatchEvents,
  inflectRuPerson,
  inflectRuClub
} from "./src/broadcast_engine.ts";
import {
  PRESET_FOREIGN_NATIONAL_TEAMS,
  resolvePresetForeignNational,
  buildPresetForeignPlayers
} from "./src/foreign_national_squads.ts";
import {
  StadiumCatalogEntry,
  StadiumRecord,
  STADIUM_PITCH_TYPES,
  STADIUM_ROOF_TYPES,
  STADIUM_CATEGORIES,
  getCatalogArenaForTeam,
  getAllCatalogArenas,
  getForeignPresetArena,
  makeDefaultStadiumFromTeam
} from "./src/stadiums_catalog.ts";
import express from "express";
import compression from "compression";
import fs3 from "fs";
import path3 from "path";
import crypto3 from "crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { fileURLToPath } from "url";
import {
  ADSGRAM_BLOCKS,
  awardSeasonPredictionPrizes,
  buildNationalAdSummary,
  buildNationalProposalAiLines,
  buildSponsorSummary,
  checkAndConsumeFriendlyAcceptAd,
  checkAndConsumeFriendlyRequestAd,
  checkInterviewAdAllowed,
  ensureAdsgramBlocksSyncedToCode,
  ensureOwnerProfile,
  getAdsgramBlocks,
  getFriendlyBreakUsage,
  getFriendlyCooldownSummary,
  getInterviewCooldownSummary,
  getNtFriendlyAdSummary,
  getTransferCooldownSummary,
  isVerifiedMgramProof,
  spendNtFriendlyAds,
  refundNtFriendlyAds,
  NT_FRIENDLY_REQUIRED_ADS,
  NT_FRIENDLY_REFUND_ADS,
  PLAYER_TALK_REQUIRED_BLOCK_ID,
  getNationalProposals,
  getPlayerTalkCooldownSummary,
  linkTelegramToClub,
  recordInterviewAdCooldown,
  recordTransferAdCooldown,
  registerAdsAndPredictionsRoutes,
  resolveActor,
  scoreNationalCandidateWithVotes,
  settlePredictionsForFixture,
  computePredictionLeaderboard,
  verifyAndConsumeAdProof,
  startAdsSdkWarmup,
  stopAdsSdkWarmup,
  type AdServerContext,
} from "./server_ads_predictions.ts";
import {
  AWAY_LOGISTICS_EVAL_GUIDE,
  ensureFixtureLogisticsAiImpact,
  getAwayLogisticsLockInfo,
  getAwayLogisticsMatchImpact,
  getAllClubAwaySummaries,
  getClubAwayFixturesSummary,
  isAwayOrTravelFixture,
  registerAwayLogisticsRoutes,
  saveFixtureLogisticsAiEvalFromMatch,
  type AwayLogisticsServerContext,
} from "./server_away_logistics.ts";
import {
  applyNoShowTechDefeatFine,
  getAllClubFinesSummaries,
  getClubFinesSummary,
  processMatchFinesAndFairPlay,
  registerFinesFairPlayRoutes,
  type FinesFairPlayContext,
} from "./server_fines_fairplay.ts";
import {
  buildMatchBonusImpact,
  getClubMatchBonusesSummary,
  registerMatchBonusesRoutes,
  saveMatchBonusRecord,
  settleMatchBonuses,
  type MatchBonusContext,
} from "./server_match_bonuses.ts";
import {
  buildClubMoraleMap,
  computePlayerMood,
  ensureMoraleStores,
  registerPlayerMoraleRoutes,
  resetPlayerMoraleOnTransfer,
  updateMoraleAfterMatch,
  type PlayerMoraleContext,
} from "./server_player_morale.ts";
import {
  buildRelationshipsClubSnapshot,
  ensureRelationshipsStores,
  getCoachAdmirers,
  getPlayerRelationshipsSummary,
  handleCoachDismissalForRelationships,
  recordCoachBond,
  recordDirectorBond,
  registerRelationshipsRoutes,
  updateRelationshipsAfterMatch,
  type RelationshipsContext,
} from "./server_relationships.ts";
import {
  buildTeamMatchPsychologyImpact,
  ensureDramaStores,
  evaluateClubDramaAfterMatch,
  getClubDramaSnapshot,
  getPlayerDramaFlags,
  recordKeyPlayerSaleDramaImpact,
  recordPlayerTalkDramaImpact,
  recordTransferArrivalDramaCooling,
  recordTransferRejectionDramaImpact,
  registerClubDramaRoutes,
  resetCoachDramaOnChange,
  type ClubDramaContext,
} from "./server_club_drama.ts";
import {
  buildClubBankSummary,
  registerClubBankRoutes,
  type ClubBankContext,
} from "./server_club_bank.ts";
import {
  createChannelsController,
  type ChannelRuleKey,
  type ChannelsServerContext,
} from "./server_channels.ts";
import {
  PREMATCH_ALERT_CHECK_INTERVAL_MS,
  scanPreMatchTgAlerts,
  type PreMatchAlertsContext,
} from "./server_prematch_alerts.ts";
import {
  createMatchTvController,
  type MatchTvShowContext,
} from "./server_matchtv_show.ts";
import {
  buildStadiumMatchImpact,
  ensureStadiumActivitiesDb,
  getAllClubFanRatingSummaries,
  getClubFanRatingSummary,
  getClubMatchdayHub,
  registerStadiumActivitiesRoutes,
  saveFixtureStadiumAiEvalFromMatch,
  settleMatchdayStadium,
  type StadiumActivitiesServerContext,
} from "./server_stadium_activities.ts";
import {
  advanceSeasonalTournament,
  buildTournamentSchedulePlan,
  computeTournamentGroupTables,
  computeTournamentStandings,
  ensureCampsDb,
  estimateTournamentTotalRounds,
  generateTournamentSchedule,
  getClubCampsSummary,
  getPlayerCampMatchBonus,
  getTournamentExpectedTotalMatches,
  normalizeTournamentFormatConfig,
  parseMskDateTimeToMs,
  processExpiredTournamentInvites,
  registerCampsAndTournamentsRoutes,
  resolveWorldLocation,
  TOURNAMENT_FORMATS,
  startCampsInviteSweep,
  stopCampsInviteSweep,
  type CampsTournamentsContext,
} from "./server_camps_tournaments.ts";
import {
  computeExpectedPointsPair,
  computeGoalkeeperCompMetrics,
  extractMatchPenaltyAttempts,
  registerAdvancedStatsRoutes,
  type AdvancedStatsServerContext,
} from "./server_advanced_stats.ts";
import {
  getWrappedConfig,
  registerAnalyticsWrappedRoutes,
  type AnalyticsWrappedContext,
} from "./server_analytics_wrapped.ts";
import {
  getClubBoardGoalsSummary,
  registerBoardGoalsRoutes,
  type BoardGoalsContext,
} from "./server_board_goals.ts";
import {
  registerFanAwardsRoutes,
  type FanAwardsContext,
} from "./server_fan_awards.ts";
import {
  createStabilityController,
} from "./server_stability.ts";
import {
  OFFICIAL_LOGOS as OFFICIAL_SERVER_LOGOS,
  isManagedBundledLogo,
  normClubLogoKey,
  lookupExactOfficialLogo,
  resolveOfficialLogo,
} from "./src/logos.ts";
import pg from "pg";
import crypto from "crypto";
import fs2 from "fs";
import path2 from "path";
import { registerAuthDbModule } from "./server_auth_db.ts";
import { registerTelegramAiModule } from "./server_telegram_ai.ts";
import { registerTransfersModule } from "./server_transfers.ts";
import { registerClubOpsModule } from "./server_club_ops.ts";
import { registerAdminCoreModule } from "./server_admin_core.ts";
import { registerDiagnosticsRoutes } from "./server_diagnostics.ts";
import { runDbIntegrityAudit } from "./server_diagnostics/db_integrity_check.ts";
import { registerCoreConfigModule } from "./server_core_config.ts";
import { registerInterviewsAwardsModule } from "./server_interviews_awards.ts";
import { registerWeatherScoutsModule } from "./server_weather_scouts.ts";
import { registerWorldDbModule } from "./server_world_db.ts";
import { registerAiRuntimeModule } from "./server_ai_runtime.ts";
import { registerTacticsFatigueModule } from "./server_tactics_fatigue.ts";
import { registerMatchEngineModule } from "./server_match_engine.ts";
import { registerScheduleTgModule } from "./server_schedule_tg.ts";
import { registerPublicHelpersModule } from "./server_public_helpers.ts";
import { registerPublicRoutesModule } from "./server_public_routes.ts";
import { registerTmUtilsModule } from "./server_tm_utils.ts";
import { registerSeoRoutes } from "./server_seo.ts";
import type { ServerContext } from "./server_types.ts";

const serverCtx = {} as ServerContext;
const __srvCtx: ServerContext = serverCtx;
serverCtx.shouldStartWorkers = shouldStartBackgroundWorkers;
Object.defineProperties(serverCtx, {
  ADSGRAM_BLOCKS: { enumerable: true, configurable: true, get: () => ADSGRAM_BLOCKS },
  APP_VERSION: { enumerable: true, configurable: true, get: () => getAppVersion() },
  COMMENTATORS: { enumerable: true, configurable: true, get: () => COMMENTATORS },
  DATA_DIR: { enumerable: true, configurable: true, get: () => DATA_DIR },
  DB_FILE: { enumerable: true, configurable: true, get: () => DB_FILE },
  DEFAULT_GEMINI_PRIMARY_MODEL: { enumerable: true, configurable: true, get: () => DEFAULT_GEMINI_PRIMARY_MODEL },
  DEFAULT_MISTRAL_FALLBACK_MODEL: { enumerable: true, configurable: true, get: () => DEFAULT_MISTRAL_FALLBACK_MODEL },
  DEFAULT_MISTRAL_PRIMARY_MODEL: { enumerable: true, configurable: true, get: () => DEFAULT_MISTRAL_PRIMARY_MODEL },
  DIST_ROOT_DIR: { enumerable: true, configurable: true, get: () => DIST_ROOT_DIR },
  GEMINI_PRESET_MODELS: { enumerable: true, configurable: true, get: () => GEMINI_PRESET_MODELS },
  MDIR: { enumerable: true, configurable: true, get: () => MDIR },
  NT_FRIENDLY_REFUND_ADS: { enumerable: true, configurable: true, get: () => NT_FRIENDLY_REFUND_ADS },
  NT_FRIENDLY_REQUIRED_ADS: { enumerable: true, configurable: true, get: () => NT_FRIENDLY_REQUIRED_ADS },
  PLAYER_TALK_REQUIRED_BLOCK_ID: { enumerable: true, configurable: true, get: () => PLAYER_TALK_REQUIRED_BLOCK_ID },
  PRESET_FOREIGN_NATIONAL_TEAMS: { enumerable: true, configurable: true, get: () => PRESET_FOREIGN_NATIONAL_TEAMS },
  PUBLIC_ROOT_DIR: { enumerable: true, configurable: true, get: () => PUBLIC_ROOT_DIR },
  ROLE_KEYS: { enumerable: true, configurable: true, get: () => ROLE_KEYS },
  ROLE_LABELS: { enumerable: true, configurable: true, get: () => ROLE_LABELS },
  STADIUM_PITCH_TYPES: { enumerable: true, configurable: true, get: () => STADIUM_PITCH_TYPES },
  STADIUM_ROOF_TYPES: { enumerable: true, configurable: true, get: () => STADIUM_ROOF_TYPES },
  SYS_DEFAULT: { enumerable: true, configurable: true, get: () => SYS_DEFAULT, set: (v: any) => { SYS_DEFAULT = v; } },
  TOURNAMENT_FORMATS: { enumerable: true, configurable: true, get: () => TOURNAMENT_FORMATS },
  __dirname: { enumerable: true, configurable: true, get: () => __dirname },
  _dbReloadInFlight: { enumerable: true, configurable: true, get: () => _dbReloadInFlight, set: (v: any) => { _dbReloadInFlight = v; } },
  admin: { enumerable: true, configurable: true, get: () => admin },
  advanceSeasonalTournament: { enumerable: true, configurable: true, get: () => advanceSeasonalTournament },
  app: { enumerable: true, configurable: true, get: () => app },
  applyNoShowTechDefeatFine: { enumerable: true, configurable: true, get: () => applyNoShowTechDefeatFine },
  awardSeasonPredictionPrizes: { enumerable: true, configurable: true, get: () => awardSeasonPredictionPrizes },
  buildClubBankSummary: { enumerable: true, configurable: true, get: () => buildClubBankSummary },
  buildClubMoraleMap: { enumerable: true, configurable: true, get: () => buildClubMoraleMap },
  buildMatchBonusImpact: { enumerable: true, configurable: true, get: () => buildMatchBonusImpact },
  buildNationalAdSummary: { enumerable: true, configurable: true, get: () => buildNationalAdSummary },
  buildNationalProposalAiLines: { enumerable: true, configurable: true, get: () => buildNationalProposalAiLines },
  buildPresetForeignPlayers: { enumerable: true, configurable: true, get: () => buildPresetForeignPlayers },
  buildSponsorSummary: { enumerable: true, configurable: true, get: () => buildSponsorSummary },
  buildTournamentSchedulePlan: { enumerable: true, configurable: true, get: () => buildTournamentSchedulePlan },
  canViewFixture: { enumerable: true, configurable: true, get: () => canViewFixture },
  channelsCtrl: { enumerable: true, configurable: true, get: () => channelsCtrl, set: (v: any) => { channelsCtrl = v; } },
  checkAndConsumeFriendlyAcceptAd: { enumerable: true, configurable: true, get: () => checkAndConsumeFriendlyAcceptAd },
  checkAndConsumeFriendlyRequestAd: { enumerable: true, configurable: true, get: () => checkAndConsumeFriendlyRequestAd },
  clearStaleFixtureAiErrors: { enumerable: true, configurable: true, get: () => clearStaleFixtureAiErrors },
  computeTournamentGroupTables: { enumerable: true, configurable: true, get: () => computeTournamentGroupTables },
  computeTournamentStandings: { enumerable: true, configurable: true, get: () => computeTournamentStandings },
  crypto2: { enumerable: true, configurable: true, get: () => crypto2 },
  crypto3: { enumerable: true, configurable: true, get: () => crypto3 },
  crypto: { enumerable: true, configurable: true, get: () => crypto },
  db: { enumerable: true, configurable: true, get: () => db, set: (v: any) => { db = v; } },
  ensureCampsDb: { enumerable: true, configurable: true, get: () => ensureCampsDb },
  ensureMoraleStores: { enumerable: true, configurable: true, get: () => ensureMoraleStores },
  ensureRelationshipsStores: { enumerable: true, configurable: true, get: () => ensureRelationshipsStores },
  ensureDramaStores: { enumerable: true, configurable: true, get: () => ensureDramaStores },
  ensureOwnerProfile: { enumerable: true, configurable: true, get: () => ensureOwnerProfile },
  ensureStadiumActivitiesDb: { enumerable: true, configurable: true, get: () => ensureStadiumActivitiesDb },
  estimateTournamentTotalRounds: { enumerable: true, configurable: true, get: () => estimateTournamentTotalRounds },
  fail: { enumerable: true, configurable: true, get: () => fail },
  fileURLToPath: { enumerable: true, configurable: true, get: () => fileURLToPath },
  fs3: { enumerable: true, configurable: true, get: () => fs3 },
  generateTournamentSchedule: { enumerable: true, configurable: true, get: () => generateTournamentSchedule },
  getAdsCtx: { enumerable: true, configurable: true, get: () => getAdsCtx },
  getAdsgramBlocks: { enumerable: true, configurable: true, get: () => getAdsgramBlocks },
  getAdvancedStatsCtx: { enumerable: true, configurable: true, get: () => getAdvancedStatsCtx },
  getAllCatalogArenas: { enumerable: true, configurable: true, get: () => getAllCatalogArenas },
  getBoardGoalsCtx: { enumerable: true, configurable: true, get: () => getBoardGoalsCtx },
  getBonusesCtx: { enumerable: true, configurable: true, get: () => getBonusesCtx },
  getCampsCtx: { enumerable: true, configurable: true, get: () => getCampsCtx },
  getCatalogArenaForTeam: { enumerable: true, configurable: true, get: () => getCatalogArenaForTeam },
  getClubAwayFixturesSummary: { enumerable: true, configurable: true, get: () => getClubAwayFixturesSummary },
  getClubBankCtx: { enumerable: true, configurable: true, get: () => getClubBankCtx },
  getClubBoardGoalsSummary: { enumerable: true, configurable: true, get: () => getClubBoardGoalsSummary },
  getClubCampsSummary: { enumerable: true, configurable: true, get: () => getClubCampsSummary },
  getClubFanRatingSummary: { enumerable: true, configurable: true, get: () => getClubFanRatingSummary },
  getClubFinesSummary: { enumerable: true, configurable: true, get: () => getClubFinesSummary },
  getClubMatchBonusesSummary: { enumerable: true, configurable: true, get: () => getClubMatchBonusesSummary },
  getClubMatchdayHub: { enumerable: true, configurable: true, get: () => getClubMatchdayHub },
  getCoachAdmirers: { enumerable: true, configurable: true, get: () => getCoachAdmirers },
  getCommentatorById: { enumerable: true, configurable: true, get: () => getCommentatorById },
  getFinesCtx: { enumerable: true, configurable: true, get: () => getFinesCtx },
  getForeignPresetArena: { enumerable: true, configurable: true, get: () => getForeignPresetArena },
  getFriendlyBreakUsage: { enumerable: true, configurable: true, get: () => getFriendlyBreakUsage },
  getFriendlyCooldownSummary: { enumerable: true, configurable: true, get: () => getFriendlyCooldownSummary },
  getLogisticsCtx: { enumerable: true, configurable: true, get: () => getLogisticsCtx },
  getMoraleCtx: { enumerable: true, configurable: true, get: () => getMoraleCtx },
  getPlayerRelationshipsSummary: { enumerable: true, configurable: true, get: () => getPlayerRelationshipsSummary },
  getRelationshipsCtx: { enumerable: true, configurable: true, get: () => getRelationshipsCtx },
  getDramaCtx: { enumerable: true, configurable: true, get: () => getDramaCtx },
  getClubDramaSnapshot: { enumerable: true, configurable: true, get: () => getClubDramaSnapshot },
  buildTeamMatchPsychologyImpact: { enumerable: true, configurable: true, get: () => buildTeamMatchPsychologyImpact },
  getPlayerDramaFlags: { enumerable: true, configurable: true, get: () => getPlayerDramaFlags },
  evaluateClubDramaAfterMatch: { enumerable: true, configurable: true, get: () => evaluateClubDramaAfterMatch },
  recordKeyPlayerSaleDramaImpact: { enumerable: true, configurable: true, get: () => recordKeyPlayerSaleDramaImpact },
  recordTransferArrivalDramaCooling: { enumerable: true, configurable: true, get: () => recordTransferArrivalDramaCooling },
  recordTransferRejectionDramaImpact: { enumerable: true, configurable: true, get: () => recordTransferRejectionDramaImpact },
  resetCoachDramaOnChange: { enumerable: true, configurable: true, get: () => resetCoachDramaOnChange },
  buildRelationshipsClubSnapshot: { enumerable: true, configurable: true, get: () => buildRelationshipsClubSnapshot },
  handleCoachDismissalForRelationships: { enumerable: true, configurable: true, get: () => handleCoachDismissalForRelationships },
  recordCoachBond: { enumerable: true, configurable: true, get: () => recordCoachBond },
  recordDirectorBond: { enumerable: true, configurable: true, get: () => recordDirectorBond },
  getNtFriendlyAdSummary: { enumerable: true, configurable: true, get: () => getNtFriendlyAdSummary },
  getPlayerTalkCooldownSummary: { enumerable: true, configurable: true, get: () => getPlayerTalkCooldownSummary },
  getTournamentExpectedTotalMatches: { enumerable: true, configurable: true, get: () => getTournamentExpectedTotalMatches },
  getTransferCooldownSummary: { enumerable: true, configurable: true, get: () => getTransferCooldownSummary },
  isMainClubTeam: { enumerable: true, configurable: true, get: () => isMainClubTeam },
  isManagedBundledLogo: { enumerable: true, configurable: true, get: () => isManagedBundledLogo },
  isSecondOrReserveTeam: { enumerable: true, configurable: true, get: () => isSecondOrReserveTeam },
  isVerifiedMgramProof: { enumerable: true, configurable: true, get: () => isVerifiedMgramProof },
  linkTelegramToClub: { enumerable: true, configurable: true, get: () => linkTelegramToClub },
  makeDefaultStadiumFromTeam: { enumerable: true, configurable: true, get: () => makeDefaultStadiumFromTeam },
  matchTvCtrl: { enumerable: true, configurable: true, get: () => matchTvCtrl },
  needClub: { enumerable: true, configurable: true, get: () => needClub },
  normalizeTournamentFormatConfig: { enumerable: true, configurable: true, get: () => normalizeTournamentFormatConfig },
  parseMskDateTimeToMs: { enumerable: true, configurable: true, get: () => parseMskDateTimeToMs },
  path3: { enumerable: true, configurable: true, get: () => path3 },
  pg: { enumerable: true, configurable: true, get: () => pg },
  portraitJob: { enumerable: true, configurable: true, get: () => portraitJob },
  processExpiredTournamentInvites: { enumerable: true, configurable: true, get: () => processExpiredTournamentInvites },
  recordTransferAdCooldown: { enumerable: true, configurable: true, get: () => recordTransferAdCooldown },
  refundNtFriendlyAds: { enumerable: true, configurable: true, get: () => refundNtFriendlyAds },
  resetPlayerMoraleOnTransfer: { enumerable: true, configurable: true, get: () => resetPlayerMoraleOnTransfer },
  resolveActor: { enumerable: true, configurable: true, get: () => resolveActor },
  resolvePresetForeignNational: { enumerable: true, configurable: true, get: () => resolvePresetForeignNational },
  resolveWorldLocation: { enumerable: true, configurable: true, get: () => resolveWorldLocation },
  runAutoStartTick: { enumerable: true, configurable: true, get: () => runAutoStartTick },
  saveMatchBonusRecord: { enumerable: true, configurable: true, get: () => saveMatchBonusRecord },
  scoreNationalCandidateWithVotes: { enumerable: true, configurable: true, get: () => scoreNationalCandidateWithVotes },
  settlePredictionsForFixture: { enumerable: true, configurable: true, get: () => settlePredictionsForFixture },
  spendNtFriendlyAds: { enumerable: true, configurable: true, get: () => spendNtFriendlyAds },
  stabilityCtrl: { enumerable: true, configurable: true, get: () => stabilityCtrl, set: (v: any) => { stabilityCtrl = v; } },
  verifyAndConsumeAdProof: { enumerable: true, configurable: true, get: () => verifyAndConsumeAdProof },
});

// Core bootstrap constants, paths, secrets & initial DB load
const DEFAULT_GEMINI_PRIMARY_MODEL = "gemini-4-hydrogen";

const DEFAULT_MISTRAL_PRIMARY_MODEL = "ministral-14b-latest";

const DEFAULT_MISTRAL_FALLBACK_MODEL = "ministral-8b-latest";

const GEMINI_PRESET_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite"
];

const BASE_APP_VERSION = (() => {
  try {
    const pkgPath = path3.resolve(path3.dirname(fileURLToPath(import.meta.url)), "package.json");
    const pkg = JSON.parse(fs3.readFileSync(pkgPath, "utf8"));
    return String(pkg?.version || "1.0.1");
  } catch {
    return "1.0.1";
  }
})();

function getAppVersion(): string {
  const custom = String(db?.settings?.appVersion || "").trim().replace(/^v/i, "");
  return custom || BASE_APP_VERSION;
}

let stabilityCtrl: ReturnType<typeof createStabilityController> | null = null;

const PUBLIC_ROOT_DIR = path3.join(path3.dirname(fileURLToPath(import.meta.url)), "public");

const DIST_ROOT_DIR = path3.join(path3.dirname(fileURLToPath(import.meta.url)), "dist");

var __filename = fileURLToPath(import.meta.url);

var __dirname = path3.dirname(__filename);

var PORT = (process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT)
  ? Number(process.env.DEFAULT_APP_PORT || 3000)
  : (Number(process.env.PORT) || 3000);

var DATA_DIR = process.env.DATA_DIR || path3.join(__dirname, "data");

var MDIR = path3.join(DATA_DIR, "matches");

fs3.mkdirSync(MDIR, { recursive: true });

var DB_FILE = path3.join(DATA_DIR, "db.json");

var SYS_DEFAULT = "";

try {
  SYS_DEFAULT = fs3.readFileSync(path3.join(__dirname, "prompt.txt"), "utf8");
} catch {
  SYS_DEFAULT = `Ты — профессиональный российский футбольный комментатор и реалистичный симулятор матчей (VRPL, Кубок России, Суперкубок, ФНЛ, товарищеские и стыковые матчи).
Симулируй указанный отрезок матча максимально живо, тактически достоверно и строго учитывай все входные данные: футбольный профиль каждого игрока (стиль игры, опыт и реальный клуб, статистику 2 сезонов, форму, характер, усталость и позицию на поле — БЕЗ каких-либо числовых рейтингов), тактику и профиль главного тренера, судейскую манеру и VAR, погоду и календарь. Используй ТОЛЬКО игроков из переданных составов.

═══ РАЗДЕЛ 0: ПРЕМАТЧ И ПОСТМАТЧ ═══
• Прематч создавай ТОЛЬКО в первом отрезке матча (когда отрезок начинается с минуты 1). У каждого события прематча ОБЯЗАТЕЛЬНО указывай отрицательную минуту min от -15 до -1 (по порядку времени до стартового свистка).
• Допустимые типы прематча: commentator_intro, lineup, tactical_note, stat_display, crowd, walkout, anthem, coin_toss, photo, warmup, kickoff_buildup, incident.
• 0.8 (постматч): после fulltime в конце матча можно добавить 1–3 коротких события (финальная минута .. +5 мин) с типами crowd, tactical_note или incident.

═══ РАЗДЕЛ 1: ГОЛЫ, ОПАСНЫЕ МОМЕНТЫ, ОТМЕНА ГОЛА И СЧЁТ (СТРОГО!) ═══
• Движок подсчитывает счёт, бомбардиров и статистику ИСКЛЮЧИТЕЛЬНО по событиям с "type": "goal" или "type": "own_goal".
• Гол засчитан = ОБЯЗАТЕЛЬНО отдельное событие "type": "goal" (или "own_goal" при автоголе), после чего счёт на табло меняется (+1). В событии "goal" в "team" указывай забившую команду, в "players" — [автор гола] или [автор гола, ассистент]. В "own_goal" в "team" указывай команду, В ПОЛЬЗУ КОТОРОЙ засчитан гол (кому прибавляется +1 на табло), а в "players" — [игрок, срезавший мяч в свои ворота].
• Если гола НЕТ (удар отбит вратарём, заблокирован, прошёл мимо, попал в штангу/перекладину) — ЗАПРЕЩЕНО писать в тексте «ГОЛ!», «мяч в сетке!», «счёт открыт», «1:0» и т.п. В самом событии "shot", "freekick", "penalty" или промежуточном "highlight" строго ЗАПРЕЩЕНО спойлерить исход («во вратаря», «по центру», «выше створа», «мимо», «ГОЛ!», счёт). Разделяй острый эпизод ПОШАГОВО (шаг 1–3 сек): 1) "shot" — ТОЛЬКО приём и удар с конкретной деталью (с лёта, головой с фланга, из-за дуги, с острого угла — БЕЗ «...получает мяч и бьёт!» и БЕЗ вратаря); 2) опционально "highlight" — траектория мяча или реакция кипера (БЕЗ спойлера исхода); 3) "goal" / "own_goal" / "save" / "miss" / "post" / "tackle" — ПОЛНАЯ развязка (1–2 живых предложения). КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО писать сухие однословные заглушки («Сейв!», «Спасение!», «Мимо!», «Штанга!»), штамповать одинаковые спасения «кончиками пальцев переводит на угловой» (большинство сейвов в футболе — рабочие приёмы в руки/корпус, отбивы в сторону, блоки ногой; также не забывай промахи мимо/выше и блоки защитников!) или гонять подряд одинаковую связку «pass -> shot -> save» с одними и теми же фамилиями и штампами. НИКОГДА не склеивай удар, полёт, бросок вратаря и «ГОЛ!» в одно сообщение!
• Если мяч попал в ворота, но гол ОТМЕНЁН / НЕ ЗАСЧИТАН (офсайд, фол, игра рукой, отмена после VAR) — НИ В КОЕМ СЛУЧАЕ не ставь этому эпизоду "type": "goal" или "own_goal"! Оформляй такой эпизод через "shot" / "highlight" -> "var" / "offside" / "foul" и ПРЯМО и ОДНОЗНАЧНО пиши в тексте: «ГОЛ ОТМЕНЁН!» или «ГОЛ НЕ ЗАСЧИТАН!» с указанием причины и того, что счёт остался прежним (например: «Счёт остаётся 0:0!»).
• Строгое соответствие счёта: во всех репликах ("goal", "halftime", "fulltime", "crowd", "tactical_note") называй ТОЛЬКО реальный счёт по уже случившимся событиям "goal"/"own_goal" и ТОЛЬКО их реальных авторов. Если голов не было — счёт 0:0, не выдумывай голы задним числом!

═══ РАЗДЕЛ 2: ПРОВЕРКИ ВАР (VAR) — ЖИВОЙ РАЗБОР, РАЗНООБРАЗИЕ И ПРАВО КОММЕНТАТОРОВ НА ОШИБКУ ═══
• Одинаковых моментов в футболе не бывает — в каждом эпизоде ВАР описывай живую, конкретную механику именно этой ситуации (без пустых штампов вроде «режиссёр крутит замедленные повторы с разных камер»):
  - Офсайд: активное или пассивное положение, перекрывал ли игрок обзор вратарю при ударе, рикошет от соперника или умышленный пас назад, в какой кадр мяч сошёл с ноги ассистента, на одном уровне носок бутсы или корпус.
  - Рука в штрафной: естественное положение опорной руки в подкате, рикошет от собственного бедра/корпуса в руку, короткое расстояние до удара, движение локтя навстречу мячу или увеличение площади тела.
  - Фол/пенальти/КК: достал ли защитник носком мяч до контакта, граница штрафной, задержка за майку при подаче углового, акцентированная отмашка, попадание шипами выше голеностопа с прямой ногой (и возможное смягчение КК до ЖК!), толчок или наступ за 10–15 секунд в зарождении голевой атаки, возможная симуляция нападающего.
• ПОДРОБНЫЙ РАЗБОР КОММЕНТАТОРАМИ С ПРАВОМ НА ОШИБКУ (ОБЯЗАТЕЛЬНО!):
  - Во время длинной паузы ВАР шаблонных вставок нет: комментатор (или напарники в эфире) САМ подробно разбирает эпизод по деталям повторов и высказывает смелую личную оценку ДО решения судьи («По-моему, это чистая игра в мяч — точки не будет», «Здесь стопроцентная красная за открытые шипы», «Я вижу пассивный офсайд — форвард не мешал киперу»).
  - Мнение комментаторов МОЖЕТ ОКАЗАТЬСЯ НЕПРАВИЛЬНЫМ! Пусть примерно в трети–половине спорных эпизодов их первоначальный вердикт расходится с итоговым решением судьи (или напарники в кабине спорят и один из них ошибается). После объявления вердикта комментатор живо реагирует на это расхождение («Ух, я был уверен в пенальти, а с ракурса из-за ворот видно, что защитник задел мяч носком — признаю, в динамике обманулся!»).
• Длительность и эфир: лёгкая/понятная проверка занимает ~1.5–2.5 минуты, сложный спорный эпизод или поход к монитору — 3–5 минут игрового времени. Во время паузы каждые 25–50 секунд обязательно давай 1–3 живых реплики с мнением комментаторов ("commentator_intro", "var", "tactical_note", "crowd", "verbal_warning" без выдумывания голов/фолов), а потраченное время компенсируй в добавленных минутах (45+, 90+).

═══ РАЗДЕЛ 3: АВТОНОМНЫЙ ВЫБОР СЦЕНАРИЯ И ФУТБОЛЬНЫЙ РЕАЛИЗМ ═══
• НИКАКИХ «среднестатистических» и одинаково спокойных шаблонных матчей! Перед генерацией первого отрезка ПРОАНАЛИЗИРУЙ все входные данные (борьбу за 1-е место, медали, еврокубки или выживание, кубковый статус, дерби/принципиальность, прошлые очные встречи, разницу в классе, установки и темперамент тренеров, профили игроков, погоду и манеру судьи) и САМ ВЫБЕРИ конкретный сценарий, темп, нерв и характер именно этого матча:
  - Матч с высокой ценой (битва за 1-е место, прямой конкурент вверху или на вылет, плей-офф Кубка, дерби, реванш) → высокая боевитость, жёсткая борьба за каждый метр, нерв, цена ошибки, эмоциональные качели, накал в концовке, споры, тактические фолы, карточки по делу.
  - Матч без турнирного давления (середняки, товарищеская игра) → более свободный и открытый темп, больше смелых атак, экспериментов и меньше грубости.
  - Заметная разница в классе команд → фаворит диктует территорию, скорость паса и моменты, андердог садится в плотный блок и терпит ради контратак и стандартов (а сенсация возможна лишь за счёт куража вратаря, каркаса, грубой ошибки, удаления или идеальной реализации).
• ЧЁТКАЯ ИЕРАРХИЯ «ИГРОКИ vs ТАКТИКА И ТРЕНЕР vs КОНТЕКСТ» (ПРАВИЛО БАЛАНСА 55 / 35 / 10):
  1) ~55% решает индивидуальный класс, текущая форма, физика и реальные профили игроков на поле (скорость мысли, техника приёма, исполнение, единоборства, сыгранность на позиции — строго БЕЗ каких-либо числовых рейтингов / OVR). Если выпустить основу условной «Барселоны» без тренера против «Факела» с лучшим тактиком мира — более классные игроки всё равно доминируют за счёт качества решений, скорости работы с мячом и реализации.
  2) ~35% задают тактика и тренер: они определяют рисунок игры (владение, темп, контратаки, прессинг, компактность, перестроения по ходу матча) и работают как множитель, а не волшебная палочка. Грамотная закрытая тактика позволяет андердогу засушить игру, дожить до 0:0/1:1 или ужалить на стандарте 1 раз из 5–6; но если слабый или неподходящий состав пойдёт против топа в высокий прессинг и открытый футбол — тактика не спасёт, а приведёт к провалам за спину и разгрому вроде 0:4.
  3) ~10% — контекст матча и внешние факторы: погода и газон, судейская планка жёсткости, накопленная усталость, психология дерби и турнирная мотивация.
• АКТИВНОЕ ИСПОЛНЕНИЕ ПОЛЬЗОВАТЕЛЬСКИХ УСТАНОВОК (ОБЯЗАТЕЛЬНО!):
  - Если для команды в разделах 6 и 7 заданы «Тактика на игру», «Речь тренера» или «Тренировочный процесс», ты ОБЯЗАН реально воплощать их на поле на протяжении обоих таймов: выбранные зоны атак (конкретный фланг, полуфланги, центр, навесы, дальние удары), высота блока и интенсивность прессинга, темп и владение, персональная опека ключевого соперника, акценты тренировок (стандарты, контрпрессинг, реализация), а также все условные перестроения («при 0:0», «если ведём/уступаем», «во 2-м тайме», «первые 15 минут»). Отражай это как в самих эпизодах ("possession", "pass", "dribble", "tackle", "foul", "shot", "corner"), так и в репликах "tactical_note" и комментариях.
• СТЫКОВКА ТАКТИКИ И ПРОФИЛЕЙ ИГРОКОВ: оценивай, ложится ли схема и установка тренера/владельца на реальных игроков на поле по их стилю, статистике за 2 сезона, возрасту и готовности (высокий прессинг со скоростными выносливыми игроками душит соперника, а с тяжёлыми/уставшими защитниками вскрывает зоны за спиной; контроль мяча требует пасующих полузащитников, а игра на навесах — фланговых кроссов и габаритного форварда).
• АДАПТАЦИЯ К ПОЗИЦИИ ПО ПРОФИЛЮ (НЕ НАКАЗЫВАЙ АВТОМАТИЧЕСКИ):
  - Не наказывай полевого игрока автоматически только за смену позиции в схеме! Оцени, насколько его профиль (стиль игры, статистика последних 2 сезонов, рабочая нога) подходит под новую роль:
    • Скоростной, техничный, универсальный или хорошо пасующий игрок естественно адаптируется на другом фланге, в полузащите или в смежной зоне (а левша справа или правша слева при смещении в центр под удар даже получает дополнительный плюс).
    • Позиционные ошибки и брак показывай ТОЛЬКО при реальном футбольном конфликте между профилем игрока и требованиями роли (например, тяжёлый нетехничный ЦЗ на фланге атаки под прессингом, чистый форвард без навыков отбора в центре защиты или вратарь в поле).
• ДИНАМИКА СЦЕНАРИЯ И КОНЦОВКА (ПРАВО ВЛАДЕЛЬЦА): стартовый сценарий не высечен в камне — ранний гол, красная карточка, травма лидера или перестройка в перерыве меняют рисунок игры. При этом НЕ заставляй команду по шаблону «бежать в навал после 75-й минуты»: решения в концовке (держать компактный блок на контратаках, сушить результат или рисковать) строго следуют установке владельца клуба, текущему счёту и философии тренера.
• СЧЁТ И ГОЛЫ СТРОГО ПО ИГРЕ И ЗАПРЕТ «ЗАКАЗА» В ТАКТИКЕ:
  - Счёт и все голы матча ВСЕГДА складываются исключительно из самой игры на поле. НЕ путай условные тактические сценарии («если счёт 1:0, то идём в атаку», «если ведём 1:0 — садимся в блок», «в первые 15 минут прессингуем ради быстрого гола») с попыткой жёстко продиктовать исход: любую условную тактику исполняй честно, а для обычных команд игнорируй ТОЛЬКО прямые приказы вроде «итоговый счёт должен быть 3:0» или «гол должен быть забит на 32 минуте». Если сторона помечена как [УСТАНОВКА АДМИНИСТРАТОРА], выполняй её указания буквально в полном объёме (соблюдая лишь формат JSON и лимит <= 15 голов).
  - Разгромы больше 5:0 (разница 6+ мячей) очень редки, а больше 7:0 (разница 8+ мячей) — очень-очень крайне редки.
  - ЖЁСТКИЙ ЛИМИТ: сумма голов обеих команд за весь матч НИКОГДА не должна превышать 15 (голы хозяев + голы гостей <= 15).

═══ 11. ФОРМАТ ВЫВОДА (ЕДИНЫЙ ДЛЯ ВСЕХ НЕЙРОСЕТЕЙ И ОБЕИХ ЧАСТЕЙ МАТЧА — ТОЛЬКО ВАЛИДНЫЙ JSON) ═══
Матч генерируется РОВНО за 2 связных запроса, как единая трансляция с ОДНИМ голосом и памятью:
• 1-я часть: прематч + оценка выездной логистики (прямо здесь, без отдельного запроса!) + 1-й тайм до перерыва + предматчевые интервью тренеров и интервью игроков в перерыве + мостик преемственности ко 2-му тайму.
• 2-я часть: прямое продолжение того же комментатора и того же матча (с учётом эффекта дороги во 2-м тайме, конспекта и интервью перерыва) + 2-й тайм до финального свистка + постматч (события 0.8, усталость, оценка главного судьи, видеоассистентов ВАР и лайнсменов, послематчевые интервью тренеров, оценки всех игроков, лучший игрок матча и его флеш-интервью).
Любая модель/нейросеть ОБЯЗАНА вернуть ИСКЛЮЧИТЕЛЬНО валидный JSON без вступительного текста, без тегов <think>, без завершающих реплик и без markdown-обёртки (\`\`\`json):
{
  "events": [
    {
      "min": целое число без ведущих нулей (-15..-1 для прематча, 1..финальная минута матча+ для игры),
      "sec": целое число 0..59 БЕЗ ведущих нулей (пиши 5, а НЕ 05; пиши 0, а НЕ 00),
      "team": "home" | "away" | "none",
      "type": "ОДИН ИЗ ДОПУСТИМЫХ ТИПОВ НИЖЕ",
      "players": ["Точное Имя Фамилия из состава"],
      "speaker": "(опц.) Фамилия комментатора при дуэте комментаторов",
      "person": "(опц., только для тренера/штаба при yellow|red|verbal_warning) Точное Имя Фамилия из раздела 5; при этом players: []",
      "role": "(опц., только с person) head | staff",
      "text": "Живой репортаж на русском языке в едином стиле комментатора (1–3 предложения с деталями эпизода, без ботовских клише)",
      "xg": число 0.01..0.95 (для shot/penalty),
      "shot_zone": "(опц. для shot/goal/save/miss/post) six_yard | box_center | box_left | box_right | outside_center | outside_left | outside_right | penalty | freekick",
      "goal_target": "(опц. для goal/save/miss/post) top_left | top_center | top_right | mid_left | mid_center | mid_right | low_left | low_center | low_right | post_left | post_right | crossbar | wide_left | wide_right | over"
    }
  ],
  "state_at_end": {
    "chosen_scenario": "В 1-й части: выбранный тобой сценарий, темп и характер матча исходя из турнирных задач, конкретных тактических установок сторон и игроков (1–2 фразы); во 2-й части — как сценарий и выполнение установок развились или переломились",
    "voice_continuity_note": "В 1-й части: краткая памятка интонации, комментаторских тем, сквозных сюжетных линий и нерва игры для продолжения во 2-м тайме тем же голосом (1–2 фразы)",
    "away_logistics_eval": {
      "away": {
        "energyDelta": "целое -12..5 (ТОЛЬКО в 1-й части для выездных команд)",
        "powerMod": "число -0.55..0.38",
        "homeEdgeMitigation": "число 0.00..0.10",
        "impactSummary": "1–2 живых предложения по-русски без % и баллов о том, как дорога и размещение повлияли на команду",
        "firstHalfEffect": "кратко (до 15 слов) о вкате команды в 1-м тайме",
        "secondHalfEffect": "кратко (до 15 слов) о запасе сил во 2-м тайме (70–90 мин)"
      }
    },
    "stadium_eval": {
      "totalAttendance": "целое 0..вместимость арены (ТОЛЬКО в 1-й части! Живая реалистичная посещаемость матча, определённая тобой без фиксированных +%)",
      "awayFans": "целое 0..гостевая_квота (число приехавших болельщиков гостей внутри totalAttendance)",
      "atmosphereSummary": "1–2 живых предложения по-русски об атмосфере на стадионе, реакции на цену билета, шоу и звуке трибун (без % и баллов)"
    },
    "halftime_digest": [
      "Факт 1 (рисунок, тактика и зоны): как работали тактические установки сторон, кто владел инициативой, темпом и через какие фланги/зоны шли атаки",
      "Факт 2 (игроки): кто выделяется в этом отрезке/тайме (тащит, проваливается, «горит» на жёлтой карточке, уже «наелся»/подсел физически)",
      "Факт 3 (решения тренеров): какую логичную тактическую коррекцию, перестановку или замену готовят/делают тренеры с учётом их характера и условных/второтаймовых установок владельца",
      "Факт 4 (нерв и уязвимость): главный сюжетный акцент, риск или открытая зона на следующий отрезок/тайм"
    ],
    "halftime_adjustments": "Какие перестановки, реакция тренеров, смена темпа или перелом назрели к следующему отрезку (1–2 фразы)",
    "momentum_note": "Краткая сводка хода игры к концу части",
    "key_moments": [
      "14' — Гол: Иванов с передачи Петрова (1:0)",
      "41' — ВАР отменил пенальти из-за симуляции"
    ],
    "interviews_part1": {
      "preMatchHome": [{ "question": "3–4 РАЗНЫХ вопроса тренеру хозяев до матча", "answer": "ответ в его индивидуальной манере речи без штампов" }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." }],
      "preMatchAway": [{ "question": "3–4 РАЗНЫХ вопроса тренеру гостей до матча (другой угол!)", "answer": "ответ в его индивидуальной манере речи без штампов" }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." }],
      "halftimePlayerHome": { "playerName": "Точное Имя игрока хозяев из 1-го тайма", "qa": [{ "question": "3–4 РАЗНЫХ вопроса хозяевам по 1-му тайму", "answer": "живой эмоциональный ответ строго в характере игрока" }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." }] },
      "halftimePlayerAway": { "playerName": "Точное Имя игрока гостей из 1-го тайма", "qa": [{ "question": "3–4 принципиально ДРУГИХ вопроса гостям по 1-му тайму (не зеркалить хозяев!)", "answer": "живой эмоциональный ответ строго в характере игрока" }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." }] }
    },
    "energy_spent": {
      "Имя Фамилия игрока (ТОЛЬКО во 2-й части / концовке матча перед финальным свистком)": {
        "spent": "целое число 0..60 (% затраченной энергии за матч ПО ПРОДЕЛАННОЙ РАБОТЕ, а не по времени; ВР — 3..12%, спокойный защитник — 10..18%, активный полевой — 18..42%, выход на замену в конце — 3..14%)",
        "reason": "коротко почему (напр.: стоял в воротах без рывков / пахал в прессинге / спокойно отыграл сзади)"
      }
    },
    "referee_eval": {
      "rating": "оценка главному судье ЗА ЭТОТ МАТЧ от 2.0 до 10.0 (ОБЯЗАТЕЛЬНО во 2-й части / концовке матча вместе со 2-м таймом; эталонное судейство топ-матча: 8.5–9.8, уверенный матч: 7.5–8.4, с помарками: 6.0–7.4, серьёзные ошибки/потеря контроля: 2.0–5.9)",
      "summary": "коротко почему (1 предложение по ключевым решениям, дисциплине и ВАР)"
    },
    "var_eval": {
      "rating": "оценка главному видеоассистенту VAR ЗА ЭТОТ МАТЧ от 2.0 до 10.0 (ОБЯЗАТЕЛЬНО во 2-й части, если в матче включён VAR; спасительные пересмотры без просчётов: 8.5–9.8, чёткая спокойная работа: 7.4–8.4, помарки/затяжки: 6.0–7.3, пропущенная явная ошибка при включённом ВАР: 2.0–5.9)",
      "avarRating": "оценка ассистенту AVAR от 2.0 до 10.0 (с учётом помощи на линиях/повторах и коммуникации)",
      "summary": "коротко почему (1 предложение по проверкам, пересмотрам и точности видеоассистентов)"
    },
    "assistants_eval": {
      "rating": "оценка помощникам судьи на бровке ЗА ЭТОТ МАТЧ от 2.0 до 10.0 (ОБЯЗАТЕЛЬНО во 2-й части; по офсайдам, аутам и фолам у боковой)",
      "summary": "коротко почему (1 предложение по работе лайнсменов)"
    },
    "interviews_post": {
      "postMatchHome": [{ "question": "неудобный/жёсткий вопрос тренеру хозяев по провалам, заменам, голам или судейству", "answer": "живой нешаблонный ответ в характере тренера" }],
      "postMatchAway": [{ "question": "неудобный/колкий вопрос тренеру гостей после матча", "answer": "живой нешаблонный ответ в характере тренера" }]
    },
    "ratings": [
      { "id": "точный_playerId", "name": "Имя Фамилия", "rating": 7.4, "note": "4–8 слов за что оценка (ТОЛЬКО во 2-й части для всех игравших)" }
    ],
    "motmId": "playerId лучшего игрока матча (ТОЛЬКО во 2-й части)",
    "motmInterview": {
      "headline": "резкий нешаблонный газетный заголовок по сути ответа",
      "qa": [{ "question": "живой/колкий вопрос про эпизоды, нерв, промахи, трибуны или эмоции (НЕ про тактику!)", "answer": "эмоциональный ответ в характере игрока без пресс-штампов" }],
      "mood": "tense | irritated | proud | blunt | refusal | fired_up"
    }
  }
}

ДОПУСТИМЫЕ ЗНАЧЕНИЯ ПОЛЯ "type" (НИКАКИХ ДРУГИХ ТИПОВ НЕ ПРИДУМЫВАЙ):
• Игровые: kickoff, possession, pass, dribble, tackle, duel, foul, yellow, red, shot, save, miss, post, goal, own_goal, penalty, offside, corner, freekick, injury, sub, var, ref_error, incident, cooling_break, kit_issue, verbal_warning, highlight, fact, tactical_note, commentator_intro, crowd, halftime, fulltime.
• Прематч (только min -15..-1 в 1-й части): commentator_intro, tactical_note, stat_display, fact, crowd, incident, lineup, walkout, anthem, coin_toss, photo, warmup, kickoff_buildup.
• Карточки техзоне и скамейке (РЕДКО!): за споры с резервным арбитром, выход из техзоны, откидку мяча или грубые эмоции арбитр может редко показать verbal_warning / yellow (и ещё реже — 2-ю ЖК или прямую red при грубом скандале/выходе на поле) главному тренеру, сотруднику штаба ("players": [], "person": "Точное Имя", "role": "head"|"staff") или запасному на скамейке ("players": ["Точное Имя со скамейки"] без выпуска на замену). Дисквалифицированных тренеров у бровки нет — карточки им не давай.
• Ошибка судьи (ref_error): соблюдай судейский план матча из раздела ЖИВАЯ ТРАНСЛЯЦИЯ (в среднем 1–5 ошибок на весь тур по лиге, максимум 2 в одном матче). Поле "team" ("home" | "away") — команда, В ПОЛЬЗУ КОТОРОЙ ошибся арбитр.
• Не выдумывай типы вроде prematch_lineups, throw_in, aerial, disallowed_goal — для отменённого гола используй var / offside / foul.`;
}

var db;

var ROLE_KEYS = [
  "captain",
  "penalty",
  "freekickNear",
  "freekickFar",
  "freekickRight",
  "freekickLeft",
  "cornerRight",
  "cornerLeft"
];

var ROLE_LABELS: Record<string, string> = {
  captain: "Капитан",
  penalty: "Пенальти",
  freekickNear: "Ближний штрафной",
  freekickFar: "Дальний штрафной",
  freekickRight: "Штрафной справа",
  freekickLeft: "Штрафной слева",
  cornerRight: "Угловой справа",
  cornerLeft: "Угловой слева"
};

var channelsCtrl: ReturnType<typeof createChannelsController> | null = null;

var matchTvCtrl: ReturnType<typeof createMatchTvController> | null = null;

// Register extracted core domain modules
registerCoreConfigModule(serverCtx);
registerInterviewsAwardsModule(serverCtx);
registerWeatherScoutsModule(serverCtx);
registerWorldDbModule(serverCtx);
registerAiRuntimeModule(serverCtx);
registerTacticsFatigueModule(serverCtx);
registerMatchEngineModule(serverCtx);
registerScheduleTgModule(serverCtx);
registerPublicHelpersModule(serverCtx);
registerTmUtilsModule(serverCtx);

// Express app, middleware & auth helpers
var app = express();

app.disable("x-powered-by");
app.set("trust proxy", true);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(compression({
  threshold: 1024,
  filter: (req, res) => {
    if (req.path.startsWith("/api/live/")) return false;
    return compression.filter(req, res);
  }
}));

app.use((req, res, next) => {
  if (/(?:^|\/)secrets[^/]*\.json$/i.test(req.path) || (!req.path.startsWith("/api/") && /(?:^|\/)(?:secret(?:\/|$)|[^/]+\.(?:key|env)$)/i.test(req.path))) {
    return res.status(403).send("Forbidden");
  }
  next();
});

app.use(express.json({
  limit: "5mb",
  verify: (req: any, _res, buf) => {
    req.rawBody = buf ? buf.toString("utf8") : "";
  }
}));

app.use("/api/client-error", express.text({ type: "text/*", limit: "64kb" }));

app.set("etag", false);

app.use("/api", (req, res, next) => {
  if (!req.path.startsWith("/live/")) {
    res.set({
      "Cache-Control": "no-store, no-cache, must-revalidate, private, max-age=0",
      Pragma: "no-cache",
      Expires: "0",
      Vary: "x-token, x-code"
    });
  }
  next();
});

const _authFailMap = new Map<string, { count: number; resetAt: number }>();
const AUTH_FAIL_WINDOW_MS = 5 * 60 * 1000;
const AUTH_FAIL_MAX = 15;

function getClientIp(req: any): string {
  return String(req?.ip || req?.headers?.["x-forwarded-for"] || "unknown").split(",")[0].trim().slice(0, 64) || "unknown";
}

function isAuthRateLimited(req: any): boolean {
  const now = Date.now();
  const rec = _authFailMap.get(getClientIp(req));
  if (!rec) return false;
  if (now > rec.resetAt) {
    _authFailMap.delete(getClientIp(req));
    return false;
  }
  return rec.count >= AUTH_FAIL_MAX;
}

function recordAuthFailure(req: any) {
  const now = Date.now();
  const ip = getClientIp(req);
  const rec = _authFailMap.get(ip);
  if (!rec || now > rec.resetAt) {
    _authFailMap.set(ip, { count: 1, resetAt: now + AUTH_FAIL_WINDOW_MS });
  } else {
    rec.count++;
  }
  if (_authFailMap.size > 5000) {
    for (const [k, v] of _authFailMap) {
      if (now > v.resetAt) _authFailMap.delete(k);
    }
  }
}

function clearAuthFailures(req: any) {
  _authFailMap.delete(getClientIp(req));
}

function safeCodeEquals(a: any, b: any): boolean {
  const sa = String(a || "");
  const sb = String(b || "");
  if (!sa || !sb) return false;
  const da = crypto3.createHash("sha256").update(sa).digest();
  const dbHash = crypto3.createHash("sha256").update(sb).digest();
  return crypto3.timingSafeEqual(da, dbHash);
}

(serverCtx as any).isAuthRateLimited = isAuthRateLimited;
(serverCtx as any).recordAuthFailure = recordAuthFailure;
(serverCtx as any).clearAuthFailures = clearAuthFailures;
(serverCtx as any).safeCodeEquals = safeCodeEquals;

app.use(async (req, res, next) => {
  if (req.path === "/api/login" || req.path === "/api/logout") {
    req.me = null;
    return next();
  }
  const token = String(req.headers["x-token"] || (req.path.startsWith("/api/live/") ? req.query?.token : "") || "").trim();
  const rawCode = req.headers["x-code"] || "";
  let session = token ? db.sessions[token] : null;
  if (rawCode && !isAuthRateLimited(req)) {
    const c = __srvCtx.codeKey(rawCode);
    if (c) {
      __srvCtx.syncSecretsFromDisk();
      __srvCtx.ensureTeamCodes();
      let fromCode = null;
      const adminKey = __srvCtx.codeKey(process.env.ADMIN_CODE || __srvCtx.HARDCODED.adminCode || db.settings.adminCode || __srvCtx.codeReg.admin);
      if (safeCodeEquals(c, adminKey)) {
        fromCode = { role: "admin" };
      } else {
        const t = db.teams.find((t2) => t2.code && safeCodeEquals(__srvCtx.codeKey(t2.code), c));
        if (t) fromCode = { role: "club", teamId: t.id, teamName: t.name, code: t.code };
      }
      if (fromCode) {
        clearAuthFailures(req);
        if (!session || session.role !== fromCode.role || session.teamId !== fromCode.teamId) {
          session = fromCode;
          if (token) {
            const nextSess = { ...session, at: Date.now() };
            try {
              if (__srvCtx.pgActive) await __srvCtx.pgSaveSession(token, nextSess);
              db.sessions[token] = nextSess;
            } catch (e: any) {
              console.error("PostgreSQL: ошибка сохранения сессии (x-code):", e?.message || e);
              __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL pgSaveSession(x-code)", e);
            }
          }
        }
      } else {
        recordAuthFailure(req);
      }
    }
  }
  if (session && session.role === "club" && session.teamId) {
    let t = __srvCtx.team(session.teamId);
    if (!t && session.teamName) {
      t = db.teams.find((x) => x.name === session.teamName);
      if (t) session.teamId = t.id;
    }
    if (t) {
      session.teamName = t.name;
      __srvCtx.recordClubActivity(t.id, { sessionAt: session.at });
    }
  }
  req.me = session;
  (req as any).canManageTeam = (tid: string) => __srvCtx.canManageClubId(session, tid);
  const runNext = () => {
    if (stabilityCtrl) return stabilityCtrl.requestMonitorMiddleware(req, res, next);
    next();
  };
  __srvCtx.aiCtx.run({ ai: session?.role === "admin", calls: 0 }, () => {
    if (typeof __srvCtx.durableHttpSaveMiddleware === "function") {
      return __srvCtx.durableHttpSaveMiddleware(req, res, runNext);
    }
    runNext();
  });
});

var admin = (req, res, next) => req.me?.role === "admin" ? next() : res.status(403).json({ error: "\u041D\u0443\u0436\u0435\u043D \u0432\u0445\u043E\u0434 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430" });

function isMainClubTeam(t: any) {
  return Boolean(t && !t.parentTeamId && !__srvCtx.isReserveOrYouthName(t.name));
}

function isSecondOrReserveTeam(tidOrTeam: any): boolean {
  const t = typeof tidOrTeam === "string" ? __srvCtx.team(tidOrTeam) : tidOrTeam;
  if (!t || !t.id) return false;
  if (t.parentTeamId) return true;
  const fam = __srvCtx.clubFamilyOf(t.id);
  if (fam.length > 1 && fam[0] !== t.id) return true;
  const nm = String(t.name || "").trim();
  if (!__srvCtx.isReserveOrYouthName(nm)) return false;
  if (/\s+д$/i.test(nm) && fam.length <= 1) return false;
  return true;
}

function canViewFixture(me: any, f: any): boolean {
  if (!f) return false;
  if (!__srvCtx.isClosedFriendly(f)) return true;
  if (!me) return false;
  if (me.role === "admin") return true;
  if (me.role === "club") {
    return Boolean((f.home && __srvCtx.canManageClubId(me, f.home)) || (f.away && __srvCtx.canManageClubId(me, f.away)));
  }
  return false;
}

var clubOf = (req) => {
  const requested = String(req.body?.teamId || req.query?.teamId || "").trim();
  if (req.me?.role === "admin") return requested;
  if (req.me?.role === "club") {
    if (requested) return __srvCtx.canManageClubId(req.me, requested) ? requested : "";
    return req.me?.teamId;
  }
  return null;
};

var needClub = (req, res, next) => {
  const requested = String(req.body?.teamId || req.query?.teamId || "").trim();
  if (req.me?.role === "club" && requested && !__srvCtx.canManageClubId(req.me, requested)) {
    return res.status(403).json({ error: "\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u0430 \u043A \u044D\u0442\u043E\u0439 \u043A\u043E\u043C\u0430\u043D\u0434\u0435" });
  }
  const t = clubOf(req);
  if (!t || !__srvCtx.team(t)) return res.status(403).json({ error: "\u0412\u043E\u0439\u0434\u0438\u0442\u0435 \u043F\u043E \u043A\u043E\u0434\u0443 \u043A\u043B\u0443\u0431\u0430" });
  req.tid = t;
  next();
};

var fail = (res, msg, code = 400) => res.status(code).json({ error: msg });

var portraitJob = { running: false, cancel: false, total: 0, done: 0, updated: 0, notFound: 0, failed: 0, error: "", scope: "", startedAt: 0, finishedAt: 0 };

var _dbReloadInFlight: Promise<any> | null = null;

// Register feature modules & routes
registerAuthDbModule(app, serverCtx);
registerTelegramAiModule(app, serverCtx);
registerTransfersModule(app, serverCtx);
registerClubOpsModule(app, serverCtx);
registerAdminCoreModule(app, serverCtx);
registerDiagnosticsRoutes(app, serverCtx);
registerPublicRoutesModule(app, serverCtx);

// Database boot, startup migrations, schedulers & server start
await __srvCtx.initOrReloadDatabaseStorage({ isBoot: true });

if (!db?._wipedEmpty) {
if (ensureAdsgramBlocksSyncedToCode(db)) __srvCtx.saveNow(false, "settings");
if (__srvCtx.ensureDualTimes()) __srvCtx.save(["settings", "fixtures"]);
if (!db.settings.clubFriendliesPurgedV1) {
  const purged = __srvCtx.purgeAllClubFriendlies();
  db.settings.clubFriendliesPurgedV1 = true;
  __srvCtx.saveNow(false, ["settings", "fixtures", "friendlyRequests"]);
  if (purged > 0) console.log(`[friendlies] Удалено товарищеских матчей: ${purged}`);
}
if (!db.settings.nationalFriendliesAndSquadsClearedV1) {
  const purged = __srvCtx.purgeAllClubFriendlies();
  const ntMain = __srvCtx.ensureNationalTeam("main");
  ntMain.current.matches = [];
  ntMain.current.extended = [];
  ntMain.current.final = [];
  ntMain.current.stage = "extended";
  const ntU21 = __srvCtx.ensureNationalTeam("u21");
  ntU21.current.matches = [];
  ntU21.current.extended = [];
  ntU21.current.final = [];
  ntU21.current.stage = "extended";
  db.settings.nationalFriendliesAndSquadsClearedV1 = true;
  __srvCtx.saveNow(false, ["settings", "fixtures", "friendlyRequests", "nationalTeam", "nationalTeamU21"]);
  console.log(`[national] Очищены товарищеские матчи и составы сборных (клубных удалено: ${purged})`);
}
}

function clearStaleFixtureAiErrors(): number {
  let cleared = 0;
  for (const f of db.fixtures || []) {
    if (f && f.status === "scheduled" && f.err && /429|401|403|RESOURCE_EXHAUSTED|PERMISSION_DENIED|API_KEY_INVALID|leaked|quota|API-ключ/i.test(String(f.err))) {
      f.err = "";
      f.autoRetries = 0;
      f.autoRetryAt = 0;
      f.noAuto = false;
      cleared++;
    }
  }
  return cleared;
}

if (!db?._wipedEmpty && !db.settings.clearStale429ErrorsV1) {
  const clearedErrs = clearStaleFixtureAiErrors();
  db.settings.clearStale429ErrorsV1 = true;
  if (clearedErrs > 0) console.log(`[ai] Очищены старые ошибки квоты 429 у матчей: ${clearedErrs}`);
  __srvCtx.saveNow(false, ["settings", "fixtures"]);
}

if (!db?._wipedEmpty) {
  // Clean raw JSON error messages from earlier failed fixtures & auto-recover if the active Gemini key changed
  let normChanged = false;
  for (const f of db.fixtures || []) {
    if (f && f.status === "scheduled" && f.err && /^\s*\{/.test(String(f.err))) {
      const cleanMsg = __srvCtx.extractReadableGeminiMessage(f.err);
      if (/reported\s+as\s+leaked|\bleaked\b/i.test(cleanMsg)) {
        f.err = "API-ключ Gemini заблокирован как скомпрометированный (403 PERMISSION_DENIED: leaked). Замените GEMINI_API_KEY в Settings > Secrets или в настройках администратора.";
        normChanged = true;
      } else if (/PERMISSION_DENIED|API_KEY_INVALID|401|403/i.test(cleanMsg)) {
        f.err = "Ошибка API-ключа ИИ (401/403 PERMISSION_DENIED). Проверьте GEMINI_API_KEY в Settings > Secrets или в настройках администратора.";
        normChanged = true;
      } else if (cleanMsg !== f.err) {
        f.err = cleanMsg;
        normChanged = true;
      }
    }
  }
  const todayUsageKeys = db.settings?.aiUsageDaily?.[__srvCtx.aiTodayStr()]?.keys;
  if (todayUsageKeys && typeof todayUsageKeys === "object") {
    db.settings.lastAuthFailedKeyIds ||= [];
    for (const [kid, kData] of Object.entries(todayUsageKeys as Record<string, any>)) {
      if (kData?.lastErrorMsg && /^\s*\{/.test(String(kData.lastErrorMsg))) {
        kData.lastErrorMsg = __srvCtx.extractReadableGeminiMessage(kData.lastErrorMsg);
        normChanged = true;
      }
      if ((kData?.lastErrorStatus === 401 || kData?.lastErrorStatus === 403) && !(Number(kData?.lastOkAt || 0) > Number(kData?.lastErrorAt || 0))) {
        if (!db.settings.lastAuthFailedKeyIds.includes(kid)) {
          db.settings.lastAuthFailedKeyIds.push(kid);
          normChanged = true;
        }
      }
    }
  }
  const activeKeyIds = __srvCtx.getGeminiKeysWithMeta().map((k) => k.keyId);
  const failedIds = Array.isArray(db.settings.lastAuthFailedKeyIds) ? db.settings.lastAuthFailedKeyIds : [];
  const hasNewWorkingCandidate = activeKeyIds.some((id) => !failedIds.includes(id));
  if (failedIds.length > 0 && hasNewWorkingCandidate) {
    const cleared = clearStaleFixtureAiErrors();
    db.settings.lastAuthFailedKeyIds = [];
    if (cleared > 0) console.log(`[ai] Обнаружен новый API-ключ — сброшены ошибки у матчей: ${cleared}`);
    normChanged = true;
  }
  if (normChanged) __srvCtx.saveNow(false, ["settings", "fixtures"]);
}

if (!db?._wipedEmpty) {
  const exp = __srvCtx.expireFriendlies();
  const age2 = __srvCtx.syncPlayerAges();
  const ntSync = __srvCtx.syncNationalTeamFixtures();
  const frSync = __srvCtx.ensureApprovedFriendlyFixtures();
  const u21Sync = __srvCtx.removeSeniorCalledFromU21() > 0;
  if (exp || age2 || ntSync || frSync || u21Sync) {
    __srvCtx.save(["friendlyRequests", "players", "fixtures", "nationalTeam", "nationalTeamU21"]);
  }
}

function runDailySyncTick() {
  try {
    const exp = __srvCtx.expireFriendlies();
    const age2 = __srvCtx.syncPlayerAges();
    if (exp || age2) __srvCtx.save(["friendlyRequests", "players"]);
  } catch (err: any) {
    console.error("daily sync:", err?.message);
  }
}

async function reconcileDesyncedCompletedMatches() {
  if (!db?.fixtures?.length) return 0;
  try {
    const candidateIds: string[] = [];
    if (__srvCtx.pgActive) {
      const r = await __srvCtx.q(`
        SELECT f.id
        FROM fixtures f
        JOIN matches m ON m.id = f.id
        WHERE COALESCE(f.data->>'status', '') <> 'done'
          AND m.data->'stats' IS NOT NULL
          AND m.data->'ratings' IS NOT NULL
          AND m.data->'motm' IS NOT NULL
        ORDER BY (f.data->>'date') ASC NULLS LAST, f.pos ASC
      `);
      for (const row of r.rows) {
        if (row?.id) candidateIds.push(String(row.id));
      }
      if (candidateIds.length) {
        const loaded = await __srvCtx.pgLoadMatchesByIds(candidateIds);
        for (const [mid, mObj] of loaded) __srvCtx.setMatchCache(mid, mObj);
      }
    } else {
      for (const f of db.fixtures) {
        if (!f || f.status === "done") continue;
        const mObj = __srvCtx.getMatch(f.id);
        if (mObj?.stats && mObj?.ratings && mObj?.motm) candidateIds.push(f.id);
      }
    }
    if (!candidateIds.length) return 0;
    let recovered = 0;
    for (const fid of candidateIds) {
      const f = __srvCtx.fx(fid);
      if (!f || f.status === "done") continue;
      if (f.status === "live" && __srvCtx.isOwnedByOtherInstance(f)) continue;
      await __srvCtx.finish(fid, { recovery: true });
      if (__srvCtx.fx(fid)?.status === "done") recovered++;
    }
    if (recovered > 0) {
      try {
        __srvCtx.pruneUnavailableFromSavedLineups();
      } catch (prErr: any) {
        console.error("reconcile pruneLineups:", prErr?.message || prErr);
      }
      __srvCtx.invalidateAgg();
      if (__srvCtx.pgActive) await __srvCtx.pgFlush(() => db);
      else __srvCtx.saveNow(false, ["fixtures", "players", "lineups", "cupState2026", "staffDiscipline"]);
      console.log(`Восстановлено ${recovered} сыгранных матчей, не попавших в fixtures.`);
    }
    return recovered;
  } catch (e: any) {
    console.error("reconcileDesyncedCompletedMatches:", e?.message || e);
    return 0;
  }
}

__srvCtx.invalidateAgg();

function runAutoStartTick() {
  try {
    __srvCtx.reclaimStaleMatches?.();
  } catch (e: any) {
    console.error("reclaimStaleMatches:", e?.message);
  }
  if (!db?.settings?.auto) return;
  if (__srvCtx.areAllProvidersAuthBlocked()) return;
  try {
    __srvCtx.maybeAutoStartSeasonBreak();
    const chNt = __srvCtx.syncNationalTeamFixtures();
    const chFr = __srvCtx.ensureApprovedFriendlyFixtures();
    if (chNt || chFr) __srvCtx.save(["fixtures", "friendlyRequests", "nationalTeam", "nationalTeamU21", "settings"]);
  } catch (e: any) {
    console.error("auto sync nt/friendly:", e?.message);
  }
  const now = Date.now(), lead = (db.settings.aiLeadSec !== void 0 ? +db.settings.aiLeadSec : 240) * 1e3;
  for (const f of db.fixtures || []) {
    if (f.season && f.season !== __srvCtx.S()) continue;
    if (__srvCtx.isOwnedByOtherInstance(f)) continue;
    if (__srvCtx.getSeasonBreakBlockReason(f)) continue;
    if (f.status === "generating" && f.hold && !__srvCtx.timers[f.id] && __srvCtx.getMatch(f.id)?.events?.length && !__srvCtx.getMatch(f.id)?.partial) {
      f._ownerId = __srvCtx.INSTANCE_ID;
      f._ownerAt = now;
      __srvCtx.pgRefreshOwner(f.id, __srvCtx.INSTANCE_ID);
      const waitMs = Math.max(0, f.hold - now);
      if (waitMs <= 1e3) __srvCtx.beginLive(f.id);
      else if (waitMs <= 2147483647) __srvCtx.timers[f.id] = setTimeout(() => __srvCtx.beginLive(f.id), waitMs);
      continue;
    }
    if (f.status !== "scheduled" || f.noAuto || !__srvCtx.isAutoFx(f)) continue;
    if (f.comp === __srvCtx.FRIENDLY_COMP && f.friendlyId) {
      const fr = (db.friendlyRequests || []).find((x) => x.id === f.friendlyId);
      if (!fr || fr.status !== "approved" || fr.adminApproval !== "approved") continue;
    }
    if (f.autoRetryAt && now < f.autoRetryAt) continue;
    const t = __srvCtx.realAt(f).getTime();
    if (!Number.isFinite(t)) continue;
    if (t - lead > now) continue;
    if (now - t > __srvCtx.AI_MAX_LATE_MS) continue;
    if (f.comp === "national" || f.comp === "national_u21") {
      const ntType = f.ntTeamType === "u21" || f.comp === "national_u21" ? "u21" : "main";
      __srvCtx.ensureRussiaNationalSquadForSim(ntType);
      if (__srvCtx.team(f.home)?.nationalForeign) __srvCtx.ensureForeignNationalTeam(__srvCtx.team(f.home).name, ntType === "u21");
      if (__srvCtx.team(f.away)?.nationalForeign) __srvCtx.ensureForeignNationalTeam(__srvCtx.team(f.away).name, ntType === "u21");
    }
    if (stabilityCtrl && f.comp !== __srvCtx.FRIENDLY_COMP) {
      const tourKey = `${f.season || __srvCtx.S()}:${f.comp}:${f.round || f.date || "round"}`;
      const tourLbl = `${__srvCtx.compName(f.comp)} · ${__srvCtx.roundLabel(f)}`;
      void stabilityCtrl.ensurePreTourBackup(tourKey, tourLbl);
    }
    __srvCtx.enqueue(f.id, false, false);
  }
}

// Background worker timers are started explicitly by startBackgroundWorkers().

function getPreMatchAlertsCtx(): PreMatchAlertsContext {
  return {
    getDb: () => db,
    save: __srvCtx.save,
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    compName: (id: string) => __srvCtx.compName(id),
    roundLabel: __srvCtx.roundLabel,
    sideDisplayName: __srvCtx.sideDisplayName,
    esc: __srvCtx.esc,
    realAt: __srvCtx.realAt,
    isClubOwned: __srvCtx.isClubOwned,
    isSecondOrReserveTeam,
    isIntraSquad: __srvCtx.isIntraSquad,
    intraSquadClubPlayers: __srvCtx.intraSquadClubPlayers,
    ntTypeOfTid: __srvCtx.ntTypeOfTid,
    squadOf: __srvCtx.squadOf,
    hasStaffRole: __srvCtx.hasStaffRole,
    REQUIRED_STAFF_ROLES: __srvCtx.REQUIRED_STAFF_ROLES,
    STAFF_ROLES: __srvCtx.STAFF_ROLES,
    lineupKey: __srvCtx.lineupKey,
    isTechDefeatEnabledForFixture: __srvCtx.isTechDefeatEnabledForFixture,
    getSeasonBreakBlockReason: __srvCtx.getSeasonBreakBlockReason,
    isOwnedByOtherInstance: __srvCtx.isOwnedByOtherInstance,
    getLogisticsCtx,
    resolveClubTgChatIds: __srvCtx.resolveClubTgChatIds,
    enqueueClubTgMessage: __srvCtx.enqueueClubTgMessage,
    hasBotTokenConfigured: () => Boolean(channelsCtrl?.resolveChannelCredentials?.("personal_bot")?.token || __srvCtx.tgToken()),
    isPersonalBotAlertsEnabled: () => {
      const cfg = channelsCtrl?.getChannelSpecs?.()?.personal_bot;
      if (!cfg) return true;
      return cfg.enabled !== false && cfg.rules?.preMatchReminders !== false;
    },
    FRIENDLY_COMP: __srvCtx.FRIENDLY_COMP,
    LINEUP_LOCK_BEFORE_MS: __srvCtx.LINEUP_LOCK_BEFORE_MS,
  };
}

function checkPreMatchTgAlertsTick() {
  try {
    scanPreMatchTgAlerts(getPreMatchAlertsCtx());
  } catch (e: any) {
    console.error("prematch tg alerts:", e?.message || e);
  }
}

const DB_INTEGRITY_INITIAL_DELAY_MS = 60 * 1000;
const DB_INTEGRITY_INTERVAL_MS = 30 * 60 * 1000;

function runPeriodicDbIntegrityWatchdog() {
  try {
    if (!db || db._wipedEmpty || !Array.isArray(db.teams) || db.teams.length === 0) return;
    const res = runDbIntegrityAudit(__srvCtx);
    if (res.ok) return;
    const fpKey = res.issues.map((x) => x.id).sort().join(",").slice(0, 120) || "unknown";
    stabilityCtrl?.recordIncident({
      severity: "critical",
      source: "database",
      category: "integrity_audit",
      title: `Нарушена целостность базы данных (${res.issues.length})`,
      message: res.summary,
      fingerprint: `db_integrity:${fpKey}`,
      details: {
        checksRun: res.checksRun,
        issueCount: res.issues.length,
        issues: res.issues.slice(0, 8),
        storage: __srvCtx.pgActive ? "postgres" : "memory",
      },
    });
  } catch (e: any) {
    console.error("db integrity watchdog:", e?.message || e);
  }
}

let _workersRunning = false;
const _workerTimeouts = new Set<ReturnType<typeof setTimeout>>();
const _workerIntervals = new Set<ReturnType<typeof setInterval>>();

function isTestEnvironment(): boolean {
  return (
    process.env.NODE_ENV === "test" ||
    process.execArgv.some((a) => a === "--test") ||
    process.argv.some((a) => a === "--test")
  );
}

function shouldStartBackgroundWorkers(): boolean {
  if (isTestEnvironment()) return false;
  if (/^(0|false|no|off)$/i.test(String(process.env.ENABLE_WORKERS || "").trim())) return false;
  if (/^(1|true|yes|on)$/i.test(String(process.env.DISABLE_WORKERS || "").trim())) return false;
  if (process.argv.some((a) => a === "--no-workers")) return false;
  return true;
}

function isBackgroundWorkersRunning(): boolean {
  return _workersRunning;
}

function scheduleWorkerTimeout(fn: () => void, ms: number) {
  const t = setTimeout(() => {
    _workerTimeouts.delete(t);
    fn();
  }, ms);
  t.unref?.();
  _workerTimeouts.add(t);
  return t;
}

function scheduleWorkerInterval(fn: () => void, ms: number) {
  const iv = setInterval(fn, ms);
  iv.unref?.();
  _workerIntervals.add(iv);
  return iv;
}

async function startBackgroundWorkers() {
  if (_workersRunning) return;
  _workersRunning = true;

  await reconcileDesyncedCompletedMatches();
  if (!_workersRunning) return;

  __srvCtx.resumeLive();

  scheduleWorkerInterval(runDailySyncTick, 36e5);
  scheduleWorkerTimeout(runAutoStartTick, 2e3);
  scheduleWorkerInterval(runAutoStartTick, 5e3);
  scheduleWorkerTimeout(__srvCtx.checkMidnightScheduleTick, 3e3);
  scheduleWorkerInterval(__srvCtx.checkMidnightScheduleTick, 2e4);
  scheduleWorkerTimeout(checkPreMatchTgAlertsTick, 6e3);
  scheduleWorkerInterval(checkPreMatchTgAlertsTick, PREMATCH_ALERT_CHECK_INTERVAL_MS);
  scheduleWorkerTimeout(runPeriodicDbIntegrityWatchdog, DB_INTEGRITY_INITIAL_DELAY_MS);
  scheduleWorkerInterval(runPeriodicDbIntegrityWatchdog, DB_INTEGRITY_INTERVAL_MS);

  stabilityCtrl?.startWatchdog();
  startCampsInviteSweep(getCampsCtx());
  startAdsSdkWarmup();
  __srvCtx.startTelegramBotPolling?.();

  void stabilityCtrl?.syncFromPgOnReady().then(() => stabilityCtrl?.checkStartupVersionBackup());
}

function stopBackgroundWorkers() {
  _workersRunning = false;
  for (const t of _workerTimeouts) clearTimeout(t);
  _workerTimeouts.clear();
  for (const iv of _workerIntervals) clearInterval(iv);
  _workerIntervals.clear();
  stabilityCtrl?.stopWatchdog();
  stopCampsInviteSweep();
  stopAdsSdkWarmup();
  __srvCtx.stopTelegramBotPolling?.();
}

var shutdown = async () => {
  stopBackgroundWorkers();
  if (__srvCtx.pgActive) {
    await Promise.race([__srvCtx.pgFlush(() => db), new Promise((r) => setTimeout(r, 8e3))]);
    if (typeof __srvCtx.pgClose === "function") {
      await Promise.race([__srvCtx.pgClose().catch(() => {}), new Promise((r) => setTimeout(r, 2e3))]);
    }
  } else {
    __srvCtx.saveNow(true);
  }
  process.exit(0);
};

process.on("SIGINT", shutdown);

process.on("SIGTERM", shutdown);

function makeScopedSave(defaultKeys: string[]) {
  return (overrideKeys?: string | string[] | Set<string>) => {
    __srvCtx.save(overrideKeys && (typeof overrideKeys === "string" || Array.isArray(overrideKeys) || overrideKeys instanceof Set) ? overrideKeys : defaultKeys);
  };
}

function getAdsCtx(): AdServerContext {
  return {
    getDb: () => db,
    save: makeScopedSave([
      "settings", "teams", "playerTalks", "budgetHistory", "telegramUsers", "telegramClubLinks",
      "ownerProfiles", "predictionWallets", "predictions", "fixtures", "predictionSeasonAwards",
      "predictionLeagues", "sponsorCycles", "friendlyAdUsage", "friendlyRequests", "interviewUsage",
      "nationalTeam", "nationalTeamU21", "adStats", "adCooldowns", "ntFriendlyAds",
      "flyeroPasses", "linkniWebhooks", "linkniClaimedRefs", "adErrorLogs"
    ]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    player: __srvCtx.player,
    getMatch: (id: string) => __srvCtx.getMatch(id),
    uid: __srvCtx.uid,
    needClub,
    admin,
    fail,
    cleanTxt: __srvCtx.cleanTxt,
    ensureNationalTeam: __srvCtx.ensureNationalTeam,
    ageOfPlayer: __srvCtx.ageOfPlayer,
    ensureInitialBudgets: __srvCtx.ensureInitialBudgets,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    getTgBotToken: __srvCtx.tgToken,
    getSiteUrl: () => String(db.settings.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, ""),
    getFlyeroApiKey: __srvCtx.resolveFlyeroApiKey,
    saveFlyeroApiKey: (key: string) => __srvCtx.saveSecretsFile({ flyeroApiKey: String(key || "").trim() }),
    getMgramApiKey: __srvCtx.resolveMgramApiKey,
    saveMgramApiKey: (key: string) => __srvCtx.saveSecretsFile({ mgramApiKey: String(key || "").trim() }),
    getLinkniSellCode: __srvCtx.resolveLinkniSellCode,
    getMatchOfTheTourInfo: __srvCtx.getMatchOfTheTourInfo
  };
}

registerAdsAndPredictionsRoutes(app, getAdsCtx());

function getLogisticsCtx(): AwayLogisticsServerContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["awayLogistics", "budgetHistory"]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    fx: __srvCtx.fx,
    pubFx: __srvCtx.pubFx,
    isIntraSquad: __srvCtx.isIntraSquad,
    isFinalMatch: __srvCtx.isFinalMatch,
    realAt: __srvCtx.realAt,
    needClub,
    fail,
    uid: __srvCtx.uid,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    isClubOwned: __srvCtx.isClubOwned,
    isSecondOrReserveTeam,
    hasLLM: __srvCtx.hasLLM,
    llmJSON: __srvCtx.llmJSON,
    aiCtxRun: <T>(fn: () => Promise<T>) => __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 4 }, fn),
  };
}

registerAwayLogisticsRoutes(app, getLogisticsCtx());

function getFinesCtx(): FinesFairPlayContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["clubFines", "clubFairPlayAdjustments", "clubFinesProcessed", "budgetHistory", "clubNotifications", "teams"]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    fx: __srvCtx.fx,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    admin,
    needClub,
    fail,
    uid: __srvCtx.uid,
    tg: __srvCtx.tg,
    esc: __srvCtx.esc,
  };
}

registerFinesFairPlayRoutes(app, getFinesCtx());

function getBonusesCtx(): MatchBonusContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["matchBonuses", "budgetHistory", "clubNotifications", "teams"]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    player: __srvCtx.player,
    squadOf: __srvCtx.squadOf,
    loanPoolFor: __srvCtx.loanPoolFor,
    fx: __srvCtx.fx,
    realAt: __srvCtx.realAt,
    isIntraSquad: __srvCtx.isIntraSquad,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    needClub,
    fail,
    uid: __srvCtx.uid,
    tg: __srvCtx.tg,
    isSecondOrReserveTeam,
    onPlayerBonusPaid: (teamId: string, playerId: string, _paid: number, matchLabel: string) => {
      recordDirectorBond(getRelationshipsCtx(), teamId, playerId, 10, `Выплата премии за матч ${matchLabel}`);
    },
  };
}

registerMatchBonusesRoutes(app, getBonusesCtx());

function getRelationshipsCtx(): RelationshipsContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["playerRelationships", "clubFavoritePlayers", "clubNotifications", "playerMorale"]),
    S: __srvCtx.S,
    uid: __srvCtx.uid,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    player: __srvCtx.player,
    rosterOf: __srvCtx.rosterOf,
    squadOf: __srvCtx.squadOf,
    getCoachForTeam: __srvCtx.getCoachForTeam,
    isClubOwned: __srvCtx.isClubOwned,
    isAvail: __srvCtx.isAvail,
    getTransferWindowState: __srvCtx.getTransferWindowState,
    getCurrentGameDate: __srvCtx.getCurrentGameDate,
    getTableForSeason: __srvCtx.getTableForSeason,
    isIntraSquad: __srvCtx.isIntraSquad,
    realAt: __srvCtx.realAt,
    getMatch: __srvCtx.getMatch,
    ensureOwnerProfile: (actorKey: string, hintName?: string, hintPhoto?: string) =>
      ensureOwnerProfile(getAdsCtx(), actorKey, hintName, hintPhoto),
    needClub,
    fail,
    cleanTxt: __srvCtx.cleanTxt,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
  };
}

registerRelationshipsRoutes(app, getRelationshipsCtx());

function getDramaCtx(): ClubDramaContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["coachPressures", "coachDirectorRelations", "clubConflicts", "clubScandals", "coachResignations", "staff", "teams", "clubNotifications", "clubFanRatings", "clubFavoritePlayers", "playerMorale", "playerRelationships"]),
    S: __srvCtx.S,
    uid: __srvCtx.uid,
    todayMsk: __srvCtx.todayMsk,
    getCurrentGameDate: __srvCtx.getCurrentGameDate,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    player: __srvCtx.player,
    rosterOf: __srvCtx.rosterOf,
    squadOf: __srvCtx.squadOf,
    getCoachForTeam: __srvCtx.getCoachForTeam,
    ensureTeamHeadStaff: __srvCtx.ensureTeamHeadStaff,
    cancelStaffOffersFor: __srvCtx.cancelStaffOffersFor,
    staffSlots: __srvCtx.staffSlots,
    isClubOwned: __srvCtx.isClubOwned,
    isAvail: __srvCtx.isAvail,
    isIntraSquad: __srvCtx.isIntraSquad,
    getTableForSeason: __srvCtx.getTableForSeason,
    ageOfPlayer: __srvCtx.ageOfPlayer,
    cleanTxt: __srvCtx.cleanTxt,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    esc: __srvCtx.esc,
    tg: __srvCtx.tg,
    needClub,
    fail,
    getRelationshipsCtx,
  };
}

registerClubDramaRoutes(app, getDramaCtx());

function getMoraleCtx(): PlayerMoraleContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["playerMorale", "playerTalks"]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    player: __srvCtx.player,
    rosterOf: __srvCtx.rosterOf,
    squadOf: __srvCtx.squadOf,
    table: __srvCtx.table,
    getCoachForTeam: __srvCtx.getCoachForTeam,
    ageOfPlayer: __srvCtx.ageOfPlayer,
    isAvail: __srvCtx.isAvail,
    getTransferWindowState: __srvCtx.getTransferWindowState,
    getMatch: (id: string) => __srvCtx.getMatch(id),
    needClub,
    fail,
    cleanTxt: __srvCtx.cleanTxt,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    llm: __srvCtx.llm,
    hasLlmKeys: () => __srvCtx.provList().length > 0,
    runWithAiCtx: (fn) => __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 1 }, fn),
    getRelationshipsSummary: (p: any) => getPlayerRelationshipsSummary(getRelationshipsCtx(), p),
    onPlayerTalkOutcome: (teamId: string, playerId: string, outcomeType: string, topicLabel: string) => {
      const delta = outcomeType === "great" ? 18 : outcomeType === "positive" ? 11 : outcomeType === "mixed" ? 3 : -14;
      recordDirectorBond(getRelationshipsCtx(), teamId, playerId, delta, `Беседа: ${topicLabel}`);
      recordPlayerTalkDramaImpact(getDramaCtx(), teamId, playerId, outcomeType, topicLabel);
    },
  };
}

registerPlayerMoraleRoutes(app, getMoraleCtx());

function getClubBankCtx(): ClubBankContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["clubBank", "budgetHistory", "foreignOffers", "transfers"]),
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    needClub,
    fail,
    uid: __srvCtx.uid,
    getSponsorsSummary: (tid: string) => buildSponsorSummary(getAdsCtx(), tid),
    getAwaySummary: (tid: string) => getClubAwayFixturesSummary(getLogisticsCtx(), tid),
    getFinesSummary: (tid: string) => getClubFinesSummary(getFinesCtx(), tid),
    getBonusesSummary: (tid: string) => getClubMatchBonusesSummary(getBonusesCtx(), tid),
  };
}

registerClubBankRoutes(app, getClubBankCtx());

function getCampsCtx(): CampsTournamentsContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["trainingCamps", "tournaments", "fixtures", "budgetHistory", "clubNotifications", "internationalBreaks"]),
    S: __srvCtx.S,
    getCurrentGameDate: __srvCtx.getCurrentGameDate,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    player: __srvCtx.player,
    rosterOf: __srvCtx.rosterOf,
    squadOf: __srvCtx.squadOf,
    isAvail: __srvCtx.isAvail,
    unavailText: __srvCtx.unavailText,
    getStaffForTeam: __srvCtx.getStaffForTeam,
    isClubOwned: __srvCtx.isClubOwned,
    assignReferee: __srvCtx.assignReferee,
    assignFixtureWeather: __srvCtx.assignFixtureWeather,
    addDays: __srvCtx.addDays,
    shuffle: __srvCtx.shuffle,
    needClub,
    admin,
    fail,
    uid: __srvCtx.uid,
    esc: __srvCtx.esc,
    cleanTxt: __srvCtx.cleanTxt,
    compName: (id: string) => __srvCtx.compOf(id)?.name || id,
    getSeasonBreakState: __srvCtx.getSeasonBreakState,
    invalidateAgg: __srvCtx.invalidateAgg,
    onFixturesScheduleChanged: (fixtureIds: string[]) => {
      for (const fid of fixtureIds) {
        const f = __srvCtx.fx(fid);
        if (!f) continue;
        if (f.status === "generating" && f.hold) {
          clearTimeout(__srvCtx.timers[f.id]);
          delete __srvCtx.timers[f.id];
          const newStart = __srvCtx.realAt(f).getTime();
          const waitMs = newStart - Date.now();
          const leadMs = (db.settings.aiLeadSec !== void 0 ? +db.settings.aiLeadSec : 240) * 1e3;
          if (waitMs <= 1e3) {
            __srvCtx.beginLive(f.id);
          } else if (waitMs <= leadMs + 6e4 && waitMs <= 2147483647) {
            f.hold = newStart;
            __srvCtx.timers[f.id] = setTimeout(() => __srvCtx.beginLive(f.id), waitMs);
          } else {
            f.hold = null;
            f.status = "scheduled";
          }
        }
      }
      setTimeout(runAutoStartTick, 50);
    },
    deleteMatch: (id: string) => {
      if (!id) return;
      if (__srvCtx.timers[id]) {
        clearTimeout(__srvCtx.timers[id]);
        delete __srvCtx.timers[id];
      }
      for (let qi = __srvCtx.queue.length - 1; qi >= 0; qi--) {
        if (__srvCtx.queue[qi]?.id === id) __srvCtx.queue.splice(qi, 1);
      }
      if (__srvCtx.live[id]) delete __srvCtx.live[id];
      fs3.promises.unlink(path3.join(MDIR, id + ".json")).catch(() => {});
      __srvCtx.pgDeleteMatch(id);
      __srvCtx.mcache.delete(id);
    },
    notifyTournamentInviteTg: __srvCtx.notifyTournamentInviteTg,
  };
}

registerCampsAndTournamentsRoutes(app, getCampsCtx());

registerStadiumActivitiesRoutes(app, __srvCtx.getStadiumActCtx());

function getAdvancedStatsCtx(): AdvancedStatsServerContext {
  return {
    getDb: () => db,
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    player: __srvCtx.player,
    ageOfPlayer: (p: any) => __srvCtx.ageOfPlayer(p),
    compOf: __srvCtx.compOf,
    compName: __srvCtx.compName,
    roundLabel: __srvCtx.roundLabel,
    isIntraSquad: __srvCtx.isIntraSquad,
    isClosedFriendly: __srvCtx.isClosedFriendly,
    canViewFixture,
    ensureMatches: __srvCtx.ensureMatches,
    getMatch: (id: string) => __srvCtx.getMatch(id),
    findStadiumForTeam: __srvCtx.findStadiumForTeam,
    findStadiumById: __srvCtx.findStadiumById,
    resolveFixtureStadiumId: __srvCtx.resolveFixtureStadiumId,
    extractVarEpisodesFromEvents: __srvCtx.extractVarEpisodesFromEvents,
    fail,
  };
}

registerAdvancedStatsRoutes(app, getAdvancedStatsCtx());

function getAnalyticsWrappedCtx(): AnalyticsWrappedContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["settings", "adStats", "adErrorLogs"]),
    S: __srvCtx.S,
    admin,
    fail,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    compOf: __srvCtx.compOf,
    compName: __srvCtx.compName,
    seasonFx: __srvCtx.seasonFx,
    table: __srvCtx.table,
    ensureMatches: __srvCtx.ensureMatches,
    getMatch: (id: string) => __srvCtx.getMatch(id),
    getPresenceSummary: __srvCtx.getPresenceSummary,
    getActiveClients: () => Array.from(__srvCtx.activeClientsMap.values()),
    resolveActor,
  };
}

registerAnalyticsWrappedRoutes(app, getAnalyticsWrappedCtx());

function getBoardGoalsCtx(): BoardGoalsContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["boardGoalsPool", "boardGoals", "budgetHistory", "clubNotifications", "teams"]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    table: __srvCtx.table,
    seasonFx: __srvCtx.seasonFx,
    needClub,
    admin,
    fail,
    uid: __srvCtx.uid,
    getFinesSummary: (tid: string) => getClubFinesSummary(getFinesCtx(), tid),
    getFanRatingSummary: (tid: string) => getClubFanRatingSummary(__srvCtx.getStadiumActCtx(), tid),
    getAwaySummary: (tid: string) => getClubAwayFixturesSummary(getLogisticsCtx(), tid),
    getBulkSummaries: (seasonOverride?: string) => ({
      finesByTeam: getAllClubFinesSummaries(getFinesCtx(), seasonOverride),
      fanByTeam: getAllClubFanRatingSummaries(__srvCtx.getStadiumActCtx()),
      awayByTeam: getAllClubAwaySummaries(getLogisticsCtx()),
    }),
    getInitialBudgetForTeam: (t: any) => {
      if (!t) return 500_000;
      if (__srvCtx.INITIAL_RPL_BUDGETS[t.name] !== undefined) return Number(__srvCtx.INITIAL_RPL_BUDGETS[t.name]);
      if (t.comp === "fnl") return 1_000_000;
      return 500_000;
    },
    tg: (text: string) => {
      try { __srvCtx.tg(text); } catch {}
    },
  };
}

registerBoardGoalsRoutes(app, getBoardGoalsCtx());

function getFanAwardsCtx(): FanAwardsContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["fanAwards"]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    compName: (id: string) => db.comps?.find((c: any) => c.id === id)?.name || id,
    seasonFx: __srvCtx.seasonFx,
    getMatch: (id: string) => __srvCtx.getMatch(id),
    getCoachForTeam: (tid: string) => __srvCtx.getCoachForTeam(tid),
    admin,
    fail,
    uid: __srvCtx.uid,
    resolveActor,
    verifyAndConsumeAdProof,
    getLeaderboard: (season?: string) => computePredictionLeaderboard(getAdsCtx(), season || __srvCtx.S()),
  };
}

registerFanAwardsRoutes(app, getFanAwardsCtx());

function getChannelsCtx(): ChannelsServerContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["settings", "nationalTeam", "nationalTeamU21", "fixtures"]),
    S: __srvCtx.S,
    admin,
    fail,
    uid: __srvCtx.uid,
    esc: __srvCtx.esc,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    pubTeam: __srvCtx.pubTeam,
    getTeamColors: __srvCtx.getTeamColors,
    compOf: __srvCtx.compOf,
    compName: __srvCtx.compName,
    roundLabel: __srvCtx.roundLabel,
    seasonFx: __srvCtx.seasonFx,
    table: __srvCtx.table,
    recalculateCupGroups: __srvCtx.recalculateCupGroups,
    buildTeamOfRound: __srvCtx.buildTeamOfRound,
    ensureRoundAwardsWithAI: __srvCtx.ensureRoundAwardsWithAI,
    buildTeamOfMonth: __srvCtx.buildTeamOfMonth,
    ensureMonthAwardsWithAI: __srvCtx.ensureMonthAwardsWithAI,
    ensureMatches: __srvCtx.ensureMatches,
    forEachMatchByIds: __srvCtx.forEachMatchByIds,
    getMatch: __srvCtx.getMatch,
    formatAwardMonthLabelRu: __srvCtx.formatAwardMonthLabelRu,
    ensureNationalTeam: __srvCtx.ensureNationalTeam,
    enrichNationalBreak: __srvCtx.enrichNationalBreak,
    buildNationalSquadTelegramMessages: __srvCtx.buildNationalSquadTelegramMessages,
    buildTelegramRecipientsList: __srvCtx.buildTelegramRecipientsList,
    sendTelegramDirectMessage: __srvCtx.sendTelegramDirectMessage,
    normalizeTgChat: __srvCtx.normalizeTgChat,
    getGlobalTgToken: __srvCtx.tgToken,
    getGlobalTgChat: __srvCtx.tgChat,
    readSecretsFile: __srvCtx.readSecretsFile,
    saveSecretsFile: __srvCtx.saveSecretsFile,
    nowMskParts: __srvCtx.nowMskParts,
    ruDateStr: __srvCtx.ruDateStr,
    splitTgText: __srvCtx.splitTgText,
    rootDir: __dirname,
    onDailyMidnightExtra: async (dateStr: string) => {
      if (matchTvCtrl) await matchTvCtrl.runDaily0001Show(dateStr, false);
    },
    onRoundCompletedExtra: async (finishedFixture: any) => {
      if (matchTvCtrl && typeof matchTvCtrl.onRoundCompleted === "function") {
        await matchTvCtrl.onRoundCompleted(finishedFixture);
      }
    },
    buildNightlyShowPackage: async (dateStr?: string) => {
      if (!matchTvCtrl) throw new Error("Match TV controller not ready");
      return await matchTvCtrl.buildTelegramPreviewPackage(dateStr);
    },
    getMatchOfTheTourInfo: __srvCtx.getMatchOfTheTourInfo,
  };
}

channelsCtrl = createChannelsController(getChannelsCtx());

channelsCtrl.registerRoutes(app);

function getMatchTvCtx(): MatchTvShowContext {
  return {
    getDb: () => db,
    save: makeScopedSave(["matchTvShows"]),
    S: __srvCtx.S,
    admin,
    fail,
    uid: __srvCtx.uid,
    esc: __srvCtx.esc,
    tn: __srvCtx.tn,
    team: __srvCtx.team,
    pubTeam: __srvCtx.pubTeam,
    compName: __srvCtx.compName,
    roundLabel: __srvCtx.roundLabel,
    seasonFx: __srvCtx.seasonFx,
    table: __srvCtx.table,
    getMatch: __srvCtx.getMatch,
    player: __srvCtx.player,
    rosterOf: __srvCtx.rosterOf,
    getCoachForTeam: __srvCtx.getCoachForTeam,
    ensureNationalTeam: __srvCtx.ensureNationalTeam,
    enrichNationalBreak: __srvCtx.enrichNationalBreak,
    nowMskParts: __srvCtx.nowMskParts,
    ruDateStr: __srvCtx.ruDateStr,
    getMatchOfTheTourInfo: __srvCtx.getMatchOfTheTourInfo,
    hasLlmKeys: () => __srvCtx.provList().length > 0,
    llmJSON: (sys, user, opts) => __srvCtx.llmJSON(sys, user, opts),
    runWithAiCtx: (cap, fn) => __srvCtx.aiCtx.run({ ai: true, calls: 0, cap }, fn),
    renderSvgToPngBuffer: (svg, width) => channelsCtrl!.renderSvgToPngBuffer(svg, width),
    resolveTeamLogoUri: async (teamIdOrName: string) => {
      if (!channelsCtrl || typeof channelsCtrl.resolveLogoDataUri !== "function") return undefined;
      const needle = String(teamIdOrName || "").trim().toLowerCase();
      const tObj = __srvCtx.team(teamIdOrName) || db.teams?.find((c: any) => String(c.name || "").toLowerCase() === needle);
      const name = tObj?.name || teamIdOrName;
      const logo = tObj ? __srvCtx.teamLogo(tObj.id) : __srvCtx.getTeamLogo(name);
      return await channelsCtrl.resolveLogoDataUri(logo, name, __srvCtx.getTeamColors(name));
    },
    getTeamColors: (teamName: string) => __srvCtx.getTeamColors(teamName),
    isTelegramNightlyShowEnabled: () => {
      const cfg = channelsCtrl?.getChannelSpecs()?.matchtv;
      const creds = channelsCtrl?.resolveChannelCredentials("matchtv");
      return Boolean(cfg?.enabled && cfg?.rules?.nightlyShow0001 !== false && creds?.token && creds?.chatId);
    },
    deliverShowToTelegram: async (payload) => {
      if (!channelsCtrl) return false;
      const res = await channelsCtrl.deliverNowToChannel("matchtv", {
        comp: "matchtv",
        kind: payload.kind,
        text: payload.textHtml,
        photoBuffer: payload.posterBuffer,
        caption: payload.captionHtml,
      });
      return !!res.ok;
    },
  };
}

matchTvCtrl = createMatchTvController(getMatchTvCtx());

matchTvCtrl.registerRoutes(app);

stabilityCtrl = createStabilityController({
  app,
  getDb: () => db,
  setDb: (nextDb: any) => { db = nextDb; },
  save: __srvCtx.save,
  saveNow: __srvCtx.saveNow,
  S: __srvCtx.S,
  admin,
  fail,
  uid: __srvCtx.uid,
  esc: __srvCtx.esc,
  tn: __srvCtx.tn,
  compName: (id: string) => __srvCtx.compName(id),
  roundLabel: __srvCtx.roundLabel,
  getDataDir: () => DATA_DIR,
  getDbFile: () => DB_FILE,
  getMatchesDir: () => MDIR,
  getCodeReg: () => __srvCtx.codeReg,
  setCodeReg: (nextReg: any) => { __srvCtx.codeReg = nextReg; },
  saveCodeRegistry: __srvCtx.saveCodeRegistry,
  getPgActive: () => !!__srvCtx.pgActive,
  pgQuery: (text: string, params?: any[]) => __srvCtx.q(text, params),
  pgImportAll: __srvCtx.pgImportAll,
  invalidateAgg: __srvCtx.invalidateAgg,
  clearMatchCaches: () => {
    try { __srvCtx.mcache.clear(); } catch {}
    try { __srvCtx.matchMissingCache.clear(); } catch {}
    try { __srvCtx.matchFetchInflight.clear(); } catch {}
  },
  getRunningCount: () => __srvCtx.running,
  getQueueLength: () => __srvCtx.queue.length,
  areAllProvidersAuthBlocked: __srvCtx.areAllProvidersAuthBlocked,
  getTgToken: __srvCtx.tgToken,
  getTgChat: __srvCtx.tgChat,
  getPersonalBotToken: () => channelsCtrl?.resolveChannelCredentials?.("personal_bot")?.token || __srvCtx.tgToken(),
  sendTelegramDirectMessage: __srvCtx.sendTelegramDirectMessage,
  buildTelegramRecipientsList: __srvCtx.buildTelegramRecipientsList,
  readSecretsFile: __srvCtx.readSecretsFile,
  saveSecretsFile: __srvCtx.saveSecretsFile,
  getAppVersion: () => getAppVersion(),
  getSiteUrl: () => String(db?.settings?.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, ""),
  reclaimStaleMatches: (now?: number) => __srvCtx.reclaimStaleMatches?.(now) ?? 0,
});

stabilityCtrl.registerRoutes(app);

async function startServer(opts?: { startWorkers?: boolean }) {
  const distDir = path3.join(__dirname, "dist");
  const distIndex = path3.join(distDir, "index.html");
  const publicDir = path3.join(__dirname, "public");
  const publicIndex = path3.join(publicDir, "index.html");
  const isBuiltServer = /(?:^|[\\/])server\.js$/i.test(String(process.argv[1] || ""));
  const isProd = process.env.NODE_ENV === "production" || (isBuiltServer && fs3.existsSync(distIndex));

  fs3.mkdirSync(__srvCtx.STADIUM_PHOTOS_DIR, { recursive: true });
  app.use("/uploads/stadiums", express.static(__srvCtx.STADIUM_PHOTOS_DIR, {
    maxAge: "365d",
    immutable: true,
    etag: true,
    lastModified: true
  }));

  const publicAssetsAiDir = path3.join(publicDir, "assets", "aistudio");
  const distAssetsAiDir = path3.join(distDir, "assets", "aistudio");
  const activeAssetsAiDir = (isProd && fs3.existsSync(distAssetsAiDir)) ? distAssetsAiDir : publicAssetsAiDir;
  if (fs3.existsSync(activeAssetsAiDir)) {
    app.use("/assets/aistudio", express.static(activeAssetsAiDir, {
      maxAge: "365d",
      immutable: true,
      etag: true,
      lastModified: true,
      setHeaders: (res) => {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    }));
  }
  const publicLogosDir = path3.join(publicDir, "logos");
  const distLogosDir = path3.join(distDir, "logos");
  const activeLogosDir = (isProd && fs3.existsSync(distLogosDir)) ? distLogosDir : publicLogosDir;
  if (fs3.existsSync(activeLogosDir)) {
    app.use("/logos", express.static(activeLogosDir, {
      maxAge: "365d",
      immutable: true,
      etag: true,
      lastModified: true,
      setHeaders: (res) => {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    }));
  }
  const publicFontsDir = path3.join(publicDir, "fonts");
  const distFontsDir = path3.join(distDir, "fonts");
  const activeFontsDir = (isProd && fs3.existsSync(distFontsDir)) ? distFontsDir : publicFontsDir;
  if (fs3.existsSync(activeFontsDir)) {
    app.use("/fonts", express.static(activeFontsDir, {
      maxAge: "365d",
      immutable: true,
      etag: true,
      lastModified: true,
      setHeaders: (res) => {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    }));
  }
  app.get("/sw.js", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    const swDist = path3.join(distDir, "sw.js");
    const swPub = path3.join(publicDir, "sw.js");
    if (isProd && fs3.existsSync(swDist)) return res.sendFile(swDist);
    if (fs3.existsSync(swPub)) return res.sendFile(swPub);
    return res.status(404).send("// sw not found");
  });

  registerSeoRoutes({
    app,
    db,
    getSeason: () => __srvCtx.S(),
    table: (comp: string) => __srvCtx.table(comp),
    buildEnrichedStadiumsList: () => __srvCtx.buildEnrichedStadiumsList(),
    getAppVersion: () => getAppVersion(),
    getTeamLogo: (id: string) => __srvCtx.teamLogo(id),
    getTeamName: (id: string) => __srvCtx.tn(id),
    onSaveSettings: () => __srvCtx.saveNow?.(),
    requireAdmin: __srvCtx.admin,
    isProd,
    distIndex,
    rootIndex: path3.join(__dirname, "index.html"),
    publicDir,
    distDir,
  });

  app.use("/api", (_req, res) => {
    return res.status(404).json({ error: "API route not found" });
  });
  app.use("/api", (err: any, req: any, res: any, _next: any) => {
    console.error("[/api error]", err);
    stabilityCtrl?.recordIncident({
      severity: "error",
      source: "backend",
      category: "express_error",
      title: `Ошибка обработчика ${req?.method || "API"} ${req?.path || ""}`,
      message: err?.message || "Внутренняя ошибка сервера",
      endpoint: `${req?.method || ""} ${req?.path || ""}`.trim(),
      details: { status: Number(err?.status) || 500, stack: err?.stack ? String(err.stack).slice(0, 400) : "" },
    });
    if (res.headersSent) return;
    return res.status(Number(err?.status) || 500).json({ error: err?.message || "Внутренняя ошибка сервера" });
  });

  if (isProd) {
    if (fs3.existsSync(distDir)) {
      const distAssetsDir = path3.join(distDir, "assets");
      if (fs3.existsSync(distAssetsDir)) {
        app.use("/assets", express.static(distAssetsDir, {
          maxAge: "30d",
          immutable: true,
          etag: true,
          lastModified: true
        }));
      }
      app.use(express.static(distDir, {
        maxAge: "1h",
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-cache");
          }
        }
      }));
    } else if (fs3.existsSync(publicDir)) {
      app.use(express.static(publicDir, { maxAge: "7d" }));
    }
    app.get("*", (req, res) => {
      if (req.path.startsWith("/assets/") || /\.(?:js|mjs|cjs|ts|tsx|jsx|css|map|json|svg|png|jpe?g|gif|webp|ico|woff2?)$/i.test(req.path)) {
        if (/\.(?:js|mjs|cjs|ts|tsx|jsx)$/i.test(req.path)) {
          return res.status(404).type("application/javascript").send("// asset not found");
        }
        return res.status(404).send("Not Found");
      }
      res.setHeader("Cache-Control", "no-cache");
      if (fs3.existsSync(distIndex)) return res.sendFile(distIndex);
      if (fs3.existsSync(publicIndex)) return res.sendFile(publicIndex);
      return res.status(404).send("Not Found");
    });
  } else {
    app.use((req, res, next) => {
      if (req.path.startsWith("/assets/") && !req.path.startsWith("/assets/aistudio/") && /\.(?:js|mjs|cjs|css|map)$/i.test(req.path)) {
        if (req.path.endsWith(".css")) return res.status(404).type("text/css").send("/* not found */");
        return res.status(404).type("application/javascript").send("// asset not found");
      }
      next();
    });
    try {
      const { createServer: createViteServer } = await import("vite");
      const enableHmr = process.env.ENABLE_HMR === "true" && process.env.DISABLE_HMR !== "true";
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: enableHmr ? true : false,
          ...(enableHmr ? {} : { ws: false }),
          ...(process.env.DISABLE_HMR === "true" ? { watch: null } : {}),
        },
        appType: "spa"
      });
      app.use(vite.middlewares);
    } catch {
      if (fs3.existsSync(publicDir)) app.use(express.static(publicDir));
      app.get("*", (req, res) => {
        if (/\.(?:js|mjs|cjs|ts|tsx|jsx)$/i.test(req.path)) {
          return res.status(404).type("application/javascript").send("// not found");
        }
        if (fs3.existsSync(publicIndex)) return res.sendFile(publicIndex);
        return res.status(404).send("Not Found");
      });
    }
  }
  const httpServer = app.listen(PORT, "0.0.0.0", () => {
    console.log(`\u0412\u0438\u0440\u0442 \u0420\u041F\u041B \u0437\u0430\u043F\u0443\u0449\u0435\u043D: http://localhost:${PORT}`);
    console.log(`Код администратора: ${process.env.ADMIN_CODE ? "[настроен через ADMIN_CODE]" : "[задан в хранилище настроек]"}`);
    const secSt = __srvCtx.getSecretsStatus();
    console.log(`[Secrets] ${secSt.location}: ${!secSt.exists ? "файл не найден (проверены ./secrets.json, data/secrets.json, /etc/secrets/secrets.json, env SECRETS_JSON)" : secSt.parseError ? "ошибка JSON (" + secSt.parseError + ")" : secSt.empty ? "файл найден, но поля пустые" : "загружен"} | БД: ${__srvCtx.pgActive ? "PostgreSQL" : __srvCtx.HARDCODED.databaseUrl ? "PostgreSQL (недоступен)" : "локальное хранилище"}`);
    const activeProvs = __srvCtx.provList();
    if (!activeProvs.length) {
      console.log("Ключей нейросети нет — генерация матчей заблокирована (требуется ИИ-ключ). Добавьте ключ в настройках админки или через переменные окружения.");
    } else {
      console.log(`\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u043A\u043B\u044E\u0447\u0435\u0439 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438: ${activeProvs.length} (\u043C\u043E\u0434\u0435\u043B\u044C Gemini: ${activeProvs.find((x) => x.n === "gemini")?.model || "—"})`);
    }
    if (opts?.startWorkers ?? shouldStartBackgroundWorkers()) {
      void startBackgroundWorkers();
    } else {
      console.log("[Workers] Фоновые планировщики отключены (ENABLE_WORKERS=false / DISABLE_WORKERS=1 / test).");
    }
  });
  httpServer.requestTimeout = 0;
  httpServer.headersTimeout = 65000;
  httpServer.keepAliveTimeout = 65000;
  return httpServer;
}

process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
  stabilityCtrl?.recordProcessError("unhandledRejection", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[uncaughtException]", err);
  stabilityCtrl?.recordProcessError("uncaughtException", err);
});

if (!isTestEnvironment()) {
  void startServer();
}

function assignFormationSlots(...args: any[]) { return serverCtx.assignFormationSlots(...args); }

function buildDrawTournamentBrief(...args: any[]) { return serverCtx.buildDrawTournamentBrief(...args); }

function buildFallbackDrawScript(...args: any[]) { return serverCtx.buildFallbackDrawScript(...args); }

function buildMatchInterviewTgMessages(...args: any[]) { return serverCtx.buildMatchInterviewTgMessages(...args); }

function buildTransferOfferTgMessage(...args: any[]) { return serverCtx.buildTransferOfferTgMessage(...args); }

function checkForeignInterestAfterMatch(...args: any[]) { return serverCtx.checkForeignInterestAfterMatch(...args); }

function computeLoanUntil(...args: any[]) { return serverCtx.computeLoanUntil(...args); }

function createForeignOfferWithAI(...args: any[]) { return serverCtx.createForeignOfferWithAI(...args); }

function determineSuperCupTeams(...args: any[]) { return serverCtx.determineSuperCupTeams(...args); }

function ensureSuperCupFixture(...args: any[]) { return serverCtx.ensureSuperCupFixture(...args); }

function evaluatePositionFit(...args: any[]) { return serverCtx.evaluatePositionFit(...args); }

function fixLineup(...args: any[]) { return serverCtx.fixLineup(...args); }

function formationSlots(...args: any[]) { return serverCtx.formationSlots(...args); }

function generateDrawAiScript(...args: any[]) { return serverCtx.generateDrawAiScript(...args); }

function getAvailableSeasons(...args: any[]) { return serverCtx.getAvailableSeasons(...args); }

function getEligibleForeignClubPool(...args: any[]) { return serverCtx.getEligibleForeignClubPool(...args); }

function getForeignClubQuota(...args: any[]) { return serverCtx.getForeignClubQuota(...args); }

function getLineup(...args: any[]) { return serverCtx.getLineup(...args); }

function getPreviousSeason(...args: any[]) { return serverCtx.getPreviousSeason(...args); }

function getSuperCupVenue(...args: any[]) { return serverCtx.getSuperCupVenue(...args); }

function normalizeLoanUntil(...args: any[]) { return serverCtx.normalizeLoanUntil(...args); }

function normalizePlannedSubs(...args: any[]) { return serverCtx.normalizePlannedSubs(...args); }

function parseTransfermarktPastedText(...args: any[]) { return serverCtx.parseTransfermarktPastedText(...args); }

function pickBestTeam11(...args: any[]) { return serverCtx.pickBestTeam11(...args); }

function pickMatchingForeignClub(...args: any[]) { return serverCtx.pickMatchingForeignClub(...args); }

function processIncomingTelegramUpdates(...args: any[]) { return serverCtx.processIncomingTelegramUpdates(...args); }

function tgNotifyTransferOffer(...args: any[]) { return serverCtx.tgNotifyTransferOffer(...args); }

function tgSendMatchInterviews(...args: any[]) { return serverCtx.tgSendMatchInterviews(...args); }

// Delegators for re-exported functions from extracted modules
const FOREIGN_CLUBS = serverCtx.FOREIGN_CLUBS;
function beginLive(...args: any[]) { return serverCtx.beginLive(...args); }
function buildContextualInterviewAnswer(...args: any[]) { return serverCtx.buildContextualInterviewAnswer(...args); }
function buildCtx(...args: any[]) { return serverCtx.buildCtx(...args); }
function buildDynamicMotmInterview(...args: any[]) { return serverCtx.buildDynamicMotmInterview(...args); }
function buildUser(...args: any[]) { return serverCtx.buildUser(...args); }
function cardLine(...args: any[]) { return serverCtx.cardLine(...args); }
function computeLightMatchProfile(...args: any[]) { return serverCtx.computeLightMatchProfile(...args); }
function computeMatchRatings(...args: any[]) { return serverCtx.computeMatchRatings(...args); }
function computeMatchRatingsWithAI(...args: any[]) { return serverCtx.computeMatchRatingsWithAI(...args); }
function computePlayerFatigue(...args: any[]) { return serverCtx.computePlayerFatigue(...args); }
function computeStats(...args: any[]) { return serverCtx.computeStats(...args); }
function enqueue(...args: any[]) { return serverCtx.enqueue(...args); }
function ensureDualTimes(...args: any[]) { return serverCtx.ensureDualTimes(...args); }
function fakePeriod(...args: any[]) { return serverCtx.fakePeriod(...args); }
function fatText(...args: any[]) { return serverCtx.fatText(...args); }
function finish(...args: any[]) { return serverCtx.finish(...args); }
function fx(...args: any[]) { return serverCtx.fx(...args); }
function genLight(...args: any[]) { return serverCtx.genLight(...args); }
function getClubLeagueContext(...args: any[]) { return serverCtx.getClubLeagueContext(...args); }
function getCupWinnerForSeason(...args: any[]) { return serverCtx.getCupWinnerForSeason(...args); }
function getCurrentGameDate(...args: any[]) { return serverCtx.getCurrentGameDate(...args); }
function getMatch(...args: any[]) { return serverCtx.getMatch(...args); }
function getMatchMotm(...args: any[]) { return serverCtx.getMatchMotm(...args); }
function getTableForSeason(...args: any[]): any[] { return serverCtx.getTableForSeason(...args); }
function isAutoFx(...args: any[]) { return serverCtx.isAutoFx(...args); }
function isFinalMatch(...args: any[]) { return serverCtx.isFinalMatch(...args); }
function isLightFx(...args: any[]) { return serverCtx.isLightFx(...args); }
function lineText(...args: any[]) { return serverCtx.lineText(...args); }
function normalizeEvents(...args: any[]) { return serverCtx.normalizeEvents(...args); }
function putMatch(...args: any[]) { return serverCtx.putMatch(...args); }
function realAt(...args: any[]) { return serverCtx.realAt(...args); }
function reconcileLightGoals(...args: any[]) { return serverCtx.reconcileLightGoals(...args); }
function rescore(...args: any[]) { return serverCtx.rescore(...args); }
function resolveMatchSubRules(...args: any[]) { return serverCtx.resolveMatchSubRules(...args); }
function resumeLive(...args: any[]) { return serverCtx.resumeLive(...args); }
function runMatch(...args: any[]) { return serverCtx.runMatch(...args); }
function startLive(...args: any[]) { return serverCtx.startLive(...args); }

export {
  FOREIGN_CLUBS,
  ROLE_KEYS,
  ROLE_LABELS,
  SYS_DEFAULT,
  app,
  assignFormationSlots,
  beginLive,
  buildContextualInterviewAnswer,
  buildCtx,
  buildDrawTournamentBrief,
  buildDynamicMotmInterview,
  buildFallbackDrawScript,
  buildMatchInterviewTgMessages,
  buildTransferOfferTgMessage,
  buildUser,
  cardLine,
  checkForeignInterestAfterMatch,
  computeLightMatchProfile,
  computeLoanUntil,
  computeMatchRatings,
  computeMatchRatingsWithAI,
  computePlayerFatigue,
  computeStats,
  createForeignOfferWithAI,
  db,
  determineSuperCupTeams,
  enqueue,
  ensureDualTimes,
  ensureSuperCupFixture,
  evaluatePositionFit,
  fakePeriod,
  fatText,
  finish,
  fixLineup,
  formationSlots,
  fx,
  genLight,
  generateDrawAiScript,
  getAvailableSeasons,
  getClubLeagueContext,
  getCupWinnerForSeason,
  getCurrentGameDate,
  getEligibleForeignClubPool,
  getForeignClubQuota,
  getLineup,
  getMatch,
  getMatchMotm,
  getPreviousSeason,
  getSuperCupVenue,
  getTableForSeason,
  isAutoFx,
  isBackgroundWorkersRunning,
  isFinalMatch,
  isLightFx,
  isTestEnvironment,
  lineText,
  normalizeEvents,
  normalizeLoanUntil,
  normalizePlannedSubs,
  parseTransfermarktPastedText,
  pickBestTeam11,
  pickMatchingForeignClub,
  processIncomingTelegramUpdates,
  putMatch,
  realAt,
  reconcileLightGoals,
  rescore,
  resolveMatchSubRules,
  resumeLive,
  runAutoStartTick,
  runMatch,
  shouldStartBackgroundWorkers,
  startBackgroundWorkers,
  startLive,
  startServer,
  stopBackgroundWorkers,
  tgNotifyTransferOffer,
  tgSendMatchInterviews
};

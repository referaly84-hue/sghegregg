import type { Express } from 'express';
import {
  type AdServerContext,
  setRegisteredAdCtx,
} from './server_ads/ads_economy_logic.ts';
import { registerExternalProvidersRoutes } from './server_ads/external_providers_routes.ts';
import { registerAdsCoreRoutes } from './server_ads/ads_core_routes.ts';
import { registerPredictionsAndAdsAdminRoutes } from './server_ads/predictions_admin_routes.ts';

export {
  type AdsgramBlockDef,
  ADSGRAM_BLOCKS,
  type SponsorConfig,
  SPONSORS,
  MGRAM_SPONSOR_CONFIG,
  PLAYER_TALK_REQUIRED_BLOCK_ID,
  PLAYER_TALK_COOLDOWN_MS,
  NT_FRIENDLY_BLOCK_KEYS,
  NT_FRIENDLY_REQUIRED_ADS,
  NT_FRIENDLY_REFUND_ADS,
  NT_FRIENDLY_DAILY_LIMIT,
  NT_FRIENDLY_COOLDOWN_MS,
  getNtFriendlyAdSummary,
  checkNtFriendlyAdAllowed,
  creditNtFriendlyAd,
  spendNtFriendlyAds,
  refundNtFriendlyAds,
  COMMUNITY_TASKS_MAX_PER_24H,
  COMMUNITY_AD_BLOCK_KEYS,
  type CommunityTaskQuotaSummary,
  getCommunityTaskQuotaSummary,
  checkCommunityTaskAdAllowed,
  creditCommunityTaskAd,
  checkCommunityTaskReadyToExecute,
  consumeCommunityTaskCredit,
  type AdServerContext,
  type AdEventLogItem,
  type AdErrorCategory,
  AD_ERROR_CATEGORY_LABELS,
  type AdErrorLogItem,
  isConfiguredAdsgramBlockId,
  getAdsgramBlocks,
  ensureAdsgramBlocksSyncedToCode,
  resolveActor,
  buildSponsorSummary,
  verifyAndParseTelegramAuth,
  extractTgHintsFromReq,
  ensureOwnerProfile,
  linkTelegramToClub,
  ensureWallet,
  isVerifiedMgramProof,
  verifyAndConsumeAdProof,
  buildNationalAdSummary,
  checkNationalAdAllowed,
  getPlayerTalkCooldownSummary,
  checkPlayerTalkAdAllowed,
  recordPlayerTalkAdCooldown,
  getFriendlyCooldownSummary,
  getInterviewCooldownSummary,
  checkInterviewAdAllowed,
  recordInterviewAdCooldown,
  getTransferCooldownSummary,
  checkTransferAdAllowed,
  recordTransferAdCooldown,
  getFriendlyBreakUsage,
  checkAndConsumeFriendlyRequestAd,
  checkAndConsumeFriendlyAcceptAd,
  startAdsSdkWarmup,
  stopAdsSdkWarmup,
} from './server_ads/ads_economy_logic.ts';

export {
  type PredictionMarketGroup,
  type PredictionMarketOption,
  type PredictionMarketDef,
  PREDICTION_MARKETS,
  computeFixtureMarkets,
  settlePredictionsForFixture,
  computePredictionLeaderboard,
  awardSeasonPredictionPrizes,
  getNationalProposals,
  scoreNationalCandidateWithVotes,
  buildNationalProposalAiLines,
} from './server_ads/predictions_national_logic.ts';

export function registerAdsAndPredictionsRoutes(app: Express, ctx: AdServerContext) {
  setRegisteredAdCtx(ctx);
  registerExternalProvidersRoutes(app, ctx);
  registerAdsCoreRoutes(app, ctx);
  registerPredictionsAndAdsAdminRoutes(app, ctx);
}

/* Facade over focused ads, auth, sponsors, predictions, and admin ads client modules */
import {
  getClientHeaders,
  syncTelegramAuth,
} from './ads_predictions/styles_and_auth.ts';
import {
  ensureFlyeroStartupGate,
  runAdsgramBlock,
  runLinkniFlow,
  runMgramBlock,
  startMgramCooldownTick,
} from './ads_predictions/ad_providers_client.ts';
import { renderClubSponsorsTab } from './ads_predictions/club_sponsors_tab.ts';
import {
  renderNationalProposalsSection,
  renderPredictionsPage,
} from './ads_predictions/predictions_ui.ts';
import {
  collectAdminAdsBlocks,
  collectAdminAdsRequireS2S,
  renderAdminAdErrorsTab,
  renderAdminAdsSettingsHtml,
  renderAdminAdsTab,
} from './ads_predictions/admin_ads_tabs.ts';

export {
  getClientHeaders,
  syncTelegramAuth,
  runAdsgramBlock,
  runMgramBlock,
  startMgramCooldownTick,
  ensureFlyeroStartupGate,
  runLinkniFlow,
  renderClubSponsorsTab,
  renderPredictionsPage,
  renderNationalProposalsSection,
  renderAdminAdsSettingsHtml,
  collectAdminAdsBlocks,
  collectAdminAdsRequireS2S,
  renderAdminAdsTab,
  renderAdminAdErrorsTab,
};

window.__RPL_EXT__ = {
  getClientHeaders,
  syncTelegramAuth,
  runAdsgramBlock,
  runMgramBlock,
  startMgramCooldownTick,
  ensureFlyeroStartupGate,
  runLinkniFlow,
  renderClubSponsorsTab,
  renderPredictionsPage,
  renderNationalProposalsSection,
  renderAdminAdsSettingsHtml,
  collectAdminAdsBlocks,
  collectAdminAdsRequireS2S,
  renderAdminAdsTab,
  renderAdminAdErrorsTab,
};

if (typeof window !== 'undefined' && (window.Telegram?.WebApp?.initData || window.Telegram?.WebApp?.initDataUnsafe?.user?.id)) {
  syncTelegramAuth().catch(() => {});
}

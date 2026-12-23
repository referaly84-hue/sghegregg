// Global window declarations for the refactored client runtime (src/app_client.ts + src/client_*.ts).
export {};

declare global {
  interface Window {
    S?: any;
    $?: any;
    AudioContext?: any;
    webkitAudioContext?: any;
    Telegram?: any;
    db?: any;
    __TG_USER__?: any;
    __RPL_APP__?: any;
    __RPL_EXT__?: any;
    __RPL_BOOTED__?: boolean;
    __RPL_BOOT_WATCHDOG__?: any;
    __RPL_CLEAR_AND_RELOAD__?: () => void;
    __RPL_SHOW_BOOT_RECOVERY__?: (msg?: string, detail?: any) => void;
    __RPL_MORALE_CD_STOP__?: () => void;
    __initTelegramWebApp__?: () => void;
    __adminBudgetCompFilter?: any;
    __adminBudgetCupFilter?: any;
    __adminBudgetHistFilter?: any;
    __adminBudgetPrizeTab?: any;
    __adminRefCompFxCache?: any;
    __adminRefPool?: any;
    __frCdTimer?: any;
    __ivCdTimer?: any;
    __lastTransferAdCd?: any;
    __ntCdTimer?: any;
    __rfLeagueFilter?: any;
    __rfVarFilter?: any;
    __trCdByClub?: any;
    __trCdTimer?: any;
    _commSearch?: any;
    _commTierFilter?: any;
    _stfClub?: any;
    _stfQuery?: any;
    _stfRole?: any;
    loadAdminRefereesPool?: (forceRefresh?: boolean, opts?: any) => Promise<any>;
    openMatchCommentatorModal?: (fixtureOrId: any, onSaved?: any) => Promise<any>;
    openMatchRefereeModal?: (fixtureOrId: any, onSaved?: any) => Promise<any>;
    openMatchScheduleModal?: (fixtureOrId: any, onSaved?: any) => Promise<any>;
    openTechDefeatModal?: (fixtureOrId: any, onDone?: any) => Promise<any>;
  }
}

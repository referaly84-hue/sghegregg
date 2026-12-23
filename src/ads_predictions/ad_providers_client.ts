import { B, ensureExtStyles, isRealConfiguredSdkBlockId } from './styles_and_auth.ts';

function isAdsgramReady(requireTaskElement = false): boolean {
  const hasInit = typeof window !== 'undefined' && typeof window.Adsgram?.init === 'function';
  if (!requireTaskElement) return hasInit;
  const hasTask = typeof customElements !== 'undefined' && Boolean(customElements.get('adsgram-task'));
  return hasTask;
}

function loadScriptOnce(src: string, timeoutMs: number): Promise<{ ok: boolean; reason: string }> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve({ ok: false, reason: 'no_document' });
      return;
    }
    let settled = false;
    const finish = (ok: boolean, reason: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok, reason });
    };
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => finish(true, 'loaded');
    script.onerror = () => finish(false, 'network_or_blocked');
    const timer = setTimeout(() => finish(false, 'timeout'), timeoutMs);
    (document.head || document.documentElement).appendChild(script);
  });
}

const ADSGRAM_PROXY_HOST_RE = /^https:\/\/(?:api|images|image)\.adsgram\.ai(?:\/|$)/i;
let adsgramDirectApiBlockedUntil = 0;

function extractHeadersRecord(rawHeaders: any): Record<string, string> {
  const out: Record<string, string> = {};
  if (!rawHeaders) return out;
  try {
    if (typeof Headers !== 'undefined' && rawHeaders instanceof Headers) {
      rawHeaders.forEach((v, k) => {
        out[k] = v;
      });
    } else if (Array.isArray(rawHeaders)) {
      for (const pair of rawHeaders) {
        if (Array.isArray(pair) && pair.length >= 2) {
          out[String(pair[0])] = String(pair[1]);
        }
      }
    } else if (typeof rawHeaders === 'object') {
      for (const [k, v] of Object.entries(rawHeaders)) {
        if (v != null) out[k] = String(v);
      }
    }
  } catch {}
  return out;
}

function installAdsgramFetchProxy() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  const w = window as any;
  if (w.__ADSGRAM_FETCH_PROXY_INSTALLED__) return;
  w.__ADSGRAM_FETCH_PROXY_INSTALLED__ = true;
  const origFetch = window.fetch.bind(window);

  const fetchViaProxy = async (urlStr: string, method: string, headersObj: Record<string, string>, userSignal?: AbortSignal | null) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7500);
    const onUserAbort = () => ctrl.abort();
    if (userSignal) {
      if (userSignal.aborted) ctrl.abort();
      else userSignal.addEventListener('abort', onUserAbort, { once: true });
    }
    try {
      return await origFetch('/api/ads/api-proxy', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        signal: ctrl.signal,
        body: JSON.stringify({ url: urlStr, method, headers: headersObj }),
      });
    } finally {
      clearTimeout(timer);
      if (userSignal) userSignal.removeEventListener('abort', onUserAbort);
    }
  };

  const proxiedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr =
      typeof input === 'string'
        ? input
        : typeof URL !== 'undefined' && input instanceof URL
          ? input.toString()
          : typeof Request !== 'undefined' && input instanceof Request
            ? input.url
            : String(input || '');

    if (!ADSGRAM_PROXY_HOST_RE.test(urlStr)) {
      return origFetch(input as any, init);
    }

    const method = String(
      init?.method || (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET')
    ).toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return origFetch(input as any, init);
    }

    const headersObj = {
      ...(typeof Request !== 'undefined' && input instanceof Request ? extractHeadersRecord(input.headers) : {}),
      ...extractHeadersRecord(init?.headers),
    };
    const userSignal = init?.signal || (typeof Request !== 'undefined' && input instanceof Request ? input.signal : undefined);

    if (Date.now() < adsgramDirectApiBlockedUntil) {
      return fetchViaProxy(urlStr, method, headersObj, userSignal);
    }

    const directTimeoutMs = urlStr.includes('/adv?') ? 3800 : 3500;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), directTimeoutMs);
    const onUserAbort = () => ctrl.abort();
    if (userSignal) {
      if (userSignal.aborted) ctrl.abort();
      else userSignal.addEventListener('abort', onUserAbort, { once: true });
    }

    try {
      const resp = await origFetch(input as any, { ...(init || {}), signal: ctrl.signal });
      return resp;
    } catch (err) {
      if (userSignal?.aborted) throw err;
      adsgramDirectApiBlockedUntil = Date.now() + 5 * 60 * 1000;
      return fetchViaProxy(urlStr, method, headersObj, userSignal);
    } finally {
      clearTimeout(timer);
      if (userSignal) userSignal.removeEventListener('abort', onUserAbort);
    }
  };

  try {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!desc || desc.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: proxiedFetch,
        writable: true,
        configurable: true,
      });
    } else if (desc.writable) {
      window.fetch = proxiedFetch;
    }
  } catch {
    try {
      window.fetch = proxiedFetch;
    } catch {
      w.__ADSGRAM_FETCH_PROXY_INSTALLED__ = false;
    }
  }
}

if (typeof window !== 'undefined') {
  try {
    installAdsgramFetchProxy();
  } catch {}
}

let adsgramLoadInFlight: Promise<{ ok: boolean; reason: string; source: string }> | null = null;

async function ensureAdsgramSdkLoaded(
  requireTaskElement = false
): Promise<{ ok: boolean; reason: string; source: string }> {
  if (isAdsgramReady(requireTaskElement)) {
    return { ok: true, reason: 'ready', source: window.__ADSGRAM_SDK_SRC__ || 'head' };
  }

  if (adsgramLoadInFlight) {
    const res = await adsgramLoadInFlight;
    if (isAdsgramReady(requireTaskElement)) return res;
  }

  adsgramLoadInFlight = (async () => {
    // 1. Wait briefly if initial <head> script or its fallback is still downloading
    if (window.__ADSGRAM_SDK_STATE__ === 'loading' || (window.__ADSGRAM_FALLBACK_STARTED__ && window.__ADSGRAM_SDK_STATE__ === 'error')) {
      const waitStart = Date.now();
      while (Date.now() - waitStart < 1200) {
        if (isAdsgramReady(requireTaskElement)) {
          return { ok: true, reason: 'head_loaded', source: window.__ADSGRAM_SDK_SRC__ || 'head' };
        }
        if (Date.now() - waitStart > 400 && !window.__ADSGRAM_FALLBACK_STARTED__ && typeof window.__loadAdsgramFallback === 'function') {
          window.__loadAdsgramFallback();
        }
        const st = String(window.__ADSGRAM_SDK_STATE__ || '');
        const fbStarted = Boolean(window.__ADSGRAM_FALLBACK_STARTED__);
        if (st === 'error_all' || st === 'loaded' || (st === 'error' && !fbStarted)) {
          break;
        }
        await new Promise((r) => setTimeout(r, 75));
      }
      if (isAdsgramReady(requireTaskElement)) {
        return { ok: true, reason: 'head_loaded', source: window.__ADSGRAM_SDK_SRC__ || 'head' };
      }
    }

    const cdnReason = window.__ADSGRAM_SDK_STATE__ === 'error' || window.__ADSGRAM_SDK_STATE__ === 'error_all' ? 'head_onerror' : 'head_timeout';

    // 2. Fallback immediately to same-origin pre-warmed SDK proxy (/api/ads/sdk.js)
    const proxyRes = await loadScriptOnce('/api/ads/sdk.js', 4500);
    if (proxyRes.ok) {
      if (!isAdsgramReady(requireTaskElement)) {
        await new Promise((r) => setTimeout(r, 80));
      }
      if (isAdsgramReady(requireTaskElement)) {
        window.__ADSGRAM_SDK_STATE__ = 'loaded';
        window.__ADSGRAM_SDK_SRC__ = 'proxy';
        return { ok: true, reason: `proxy_after_${cdnReason}`, source: 'proxy' };
      }
      return { ok: false, reason: `proxy_executed_no_export (${cdnReason})`, source: 'none' };
    }

    return { ok: false, reason: `${cdnReason}, proxy_${proxyRes.reason}`, source: 'none' };
  })();

  try {
    return await adsgramLoadInFlight;
  } finally {
    adsgramLoadInFlight = null;
  }
}

if (typeof window !== 'undefined') {
  const scheduleWarm = () => {
    setTimeout(() => {
      if (!isAdsgramReady(true)) {
        void ensureAdsgramSdkLoaded(false);
      }
    }, 200);
  };
  if (document.readyState !== 'loading') scheduleWarm();
  else window.addEventListener('DOMContentLoaded', scheduleWarm, { once: true });
}

function formatAdsgramErrMsg(raw: any, fallback: string): string {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  if (/There are currently no ads to display/i.test(s)) {
    return 'Adsgram: сейчас нет доступных рекламных объявлений для показа. Попробуйте чуть позже.';
  }
  if (/Unable to retrieve launch parameters|open your app in Telegram/i.test(s)) {
    return 'Adsgram: реклама работает только при запуске игры внутри Telegram Mini App.';
  }
  if (/Platform App url.*not equal/i.test(s)) {
    return `Adsgram: URL мини-приложения не совпадает с настройками платформы (${s}).`;
  }
  if (/is not active/i.test(s)) {
    return `Adsgram: рекламный блок не активен или проходит модерацию (${s}).`;
  }
  if (/is not found/i.test(s)) {
    return `Adsgram: рекламный блок не найден (${s}). Проверьте Block ID в Админке.`;
  }
  if (/wrong prefix|should starts with/i.test(s)) {
    return `Adsgram: неверный тип/префикс Block ID (${s}). Проверьте формат ID (число / int-... / task-...).`;
  }
  if (/Session.*too old|restart the app|Сессия слишком долгая|сессия устарела|перезапустите приложение|too_long_session/i.test(s)) {
    return 'Сессия Telegram для Adsgram устарела — закройте и заново откройте Mini App в Telegram, затем повторите показ.';
  }
  if (/several ads in a row/i.test(s)) {
    return 'Adsgram: подождите пару секунд перед следующим показом.';
  }
  if (/Failed to fetch|NetworkError|Load failed|AbortError|aborted|timeout|upstream unreachable/i.test(s)) {
    return 'Adsgram: сбой сети при загрузке рекламы. Попробуйте ещё раз или проверьте AdGuard / VPN.';
  }
  if (/Error during playing ad|VideoLoadTimeout|VideoPlaybackError/i.test(s)) {
    return 'Adsgram: не удалось загрузить видеоролик (медленная сеть). Попробуйте нажать ещё раз.';
  }
  if (/Error during render ad/i.test(s)) {
    return 'Adsgram: ошибка отображения рекламного объявления. Попробуйте ещё раз.';
  }
  if (/skipped/i.test(s)) {
    return 'Реклама пропущена — просмотр не засчитан.';
  }
  return s;
}

function isTooLongSessionErrorMsg(raw: any): boolean {
  const s = String(raw || '').trim();
  if (!s) return false;
  return /Session.*too old|restart the app|Сессия слишком долгая|сессия устарела|перезапустите приложение|too_long_session|onTooLongSession/i.test(s);
}

function parseTgAuthDateFromInitData(raw: string): number {
  if (!raw) return 0;
  try {
    const p = new URLSearchParams(raw);
    const n = Number(p.get('auth_date') || 0);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function extractTgWebAppDataFromUrl(rawUrl: string): { tgWebAppData: string; tgWebAppPlatform: string; tgWebAppVersion: string } | null {
  if (!rawUrl) return null;
  try {
    const cleaned = rawUrl.replace(/^[^#?]*[#?]/, '').replace(/[#?]/g, '&');
    const p = new URLSearchParams(cleaned);
    const tgWebAppData = p.get('tgWebAppData') || '';
    if (!tgWebAppData || !tgWebAppData.includes('user=')) return null;
    return {
      tgWebAppData,
      tgWebAppPlatform: p.get('tgWebAppPlatform') || '',
      tgWebAppVersion: p.get('tgWebAppVersion') || '',
    };
  } catch {
    return null;
  }
}

function syncFreshTelegramLaunchParamsToStorage(clearStaleAuxKeys = false) {
  if (typeof window === 'undefined') return;
  try {
    const wa: any = window.Telegram?.WebApp;
    const waData = typeof wa?.initData === 'string' ? wa.initData.trim() : '';
    const waAuth = parseTgAuthDateFromInitData(waData);
    const hrefParsed = extractTgWebAppDataFromUrl(window.location.href);
    const hrefAuth = parseTgAuthDateFromInitData(hrefParsed?.tgWebAppData || '');

    let storedObj: any = null;
    try {
      const raw = sessionStorage.getItem('__telegram__initParams');
      if (raw) storedObj = JSON.parse(raw);
    } catch {}
    const storedData = typeof storedObj?.tgWebAppData === 'string' ? storedObj.tgWebAppData : '';
    const storedAuth = parseTgAuthDateFromInitData(storedData);

    let bestData = storedData;
    let bestAuth = storedAuth;
    let bestPlatform = storedObj?.tgWebAppPlatform || wa?.platform || '';
    let bestVersion = storedObj?.tgWebAppVersion || wa?.version || '';

    if (waData && waData.includes('user=') && waAuth >= bestAuth) {
      bestData = waData;
      bestAuth = waAuth;
      if (wa?.platform && wa.platform !== 'unknown') bestPlatform = wa.platform;
      if (wa?.version) bestVersion = wa.version;
    }
    if (hrefParsed?.tgWebAppData && hrefAuth > bestAuth) {
      bestData = hrefParsed.tgWebAppData;
      bestAuth = hrefAuth;
      if (hrefParsed.tgWebAppPlatform) bestPlatform = hrefParsed.tgWebAppPlatform;
      if (hrefParsed.tgWebAppVersion) bestVersion = hrefParsed.tgWebAppVersion;
    }

    if (bestData && bestData.includes('user=')) {
      const nextObj = {
        ...(storedObj && typeof storedObj === 'object' ? storedObj : {}),
        tgWebAppData: bestData,
        ...(bestPlatform ? { tgWebAppPlatform: bestPlatform } : {}),
        ...(bestVersion ? { tgWebAppVersion: bestVersion } : {}),
      };
      sessionStorage.setItem('__telegram__initParams', JSON.stringify(nextObj));
    }

    for (const k of ['tma.js/launch-params', 'tapps/launchParams', 'telegram-apps/launch-params', 'adsgram/launch-params']) {
      const val = sessionStorage.getItem(k);
      if (!val) continue;
      if (clearStaleAuxKeys) {
        sessionStorage.removeItem(k);
        continue;
      }
      try {
        let auxData = '';
        if (val.startsWith('{')) {
          auxData = JSON.parse(val)?.tgWebAppData || '';
        } else {
          auxData = extractTgWebAppDataFromUrl(val)?.tgWebAppData || '';
        }
        const auxAuth = parseTgAuthDateFromInitData(auxData);
        if (bestAuth > 0 && auxAuth > 0 && auxAuth < bestAuth) {
          sessionStorage.removeItem(k);
        }
      } catch {
        sessionStorage.removeItem(k);
      }
    }
  } catch {}
}

function showAdLoadingBanner(label: string, onCancel: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const existing = document.getElementById('rpl_ad_loading_bar');
  if (existing) existing.remove();
  const box = document.createElement('div');
  box.id = 'rpl_ad_loading_bar';
  box.style.cssText =
    'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:#0d2f21;color:#fff;border:1px solid #2b7a53;box-shadow:0 10px 28px rgba(0,0,0,0.28);font:600 13px/1.3 Onest,system-ui,sans-serif;max-width:calc(100vw - 24px)';
  const spin = document.createElement('span');
  spin.style.cssText =
    'width:16px;height:16px;border-radius:50%;border:2.5px solid rgba(255,255,255,0.28);border-top-color:#f0c419;flex-shrink:0;display:inline-block';
  try {
    spin.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 750, iterations: Infinity });
  } catch {}
  const txt = document.createElement('span');
  txt.textContent = label || 'Загрузка рекламы…';
  txt.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Отмена';
  btn.style.cssText =
    'margin-left:4px;padding:4px 9px;border-radius:7px;border:1px solid rgba(255,255,255,0.26);background:rgba(255,255,255,0.1);color:#fff;font:600 12px Onest,system-ui,sans-serif;cursor:pointer;flex-shrink:0';
  btn.onclick = () => onCancel();
  box.append(spin, txt, btn);
  document.body.appendChild(box);
  return () => {
    try { box.remove(); } catch {}
  };
}

function parseTgLaunchParamsFromRaw(raw: string): boolean {
  if (!raw) return false;
  try {
    const cleaned = raw.replace(/^[^#?]*[#?]/, '').replace(/[#?]/g, '&');
    const p = new URLSearchParams(cleaned);
    const data = p.get('tgWebAppData') || '';
    const platform = p.get('tgWebAppPlatform') || '';
    return Boolean(platform && data && data.includes('user='));
  } catch {
    return false;
  }
}

function hasAdsgramTelegramLaunchParams(): boolean {
  if (typeof window === 'undefined') return false;
  const wa: any = window.Telegram?.WebApp;
  const waInitData = typeof wa?.initData === 'string' ? wa.initData.trim() : '';
  const waPlatform = typeof wa?.platform === 'string' ? wa.platform.trim() : '';
  const waVersion = typeof wa?.version === 'string' ? wa.version.trim() : '';
  const waUserId = wa?.initDataUnsafe?.user?.id;
  if (waInitData && waInitData.includes('user=') && waUserId && waPlatform && waPlatform !== 'unknown' && waVersion) {
    return true;
  }
  try {
    if (parseTgLaunchParamsFromRaw(window.location.href)) return true;
    const nav = performance?.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
    if (nav?.name && parseTgLaunchParamsFromRaw(nav.name)) return true;
  } catch {}
  try {
    const initParamsRaw = sessionStorage.getItem('__telegram__initParams');
    if (initParamsRaw) {
      const obj = JSON.parse(initParamsRaw);
      if (obj?.tgWebAppPlatform && typeof obj?.tgWebAppData === 'string' && obj.tgWebAppData.includes('user=')) {
        return true;
      }
    }
    for (const k of ['tma.js/launch-params', 'tapps/launchParams', 'telegram-apps/launch-params', 'adsgram/launch-params']) {
      const val = sessionStorage.getItem(k);
      if (!val) continue;
      if (val.startsWith('{')) {
        const obj = JSON.parse(val);
        if (obj?.tgWebAppPlatform && typeof obj?.tgWebAppData === 'string' && obj.tgWebAppData.includes('user=')) {
          return true;
        }
      } else if (parseTgLaunchParamsFromRaw(val)) {
        return true;
      }
    }
  } catch {}
  return false;
}

/**
 * Executes an Adsgram ad block (Rewarded, Interstitial int-*, or Task task-*)
 * strictly matching the official Adsgram SDK docs.
 */
export async function runAdsgramBlock(
  blockKey: string,
  title: string,
  subtitle?: string,
  opts?: { teamId?: string; isAdminTest?: boolean; extraStartParams?: Record<string, any> }
): Promise<{ adProof: string; blockKey: string; blockId?: string; clicked: boolean; cooldown?: any } | null> {
  syncFreshTelegramLaunchParamsToStorage(false);
  const { api, e, toast, modal } = B();
  const startupCtx = readTelegramStartupContext();
  const tgInitData = startupCtx.tgInitData || '';
  const tgUser = startupCtx.tgUser || null;
  const teamIdParam = opts?.teamId ? { teamId: opts.teamId } : {};
  const adminTestParam = opts?.isAdminTest ? { isAdminTest: true } : {};
  const extraParams = opts?.extraStartParams && typeof opts.extraStartParams === 'object' ? opts.extraStartParams : {};

  // Adsgram SDK throws a noisy alert/console error (AdsgramError: Unable to retrieve launch parameters...)
  // whenever invoked outside Telegram Mini App without valid launch parameters.
  if (!hasAdsgramTelegramLaunchParams()) {
    api('/ads/client-event', {
      blockKey,
      blockId: '',
      kind: 'cancel',
      reasonCode: 'outside_telegram',
      detail: 'Открытие рекламы Adsgram вне Telegram Mini App (отсутствуют параметры запуска Telegram).',
      tgInitData,
      tgUser,
      ...teamIdParam,
    }).catch(() => {});
    toast('Adsgram: реклама работает только при запуске игры внутри Telegram Mini App.', true);
    return null;
  }

  let userCancelledLoad = false;
  let activeController: any = null;
  let hideLoadingBanner = showAdLoadingBanner('Загрузка рекламы…', () => {
    userCancelledLoad = true;
    hideLoadingBanner();
    try { activeController?.destroy?.(); } catch {}
  });

  // Start SDK load and server session creation in parallel to save round-trip time
  const sdkPreloadPromise = ensureAdsgramSdkLoaded(false);
  let session: any;
  try {
    session = await api('/ads/start', { blockKey, ...teamIdParam, ...adminTestParam, ...extraParams, tgInitData, tgUser });
  } catch (err: any) {
    hideLoadingBanner();
    if (!userCancelledLoad) {
      toast(err?.message || 'Не удалось запустить рекламный блок Adsgram', true);
    }
    return null;
  }

  const blockId = String(session?.blockId || '').trim();
  const sessionToken = String(session?.sessionToken || '').trim();
  const requiresClick = Boolean(session?.requiresClick || blockKey === 'player_talk');
  const cancelSession = (reason = 'cancel', detail = '', afterError = false) => {
    if (sessionToken) {
      api('/ads/cancel', { sessionToken, ...teamIdParam, reason, detail, afterError }).catch(() => {});
    }
  };
  const reportClientEvent = (kind: 'error' | 'cancel' | 'skip', detail: string, reasonCode?: string) => {
    api('/ads/client-event', {
      blockKey,
      blockId,
      kind,
      reasonCode: reasonCode || kind,
      detail,
      sessionToken,
      tgInitData,
      tgUser,
      ...teamIdParam,
    }).catch(() => {});
  };

  if (userCancelledLoad) {
    hideLoadingBanner();
    cancelSession('cancel', 'Отменено пользователем во время подготовки');
    return null;
  }

  if (blockKey === 'player_talk' && blockId !== '62767') {
    hideLoadingBanner();
    cancelSession('error', `Неверный Block ID: ${blockId || blockKey} (требуется 62767)`);
    toast(`Для разговора с игроком требуется рекламный блок Adsgram #62767 (получен ${blockId || '—'}).`, true);
    return null;
  }
  if (blockKey === 'fan_awards_vote' && blockId !== 'int-65712') {
    hideLoadingBanner();
    cancelSession('error', `Неверный Block ID: ${blockId || blockKey} (требуется int-65712)`);
    toast(`Для голосования в «Зрительских симпатиях» требуется блок Adsgram int-65712 (получен ${blockId || '—'}).`, true);
    return null;
  }

  if (!isRealConfiguredSdkBlockId(blockId)) {
    hideLoadingBanner();
    cancelSession('error', `Некорректный Block ID: ${blockId || blockKey}`);
    toast(`Рекламный блок «${blockId || blockKey}» ещё не настроен. Укажите реальный Block ID в Админке.`, true);
    return null;
  }

  const isTaskBlock = /^task-\d+$/i.test(blockId);
  const isInterstitialBlock = /^int-\d+$/i.test(blockId);
  const hasTgContext = Boolean(tgInitData || tgUser?.id || window.__TG_USER__?.tgId);
  let sdkDiag = await sdkPreloadPromise;
  if (isTaskBlock && !isAdsgramReady(true)) {
    sdkDiag = await ensureAdsgramSdkLoaded(true);
  }

  if (userCancelledLoad) {
    hideLoadingBanner();
    cancelSession('cancel', 'Отменено пользователем во время загрузки SDK');
    return null;
  }

  if (isTaskBlock) {
    hideLoadingBanner();
    if (!customElements?.get('adsgram-task')) {
      cancelSession('sdk_error', `SDK <adsgram-task> не загружен (${sdkDiag.reason})`);
      toast(
        hasTgContext
          ? 'Не удалось загрузить скрипт Adsgram (проверьте AdGuard/Private DNS/VPN или интернет-соединение).'
          : 'Рекламный SDK Adsgram не загружен. Отключите блокировщик рекламы или откройте игру в Telegram Mini App.',
        true
      );
      return null;
    }

    return new Promise((resolve) => {
      let resolved = false;
      let taskErrorOccurred = false;
      let observer: MutationObserver | null = null;
      let watchdogTimer: any = null;
      let countdownTimer: any = null;

      const finish = (val: any) => {
        if (resolved) return;
        resolved = true;
        if (observer) observer.disconnect();
        if (watchdogTimer) clearTimeout(watchdogTimer);
        if (countdownTimer) clearInterval(countdownTimer);
        resolve(val);
      };

      const html = `
        <div style="max-width:460px;margin:0 auto">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
            <span style="font-size:12px;font-weight:700;color:#0d2f21">Adsgram Task · <code>${e(blockId)}</code></span>
          </div>
          <h3 style="margin:0 0 4px;font-size:17px">${e(title)}</h3>
          ${subtitle ? `<div class="small muted" style="margin-bottom:8px">${e(subtitle)}</div>` : ''}
          <div id="rpl_task_loading" class="small muted" style="padding:10px 12px;background:#f3f9f5;border:1px solid #d1e3d8;border-radius:8px;margin-bottom:8px">⏳ Загружаем задание Adsgram…</div>
          <div id="rpl_task_mount"></div>
          <div id="rpl_task_err" class="small" style="display:none;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:9px 11px;border-radius:8px;margin-bottom:10px;line-height:1.45"></div>
          <div class="row" style="justify-content:flex-end;gap:8px;margin-top:6px">
            <button type="button" id="rpl_task_retry" class="btn alt sm" style="display:none">Повторить</button>
            <button type="button" id="rpl_task_cancel" class="btn alt sm">Закрыть</button>
          </div>
        </div>
      `;

      modal(html, (el, close) => {
        const closeModal = typeof close === 'function' ? close : () => el.remove();
        const loadingBox = el.querySelector('#rpl_task_loading') as HTMLElement | null;
        const mountBox = el.querySelector('#rpl_task_mount') as HTMLElement | null;
        const errBox = el.querySelector('#rpl_task_err') as HTMLElement | null;
        const retryBtn = el.querySelector('#rpl_task_retry') as HTMLButtonElement | null;
        const cancelBtn = el.querySelector('#rpl_task_cancel') as HTMLButtonElement | null;

        const hideTaskLoading = () => {
          if (loadingBox) loadingBox.style.display = 'none';
        };

        const showTaskStatus = (msg: string, showRetry = true) => {
          hideTaskLoading();
          if (errBox) {
            errBox.textContent = msg;
            errBox.style.display = 'block';
          }
          if (retryBtn) {
            retryBtn.style.display = showRetry ? 'inline-flex' : 'none';
          }
        };

        const clearTaskStatus = () => {
          if (loadingBox) loadingBox.style.display = 'block';
          if (errBox) {
            errBox.textContent = '';
            errBox.style.display = 'none';
          }
          if (retryBtn) retryBtn.style.display = 'none';
        };

        const mountTaskElement = () => {
          if (!mountBox) return;
          taskErrorOccurred = false;
          clearTaskStatus();
          if (watchdogTimer) clearTimeout(watchdogTimer);
          if (countdownTimer) clearInterval(countdownTimer);
          mountBox.innerHTML = '';

          if (!customElements?.get('adsgram-task')) {
            showTaskStatus('Веб-компонент <adsgram-task> не зарегистрирован скриптом Adsgram.', true);
            return;
          }

          const taskEl = document.createElement('adsgram-task');
          taskEl.setAttribute('data-block-id', blockId);
          taskEl.className = 'rpl-adsgram-task';
          taskEl.id = 'rpl_adsgram_task_el';
          taskEl.innerHTML = `
            <p slot="reward" class="rpl-task-reward">Награда</p>
            <div slot="button" class="rpl-task-btn">Перейти</div>
            <div slot="claim" class="rpl-task-btn claim">Забрать</div>
            <div slot="done" class="rpl-task-btn done">Готово</div>
          `;

          let taskEventSeen = false;
          let taskRenderPoll: any = null;

          const stopTaskPoll = () => {
            if (taskRenderPoll) {
              clearInterval(taskRenderPoll);
              taskRenderPoll = null;
            }
          };

          // Attach ALL listeners BEFORE appending to live DOM so synchronous connectedCallback events are never missed.
          taskEl.addEventListener('reward', async () => {
            taskEventSeen = true;
            stopTaskPoll();
            hideTaskLoading();
            if (watchdogTimer) clearTimeout(watchdogTimer);
            if (countdownTimer) clearInterval(countdownTimer);
            try {
              const completed = await api('/ads/complete', {
                sessionToken,
                ...teamIdParam,
                clicked: true,
                sdkCompleted: true,
                done: true,
                error: false,
                state: 'task_reward',
                description: '',
                rewardEventFired: true,
              });
              closeModal();
              finish({ adProof: completed.adProof, blockKey, clicked: !!completed.clicked });
            } catch (err: any) {
              const msg = err?.message || 'Сервер не подтвердил выполнение задания Adsgram.';
              showTaskStatus(msg, false);
              toast(msg, true);
            }
          });

          taskEl.addEventListener('onBannerNotFound', () => {
            taskEventSeen = true;
            taskErrorOccurred = true;
            stopTaskPoll();
            if (watchdogTimer) clearTimeout(watchdogTimer);
            const perfNow = typeof performance !== 'undefined' ? performance.now() : 120000;
            const coldLeftSec = perfNow < 120000 ? Math.ceil((120000 - perfNow) / 1000) : 0;
            reportClientEvent(
              'error',
              coldLeftSec > 2 && tgInitData
                ? `Task onBannerNotFound (прогрев Mini App ~${coldLeftSec}с)`
                : 'Task onBannerNotFound: нет активных кампаний',
              'no_ad'
            );
            if (coldLeftSec > 2 && tgInitData) {
              let left = coldLeftSec;
              showTaskStatus(
                `Adsgram проверяет свежесть сессии Mini App — задание автоматически подгрузится через ${left} сек (можно нажать «Повторить»).`,
                true
              );
              countdownTimer = setInterval(() => {
                left -= 1;
                if (left > 0 && !resolved && document.body.contains(el)) {
                  if (errBox) {
                    errBox.textContent = `Adsgram проверяет свежесть сессии Mini App — задание автоматически подгрузится через ${left} сек (можно нажать «Повторить»).`;
                  }
                } else {
                  clearInterval(countdownTimer);
                }
              }, 1000);
            } else {
              showTaskStatus(
                'Задание Adsgram сейчас не найдено (нет активных кампаний или в платформе Adsgram создано больше 1 Task-блока).',
                true
              );
            }
          });

          taskEl.addEventListener('onError', (ev: any) => {
            taskEventSeen = true;
            taskErrorOccurred = true;
            stopTaskPoll();
            if (watchdogTimer) clearTimeout(watchdogTimer);
            const detail = ev?.detail && typeof ev.detail === 'object' ? ev.detail.description : ev?.detail;
            const rawDetail = String(detail || ev?.description || 'Task onError (ошибка загрузки задания)');
            reportClientEvent('error', `Task: ${rawDetail}`, 'sdk_error');
            const msg = formatAdsgramErrMsg(
              detail || ev?.description,
              `Не удалось загрузить задание Adsgram (${blockId}). Нажмите «Повторить».`
            );
            showTaskStatus(msg, true);
          });

          taskEl.addEventListener('onTooLongSession', () => {
            taskEventSeen = true;
            taskErrorOccurred = true;
            stopTaskPoll();
            if (watchdogTimer) clearTimeout(watchdogTimer);
            syncFreshTelegramLaunchParamsToStorage(true);
            cancelSession('too_long_session', 'Adsgram Task: требуется обновление сессии Telegram', true);
            showTaskStatus('Сессия Telegram для Adsgram устарела — нажмите «Повторить» или перезапустите Mini App в Telegram.', true);
          });

          taskEl.addEventListener('onFastReturn', () => {
            taskErrorOccurred = true;
            stopTaskPoll();
            reportClientEvent('cancel', 'Task onFastReturn: быстрый возврат без выполнения', 'fast_return');
            showTaskStatus('Вы слишком быстро вернулись — перейдите по заданию и оставайтесь там несколько секунд.', false);
          });

          mountBox.appendChild(taskEl);

          // Hide loading indicator once <adsgram-task> renders its card height
          let pollChecks = 0;
          taskRenderPoll = setInterval(() => {
            pollChecks += 1;
            if (resolved || !document.body.contains(el) || taskEventSeen) {
              stopTaskPoll();
              return;
            }
            const rect = taskEl.getBoundingClientRect();
            if (rect.height > 20) {
              hideTaskLoading();
              stopTaskPoll();
              if (watchdogTimer) {
                clearTimeout(watchdogTimer);
                watchdogTimer = null;
              }
            } else if (pollChecks > 50) {
              stopTaskPoll();
            }
          }, 200);

          // Watchdog if Task neither renders nor emits an error event
          const watchdogMs = tgInitData ? 17000 : 2200;
          watchdogTimer = setTimeout(() => {
            stopTaskPoll();
            if (!resolved && !taskEventSeen && document.body.contains(el) && taskEl.getBoundingClientRect().height <= 20) {
              taskErrorOccurred = true;
              if (!tgInitData) {
                reportClientEvent('error', 'Task открыт вне Telegram Mini App (нет initData)', 'outside_telegram');
                showTaskStatus(
                  'Блок Adsgram Task работает только внутри Telegram Mini App (в обычном браузере Telegram не передаёт параметры запуска).',
                  true
                );
              } else {
                reportClientEvent('error', 'Task таймаут загрузки задания Adsgram', 'sdk_error');
                showTaskStatus('Задание Adsgram долго не отвечает. Нажмите «Повторить».', true);
              }
            }
          }, watchdogMs);
        };

        mountTaskElement();

        if (retryBtn) {
          retryBtn.onclick = () => mountTaskElement();
        }

        if (cancelBtn) {
          cancelBtn.onclick = () => {
            cancelSession('cancel', 'Закрыто окно Task-задания', taskErrorOccurred);
            closeModal();
            finish(null);
          };
        }

        observer = new MutationObserver(() => {
          if (!document.body.contains(el)) {
            cancelSession('cancel', 'Модальное окно Task закрыто', taskErrorOccurred);
            finish(null);
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
      });
    });
  }

  if (!sdkDiag.ok || typeof window.Adsgram?.init !== 'function') {
    hideLoadingBanner();
    cancelSession('sdk_error', `window.Adsgram.init недоступен (${sdkDiag.reason})`);
    toast(
      hasTgContext
        ? 'Не удалось загрузить скрипт Adsgram (проверьте AdGuard/Private DNS/VPN или интернет-соединение).'
        : 'Рекламный SDK Adsgram не загружен. Отключите блокировщик рекламы или откройте игру в Telegram Mini App.',
      true
    );
    return null;
  }

  let tooLongSessionRetries = 0;
  while (true) {
    let controller: any;
    try {
      syncFreshTelegramLaunchParamsToStorage(tooLongSessionRetries > 0);
      controller = window.Adsgram.init({ blockId });
      activeController = controller;
    } catch (err: any) {
      hideLoadingBanner();
      const initErr = String(err?.description || err?.message || 'Ошибка Adsgram.init');
      cancelSession('sdk_error', initErr);
      toast(formatAdsgramErrMsg(initErr, 'Не удалось инициализировать блок Adsgram'), true);
      return null;
    }

    let eventError: string | null = null;
    let bannerNotFound = false;
    let skipped = false;
    let tooLongSessionHit = false;
    let rewardEventFired = false;
    let completeEventFired = false;
    let adStarted = false;
    let loadTimedOut = false;
    let clickDetected = !requiresClick;
    const clickEvidence: string[] = [];
    const showStartedAt = Date.now();
    let clickArmedAt = showStartedAt + 650;

    const markClick = (src: string) => {
      if (!requiresClick) return;
      clickDetected = true;
      if (!clickEvidence.includes(src)) clickEvidence.push(src);
    };

    const onStart = () => {
      adStarted = true;
      hideLoadingBanner();
      clickArmedAt = Math.min(clickArmedAt, Date.now() + 250);
    };
    const onBannerNotFound = () => {
      hideLoadingBanner();
      bannerNotFound = true;
      eventError = 'Реклама Adsgram сейчас не подобрана для показа. Попробуйте чуть позже.';
    };
    const onError = (ev: any) => {
      hideLoadingBanner();
      const desc = String(ev?.description || '').trim();
      if (isTooLongSessionErrorMsg(desc)) {
        tooLongSessionHit = true;
      }
      if (desc) eventError = desc;
    };
    const onSkip = () => {
      hideLoadingBanner();
      skipped = true;
    };
    const onReward = () => {
      hideLoadingBanner();
      rewardEventFired = true;
    };
    const onComplete = () => {
      hideLoadingBanner();
      completeEventFired = true;
    };
    const onNonStopShow = () => {
      hideLoadingBanner();
      eventError = 'Adsgram: подождите пару секунд перед следующим показом рекламы.';
    };
    const onTooLongSession = () => {
      hideLoadingBanner();
      tooLongSessionHit = true;
    };

    // Track real ad click / external transition while Adsgram overlay is open
    let restoreLinkHooks = () => {};
    if (requiresClick && typeof window !== 'undefined') {
      const onWinBlur = () => {
        if (Date.now() < clickArmedAt) return;
        const activeTag = document.activeElement?.tagName;
        markClick(activeTag === 'IFRAME' ? 'iframe_blur' : 'window_blur');
      };
      const onVisChange = () => {
        if (Date.now() >= clickArmedAt && document.visibilityState === 'hidden') {
          markClick('visibility_hidden');
        }
      };
      const onPageHide = () => {
        if (Date.now() >= clickArmedAt) markClick('pagehide');
      };
      window.addEventListener('blur', onWinBlur);
      document.addEventListener('visibilitychange', onVisChange);
      window.addEventListener('pagehide', onPageHide);

      const origWinOpen = window.open;
      const tgWa: any = window.Telegram?.WebApp;
      const origOpenLink = typeof tgWa?.openLink === 'function' ? tgWa.openLink : null;
      const origOpenTgLink = typeof tgWa?.openTelegramLink === 'function' ? tgWa.openTelegramLink : null;

      try {
        window.open = ((...args: any[]) => {
          markClick('window_open');
          return origWinOpen.apply(window, args as any);
        }) as any;
      } catch {}
      if (tgWa && origOpenLink) {
        try {
          tgWa.openLink = (...args: any[]) => {
            markClick('tg_openLink');
            return origOpenLink.apply(tgWa, args);
          };
        } catch {}
      }
      if (tgWa && origOpenTgLink) {
        try {
          tgWa.openTelegramLink = (...args: any[]) => {
            markClick('tg_openTelegramLink');
            return origOpenTgLink.apply(tgWa, args);
          };
        } catch {}
      }

      restoreLinkHooks = () => {
        window.removeEventListener('blur', onWinBlur);
        document.removeEventListener('visibilitychange', onVisChange);
        window.removeEventListener('pagehide', onPageHide);
        try { window.open = origWinOpen; } catch {}
        if (tgWa && origOpenLink) {
          try { tgWa.openLink = origOpenLink; } catch {}
        }
        if (tgWa && origOpenTgLink) {
          try { tgWa.openTelegramLink = origOpenTgLink; } catch {}
        }
      };
    }

    try {
      if (typeof controller?.addEventListener === 'function') {
        controller.addEventListener('onStart', onStart);
        controller.addEventListener('onBannerNotFound', onBannerNotFound);
        controller.addEventListener('onError', onError);
        controller.addEventListener('onSkip', onSkip);
        controller.addEventListener('onReward', onReward);
        controller.addEventListener('onComplete', onComplete);
        controller.addEventListener('onNonStopShow', onNonStopShow);
        controller.addEventListener('onTooLongSession', onTooLongSession);
      }
    } catch {}

    const cleanupListeners = () => {
      hideLoadingBanner();
      restoreLinkHooks();
      try {
        if (typeof controller?.removeEventListener === 'function') {
          controller.removeEventListener('onStart', onStart);
          controller.removeEventListener('onBannerNotFound', onBannerNotFound);
          controller.removeEventListener('onError', onError);
          controller.removeEventListener('onSkip', onSkip);
          controller.removeEventListener('onReward', onReward);
          controller.removeEventListener('onComplete', onComplete);
          controller.removeEventListener('onNonStopShow', onNonStopShow);
          controller.removeEventListener('onTooLongSession', onTooLongSession);
        }
      } catch {}
    };

    let completeCalled = false;
    let preStartTimer: any = null;
    let shouldRetryTooLong = false;
    try {
      const showPromise = Promise.resolve(controller.show());
      showPromise.catch(() => {});
      const preStartGuard = new Promise<never>((_resolve, reject) => {
        preStartTimer = setTimeout(() => {
          if (!adStarted && !bannerNotFound && !skipped && !tooLongSessionHit && !rewardEventFired && !completeEventFired) {
            loadTimedOut = true;
            try { controller.destroy?.(); } catch {}
            reject(new Error('timeout: Реклама не успела загрузиться за 13 сек'));
          }
        }, 13000);
      });

      const res = await Promise.race([showPromise, preStartGuard]);
      if (preStartTimer) clearTimeout(preStartTimer);
      hideLoadingBanner();

      if (userCancelledLoad) {
        cancelSession('cancel', 'Отменено пользователем при загрузке показа');
        return null;
      }

      if (tooLongSessionHit || isTooLongSessionErrorMsg(res?.description) || isTooLongSessionErrorMsg(eventError)) {
        if (tooLongSessionRetries < 1) {
          shouldRetryTooLong = true;
        } else {
          cancelSession('too_long_session', 'Adsgram session too old', true);
          toast('Сессия Telegram для Adsgram устарела — закройте и заново откройте Mini App в Telegram, затем повторите показ.', true);
          return null;
        }
      }

      if (!shouldRetryTooLong) {
        const isDone = Boolean(
          !res?.error &&
          res?.done !== false &&
          !bannerNotFound &&
          (isInterstitialBlock ? (completeEventFired || res?.done === true || res === undefined) : !skipped)
        );
        if (!isDone) {
          const reason = bannerNotFound ? 'no_ad' : skipped ? 'skip' : 'error';
          const rawDetail = eventError || res?.description || (skipped ? 'Реклама пропущена пользователем' : 'Показ не завершён');
          cancelSession(reason, String(rawDetail));
          toast(
            formatAdsgramErrMsg(
              eventError || res?.description,
              skipped ? 'Реклама пропущена — просмотр не засчитан.' : 'Реклама Adsgram не была досмотрена до конца.'
            ),
            true
          );
          return null;
        }

        const finalClicked = requiresClick ? clickDetected : true;
        completeCalled = true;
        const completed = await api('/ads/complete', {
          sessionToken,
          ...teamIdParam,
          tgInitData,
          tgUser,
          clicked: finalClicked,
          clickEvidence,
          sdkCompleted: true,
          done: true,
          error: false,
          state: String(res?.state || (isInterstitialBlock ? 'interstitial_complete' : 'reward')),
          description: String(res?.description || ''),
          rewardEventFired: rewardEventFired || completeEventFired,
        });
        return { adProof: completed.adProof, blockKey, blockId: completed.blockId || blockId, clicked: !!completed.clicked, cooldown: completed.cooldown || null };
      }
    } catch (err: any) {
      if (preStartTimer) clearTimeout(preStartTimer);
      hideLoadingBanner();
      if (userCancelledLoad) {
        if (!completeCalled) cancelSession('cancel', 'Отменено пользователем во время загрузки');
        return null;
      }
      const rawMsg = String(err?.description || err?.message || eventError || '').trim();
      if (tooLongSessionHit || isTooLongSessionErrorMsg(rawMsg)) {
        if (tooLongSessionRetries < 1) {
          shouldRetryTooLong = true;
        } else {
          if (!completeCalled) cancelSession('too_long_session', 'Adsgram session too old', true);
          toast('Сессия Telegram для Adsgram устарела — закройте и заново откройте Mini App в Telegram, затем повторите показ.', true);
          return null;
        }
      }
      if (!shouldRetryTooLong) {
        if (!completeCalled) {
          const reason = bannerNotFound || /no ads/i.test(rawMsg)
            ? 'no_ad'
            : skipped
              ? 'skip'
              : loadTimedOut
                ? 'sdk_error'
                : (!clickDetected && requiresClick ? 'no_click' : 'error');
          cancelSession(reason, rawMsg || 'Promise show() отклонился');
        }
        toast(
          formatAdsgramErrMsg(rawMsg, 'Просмотр рекламы Adsgram не выполнен или отменён.'),
          true
        );
        return null;
      }
    } finally {
      if (preStartTimer) clearTimeout(preStartTimer);
      cleanupListeners();
    }

    if (shouldRetryTooLong) {
      tooLongSessionRetries += 1;
      try { controller?.destroy?.(); } catch {}
      hideLoadingBanner = showAdLoadingBanner('Обновление рекламного блока…', () => {
        userCancelledLoad = true;
        hideLoadingBanner();
        try { activeController?.destroy?.(); } catch {}
      });
      continue;
    }
    return null;
  }
}

function safeExternalUrl(raw: any): string {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (/^(?:t\.me|telegram\.me)\//i.test(s)) s = 'https://' + s;
  if (/^https?:\/\//i.test(s) || /^tg:\/\//i.test(s)) return s;
  return '';
}

function openExternalSafeUrl(rawUrl: string) {
  const safe = safeExternalUrl(rawUrl);
  if (!safe) return;
  const wa = window.Telegram?.WebApp;
  const normalizedTg = safe.replace(/^https?:\/\/(?:telegram\.me|t\.me)\//i, 'https://t.me/');
  try {
    if (wa && (/^https:\/\/t\.me\//i.test(normalizedTg) || /^tg:\/\//i.test(normalizedTg))) {
      if (typeof wa.openTelegramLink === 'function' && /^https:\/\/t\.me\//i.test(normalizedTg)) {
        wa.openTelegramLink(normalizedTg);
        return;
      }
    }
    if (wa && typeof wa.openLink === 'function' && /^https?:\/\//i.test(safe)) {
      wa.openLink(safe);
      return;
    }
  } catch {}
  try {
    const a = document.createElement('a');
    a.href = normalizedTg;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { a.remove(); } catch {} }, 250);
  } catch {}
}

let mgramCooldownTimer: any = null;

function getMgramCooldownLeftMs(): number {
  const until = Number((window as any).__MGRAM_NEXT_AT__ || 0);
  return until > Date.now() ? until - Date.now() : 0;
}

function setMgramCooldownMs(ms = 2000) {
  const dur = Math.max(0, Number(ms) || 0);
  if (dur > 0) {
    (window as any).__MGRAM_NEXT_AT__ = Math.max(Number((window as any).__MGRAM_NEXT_AT__ || 0), Date.now() + dur);
    startMgramCooldownTick();
  }
}

export function startMgramCooldownTick() {
  if (typeof document === 'undefined') return;
  const paintBtns = () => {
    const rem = getMgramCooldownLeftMs();
    const btns = Array.from(document.querySelectorAll('[data-mgram-btn]')) as HTMLButtonElement[];
    btns.forEach((btn) => {
      if (btn.dataset.mgramLocked === '1') return;
      if (!btn.dataset.origMgramHtml) btn.dataset.origMgramHtml = btn.innerHTML;
      if (rem > 0) {
        if (!btn.dataset.busy) {
          btn.disabled = true;
          btn.textContent = `⏳ MGRAM ${Math.max(1, Math.ceil(rem / 1000))}с`;
        }
      } else if (!btn.dataset.busy && btn.dataset.origMgramHtml) {
        if (btn.textContent?.startsWith('⏳ MGRAM')) {
          btn.innerHTML = btn.dataset.origMgramHtml;
          btn.disabled = false;
        }
      }
    });
    return rem;
  };
  const left = paintBtns();
  if (mgramCooldownTimer) {
    clearInterval(mgramCooldownTimer);
    mgramCooldownTimer = null;
  }
  if (left > 0) {
    mgramCooldownTimer = setInterval(() => {
      const rem = paintBtns();
      if (rem <= 0 && mgramCooldownTimer) {
        clearInterval(mgramCooldownTimer);
        mgramCooldownTimer = null;
      }
    }, 250);
  }
}

export async function runMgramBlock(
  blockKey: string,
  title: string,
  subtitle?: string,
  opts?: { teamId?: string }
): Promise<{ adProof: string; blockKey: string; blockId: string; clicked: boolean; source: 'mgram'; cooldownMs?: number } | null> {
  ensureExtStyles();
  const { api, e, toast, modal } = B();
  const cdLeft = getMgramCooldownLeftMs();
  if (cdLeft > 0) {
    toast(`Перерыв MGRAM 2 секунды — подождите ${Math.max(1, Math.ceil(cdLeft / 1000))} сек.`, true);
    startMgramCooldownTick();
    return null;
  }

  const startupCtx = readTelegramStartupContext();
  const tgInitData = startupCtx.tgInitData || '';
  const tgUser = startupCtx.tgUser || null;
  const teamIdParam = opts?.teamId ? { teamId: opts.teamId } : {};

  let cancelledLoad = false;
  const hideLoadingBanner = showAdLoadingBanner('Загрузка задания MGRAM…', () => {
    cancelledLoad = true;
    hideLoadingBanner();
  });

  let startRes: any;
  try {
    startRes = await api('/ads/mgram/start', {
      blockKey,
      ...teamIdParam,
      tgInitData,
      tgUser,
    });
  } catch (err: any) {
    hideLoadingBanner();
    if (err?.cooldownRemainingMs) {
      setMgramCooldownMs(Number(err.cooldownRemainingMs));
    }
    if (!cancelledLoad) {
      toast(err?.message || 'Не удалось запустить задание MGRAM', true);
    }
    return null;
  }

  hideLoadingBanner();
  if (cancelledLoad) return null;

  const cdMs = Number(startRes?.cooldownMs || 2000);
  setMgramCooldownMs(cdMs);

  if (startRes?.completed && startRes?.adProof) {
    if (startRes?.shownReplyAd) {
      toast('Реклама MGRAM отправлена вам в чат Telegram-бота!');
    }
    return {
      adProof: String(startRes.adProof),
      blockKey,
      blockId: 'mgram',
      clicked: true,
      source: 'mgram',
      cooldownMs: cdMs,
    };
  }

  const sessionToken = String(startRes?.sessionToken || '').trim();
  let tasks: any[] = Array.isArray(startRes?.tasks) ? startRes.tasks : [];
  if (!sessionToken || !tasks.length) {
    toast('MGRAM не вернул доступных заданий — попробуйте ещё раз.', true);
    return null;
  }

  return await new Promise((resolve) => {
    let settled = false;
    let openedOnce = false;
    let inFlightCheck = false;
    const visitedIds = new Set<string>();
    let closeModalRef: () => void = () => {};

    const cleanup = () => {
      document.removeEventListener('visibilitychange', onReturnToApp);
      window.removeEventListener('focus', onReturnToApp);
    };

    const html = `
      <div style="min-width:280px;max-width:460px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
          <span class="adcab-badge" style="background:#ede9fe;color:#5b21b6;border:1px solid #c4b5fd">⚡ MGRAM · Безлимит (пауза 2с)</span>
        </div>
        <h3 style="margin:0 0 4px;font-size:17px">${e(title || 'Задание MGRAM')}</h3>
        ${subtitle ? `<div class="small muted" style="margin-bottom:10px;line-height:1.4">${e(subtitle)}</div>` : ''}
        <div id="mgram_tasks_list" style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px"></div>
        <div id="mgram_status_box" class="small" style="padding:8px 10px;border-radius:8px;background:#f5f3ff;border:1px solid #ddd6fe;color:#4c1d95;margin-bottom:12px;line-height:1.45">
          Перейдите по ссылке задания, выполните условие (подписка/запуск бота) и вернитесь сюда — проверка сработает автоматически или по кнопке ниже.
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn mgram-btn" id="mgram_check_btn" style="flex:1;min-height:42px">Проверить выполнение</button>
          <button type="button" class="btn alt" id="mgram_close_btn" style="min-height:42px">Отмена</button>
        </div>
      </div>
    `;

    const paintTasks = (rootEl: HTMLElement) => {
      const listEl = rootEl.querySelector('#mgram_tasks_list');
      if (!listEl) return;
      listEl.innerHTML = tasks.map((t, idx) => {
        const tid = String(t.id || idx);
        const visited = visitedIds.has(tid);
        return `
          <div class="mgram-task-row">
            <div style="min-width:0;flex:1">
              <div style="font-weight:700;font-size:13.5px;color:#1e1b4b;line-height:1.25">${e(t.title || `Задание #${idx + 1}`)}</div>
              <div class="small muted">${t.username ? `@${e(String(t.username).replace(/^@/, ''))} · ` : ''}${visited ? '<span style="color:#15803d;font-weight:600">✓ Ссылка открыта</span>' : 'Нажмите «Перейти»'}</div>
            </div>
            <button type="button" class="btn sm mgram-btn" data-mg-open="${idx}" style="white-space:nowrap">${e(t.buttonText || (visited ? 'Открыть ещё' : 'Перейти →'))}</button>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('[data-mg-open]').forEach((btn) => {
        (btn as HTMLButtonElement).onclick = () => {
          const idx = Number((btn as HTMLElement).dataset.mgOpen || 0);
          const task = tasks[idx];
          if (!task?.link) return;
          openedOnce = true;
          visitedIds.add(String(task.id || idx));
          openExternalSafeUrl(task.link);
          paintTasks(rootEl);
        };
      });
    };

    const doCheck = async (silentPending = false, rootEl?: HTMLElement) => {
      if (settled || inFlightCheck) return;
      const box = (rootEl || document).querySelector('#mgram_status_box') as HTMLElement | null;
      if (!openedOnce) {
        if (!silentPending && box) {
          box.style.background = '#fef3c7';
          box.style.borderColor = '#fde68a';
          box.style.color = '#92400e';
          box.textContent = 'Сначала нажмите «Перейти →» и выполните задание, затем вернитесь и нажмите «Проверить выполнение».';
        }
        return;
      }
      inFlightCheck = true;
      const chkBtn = (rootEl || document).querySelector('#mgram_check_btn') as HTMLButtonElement | null;
      if (chkBtn && !silentPending) {
        chkBtn.disabled = true;
        chkBtn.textContent = 'Проверяем…';
      }
      try {
        const chk = await api('/ads/mgram/check', {
          sessionToken,
          opened: openedOnce,
          tgInitData,
          tgUser,
        });
        if (chk?.completed && chk?.adProof) {
          settled = true;
          cleanup();
          const doneCd = Number(chk.cooldownMs || 2000);
          setMgramCooldownMs(doneCd);
          closeModalRef();
          resolve({
            adProof: String(chk.adProof),
            blockKey,
            blockId: 'mgram',
            clicked: true,
            source: 'mgram',
            cooldownMs: doneCd,
          });
          return;
        }
        if (Array.isArray(chk?.tasks) && chk.tasks.length && rootEl) {
          tasks = chk.tasks;
          paintTasks(rootEl);
        }
        if (!silentPending && box) {
          box.style.background = '#fef3c7';
          box.style.borderColor = '#fde68a';
          box.style.color = '#92400e';
          box.textContent = chk?.message || 'Задание ещё не подтверждено. Завершите действие и проверьте снова.';
        }
      } catch (err: any) {
        if (!silentPending && box) {
          box.style.background = '#fef2f2';
          box.style.borderColor = '#fecaca';
          box.style.color = '#991b1b';
          box.textContent = err?.message || 'Ошибка проверки MGRAM';
        }
      } finally {
        inFlightCheck = false;
        if (chkBtn && document.body.contains(chkBtn)) {
          chkBtn.disabled = false;
          chkBtn.textContent = 'Проверить выполнение';
        }
      }
    };

    let activeModalEl: HTMLElement | null = null;
    const onReturnToApp = () => {
      if (settled || !openedOnce || !activeModalEl) return;
      if (document.visibilityState === 'visible' || document.hasFocus()) {
        setTimeout(() => {
          if (!settled && activeModalEl && document.body.contains(activeModalEl)) {
            void doCheck(true, activeModalEl);
          }
        }, 700);
      }
    };

    modal(html, (el, close) => {
      activeModalEl = el;
      closeModalRef = () => {
        cleanup();
        close();
      };
      paintTasks(el);

      const checkBtn = el.querySelector('#mgram_check_btn') as HTMLButtonElement | null;
      const closeBtn = el.querySelector('#mgram_close_btn') as HTMLButtonElement | null;
      if (checkBtn) checkBtn.onclick = () => void doCheck(false, el);
      if (closeBtn) {
        closeBtn.onclick = () => {
          if (!settled) {
            settled = true;
            cleanup();
            resolve(null);
          }
          close();
        };
      }

      document.addEventListener('visibilitychange', onReturnToApp);
      window.addEventListener('focus', onReturnToApp);

      const obs = new MutationObserver(() => {
        if (!document.body.contains(el)) {
          obs.disconnect();
          if (!settled) {
            settled = true;
            cleanup();
            resolve(null);
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    });
  });
}

let flyeroActivePromise: Promise<boolean> | null = null;
let flyeroPassedUntil = 0;
let flyeroWatcherAttached = false;

function readTelegramStartupContext(): { tgInitData: string; tgUser: any; languageCode: string } {
  const wa = window.Telegram?.WebApp;
  let tgInitData = typeof wa?.initData === 'string' ? wa.initData : '';
  let tgUser = wa?.initDataUnsafe?.user || null;

  if (!tgInitData) {
    try {
      const hashRaw = String(window.location.hash || '').replace(/^#/, '');
      const qRaw = String(window.location.search || '').replace(/^\?/, '');
      for (const raw of [hashRaw, qRaw]) {
        if (!raw || !raw.includes('tgWebAppData=')) continue;
        const p = new URLSearchParams(raw);
        const wData = p.get('tgWebAppData');
        if (wData) {
          tgInitData = wData;
          break;
        }
      }
    } catch {}
  }

  if (!tgUser && tgInitData && tgInitData.includes('user=')) {
    try {
      const params = new URLSearchParams(tgInitData);
      const uStr = params.get('user');
      if (uStr) tgUser = JSON.parse(uStr);
    } catch {}
  }

  if (!tgUser && window.__TG_USER__?.tgId) {
    tgUser = {
      id: Number(window.__TG_USER__.tgId),
      username: window.__TG_USER__.username || undefined,
      first_name: window.__TG_USER__.displayName || undefined,
    };
  }

  const languageCode = String(tgUser?.language_code || 'ru').slice(0, 8) || 'ru';
  return { tgInitData, tgUser, languageCode };
}

function attachFlyeroRevalidationWatcher() {
  if (flyeroWatcherAttached || typeof document === 'undefined') return;
  flyeroWatcherAttached = true;

  const maybeRevalidate = () => {
    if (flyeroActivePromise) return;
    if (flyeroPassedUntil > 0 && Date.now() >= flyeroPassedUntil) {
      flyeroPassedUntil = 0;
      void ensureFlyeroStartupGate();
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      maybeRevalidate();
    }
  });
  window.setInterval(maybeRevalidate, 5 * 60 * 1000);
}

export async function ensureFlyeroStartupGate(opts?: { forceCheck?: boolean }): Promise<boolean> {
  if (flyeroActivePromise) return flyeroActivePromise;
  if (!opts?.forceCheck && flyeroPassedUntil > 0 && Date.now() < flyeroPassedUntil) {
    return true;
  }

  const runner = (async () => {
    ensureExtStyles();
    attachFlyeroRevalidationWatcher();
    const { api, e, toast } = B();
    const { tgInitData, tgUser, languageCode } = readTelegramStartupContext();

    const fetchStatus = async (force = !!opts?.forceCheck) => {
      const payload = {
        tgInitData,
        tgUser,
        forceCheck: force,
        languageCode,
      };
      const callOnce = () => Promise.race([
        api('/ads/flyero/status', payload),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Flyero timeout')), 5500)),
      ]);
      try {
        return await callOnce();
      } catch {
        await new Promise((r) => setTimeout(r, 350));
        return await callOnce();
      }
    };

    let res: any;
    try {
      res = await fetchStatus(!!opts?.forceCheck);
    } catch {
      return true;
    }

    if (!res || res.passed || !res.required) {
      if (res?.expiresAt && Number(res.expiresAt) > Date.now()) {
        flyeroPassedUntil = Number(res.expiresAt);
      }
      return true;
    }

    return await new Promise<boolean>((resolve) => {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      let sessionToken = String(res.sessionToken || '');
      let tasks: any[] = Array.isArray(res.tasks) ? res.tasks : [];
      let statusMsg = String(res.message || '');
      let botUrl = safeExternalUrl(res.botUrl || '');
      let outsideTg = !!res.outsideTelegram && !tasks.length;
      let checking = false;
      let refreshing = false;
      const visitedSigs = new Set<string>();

      const root = document.createElement('div');
      root.className = 'flyero-gate-backdrop';
      root.id = 'flyero_startup_gate';

      const finish = (expiresAt?: number) => {
        if (expiresAt && Number(expiresAt) > Date.now()) {
          flyeroPassedUntil = Number(expiresAt);
        } else {
          const hrs = Number(res?.intervalHours);
          if (Number.isFinite(hrs) && hrs > 0) {
            flyeroPassedUntil = Date.now() + hrs * 3600 * 1000;
          }
        }
        document.body.style.overflow = prevOverflow;
        try { root.remove(); } catch {}
        resolve(true);
      };

      const refreshStatusInModal = async (quiet = false) => {
        if (refreshing) return;
        refreshing = true;
        if (!quiet) statusMsg = '';
        renderGate();
        try {
          const fresh = await fetchStatus(true);
          if (!fresh || fresh.passed || !fresh.required) {
            finish(fresh?.expiresAt);
            return;
          }
          res = fresh;
          sessionToken = String(fresh.sessionToken || '');
          tasks = Array.isArray(fresh.tasks) ? fresh.tasks : [];
          botUrl = safeExternalUrl(fresh.botUrl || '');
          outsideTg = !!fresh.outsideTelegram && !tasks.length;
          if (!quiet) {
            statusMsg = String(fresh.message || '');
          }
        } catch (err: any) {
          statusMsg = err?.message || 'Не удалось обновить список заданий Flyer';
        } finally {
          refreshing = false;
          if (root.isConnected) renderGate();
        }
      };

      const renderGate = () => {
        const intervalLbl = Number.isFinite(Number(res?.intervalHours)) ? Number(res.intervalHours) : 24;
        const isSubMode = res?.mode === 'sub' || (!outsideTg && !tasks.length);
        root.innerHTML = `
          <div class="flyero-gate-card" role="dialog" aria-modal="true" aria-label="Обязательная проверка спонсора Flyer">
            <div class="flyero-gate-head">
              <h3>Проверка перед входом</h3>
              <div style="font-size:12.5px;color:#cde2d4;line-height:1.45">
                Выполните обязательную подписку спонсора <b>Flyer</b> (1 подписка), чтобы войти на сайт и продолжить игру.${intervalLbl > 0 ? ` Повторная проверка — раз в ${intervalLbl} ч.` : ''}
              </div>
            </div>
            <div class="flyero-gate-body">
              ${outsideTg
                ? `
                  <div class="warn">${e(statusMsg || 'Откройте приложение внутри Telegram Mini App для прохождения проверки Flyer.')}</div>
                  ${botUrl ? `<button type="button" class="btn" id="fly_open_tg_btn" style="width:100%;min-height:44px;font-weight:700">Открыть в Telegram</button>` : ''}
                  <button type="button" class="btn alt" id="fly_refresh_btn" ${refreshing ? 'disabled' : ''} style="width:100%">
                    ${refreshing ? 'Проверяем…' : 'Проверить снова'}
                  </button>
                `
                : `
                  ${isSubMode
                    ? `
                      <div class="flyero-task-row" style="flex-direction:column;align-items:stretch;gap:8px">
                        <div style="font-weight:700;font-size:13.5px;color:#0f172a">Обязательная подписка в боте Telegram</div>
                        <div class="small muted" style="line-height:1.45">
                          ${e(statusMsg || 'Бот отправил вам в Telegram список каналов-спонсоров. Подпишитесь на них и нажмите «Проверить и войти на сайт».')}
                        </div>
                        ${botUrl ? `<button type="button" class="btn sm" id="fly_open_tg_btn" style="align-self:flex-start">Открыть чат с ботом</button>` : ''}
                      </div>
                    `
                    : `
                      <div style="display:flex;flex-direction:column;gap:8px">
                        ${tasks.map((t, idx) => {
                          const taskLinks = Array.isArray(t.links) ? t.links.map((u: any) => safeExternalUrl(u)).filter(Boolean) : [];
                          const visited = visitedSigs.has(String(t.signature));
                          return `
                            <div class="flyero-task-row">
                              <div class="flyero-task-info">
                                ${t.photo ? `<img class="flyero-task-ava" src="${e(safeExternalUrl(t.photo))}" alt="" onerror="this.style.display='none'">` : ''}
                                <div style="min-width:0">
                                  <div style="font-weight:700;font-size:13.5px;color:#0f172a;line-height:1.25">${e(t.title || `Спонсор #${idx + 1}`)}</div>
                                  <div class="small muted">${visited ? '✓ Ссылка открыта — нажмите «Проверить»' : 'Выполните задание и вернитесь сюда'}</div>
                                </div>
                              </div>
                              ${taskLinks.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${taskLinks.map((_: string, lIdx: number) => `<button type="button" class="btn sm" data-fly-open="${idx}" data-fly-link="${lIdx}" style="white-space:nowrap">${taskLinks.length > 1 ? `Шаг ${lIdx + 1}` : (visited ? 'Открыть ещё' : 'Выполнить')}</button>`).join('')}</div>` : ''}
                            </div>`;
                        }).join('')}
                      </div>
                    `}
                  ${statusMsg && !isSubMode ? `<div class="small" id="fly_status_msg" style="padding:8px 10px;border-radius:8px;background:#fef3c7;color:#92400e;border:1px solid #fde68a">${e(statusMsg)}</div>` : ''}
                  <button type="button" class="btn" id="fly_verify_btn" ${checking || refreshing ? 'disabled' : ''} style="width:100%;min-height:44px;font-weight:700">
                    ${checking ? 'Проверяем выполнение…' : 'Проверить и войти на сайт'}
                  </button>
                  <button type="button" class="btn alt sm" id="fly_refresh_btn" ${checking || refreshing ? 'disabled' : ''} style="width:100%">
                    ${refreshing ? 'Обновляем задания…' : 'Обновить список заданий'}
                  </button>
                `}
            </div>
          </div>
        `;

        root.querySelectorAll('[data-fly-open]').forEach((btn) => {
          (btn as HTMLButtonElement).onclick = () => {
            const idx = Number((btn as HTMLElement).dataset.flyOpen || 0);
            const lIdx = Number((btn as HTMLElement).dataset.flyLink || 0);
            const t = tasks[idx];
            const url = t?.links?.[lIdx] || t?.links?.[0];
            if (url) {
              visitedSigs.add(String(t.signature));
              openExternalSafeUrl(url);
              renderGate();
            }
          };
        });

        const openTgBtn = root.querySelector('#fly_open_tg_btn') as HTMLButtonElement | null;
        if (openTgBtn && botUrl) {
          openTgBtn.onclick = () => openExternalSafeUrl(botUrl);
        }

        const refreshBtn = root.querySelector('#fly_refresh_btn') as HTMLButtonElement | null;
        if (refreshBtn) {
          refreshBtn.onclick = () => {
            void refreshStatusInModal(false);
          };
        }

        const verifyBtn = root.querySelector('#fly_verify_btn') as HTMLButtonElement | null;
        if (verifyBtn) {
          verifyBtn.onclick = async () => {
            if (checking || refreshing) return;
            checking = true;
            statusMsg = '';
            renderGate();
            try {
              const vr = await api('/ads/flyero/verify', {
                sessionToken,
                tgInitData,
                tgUser,
                languageCode,
              });
              if (vr?.passed) {
                toast(vr.message || 'Проверка Flyer пройдена!');
                finish(vr.expiresAt);
                return;
              }
              if (Array.isArray(vr?.tasks) && vr.tasks.length) {
                tasks = vr.tasks;
              }
              statusMsg = vr?.message || 'Задания ещё не подтверждены. Выполните их и повторите проверку.';
            } catch (err: any) {
              const msg = String(err?.message || 'Ошибка проверки Flyer');
              if (/сессия.*истек/i.test(msg)) {
                checking = false;
                await refreshStatusInModal(true);
                return;
              }
              statusMsg = msg;
            } finally {
              checking = false;
              if (root.isConnected) renderGate();
            }
          };
        }
      };

      document.body.appendChild(root);
      renderGate();
    });
  })().finally(() => {
    flyeroActivePromise = null;
  });

  flyeroActivePromise = runner;
  return runner;
}

export async function runLinkniFlow(
  placement: 'sponsors' | 'predictions',
  opts?: { teamId?: string; onCredited?: (res: any) => void }
): Promise<any | null> {
  ensureExtStyles();
  const { api, e, toast, modal } = B();
  const wa = window.Telegram?.WebApp;
  const tgInitData = typeof wa?.initData === 'string' ? wa.initData : '';
  const tgUser = wa?.initDataUnsafe?.user || null;

  let startRes: any;
  try {
    startRes = await api('/ads/linkni/start', {
      placement,
      ...(opts?.teamId ? { teamId: opts.teamId } : {}),
      tgInitData,
      tgUser,
    });
  } catch (err: any) {
    toast(err?.message || 'Не удалось запустить задание Linkni', true);
    return null;
  }

  if (!startRes?.sessionToken || !startRes?.url) {
    toast('Сервер не вернул ссылку Linkni', true);
    return null;
  }

  return await new Promise((resolve) => {
    let settled = false;
    let openedOnce = false;
    let pollTimer: any = null;
    let pollCount = 0;
    let inFlightCheck = false;

    const cleanup = () => {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      document.removeEventListener('visibilitychange', onReturnToApp);
      window.removeEventListener('focus', onReturnToApp);
    };

    const html = `
      <div style="min-width:280px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">
          <div>
            <h3 style="margin:0 0 2px">Linkni — Партнёрское задание</h3>
            <div class="small muted">${placement === 'sponsors' ? 'Спонсорская программа клуба' : 'Пополнение монет для прогнозов'}</div>
          </div>
          <span class="adcab-badge info" style="font-size:13px;padding:4px 10px">${e(startRes.rewardText || '')}</span>
        </div>

        <div class="small" style="line-height:1.5;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin-bottom:12px">
          <div><b>1.</b> Нажмите <b>«Открыть Linkni»</b> и подпишитесь на предложенных спонсоров в Telegram.</div>
          <div style="margin-top:4px"><b>2.</b> Вернитесь в приложение — награда начислится автоматически (либо нажмите <b>«Проверить подписку»</b>).</div>
          <div class="muted" style="margin-top:6px;font-size:11.5px">Код источника: <code>${e(startRes.subCode)}</code></div>
        </div>

        <div id="linkni_status_box" class="small muted" style="min-height:20px;margin-bottom:12px;padding:8px 10px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0">
          Нажмите «Открыть Linkni», чтобы перейти к заданию.
        </div>

        <div style="display:flex;flex-direction:column;gap:8px">
          <button type="button" class="btn" id="linkni_open_btn" style="width:100%;min-height:44px;background:#1d4ed8">Открыть Linkni →</button>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn alt" id="linkni_check_btn" style="flex:1;min-height:40px">Проверить подписку</button>
            <button type="button" class="btn alt" id="linkni_close_btn" style="min-height:40px">Закрыть</button>
          </div>
        </div>
      </div>
    `;

    let closeModalRef: () => void = () => {};

    const doCheck = async (silentPending = false) => {
      if (settled || inFlightCheck) return;
      inFlightCheck = true;
      const box = document.getElementById('linkni_status_box');
      const chkBtn = document.getElementById('linkni_check_btn') as HTMLButtonElement | null;
      if (chkBtn && !silentPending) chkBtn.disabled = true;
      try {
        const chk = await api('/ads/linkni/check', {
          sessionToken: startRes.sessionToken,
          tgInitData,
          tgUser,
        });
        if (chk?.credited) {
          settled = true;
          cleanup();
          toast(chk.message || 'Награда Linkni начислена!');
          try { opts?.onCredited?.(chk); } catch {}
          closeModalRef();
          resolve(chk);
          return;
        }
        if (chk?.status === 'no_sponsors') {
          if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
          if (box) {
            box.style.background = '#fef3c7';
            box.style.color = '#92400e';
            box.style.borderColor = '#fde68a';
            box.textContent = chk.message || 'В Linkni сейчас нет доступных спонсоров для вас.';
          }
          return;
        }
        if (chk?.status === 'not_subscribed') {
          if (box) {
            box.style.background = '#fef2f2';
            box.style.color = '#991b1b';
            box.style.borderColor = '#fecaca';
            box.textContent = chk.message || 'Подписка ещё не завершена. Подпишитесь и проверьте снова.';
          }
          return;
        }
        if (!silentPending && box) {
          box.style.background = '#eff6ff';
          box.style.color = '#1e40af';
          box.style.borderColor = '#bfdbfe';
          box.textContent = chk?.message || 'Ожидаем подтверждение подписки от Linkni…';
        }
      } catch (err: any) {
        if (!silentPending && box) {
          box.style.background = '#fef2f2';
          box.style.color = '#991b1b';
          box.style.borderColor = '#fecaca';
          box.textContent = err?.message || 'Ошибка проверки Linkni';
        }
      } finally {
        inFlightCheck = false;
        if (chkBtn && document.body.contains(chkBtn)) chkBtn.disabled = false;
      }
    };

    const startPolling = () => {
      if (pollTimer || settled) return;
      pollTimer = setInterval(() => {
        if (settled || !document.getElementById('linkni_status_box')) {
          cleanup();
          return;
        }
        pollCount += 1;
        if (pollCount > 45) {
          clearInterval(pollTimer);
          pollTimer = null;
          return;
        }
        doCheck(true);
      }, 3000);
    };

    const onReturnToApp = () => {
      if (settled || !openedOnce) return;
      if (document.visibilityState === 'visible' || document.hasFocus()) {
        doCheck(true);
      }
    };

    modal(html, (el, close) => {
      closeModalRef = () => {
        cleanup();
        close();
      };

      const openBtn = el.querySelector('#linkni_open_btn') as HTMLButtonElement | null;
      const checkBtn = el.querySelector('#linkni_check_btn') as HTMLButtonElement | null;
      const closeBtn = el.querySelector('#linkni_close_btn') as HTMLButtonElement | null;
      const box = el.querySelector('#linkni_status_box') as HTMLElement | null;

      if (openBtn) {
        openBtn.onclick = () => {
          openedOnce = true;
          openExternalSafeUrl(startRes.url);
          if (box) {
            box.style.background = '#eff6ff';
            box.style.color = '#1e40af';
            box.style.borderColor = '#bfdbfe';
            box.textContent = 'Ссылка открыта. После подписки в Linkni вернитесь сюда — статус проверяется автоматически.';
          }
          startPolling();
        };
      }
      if (checkBtn) {
        checkBtn.onclick = () => doCheck(false);
      }
      if (closeBtn) {
        closeBtn.onclick = () => {
          if (!settled) {
            settled = true;
            cleanup();
            resolve(null);
          }
          close();
        };
      }

      document.addEventListener('visibilitychange', onReturnToApp);
      window.addEventListener('focus', onReturnToApp);

      const obs = new MutationObserver(() => {
        if (!document.body.contains(el)) {
          obs.disconnect();
          if (!settled) {
            settled = true;
            cleanup();
            resolve(null);
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    });
  });
}

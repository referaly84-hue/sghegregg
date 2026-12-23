// @ts-nocheck
// Telegram bot, AI queue/settings & portrait generation
// Extracted from server.ts (51 top-level declarations, 22 routes).
import type { Express } from "express";
import { normalizeCoachReputation } from "./scripts/cleanup_staff_officials_core.mjs";

export function registerTelegramAiModule(app: Express, __srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    buildMatchInterviewTgMessages: { enumerable: true, configurable: true, get: () => buildMatchInterviewTgMessages },
    buildNationalSquadTelegramMessages: { enumerable: true, configurable: true, get: () => buildNationalSquadTelegramMessages },
    buildTelegramRecipientsList: { enumerable: true, configurable: true, get: () => buildTelegramRecipientsList },
    buildTransferOfferTgMessage: { enumerable: true, configurable: true, get: () => buildTransferOfferTgMessage },
    extractReadableGeminiMessage: { enumerable: true, configurable: true, get: () => extractReadableGeminiMessage },
    getEffectiveGeminiModel: { enumerable: true, configurable: true, get: () => getEffectiveGeminiModel },
    getEffectiveMistralModel: { enumerable: true, configurable: true, get: () => getEffectiveMistralModel },
    getEnvGeminiKeys: { enumerable: true, configurable: true, get: () => getEnvGeminiKeys },
    getGeminiKeys: { enumerable: true, configurable: true, get: () => getGeminiKeys },
    getGeminiKeysWithMeta: { enumerable: true, configurable: true, get: () => getGeminiKeysWithMeta },
    getGeminiModel: { enumerable: true, configurable: true, get: () => getGeminiModel },
    hasLLM: { enumerable: true, configurable: true, get: () => hasLLM },
    llm: { enumerable: true, configurable: true, get: () => llm },
    llmJSON: { enumerable: true, configurable: true, get: () => llmJSON },
    normalizeTgChat: { enumerable: true, configurable: true, get: () => normalizeTgChat },
    normalizeWorkerUrl: { enumerable: true, configurable: true, get: () => normalizeWorkerUrl },
    parseGeminiErrorDetails: { enumerable: true, configurable: true, get: () => parseGeminiErrorDetails },
    processIncomingTelegramUpdates: { enumerable: true, configurable: true, get: () => processIncomingTelegramUpdates },
    resolveClubTgChatIds: { enumerable: true, configurable: true, get: () => resolveClubTgChatIds },
    resolveGeminiModel: { enumerable: true, configurable: true, get: () => resolveGeminiModel },
    sendTelegramDirectMessage: { enumerable: true, configurable: true, get: () => sendTelegramDirectMessage },
    staffPortrait: { enumerable: true, configurable: true, get: () => staffPortrait },
    startTelegramBotPolling: { enumerable: true, configurable: true, get: () => startTelegramBotPolling },
    stopTelegramBotPolling: { enumerable: true, configurable: true, get: () => stopTelegramBotPolling },
    tg: { enumerable: true, configurable: true, get: () => tg },
    tgChat: { enumerable: true, configurable: true, get: () => tgChat },
    tgClubPump: { enumerable: true, configurable: true, get: () => tgClubPump },
    tgClubQ: { enumerable: true, configurable: true, get: () => tgClubQ },
    tgComp: { enumerable: true, configurable: true, get: () => tgComp },
    tgCooldownUntil: { enumerable: true, configurable: true, get: () => tgCooldownUntil, set: (v: any) => { tgCooldownUntil = v; } },
    tgEvent: { enumerable: true, configurable: true, get: () => tgEvent },
    tgLastStatus: { enumerable: true, configurable: true, get: () => tgLastStatus, set: (v: any) => { tgLastStatus = v; } },
    tgMatchBroadcast: { enumerable: true, configurable: true, get: () => tgMatchBroadcast },
    tgNotifyTransfer: { enumerable: true, configurable: true, get: () => tgNotifyTransfer },
    tgNotifyTransferOffer: { enumerable: true, configurable: true, get: () => tgNotifyTransferOffer },
    tgSendMatchInterviews: { enumerable: true, configurable: true, get: () => tgSendMatchInterviews },
    tgShootout: { enumerable: true, configurable: true, get: () => tgShootout },
    tgToken: { enumerable: true, configurable: true, get: () => tgToken },
    workerBase: { enumerable: true, configurable: true, get: () => workerBase }
  });

function resolveGeminiModel(rawModel) {
  const m = String(rawModel || "").trim();
  if (!m) return __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL;
  const lower = m.toLowerCase();
  if (
    lower === "4" ||
    lower === "4.0" ||
    lower === "4 hydrogen" ||
    lower === "gemini 4" ||
    lower === "gemini 4 flash" ||
    lower === "gemini-4-flash" ||
    lower === "gemini 4 hydrogen" ||
    lower === "gemini-4-hydrogen" ||
    lower === "hydrogen"
  ) {
    return "gemini-4-hydrogen";
  }
  if (lower === "3.8" || lower === "3.8 flash" || lower === "3,8-flash" || lower === "gemini 3.8 flash" || lower === "gemini 3,8-flash" || lower === "gemini-3.8-flash" || lower === "gemini-3.8") {
    return __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL;
  }
  if (lower === "3.6-flash-lite" || lower === "3.6 flash lite" || lower === "3,6-flash-lite" || lower === "3.6 lite" || lower === "gemini 3.6 flash lite" || lower === "gemini 3,6-flash-lite" || lower === "gemini-3.6-flash-lite") {
    return "gemini-3.5-flash-lite";
  }
  if (lower === "3.5-flash-lite" || lower === "3.5 flash lite" || lower === "3,5-flash-lite" || lower === "3.5 lite" || lower === "gemini 3.5 flash lite" || lower === "gemini 3,5-flash-lite" || lower === "gemini-3.5-flash-lite") {
    return "gemini-3.5-flash-lite";
  }
  if (lower === "3.1-flash-lite" || lower === "3.1 flash lite" || lower === "3,1-flash-lite" || lower === "3.1 lite" || lower === "gemini 3.1 flash lite" || lower === "gemini 3,1-flash-lite" || lower === "gemini-3.1-flash-lite") {
    return "gemini-3.1-flash-lite";
  }
  if (lower === "3.6" || lower === "3.6 flash" || lower === "3,6-flash" || lower === "gemini 3.6 flash" || lower === "gemini 3,6-flash" || lower === "gemini-3.6-flash") {
    return "gemini-3.6-flash";
  }
  if (lower === "3.5" || lower === "3.5 flash" || lower === "3,5-flash" || lower === "gemini 3.5 flash" || lower === "gemini 3,5-flash" || lower === "gemini-3.5-flash" || lower === "gemini-3.5") {
    return "gemini-3.5-flash";
  }
  if (/^gemini-(?:1\.|2\.0|3\.1-flash$|3\.8(?:-flash)?$)|^gemini-pro$/i.test(m)) return __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL;
  return m;
}
function normalizeWorkerUrl(rawUrl) {
  try {
    let u = String(rawUrl || "").trim().replace(/\/+$/, "");
    u = u.replace(/\/+(?:gemini|mistral|openrouter|telegram)$/i, "").replace(/\/+$/, "");
    return u;
  } catch {
    return "";
  }
}
function workerBase() {
  return normalizeWorkerUrl(__srvCtx.HARDCODED.workerUrl);
}
function normalizeTgChat(raw) {
  let s = String(raw || "").trim();
  if (!s) return "";
  s = s.replace(/^(?:https?:\/\/)?(?:www\.)?t\.me\//i, "").replace(/^\/+/, "").trim();
  if (/^-?\d+$/.test(s)) return s;
  if (!s.startsWith("@")) s = "@" + s;
  return s;
}
var tgToken = () => {
  __srvCtx.syncSecretsFromDisk();
  return String(__srvCtx.HARDCODED.tgToken || process.env.TELEGRAM_BOT_TOKEN || process.env.TG_TOKEN || "").trim();
};
var tgChat = () => {
  __srvCtx.syncSecretsFromDisk();
  return normalizeTgChat(__srvCtx.HARDCODED.tgChat || process.env.TELEGRAM_CHAT_ID || process.env.TG_CHAT || "");
};
function getEnvGeminiKeys() {
  const raw = [];
  if (process.env.GEMINI_API_KEYS) raw.push(...process.env.GEMINI_API_KEYS.split(/[\n,;\s|]+/));
  if (process.env.GEMINI_API_KEY) raw.push(...process.env.GEMINI_API_KEY.split(/[\n,;\s|]+/));
  if (process.env.GOOGLE_API_KEY) raw.push(...process.env.GOOGLE_API_KEY.split(/[\n,;\s|]+/));
  if (process.env.API_KEY) raw.push(...process.env.API_KEY.split(/[\n,;\s|]+/));
  for (let i = 1; i <= 100; i++) {
    const k = process.env[`GEMINI_API_KEY_${i}`];
    if (k) raw.push(...String(k).split(/[\n,;\s|]+/));
  }
  for (const [k, v] of Object.entries(process.env)) {
    if (/^(?:GEMINI_(?:API_)?KEY|GOOGLE_API_KEY|AI_KEY)/i.test(k)) {
      if (v) raw.push(...String(v).split(/[\n,;\s|]+/));
    }
  }
  const seen = /* @__PURE__ */ new Set();
  const res = [];
  for (const s of raw) {
    const clean2 = String(s || "").trim();
    if (!clean2 || /^MY_GEMINI_API_KEY$|^YOUR_GEMINI_API_KEY/i.test(clean2)) continue;
    if (!seen.has(clean2) && !clean2.includes("\u2022") && clean2.length > 10) {
      seen.add(clean2);
      res.push(clean2);
    }
  }
  return res;
}
function getGeminiKeysWithMeta() {
  __srvCtx.syncSecretsFromDisk();
  const sec = __srvCtx.readSecretsFile();
  const fileRaw = [];
  if (Array.isArray(sec.geminiKeys)) fileRaw.push(...sec.geminiKeys);
  else if (typeof sec.geminiKeys === "string") fileRaw.push(...sec.geminiKeys.split(/[\n,;\s|]+/));
  if (typeof sec.geminiKey === "string") fileRaw.push(...sec.geminiKey.split(/[\n,;\s|]+/));
  const fileSet = new Set(fileRaw.map((x) => String(x || "").trim()).filter((x) => x && !x.includes("\u2022") && x.length > 10 && !/^MY_GEMINI_API_KEY$|^YOUR_GEMINI_API_KEY/i.test(x)));
  const envSet = new Set(getEnvGeminiKeys());
  const combined = [...fileSet, ...envSet];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const key of combined) {
    if (seen.has(key)) continue;
    seen.add(key);
    const inFile = fileSet.has(key);
    const inEnv = envSet.has(key);
    out.push({
      key,
      keyId: __srvCtx.crypto2.createHash("sha256").update(key).digest("hex").slice(0, 12),
      tail: "\u2026" + key.slice(-4),
      source: inFile && inEnv ? "secrets+env" : inEnv ? "env" : "secrets.json"
    });
  }
  return out;
}
function getGeminiKeys() {
  return getGeminiKeysWithMeta().map((x) => x.key);
}
function getGeminiModel() {
  __srvCtx.syncSecretsFromDisk();
  return resolveGeminiModel(__srvCtx.HARDCODED.geminiModel || __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL);
}
var hasLLM = () => __srvCtx.provList().length > 0 && __srvCtx.aiAllowed();
function extractReadableGeminiMessage(rawInput: any): string {
  let cur = String(rawInput || "").trim();
  for (let depth = 0; depth < 4; depth++) {
    if (!cur || (cur[0] !== "{" && cur[0] !== "[")) break;
    try {
      const parsed = JSON.parse(cur);
      const next = parsed?.error?.message ?? parsed?.message ?? (Array.isArray(parsed) ? parsed[0]?.error?.message || parsed[0]?.message : undefined);
      if (typeof next === "string" && next.trim() && next.trim() !== cur) {
        cur = next.trim();
        continue;
      }
      break;
    } catch {
      break;
    }
  }
  return cur;
}
function parseGeminiErrorDetails(err: any) {
  const isAbort = err?.name === "AbortError" || /aborted/i.test(String(err?.message || ""));
  const causeCode = String(err?.cause?.code || "").trim();
  const causeMsg = String(err?.cause?.message || "").trim();
  const baseMsg = String(err?.message || err || "");
  const cleanInner = extractReadableGeminiMessage(baseMsg);
  const combinedText = `${cleanInner} ${baseMsg}`;
  const causeSuffix = !isAbort && (causeCode || causeMsg) && !cleanInner.includes(causeMsg || causeCode)
    ? ` (${[causeCode, causeMsg].filter(Boolean).join(": ")})`
    : "";
  let status = isAbort ? 408 : Number(err?.status || (err?.code && Number(err.code) >= 100 ? err.code : 0) || 0);
  if (!status) {
    const m = combinedText.match(/"code"\s*:\s*(\d{3})/) || combinedText.match(/\bHTTP\s+(\d{3})\b/i) || combinedText.match(/\bstatus(?:\s+code)?[:\s]+(\d{3})\b/i);
    if (m) status = Number(m[1]);
  }
  if (!status && /API_KEY_INVALID|API key not valid/i.test(combinedText)) status = 400;
  if (!status && /PERMISSION_DENIED/i.test(combinedText)) status = 403;
  if (!status && /RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(combinedText)) status = 429;
  if (!status && /NOT_FOUND/i.test(combinedText)) status = 404;
  const networkError = !isAbort && /fetch failed|ECONNRESET|ETIMEDOUT|ECONNREFUSED|EAI_AGAIN|UND_ERR_|socket hang up|network/i.test(combinedText);
  if (!status && networkError) {
    status = /TIMEOUT|ETIMEDOUT/i.test(combinedText) ? 504 : 502;
  }

  let retryAfterMs = 0;
  const rdMatch = combinedText.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i) || combinedText.match(/retry\s+in\s+(\d+(?:\.\d+)?)s/i);
  if (rdMatch) {
    retryAfterMs = Math.max(5000, Math.ceil(Number(rdMatch[1]) * 1000));
  }
  const daily = /PerDay|per day|daily|GenerateRequestsPerDay/i.test(combinedText);
  const leaked = /reported\s+as\s+leaked|key\s+was\s+leaked|\bleaked\b/i.test(combinedText);
  const apiKeyInvalid = /API_KEY_INVALID|API key not valid/i.test(combinedText);
  const authInvalid = status === 401 || status === 403 || leaked || apiKeyInvalid || /PERMISSION_DENIED/i.test(combinedText);

  let msg = isAbort ? "Превышен таймаут ожидания ответа от Gemini API" : `${cleanInner || baseMsg}${causeSuffix}`;
  if (leaked) {
    msg = "API-ключ Gemini заблокирован Google как скомпрометированный (403 PERMISSION_DENIED: reported as leaked). Используйте другой GEMINI_API_KEY в Settings > Secrets или в настройках администратора.";
  } else if (status === 401 || apiKeyInvalid) {
    msg = `Недействительный API-ключ Gemini (${status || 400}). Проверьте или замените GEMINI_API_KEY в Settings > Secrets.`;
  } else if (status === 403) {
    msg = `Доступ к Gemini API запрещён (403 PERMISSION_DENIED): ${cleanInner || "проверьте ключ GEMINI_API_KEY в Settings > Secrets"}.`;
  }
  return { msg, rawMsg: baseMsg, status, retryAfterMs, daily, authInvalid, leaked, networkError };
}
function recordAiHistory(entry) {
  if (!__srvCtx.db.aiHistory || !Array.isArray(__srvCtx.db.aiHistory)) __srvCtx.db.aiHistory = [];
  const item = {
    id: __srvCtx.uid(),
    ts: Date.now(),
    iso: new Date().toISOString(),
    task: entry.task || 'Запрос',
    provider: entry.provider || 'gemini',
    model: entry.model || '',
    keyTail: entry.keyTail || '',
    tokens: entry.tokens || 0,
    userPrompt: String(entry.user || ''),
    systemPrompt: String(entry.sys || ''),
    response: String(entry.response || ''),
    ok: !!entry.ok,
    ms: entry.ms || 0,
    err: entry.err ? String(entry.err) : null
  };
  __srvCtx.db.aiHistory.unshift(item);
  if (__srvCtx.db.aiHistory.length > 50) __srvCtx.db.aiHistory.length = 50;
  __srvCtx.pgSaveAiHistoryItem(item, 50);
}
function isGeminiCircuitOpen(now = Date.now()): boolean {
  if (__srvCtx.geminiFailStreak >= 5 && (now - __srvCtx.geminiLastFailAt < __srvCtx.GEMINI_CIRCUIT_WINDOW_MS)) {
    return true;
  }
  if (__srvCtx.geminiFailStreak > 0 && (now - __srvCtx.geminiLastFailAt >= __srvCtx.GEMINI_CIRCUIT_WINDOW_MS)) {
    __srvCtx.geminiFailStreak = 0;
  }
  return false;
}
function recordGeminiSuccess() {
  __srvCtx.geminiFailStreak = 0;
  __srvCtx.geminiLastFailAt = 0;
}
function recordGeminiFailure(now = Date.now()) {
  if (now - __srvCtx.geminiLastFailAt >= __srvCtx.GEMINI_CIRCUIT_WINDOW_MS) {
    __srvCtx.geminiFailStreak = 0;
  }
  __srvCtx.geminiFailStreak++;
  __srvCtx.geminiLastFailAt = now;
}
function isMistralUsingFallback(now = Date.now()): boolean {
  if (__srvCtx.mistralFallbackUntil > now) return true;
  if (__srvCtx.mistralFallbackUntil && __srvCtx.mistralFallbackUntil <= now) {
    __srvCtx.mistralFallbackUntil = 0;
    __srvCtx.mistralPrimaryFailStreak = 0;
  }
  return false;
}
function getEffectiveMistralModel(now = Date.now()): string {
  const primary = __srvCtx.HARDCODED.mistralModel || __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL;
  const fallback = __srvCtx.HARDCODED.mistralFallbackModel || __srvCtx.DEFAULT_MISTRAL_FALLBACK_MODEL;
  if (fallback && fallback !== primary && isMistralUsingFallback(now)) {
    return fallback;
  }
  return primary;
}
function recordMistralOutcome(model: string, ok: boolean, now = Date.now()) {
  const primary = __srvCtx.HARDCODED.mistralModel || __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL;
  const fallback = __srvCtx.HARDCODED.mistralFallbackModel || __srvCtx.DEFAULT_MISTRAL_FALLBACK_MODEL;
  if (ok) {
    __srvCtx.mistralSkipUntil = 0;
    if (model === primary) {
      __srvCtx.mistralPrimaryFailStreak = 0;
      __srvCtx.mistralPrimaryLastFailAt = 0;
      __srvCtx.mistralFallbackUntil = 0;
    } else if (model === fallback) {
      __srvCtx.mistralFallbackFailStreak = 0;
      __srvCtx.mistralFallbackLastFailAt = 0;
    }
    return;
  }
  if (model === primary) {
    if (now - __srvCtx.mistralPrimaryLastFailAt >= __srvCtx.MISTRAL_FALLBACK_WINDOW_MS) {
      __srvCtx.mistralPrimaryFailStreak = 0;
    }
    __srvCtx.mistralPrimaryFailStreak++;
    __srvCtx.mistralPrimaryLastFailAt = now;
    if (__srvCtx.mistralPrimaryFailStreak >= 3 && fallback && fallback !== primary) {
      __srvCtx.mistralFallbackUntil = now + __srvCtx.MISTRAL_FALLBACK_WINDOW_MS;
      __srvCtx.mistralFallbackFailStreak = 0;
    }
    if ((!fallback || fallback === primary) && __srvCtx.mistralPrimaryFailStreak >= 3) {
      __srvCtx.mistralSkipUntil = now + __srvCtx.MISTRAL_CIRCUIT_WINDOW_MS;
    }
  } else {
    if (now - __srvCtx.mistralFallbackLastFailAt >= __srvCtx.MISTRAL_CIRCUIT_WINDOW_MS) {
      __srvCtx.mistralFallbackFailStreak = 0;
    }
    __srvCtx.mistralFallbackFailStreak++;
    __srvCtx.mistralFallbackLastFailAt = now;
    if (__srvCtx.mistralFallbackFailStreak >= 3) {
      __srvCtx.mistralSkipUntil = now + __srvCtx.MISTRAL_CIRCUIT_WINDOW_MS;
    }
  }
}
function getEffectiveGeminiModel(now = Date.now()): string {
  const primary = getGeminiModel();
  if (__srvCtx.stickyFallbackModel && __srvCtx.stickyFallbackModel.until > now && __srvCtx.stickyFallbackModel.replacedModel === primary) {
    return __srvCtx.stickyFallbackModel.model;
  }
  if (__srvCtx.stickyFallbackModel && (__srvCtx.stickyFallbackModel.until <= now || __srvCtx.stickyFallbackModel.replacedModel !== primary)) {
    __srvCtx.stickyFallbackModel = null;
  }
  return primary;
}
async function llm(sys, user, { json = true, schema = null as any, task = "", temp = 0.9, max = 16e3, grounded = false, thinking = undefined as any } = {}) {
  const cx = __srvCtx.aiCtx.getStore();
  if (!cx?.ai) throw Object.assign(new Error("\u0418\u0418 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0442\u043E\u043B\u044C\u043A\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443"), { noLLM: true });
  const all = __srvCtx.provList();
  if (!all.length) throw Object.assign(new Error("\u041D\u0435\u0442 \u043A\u043B\u044E\u0447\u0435\u0439 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438"), { noLLM: true });
  if (cx.cap && cx.calls >= cx.cap) throw Object.assign(new Error(`\u043B\u0438\u043C\u0438\u0442 \u0418\u0418-\u0437\u0430\u043F\u0440\u043E\u0441\u043E\u0432 \u043D\u0430 \u043C\u0430\u0442\u0447 (${cx.cap}) \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D`), { capped: true });
  cx.calls++;

  const now = Date.now();
  const activeGeminiModel = getGeminiModel();
  const effectiveModel = getEffectiveGeminiModel(now);
  const rawChain = [effectiveModel, activeGeminiModel, ...__srvCtx.GEMINI_PRESET_MODELS].filter((m, idx, arr) => m && arr.indexOf(m) === idx);
  const modelHealthScore = (m: string) => {
    const st = __srvCtx.modelErrorStreak.get(m);
    const streak = st && (now - st.lastFailAt < 15 * 60 * 1000) ? st.streak : 0;
    const stickyBoost = m === effectiveModel && effectiveModel !== activeGeminiModel ? -2 : 0;
    const recentOkBoost = st && st.lastOkAt > st.lastFailAt && (now - st.lastOkAt < 15 * 60 * 1000) ? -1 : 0;
    return streak * 10 + stickyBoost + recentOkBoost;
  };
  const modelChain = [...rawChain].sort((a, b) => {
    const da = modelHealthScore(a);
    const dbScore = modelHealthScore(b);
    if (da !== dbScore) return da - dbScore;
    return rawChain.indexOf(a) - rawChain.indexOf(b);
  });

  const geminiProvsRaw = all.filter((p) => p.n === "gemini");
  let gProvs = geminiProvsRaw;
  if (gProvs.length > 1) {
    __srvCtx.geminiRoundRobinIndex = (__srvCtx.geminiRoundRobinIndex + 1) % gProvs.length;
    gProvs = [...gProvs.slice(__srvCtx.geminiRoundRobinIndex), ...gProvs.slice(0, __srvCtx.geminiRoundRobinIndex)];
  }
  const mistralProvsRaw = all.filter((p) => p.n === "mistral");
  let mProvs = mistralProvsRaw;
  if (mProvs.length > 1) {
    __srvCtx.mistralRoundRobinIndex = (__srvCtx.mistralRoundRobinIndex + 1) % mProvs.length;
    mProvs = [...mProvs.slice(__srvCtx.mistralRoundRobinIndex), ...mProvs.slice(0, __srvCtx.mistralRoundRobinIndex)];
  }
  const oProvs = all.filter((p) => p.n === "openrouter");

  let canonicalSys = sys && String(sys).trim() ? String(sys) : "";
  let canonicalUser = String(user || "");
  const globalAiNote = String(__srvCtx.db.settings?.aiPromptNote || "").trim();
  if (globalAiNote) {
    const noteScope = String(__srvCtx.db.settings?.aiPromptNoteScope || "all").trim();
    const taskNorm = String(task || "").trim();
    const MATCH_ONLY_TASKS = new Set(["match", "match-light", "match-ratings", "match-interviews"]);
    const MATCH_TV_TASKS = new Set([
      ...MATCH_ONLY_TASKS,
      "matchtv_show",
      "ai_club_tactics",
      "draw_ball_commentary",
      "draw_preshow",
      "draw_postdraw",
      "away_logistics",
    ]);
    const shouldAttachGlobalNote =
      noteScope === "all" ||
      (noteScope === "matches_tv" && MATCH_TV_TASKS.has(taskNorm)) ||
      (noteScope === "matches" && MATCH_ONLY_TASKS.has(taskNorm));
    if (shouldAttachGlobalNote) {
      canonicalUser += `\n\n[\u041F\u041E\u041C\u0415\u0422\u041A\u0410 / \u0414\u041E\u0411\u0410\u0412\u041B\u0415\u041D\u0418\u0415 \u041E\u0422 \u0410\u0414\u041C\u0418\u041D\u0418\u0421\u0422\u0420\u0410\u0422\u041E\u0420\u0410 (\u043D\u0435 \u0437\u0430\u043C\u0435\u043D\u044F\u0435\u0442 \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0439 \u043F\u0440\u043E\u043C\u043F\u0442 \u2014 \u0443\u0447\u0438\u0442\u044B\u0432\u0430\u0439 \u043F\u0440\u0438 \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u0438, \u0435\u0441\u043B\u0438 \u043F\u0440\u0438\u043C\u0435\u043D\u0438\u043C\u043E \u043A \u0437\u0430\u0434\u0430\u0447\u0435, \u0441\u0442\u0440\u043E\u0433\u043E \u0441\u043E\u0431\u043B\u044E\u0434\u0430\u044F \u0444\u043E\u0440\u043C\u0430\u0442 JSON/\u043E\u0442\u0432\u0435\u0442\u0430)]:\n${globalAiNote}`;
    }
  }
  if (json && !/json/i.test(`${canonicalSys}\n${canonicalUser}`)) {
    canonicalSys = canonicalSys ? `${canonicalSys}\nОтвечай строго в формате JSON без markdown и лишнего текста.` : "Отвечай строго в формате JSON без markdown и лишнего текста.";
  }

  const runProviderAttempt = async (p: any, model: string, useGrounded: boolean) => {
    const provRun = { ...p, model };
    const keyTail = "\u2026" + String(p.key || "").slice(-4);
    const t0 = Date.now();
    let rawText = "";
    const callOpts: any = { json, schema, temp, max, grounded: useGrounded, thinking };
    try {
      const text = await __srvCtx.callProv(provRun, canonicalSys, canonicalUser, callOpts);
      rawText = String(text || "");
      if (!rawText.trim()) throw Object.assign(new Error("\u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442"), { badJson: true });
      if (json) {
        try {
          __srvCtx.parseJSON(rawText);
        } catch (je: any) {
          throw Object.assign(new Error(je?.message || "\u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u044C \u0432\u0435\u0440\u043D\u0443\u043B\u0430 \u043D\u0435-JSON"), { badJson: true });
        }
      }
      const elapsed = Date.now() - t0;
      const usage = callOpts._lastUsage || {};
      __srvCtx.clearKeyCooldown(p.key, model);
      if (p.n === "gemini") {
        recordGeminiSuccess();
        __srvCtx.recordModelSuccess(model);
        __srvCtx.recordAiKeyAttempt(p.key, model, { ok: true, ms: elapsed, usage });
      } else if (p.n === "mistral") {
        recordMistralOutcome(model, true);
      }
      __srvCtx.llog({ task, p: provRun.id || provRun.n, model: provRun.model, ok: 1, ms: elapsed, tokens: usage.totalTokens || 0 });
      recordAiHistory({ task, provider: provRun.n, model: provRun.model, keyTail, tokens: usage.totalTokens || 0, user: canonicalUser, sys: canonicalSys, ok: 1, ms: elapsed, response: rawText });
      return { ok: true as const, text: rawText };
    } catch (e: any) {
      const elapsed = Date.now() - t0;
      if (p.n === "gemini") {
        __srvCtx.recordAiKeyAttempt(p.key, model, { ok: false, ms: elapsed, errMsg: e?.message || String(e), status: e?.status || 0 });
      }
      __srvCtx.llog({ task, p: provRun.id || provRun.n, model: provRun.model, ok: 0, ms: elapsed, err: String(e.message || e).slice(0, 160) });
      recordAiHistory({ task, provider: provRun.n, model: provRun.model, keyTail, user: canonicalUser, sys: canonicalSys, ok: 0, ms: elapsed, response: rawText, err: e.message || String(e) });
      return { ok: false as const, err: e };
    }
  };

  let last: any = null;
  let bestTransientErr: any = null;
  let hadAnyAttempt = false;
  const isHardKeyBlockErr = (er: any) => !!(er && (er.authInvalid || er.billingInvalid || er.leaked || er.status === 401 || er.status === 402 || er.status === 403 || er.status === 404));
  const trackErr = (er: any) => {
    last = er;
    if (er && !isHardKeyBlockErr(er)) bestTransientErr = er;
  };
  const cooledFallback: Array<{ p: any; model: string; grounded: boolean; until: number }> = [];

  // ───────── ЭТАП 1: GEMINI (проверка моделей цепочки → затем Mistral) ─────────
  if (gProvs.length && !isGeminiCircuitOpen(now)) {
    for (const modelCandidate of modelChain) {
      for (const p of gProvs) {
        const kc = __srvCtx.getCooldownEntry(p.key, modelCandidate, now);
        if (kc && !kc.authInvalid && !kc.daily && !kc.notFound) {
          cooledFallback.push({ p, model: modelCandidate, grounded: !!grounded, until: __srvCtx.getCooldownUntil(kc) });
        }
      }
    }

    let geminiErrorsInCall = 0;
    const maxGeminiErrors = Math.min(6, Math.max(4, gProvs.length + 2));
    let modelIdx = 0;
    let sameModelErrs = 0;
    let keyCursor = 0;
    while (geminiErrorsInCall < maxGeminiErrors && !isGeminiCircuitOpen(Date.now()) && modelIdx < modelChain.length) {
      const modelCandidate = modelChain[modelIdx];
      let picked: any = null;
      for (let step = 0; step < gProvs.length; step++) {
        const cand = gProvs[(keyCursor + step) % gProvs.length];
        if (!__srvCtx.getCooldownEntry(cand.key, modelCandidate, Date.now())) {
          picked = cand;
          keyCursor = (keyCursor + step + 1) % gProvs.length;
          break;
        }
      }
      if (!picked) {
        modelIdx++;
        sameModelErrs = 0;
        continue;
      }

      hadAnyAttempt = true;
      const res1 = await runProviderAttempt(picked, modelCandidate, !!grounded);
      if (res1.ok) return res1.text;

      let errObj = res1.err;
      if (errObj?.truncated && task === "match") {
        cx.calls = Math.max(0, cx.calls - 1);
        throw errObj;
      }
      if (grounded && errObj.status !== 401 && errObj.status !== 403 && errObj.status !== 429 && errObj.status !== 404 && !errObj.truncated) {
        const res2 = await runProviderAttempt(picked, modelCandidate, false);
        if (res2.ok) return res2.text;
        errObj = res2.err;
        if (errObj?.truncated && task === "match") {
          cx.calls = Math.max(0, cx.calls - 1);
          throw errObj;
        }
      }

      trackErr(errObj);
      geminiErrorsInCall++;
      sameModelErrs++;
      if (!errObj.badJson) recordGeminiFailure();
      if (!errObj.truncated && (errObj.authInvalid || errObj.status === 401 || errObj.status === 403 || errObj.status === 429 || errObj.status === 404 || errObj.status >= 500 || errObj.name === "AbortError" || errObj.networkError)) {
        __srvCtx.coolKey(picked, errObj, modelCandidate);
      }
      if (sameModelErrs >= (gProvs.length > 1 ? 2 : 1)) {
        modelIdx++;
        sameModelErrs = 0;
      }
      if (geminiErrorsInCall < maxGeminiErrors && !isGeminiCircuitOpen(Date.now())) {
        await __srvCtx.sleep(errObj.badJson ? 80 : 180);
      }
    }
  }

  // ───────── ЭТАП 2: MISTRAL AI (ministral-14b-latest → после 3 ошибок → ministral-8b-latest → после 3 ошибок → OpenRouter) ─────────
  const tryMistralModel = async (targetModel: string, maxFailures: number) => {
    if (!mProvs.length || !targetModel) return null;
    let errorsOnModel = 0;
    let cursor = 0;
    while (errorsOnModel < maxFailures) {
      const avail = mProvs.filter((p) => !__srvCtx.getCooldownEntry(p.key, "__AUTH__", Date.now()) && !__srvCtx.getCooldownEntry(p.key, targetModel, Date.now()));
      if (!avail.length) break;
      const p = avail[cursor % avail.length];
      cursor++;

      hadAnyAttempt = true;
      const res = await runProviderAttempt(p, targetModel, false);
      if (res.ok) return res.text;

      const errObj = res.err;
      trackErr(errObj);

      const isAuthOrBilling = !!(errObj.authInvalid || errObj.billingInvalid || errObj.status === 401 || errObj.status === 402 || errObj.status === 403);
      if (isAuthOrBilling) {
        __srvCtx.coolKey(p, errObj, targetModel);
        const hasOtherAvail = mProvs.some((cand) => !__srvCtx.getCooldownEntry(cand.key, "__AUTH__", Date.now()) && !__srvCtx.getCooldownEntry(cand.key, targetModel, Date.now()));
        if (hasOtherAvail) continue;
        errorsOnModel++;
        recordMistralOutcome(targetModel, false);
        break;
      }

      errorsOnModel++;
      recordMistralOutcome(targetModel, false);
      if (errObj.status === 429 || errObj.status === 404 || errObj.status >= 500 || errObj.name === "AbortError" || errObj.networkError) {
        __srvCtx.coolKey(p, errObj, targetModel);
      }
      if (errorsOnModel >= maxFailures || (targetModel === (__srvCtx.HARDCODED.mistralModel || __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL) && isMistralUsingFallback(Date.now())) || __srvCtx.mistralSkipUntil > Date.now()) {
        break;
      }
      await __srvCtx.sleep(errObj.status === 429 ? 1300 : (errObj.badJson ? 80 : 250));
    }
    return null;
  };

  if (mProvs.length && !(__srvCtx.mistralSkipUntil > Date.now())) {
    const mPrimary = __srvCtx.HARDCODED.mistralModel || __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL;
    const mFallback = __srvCtx.HARDCODED.mistralFallbackModel || __srvCtx.DEFAULT_MISTRAL_FALLBACK_MODEL;

    if (!isMistralUsingFallback(Date.now())) {
      const primaryText = await tryMistralModel(mPrimary, 3);
      if (primaryText !== null) return primaryText;
    }

    if (mFallback && mFallback !== mPrimary && isMistralUsingFallback(Date.now()) && !(__srvCtx.mistralSkipUntil > Date.now())) {
      const fallbackText = await tryMistralModel(mFallback, 3);
      if (fallbackText !== null) return fallbackText;
    }
  }

  // ───────── ЭТАП 3: OPENROUTER ─────────
  for (const p of oProvs) {
    if (__srvCtx.getCooldownEntry(p.key, p.model, Date.now())) continue;
    hadAnyAttempt = true;
    const res = await runProviderAttempt(p, p.model, false);
    if (res.ok) return res.text;

    const errObj = res.err;
    trackErr(errObj);
    if (errObj.authInvalid || errObj.billingInvalid || errObj.status === 401 || errObj.status === 402 || errObj.status === 403 || errObj.status === 429 || errObj.status === 404 || errObj.status >= 500 || errObj.name === "AbortError" || errObj.networkError) {
      __srvCtx.coolKey(p, errObj, p.model);
    }
    await __srvCtx.sleep(errObj.badJson ? 80 : 120);
  }

  // ───────── АВАРИЙНАЯ ПОПЫТКА ПО ИСТЕЧЕНИИ ПАУЗЫ ЕСЛИ ВСЕ ПРОВАЙДЕРЫ НА ПАУЗЕ ─────────
  if (!hadAnyAttempt && cooledFallback.length) {
    cooledFallback.sort((a, b) => a.until - b.until);
    const cf = cooledFallback[0];
    hadAnyAttempt = true;
    const res = await runProviderAttempt(cf.p, cf.model, cf.grounded);
    if (res.ok) return res.text;
    trackErr(res.err);
    if (res.err.authInvalid || res.err.billingInvalid || res.err.status === 401 || res.err.status === 402 || res.err.status === 403 || res.err.status === 429 || res.err.status === 404 || res.err.status >= 500 || res.err.name === "AbortError" || res.err.networkError) {
      __srvCtx.coolKey(cf.p, res.err, cf.model);
    }
  }

  if (!hadAnyAttempt) {
    cx.calls = Math.max(0, cx.calls - 1);
    const activeCooldowns = [
      ...gProvs.map((p) => __srvCtx.getCooldownEntry(p.key, effectiveModel, now)),
      ...mProvs.map((p) => __srvCtx.getCooldownEntry(p.key, getEffectiveMistralModel(now), now)),
      ...oProvs.map((p) => __srvCtx.getCooldownEntry(p.key, p.model, now))
    ].filter(Boolean);
    const hasDailyCooldown = activeCooldowns.some((kc: any) => kc?.daily);
    const hasRateOrTransientCooldown = activeCooldowns.some((kc: any) => !kc?.authInvalid && !kc?.billingInvalid && !kc?.notFound && (kc?.status === 429 || kc?.status >= 500 || kc?.status === 408 || kc?.status === 524 || kc?.status === 0));
    const hasAuthCooldown = activeCooldowns.some((kc: any) => kc?.authInvalid || kc?.billingInvalid);
    const hasLeakedCooldown = activeCooldowns.some((kc: any) => kc?.leaked);
    const hasNotFoundCooldown = activeCooldowns.some((kc: any) => kc?.notFound);
    const soonestUntil = activeCooldowns.reduce((mn: number, kc: any) => Math.min(mn, __srvCtx.getCooldownUntil(kc) || Infinity), Infinity);
    const retryAfterMs = Number.isFinite(soonestUntil) ? Math.max(15e3, Math.min(90e3, soonestUntil - now + 2e3)) : 25e3;

    if (__srvCtx.areAllProvidersAuthBlocked(now) || (!hasDailyCooldown && !hasRateOrTransientCooldown && hasAuthCooldown)) {
      if (hasLeakedCooldown) {
        throw Object.assign(
          new Error("API-ключ Gemini заблокирован Google как скомпрометированный (403 PERMISSION_DENIED: reported as leaked). Замените GEMINI_API_KEY в Settings > Secrets или в настройках администратора."),
          { status: 403, authInvalid: true, leaked: true }
        );
      }
      throw Object.assign(
        new Error("Все доступные API-ключи ИИ отклонены (401/402/403). Проверьте ключи в secrets.json или в настройках администратора."),
        { status: 403, authInvalid: true }
      );
    }
    if (!hasDailyCooldown && !hasRateOrTransientCooldown && hasNotFoundCooldown) {
      throw Object.assign(
        new Error("Выбранная модель ИИ не найдена (404 NOT_FOUND). Выберите актуальную модель в настройках ИИ."),
        { status: 404 }
      );
    }
    if (hasDailyCooldown && !hasRateOrTransientCooldown) {
      throw Object.assign(
        new Error("Дневная квота всех доступных моделей ИИ исчерпана (429 RESOURCE_EXHAUSTED). Повтор будет выполнен после восстановления лимита."),
        { status: 429, daily: true, quotaExhausted: true, retryAfterMs }
      );
    }
    throw Object.assign(
      new Error("Все доступные ключи ИИ временно на паузе из-за лимита запросов (429) или перегрузки сервера — повторный запрос выполнится автоматически."),
      { status: 429, temporaryCooldown: true, retryAfterMs, daily: false, quotaExhausted: false }
    );
  }

  cx.calls = Math.max(0, cx.calls - 1);
  const chosenErr = bestTransientErr || last;
  throw chosenErr || Object.assign(new Error("Все ключи ИИ временно недоступны или исчерпали лимит"), { status: 429, temporaryCooldown: true, retryAfterMs: 25e3 });
}
var llmJSON = async (s, u, o) => __srvCtx.parseJSON(await llm(s, u, o));
function tgShootout(f: any) {
  if (!f?.pen?.kicks?.length) return;
  const hName = __srvCtx.esc(__srvCtx.tn(f.home)), aName = __srvCtx.esc(__srvCtx.tn(f.away));
  const hS = f.hg ?? 0, aS = f.ag ?? 0;
  const penLead = hS === aS
    ? `Игра завершилась вничью (${hS}:${aS}). Судьба матча решается в серии 11-метровых!`
    : `Матч завершился со счётом ${hS}:${aS} — команды бьют серию пенальти по условиям встречи!`;
  const closedPenTag = __srvCtx.isClosedFriendly(f) ? "🔒 " : "";
  tgMatchBroadcast(f, f?.comp || "cup", `${closedPenTag}🥅 <b>СЕРИЯ ПЕНАЛЬТИ! ${hName} — ${aName}</b>
${penLead}`, { ruleKey: "liveMatchEvents", kind: "shootout" });
  for (const k of f.pen.kicks) {
    const icon = k.scored ? "✅" : k.outcome === "saved" ? "🧤" : "❌";
    const verdict = k.scored ? "ГОЛ!" : k.outcome === "saved" ? "ВРАТАРЬ ТАЩИТ!" : k.outcome === "post" ? "ШТАНГА / ПЕРЕКЛАДИНА!" : "МИМО!";
    tgMatchBroadcast(f, f?.comp || "cup", `${closedPenTag}${icon} <b>Пенальти · Удар ${k.round} (${__srvCtx.esc(k.teamName)}) — ${verdict}</b>
Бьёт: <b>${__srvCtx.esc(k.takerName)}</b> · Вратарь: ${__srvCtx.esc(k.gkName)}
${__srvCtx.esc(k.text)}
Счёт в серии: <b>${k.scoreAfter[0]}:${k.scoreAfter[1]}</b>`, { ruleKey: "liveMatchEvents", kind: "shootout" });
  }
}
var tgQ: Array<{ text: string; tries: number }> = [];
var tgBusy = false;
var tgLastStatus: any = { ok: true };
var tgCooldownUntil = 0;
var tgSentTimestamps: number[] = [];
function resolveClubTgChatIds(teamIds: Array<string | null | undefined>): string[] {
  const inputTids = new Set(teamIds.map((x) => String(x || "").trim()).filter(Boolean));
  if (!inputTids.size) return [];
  const collectForTeamSet = (targetSet: Set<string>): string[] => {
    const out = new Set<string>();
    for (const [rawKey, linkedTid] of Object.entries(__srvCtx.db?.telegramClubLinks || {}) as [string, any][]) {
      if (!linkedTid || !targetSet.has(String(linkedTid))) continue;
      const cid = String(rawKey || "").replace(/^tg_/, "").replace(/[^0-9-]/g, "").trim();
      if (/^-?\d{4,20}$/.test(cid)) out.add(cid);
    }
    for (const tid of targetSet) {
      const prof = __srvCtx.db?.ownerProfiles?.[`club:${tid}`];
      const rawProfTg = prof?.telegramId || prof?.tgId || "";
      if (!rawProfTg) continue;
      const cid = String(rawProfTg).replace(/^tg_/, "").replace(/[^0-9-]/g, "").trim();
      if (/^-?\d{4,20}$/.test(cid)) out.add(cid);
    }
    return Array.from(out);
  };

  const chatIds = new Set<string>();
  for (const tid of inputTids) {
    const direct = collectForTeamSet(new Set([tid]));
    if (direct.length) {
      for (const cid of direct) chatIds.add(cid);
      continue;
    }
    const t = __srvCtx.team(tid);
    const fallbackTids = new Set<string>();
    if (t?.parentTeamId) fallbackTids.add(String(t.parentTeamId));
    for (const fid of __srvCtx.clubFamilyOf(tid)) {
      if (fid && fid !== tid && __srvCtx.isMainClubTeam(__srvCtx.team(fid))) fallbackTids.add(String(fid));
    }
    if (fallbackTids.size) {
      for (const cid of collectForTeamSet(fallbackTids)) chatIds.add(cid);
    }
  }
  return Array.from(chatIds);
}
var tgClubQ: Array<{ chatIds: string[]; text: string; replyMarkup?: any }> = [];
var tgClubBusy = false;
async function tgClubPump() {
  if (tgClubBusy) return;
  tgClubBusy = true;
  try {
    while (tgClubQ.length) {
      const job = tgClubQ.shift();
      if (!job) continue;
      const botToken = __srvCtx.channelsCtrl?.resolveChannelCredentials?.("personal_bot")?.token || tgToken();
      if (!botToken) continue;
      for (const chatId of job.chatIds) {
        try {
          const r = await sendTelegramDirectMessage(botToken, chatId, job.text, "HTML", job.replyMarkup);
          if (r?.ok) {
            if (__srvCtx.db?.telegramUsers?.[`tg_${chatId}`]?.blockedBot) {
              __srvCtx.db.telegramUsers[`tg_${chatId}`].blockedBot = false;
            }
          } else if (r?.blocked) {
            __srvCtx.db.telegramUsers ||= {};
            __srvCtx.db.telegramUsers[`tg_${chatId}`] ||= { tgId: chatId };
            __srvCtx.db.telegramUsers[`tg_${chatId}`].blockedBot = true;
          }
        } catch {
        }
        await __srvCtx.sleep(110);
      }
    }
  } finally {
    tgClubBusy = false;
    if (tgClubQ.length) setTimeout(() => void tgClubPump(), 250);
  }
}
function tgMatchBroadcast(f: any, comp: string, text: string, opts?: { ruleKey?: ChannelRuleKey; extraComps?: string[]; kind?: string }) {
  if (__srvCtx.isClosedFriendly(f)) {
    __srvCtx.enqueueClubTgMessage([f?.home, f?.away], text);
    return;
  }
  tgComp(comp, text, opts);
}
function tgComp(comp: string, text: string, opts?: { ruleKey?: ChannelRuleKey; extraComps?: string[]; kind?: string; onlyMatchTv?: boolean }) {
  if (process.env.NODE_ENV === "test" || !text) return;
  if (__srvCtx.channelsCtrl) {
    __srvCtx.channelsCtrl.enqueueRoutedText(comp || "all", text, opts);
    return;
  }
  tg(text);
}
function tg(text: string) {
  if (process.env.NODE_ENV === "test") return;
  if (__srvCtx.channelsCtrl) {
    __srvCtx.channelsCtrl.enqueueRoutedText("all", text, { ruleKey: "transfersAndNews", kind: "broadcast" });
    return;
  }
  const token = tgToken();
  const chat = tgChat();
  if (!token || !chat) return;
  const now = Date.now();
  if (now < tgCooldownUntil) return;
  for (const part of __srvCtx.splitTgText(text)) {
    if (tgQ.length >= 2500) tgQ.shift();
    tgQ.push({ text: part, tries: 0 });
  }
  void tgPump();
}
async function tgPump() {
  if (tgBusy) return;
  tgBusy = true;
  try {
    while (tgQ.length) {
      const now0 = Date.now();
      if (now0 < tgCooldownUntil) {
        const waitCd = tgCooldownUntil - now0;
        if (waitCd > 0 && waitCd <= 12e4) {
          await __srvCtx.sleep(waitCd);
        } else {
          break;
        }
      }
      const token = tgToken();
      const chat = tgChat();
      if (!token || !chat) {
        tgQ.length = 0;
        break;
      }
      const now = Date.now();
      tgSentTimestamps = tgSentTimestamps.filter((ts) => now - ts < 61e3);
      if (tgSentTimestamps.length >= 18) {
        const waitWindowMs = Math.max(500, 61e3 - (now - tgSentTimestamps[0]) + 150);
        await __srvCtx.sleep(waitWindowMs);
        continue;
      }
      const item = tgQ.shift();
      if (!item || !item.text) continue;
      let sentOk = false;
      try {
        const url = `https://api.telegram.org/bot${token}/sendMessage`;
        const r = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: chat,
            text: item.text,
            parse_mode: "HTML",
            disable_web_page_preview: true
          }),
          signal: AbortSignal.timeout(15e3)
        });
        if (r.status === 429) {
          const j = await r.json().catch(() => ({}));
          const retryAfter = Math.max(1, Number(j?.parameters?.retry_after || 5));
          if (item.tries < 8) {
            item.tries++;
            tgQ.unshift(item);
          }
          console.warn(`[Telegram] Лимит запросов (429), повтор через ${retryAfter + 1}с (попытка ${item.tries})`);
          await __srvCtx.sleep((retryAfter + 1) * 1e3);
          continue;
        }
        if (r.status === 403 || r.status === 401) {
          const errText = await r.text().catch(() => "");
          let desc = "Forbidden: bot is not a member of the channel chat";
          try {
            const parsed = JSON.parse(errText);
            if (parsed.description) desc = parsed.description;
          } catch {
          }
          tgLastStatus = { ok: false, status: r.status, error: desc, at: (new Date()).toISOString() };
          tgCooldownUntil = Date.now() + 6e4;
          if (item.tries < 2) {
            item.tries++;
            tgQ.unshift(item);
          }
          console.warn(`[Telegram] Бот не может отправлять сообщения в ${chat} (${desc}). Пауза 60с.`);
          break;
        }
        if (!r.ok) {
          const errText = await r.text().catch(() => "");
          let desc = errText;
          try {
            const parsed = JSON.parse(errText);
            if (parsed.description) desc = parsed.description;
          } catch {
          }
          tgLastStatus = { ok: false, status: r.status, error: desc, at: (new Date()).toISOString() };
          console.warn(`[Telegram Warning ${r.status}]: ${desc}`);
          if (errText.includes("can't parse entities")) {
            const plain = item.text.replace(/<[^>]+>/g, "");
            const rPlain = await fetch(url, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                chat_id: chat,
                text: plain,
                disable_web_page_preview: true
              }),
              signal: AbortSignal.timeout(15e3)
            }).catch(() => null);
            if (rPlain?.ok) {
              sentOk = true;
              tgSentTimestamps.push(Date.now());
              tgLastStatus = { ok: true, at: (new Date()).toISOString() };
            }
          } else if ((r.status >= 500 || r.status === 408) && item.tries < 4) {
            item.tries++;
            tgQ.unshift(item);
            await __srvCtx.sleep(Math.min(20e3, item.tries * 3e3));
            continue;
          }
        } else {
          sentOk = true;
          tgSentTimestamps.push(Date.now());
          tgLastStatus = { ok: true, at: (new Date()).toISOString() };
        }
      } catch (err: any) {
        console.warn("[Telegram Network Notice]:", err?.message || err);
        if (item.tries < 4) {
          item.tries++;
          tgQ.unshift(item);
          await __srvCtx.sleep(Math.min(20e3, item.tries * 2500));
          continue;
        }
      }
      const spacingMs = tgQ.length > 8 ? 3100 : sentOk ? 1150 : 800;
      await __srvCtx.sleep(spacingMs);
    }
  } finally {
    tgBusy = false;
    if (tgQ.length > 0 && Date.now() >= tgCooldownUntil) {
      setTimeout(() => { void tgPump(); }, 1000);
    }
  }
}
function tgEvent(f, e) {
  if (!e) return;
  const evType = String(e.type || "");
  if (evType.startsWith("pen_shootout") && f?.status !== "live") return;
  const icon = __srvCtx.TGI[e.type] || "\u26A1";
  const hName = __srvCtx.esc(__srvCtx.sideDisplayName(f, "home"));
  const aName = __srvCtx.esc(__srvCtx.sideDisplayName(f, "away"));
  const score = e.score ? `${e.score[0]}:${e.score[1]}` : `${f.hg ?? 0}:${f.ag ?? 0}`;
  const pre = typeof e.min === "number" && e.min < 0;
  const minute = pre ? "\u0434\u043E \u043C\u0430\u0442\u0447\u0430" : e.min !== void 0 && e.min !== null ? `${e.min}'` : "";
  const text = __srvCtx.esc(e.text || "");
  if (!text && !["kickoff", "halftime", "fulltime"].includes(e.type)) return;
  let title = "";
  if (evType === "pen_shootout_start") {
    f.tgShootoutSent = true;
    title = `🥅 <b>СЕРИЯ ПЕНАЛЬТИ! ${hName} — ${aName}</b>`;
  } else if (evType === "pen_shootout_goal" || evType === "pen_shootout_save" || evType === "pen_shootout_miss") {
    f.tgShootoutSent = true;
    const kickIcon = evType === "pen_shootout_goal" ? "✅" : evType === "pen_shootout_save" ? "🧤" : "❌";
    const verdict = evType === "pen_shootout_goal" ? "ГОЛ!" : evType === "pen_shootout_save" ? "СЕЙВ ВРАТАРЯ!" : "ПРОМАХ!";
    const kickLbl = e.penKickLabel ? __srvCtx.esc(e.penKickLabel) : "Серия";
    const ps = Array.isArray(e.penScore) ? ` · серия ${e.penScore[0]}:${e.penScore[1]}` : "";
    title = `${kickIcon} <b>${kickLbl}: ${verdict} ${hName} — ${aName}${ps}</b>`;
  } else if (e.type === "goal" || e.type === "own_goal") {
    title = `\u26BD <b>\u0413\u041E\u041B! ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "penalty") {
    title = `\u{1F3AF} <b>\u041F\u0415\u041D\u0410\u041B\u042C\u0422\u0418! ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "penalty_miss") {
    title = `\u274C <b>\u041D\u0415\u0417\u0410\u0411\u0418\u0422\u042B\u0419 \u041F\u0415\u041D\u0410\u041B\u042C\u0422\u0418! ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "red" || e.type === "second_yellow") {
    title = `\u{1F7E5} <b>\u0423\u0414\u0410\u041B\u0415\u041D\u0418\u0415! ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "yellow") {
    title = `\u{1F7E8} <b>\u0416\u0401\u041B\u0422\u0410\u042F \u041A\u0410\u0420\u0422\u041E\u0427\u041A\u0410: ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "var") {
    title = `\u{1F4FA} <b>VAR: ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "injury") {
    title = `\u{1F691} <b>\u0422\u0420\u0410\u0412\u041C\u0410: ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "sub") {
    title = `\u{1F501} <b>\u0417\u0410\u041C\u0415\u041D\u0410: ${hName} ${score} ${aName}</b> (${minute})`;
  } else if (e.type === "halftime") {
    title = `\u23F8 <b>\u041F\u0435\u0440\u0435\u0440\u044B\u0432: ${hName} ${score} ${aName}</b>`;
  } else if (e.type === "kickoff") {
    title = `\u25B6\uFE0F <b>\u041C\u0430\u0442\u0447 \u043D\u0430\u0447\u0430\u043B\u0441\u044F! ${hName} 0:0 ${aName}</b> (${minute || "1'"})`;
  } else if (e.type === "fulltime") {
    title = `\u{1F3C1} <b>\u041C\u0430\u0442\u0447 \u043E\u043A\u043E\u043D\u0447\u0435\u043D: ${hName} ${score} ${aName}</b>`;
  } else {
    title = `${icon} <b>${hName} ${score} ${aName}</b> \xB7 <b>${minute}</b>`;
  }
  const isMotKey = __srvCtx.getMatchOfTheTourInfo(f).isMatchOfTheTour && ["goal", "own_goal", "penalty", "red", "second_yellow", "kickoff", "halftime", "fulltime", "pen_shootout_start", "pen_shootout_goal"].includes(e.type);
  const motEvTag = isMotKey ? "⭐ <i>Матч тура</i>\n" : "";
  const personTag = e.person ? `\n👔 <b>${__srvCtx.esc(e.person)}</b> (${e.role === "head" ? "главный тренер" : "тренерский штаб"})` : "";
  const benchTag = e.benchCard ? `\n💺 <i>Со скамейки запасных</i>` : "";
  const body = `${personTag}${benchTag}${text ? `\n${text}` : ""}`;
  const closedPrefix = __srvCtx.isClosedFriendly(f) ? "🔒 " : "";
  tgMatchBroadcast(f, f?.comp || "rpl", `${closedPrefix}${motEvTag}${body ? `${title}${body}` : title}`, { ruleKey: "liveMatchEvents", kind: "liveMatchEvents" });
}
function buildMatchInterviewTgMessages(f: any, m: any, stage: "preMatch" | "halftime" | "postMatch"): string[] {
  if (!f || !m) return [];
  const rawH = __srvCtx.sideDisplayName(f, "home");
  const rawA = __srvCtx.sideDisplayName(f, "away");
  const HName = rawH && rawH !== "?" ? rawH : (m?.ctx?.sides?.home?.name || rawH || "Хозяева");
  const AName = rawA && rawA !== "?" ? rawA : (m?.ctx?.sides?.away?.name || rawA || "Гости");
  if (!m.interviews || m.interviews.source !== "ai") {
    return [];
  }
  const iv = m.interviews;
  if (!iv) return [];

  const fmtTgQa = (item: any, maxItems = 4) => {
    const qa = __srvCtx.normalizeQaList(item?.qa, 1, maxItems);
    if (qa.length) {
      return qa.map((x) => `❓ <b>${__srvCtx.esc(x.question)}</b>\n<i>«${__srvCtx.esc(x.answer)}»</i>`).join("\n");
    }
    const q = String(item?.quote || "").trim();
    return q ? `<i>«${__srvCtx.esc(q)}»</i>` : "";
  };

  if (stage === "preMatch") {
    const pre = iv.preMatch;
    if (!pre) return [];
    const blocks: string[] = [];
    for (const side of ["home", "away"] as const) {
      const item = pre[side];
      const body = fmtTgQa(item, 4);
      if (!body) continue;
      const cName = String(item?.coachName || (side === "home" ? __srvCtx.getCoachForTeam(f.home)?.name : __srvCtx.getCoachForTeam(f.away)?.name) || "Главный тренер").trim();
      const tName = String(item?.teamName || (side === "home" ? HName : AName)).trim();
      blocks.push(`👔 <b>${__srvCtx.esc(cName)}</b> («${__srvCtx.esc(tName)}»):\n${body}`);
    }
    if (!blocks.length) return [];
    return [`🎙 <b>Предматчевое флеш-интервью · ${__srvCtx.esc(HName)} — ${__srvCtx.esc(AName)}</b>\n\n${blocks.join("\n\n")}`];
  }

  if (stage === "halftime") {
    const ht = iv.halftime;
    if (!ht) return [];
    __srvCtx.ensureDistinctHalftimeSides(ht);
    const htScore = Array.isArray(ht.htScore) && ht.htScore.length >= 2
      ? `${Number(ht.htScore[0]) || 0}:${Number(ht.htScore[1]) || 0}`
      : `${Number(f.hg ?? 0)}:${Number(f.ag ?? 0)}`;
    const blocks: string[] = [];
    for (const side of ["home", "away"] as const) {
      const item = ht[side];
      const body = fmtTgQa(item, 4);
      if (!body) continue;
      const pName = String(item?.playerName || "Игрок").trim();
      const pos = String(item?.pos || "").trim();
      const tName = String(side === "home" ? HName : AName).trim();
      blocks.push(`🗣 <b>${__srvCtx.esc(pName)}</b> (${pos ? `${__srvCtx.esc(pos)}, ` : ""}«${__srvCtx.esc(tName)}»):\n${body}`);
    }
    if (!blocks.length) return [];
    return [`🎙 <b>Интервью в перерыве · ${__srvCtx.esc(HName)} ${htScore} ${__srvCtx.esc(AName)}</b>\n\n${blocks.join("\n\n")}`];
  }

  if (stage === "postMatch") {
    const post = iv.postMatch;
    const blocks: string[] = [];
    if (post) {
      for (const side of ["home", "away"] as const) {
        const item = post[side];
        const body = fmtTgQa(item, 4);
        if (!body) continue;
        const cName = String(item?.coachName || (side === "home" ? __srvCtx.getCoachForTeam(f.home)?.name : __srvCtx.getCoachForTeam(f.away)?.name) || "Главный тренер").trim();
        const tName = String(item?.teamName || (side === "home" ? HName : AName)).trim();
        blocks.push(`👔 <b>${__srvCtx.esc(cName)}</b> («${__srvCtx.esc(tName)}»):\n${body}`);
      }
    }
    const motm = iv.motm || (m.motm ? {
      playerName: m.motm.name,
      pos: m.motm.pos,
      teamName: m.motm.teamName,
      headline: m.motm.headline,
      quote: m.motm.interview?.quote,
      qa: m.motm.interview?.qa
    } : null);
    if (motm && (motm.qa?.length || motm.quote || motm.headline)) {
      const mLines: string[] = [];
      const mName = String(motm.playerName || "Игрок матча").trim();
      const mPos = String(motm.pos || "").trim();
      const mTeam = String(motm.teamName || HName).trim();
      mLines.push(`⭐ <b>Лучший игрок матча — ${__srvCtx.esc(mName)}</b> (${mPos ? `${__srvCtx.esc(mPos)}, ` : ""}«${__srvCtx.esc(mTeam)}»)`);
      if (motm.headline) mLines.push(`<b>«${__srvCtx.esc(String(motm.headline).trim())}»</b>`);
      const mBody = fmtTgQa(motm, 4);
      if (mBody) mLines.push(mBody);
      blocks.push(mLines.join("\n"));
    }
    if (!blocks.length) return [];
    return [`🎙 <b>Послематчевое флеш-интервью · ${__srvCtx.esc(HName)} ${Number(f.hg ?? 0)}:${Number(f.ag ?? 0)} ${__srvCtx.esc(AName)}</b>\n\n${blocks.join("\n\n")}`];
  }

  return [];
}
function tgSendMatchInterviews(f: any, m: any, stage: "preMatch" | "halftime" | "postMatch"): boolean {
  if (!f || !m) return false;
  f.tgInterviewsSent ||= {};
  if (f.tgInterviewsSent[stage]) return false;
  const msgs = buildMatchInterviewTgMessages(f, m, stage);
  if (!msgs.length) return false;
  f.tgInterviewsSent[stage] = true;
  const closedPrefix = __srvCtx.isClosedFriendly(f) ? "🔒 " : "";
  for (const msg of msgs) {
    tgMatchBroadcast(f, f?.comp || "rpl", `${closedPrefix}${msg}`, { ruleKey: "liveMatchEvents", kind: "interview" });
  }
  return true;
}
function tgNotifyTransfer(t: any, p?: any, pSwap?: any) {
  if (!t) return;
  const { primary, extra } = __srvCtx.resolveCompsForTransfer(t);
  const sendTr = (msg: string) => tgComp(primary, msg, { ruleKey: "transfersAndNews", extraComps: extra, kind: "transfer", onlyMatchTv: true });
  const pName = __srvCtx.esc(t.playerName || p?.name || "Игрок");
  const pos = __srvCtx.esc(t.pos || p?.pos || "");
  const posStr = pos ? ` (${pos})` : "";
  const fromName = __srvCtx.esc(t.fromName || (t.from ? __srvCtx.tn(t.from) : "Свободный агент"));
  const toName = __srvCtx.esc(t.toName || (t.to ? __srvCtx.tn(t.to) : "Клуб"));
  const fee = t.fee ? String(t.fee) : "";
  const feeAmt = __srvCtx.resolveSafeFeeAmount(t);
  const untilStr = t.loanUntil ? ` до ${__srvCtx.esc(__srvCtx.ruDateStr(t.loanUntil))}` : "";
  const commentText = __srvCtx.ensureTransferComment(t, p, pSwap);
  const commentLine = commentText ? `\n💬 <i>${__srvCtx.esc(commentText)}</i>` : "";
  const sellOnStr = Number(t.sellOnPercent) > 0 ? `\n📊 Пункт о перепродаже (Sell-on): <b>${Number(t.sellOnPercent)}%</b>` : "";
  const siteLink = __srvCtx.db?.settings?.siteUrl ? `\n${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}/#/transfers` : "";

  if (t.type === "release") {
    const feeNote = Number(t.terminationFee) > 0 ? ` (списание со счёта: €${Number(t.terminationFee).toLocaleString("ru-RU")} / €0,1 млн)` : "";
    sendTr(`📄 <b>Расторжение контракта</b>\n<b>${pName}</b>${posStr} покидает «${fromName}» и становится свободным агентом${feeNote}.${commentLine}${siteLink}`);
    return;
  }
  if (t.type === "exchange") {
    const swapName = __srvCtx.esc(t.exchangePlayerName || pSwap?.name || "игрок");
    const extraFee = feeAmt > 0 && fee ? ` + доплата <b>${__srvCtx.esc(fee)}</b>` : "";
    sendTr(`🔄 <b>Официальный обмен игроками!</b>\n<b>${pName}</b>${posStr} переходит из «${fromName}» в «${toName}», а в обратном направлении отправляется <b>${swapName}</b>${extraFee}.${commentLine}${sellOnStr}${siteLink}`);
    return;
  }
  if (t.type === "loan_mandatory_rpl" || t.mandatoryBuyout || t.mandatoryBuyoutOnRplRetention) {
    const buyout = __srvCtx.esc(t.buyoutFee || fee || "€8.0M");
    const cond = t.loanCondition ? ` при условии: «${__srvCtx.esc(t.loanCondition)}»` : "";
    const foreignTag = t.isForeign ? " (из-за рубежа)" : "";
    sendTr(`📝 <b>Аренда с обязательным выкупом${foreignTag}!</b>\n<b>${pName}</b>${posStr} переходит из «${fromName}» в «${toName}»${untilStr}.\n💶 Обязательный выкуп: <b>${buyout}</b>${cond}.${commentLine}${sellOnStr}${siteLink}`);
    return;
  }
  if (t.type === "loan") {
    const foreignTag = t.isForeign ? (t.to ? " (из-за рубежа)" : " (за рубеж)") : "";
    const feeTxt = feeAmt > 0 && fee ? ` · Плата за аренду: <b>${__srvCtx.esc(fee)}</b>` : "";
    sendTr(`📝 <b>Официальная аренда${foreignTag}!</b>\n<b>${pName}</b>${posStr} переходит из «${fromName}» в «${toName}»${untilStr}${feeTxt}.${commentLine}${sellOnStr}${siteLink}`);
    return;
  }
  if (t.type === "free_agent") {
    sendTr(`✍️ <b>Подписание свободного агента!</b>\n<b>${pName}</b>${posStr} подписал контракт с клубом «${toName}».${commentLine}${siteLink}`);
    return;
  }
  if (t.isForeign && !t.to) {
    sendTr(`✈️ <b>Трансфер за рубеж оформлен!</b>\n<b>${pName}</b>${posStr} покидает «${fromName}» и переходит в «${toName}»${t.buyerCountry ? ` (${__srvCtx.esc(t.buyerCountry)})` : ""}${fee ? ` за <b>${__srvCtx.esc(fee)}</b>` : ""}.${commentLine}${siteLink}`);
    return;
  }
  const foreignIn = t.isForeign ? " из зарубежного клуба" : "";
  const feePart = feeAmt > 0 && fee ? ` за <b>${__srvCtx.esc(fee)}</b>` : (fee && fee !== "€0" ? ` (${__srvCtx.esc(fee)})` : "");
  sendTr(`🤝 <b>Официальный трансфер${foreignIn}!</b>\n<b>${pName}</b>${posStr} переходит из «${fromName}» в «${toName}»${feePart}.${commentLine}${sellOnStr}${siteLink}`);
}
function buildTransferOfferTgMessage(offer: any): string {
  if (!offer) return "";
  const pName = __srvCtx.esc(offer.playerName || "Игрок");
  const pos = __srvCtx.esc(offer.pos || "");
  const posStr = pos ? ` (${pos})` : "";
  const isEuroReq = !!(offer.clubId && (offer.fromClub !== undefined || offer.transferType));
  const fromRaw = offer.fromName || offer.fromClub || (offer.from ? __srvCtx.tn(offer.from) : "Свободный агент");
  const toRaw = offer.toName || offer.clubName || (offer.to ? __srvCtx.tn(offer.to) : "Клуб");
  const fromName = __srvCtx.esc(fromRaw);
  const toName = __srvCtx.esc(toRaw);
  const fee = offer.fee ? String(offer.fee) : "";
  const feeAmt = offer.feeAmount !== undefined && offer.feeAmount !== null
    ? (Number(offer.feeAmount) || 0)
    : __srvCtx.resolveSafeFeeAmount(offer);
  const kind = String(offer.type || offer.transferType || "transfer");
  const isMandatory = kind === "loan_mandatory_rpl" || !!offer.mandatoryBuyout || !!offer.mandatoryBuyoutOnRplRetention;
  const isLoan = !isMandatory && kind.includes("loan");
  const untilStr = offer.loanUntil ? ` до ${__srvCtx.esc(__srvCtx.ruDateStr(offer.loanUntil))}` : "";
  const sellOnStr = Number(offer.sellOnPercent) > 0 ? `\n📊 Пункт о перепродаже (Sell-on): <b>${Number(offer.sellOnPercent)}%</b>` : "";
  const noteRaw = typeof offer.note === "string" ? offer.note.trim().slice(0, 260) : "";
  const noteLine = noteRaw ? `\n💬 <i>${__srvCtx.esc(noteRaw)}</i>` : "";
  const siteLink = __srvCtx.db?.settings?.siteUrl ? `\n${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}/#/transfers` : "";

  if (kind === "free_agent" || offer.isFreeAgent) {
    return `📨 <b>Предложение о подписании свободного агента!</b>\nКлуб «${toName}» подал заявку на игрока <b>${pName}</b>${posStr} (${fromName}).\n⏳ Ожидает одобрения администратора лиги.${noteLine}${siteLink}`;
  }
  if (offer.isForeign && !offer.to) {
    const dealDesc = isLoan ? "аренду" : isMandatory ? "аренду с обязательным выкупом" : "трансфер";
    return `🌍 <b>Новое предложение о трансфере из-за рубежа!</b>\nКлуб «${toName}»${offer.buyerCountry ? ` (${__srvCtx.esc(offer.buyerCountry)})` : ""} предлагает ${dealDesc} за <b>${pName}</b>${posStr} («${fromName}»)${fee ? ` на сумму <b>${__srvCtx.esc(fee)}</b>` : ""}.\n⏳ Ожидает ответа клуба «${fromName}».${noteLine}${siteLink}`;
  }
  if (isEuroReq) {
    const natStr = offer.nationality ? ` (${__srvCtx.esc(offer.nationality)})` : "";
    if (isMandatory) {
      const buyout = __srvCtx.esc(offer.buyoutFee || fee || "€1.0M");
      const cond = offer.loanCondition ? ` при условии: «${__srvCtx.esc(offer.loanCondition)}»` : "";
      const feeTxt = feeAmt > 0 && fee ? ` (${__srvCtx.esc(fee)})` : "";
      return `📨 <b>Новое предложение о трансфере из-за рубежа!</b>\nКлуб «${toName}» предлагает аренду с обязательным выкупом за <b>${pName}</b>${posStr}${natStr} из «${fromName}»${untilStr}${feeTxt}.\n💶 Обязательный выкуп: <b>${buyout}</b>${cond}.\n⏳ Ожидает рассмотрения администратором.${sellOnStr}${noteLine}${siteLink}`;
    }
    if (isLoan) {
      const feeTxt = feeAmt > 0 && fee ? ` за <b>${__srvCtx.esc(fee)}</b>` : "";
      return `📨 <b>Новое предложение об аренде из-за рубежа!</b>\nКлуб «${toName}» предлагает арендовать <b>${pName}</b>${posStr}${natStr} из «${fromName}»${untilStr}${feeTxt}.\n⏳ Ожидает рассмотрения администратором.${sellOnStr}${noteLine}${siteLink}`;
    }
    return `📨 <b>Новое предложение о трансфере из-за рубежа!</b>\nКлуб «${toName}» хочет приобрести <b>${pName}</b>${posStr}${natStr} из «${fromName}»${fee ? ` за <b>${__srvCtx.esc(fee)}</b>` : ""}.\n⏳ Ожидает рассмотрения администратором.${sellOnStr}${noteLine}${siteLink}`;
  }
  if (kind === "exchange") {
    const swapName = __srvCtx.esc(offer.exchangePlayerName || "игрока");
    const extraFee = feeAmt > 0 && fee ? ` + доплата <b>${__srvCtx.esc(fee)}</b>` : "";
    const statusLine = offer.isRplToRpl
      ? `Ожидает решения клуба «${fromName}» и администратора.`
      : "Ожидает решения администратора.";
    return `🔄 <b>Новое предложение об обмене!</b>\nКлуб «${toName}» предлагает «${fromName}» обмен: <b>${pName}</b>${posStr} ⇄ <b>${swapName}</b>${extraFee}.\n⏳ ${statusLine}${sellOnStr}${noteLine}${siteLink}`;
  }
  if (isMandatory) {
    const buyout = __srvCtx.esc(offer.buyoutFee || fee || "€1.0M");
    const cond = offer.loanCondition ? ` при условии: «${__srvCtx.esc(offer.loanCondition)}»` : "";
    const feeTxt = feeAmt > 0 && fee ? ` (${__srvCtx.esc(fee)})` : "";
    const statusLine = offer.adminApproval === "approved" && offer.clubApproval === "pending"
      ? `Ожидает решения клуба «${fromName}».`
      : offer.isRplToRpl
        ? `Ожидает согласия клуба «${fromName}» и администратора.`
        : "Ожидает решения администратора.";
    return `📨 <b>Новое предложение об аренде с обязательным выкупом!</b>\nКлуб «${toName}» предлагает за <b>${pName}</b>${posStr} («${fromName}») аренду${untilStr}${feeTxt}.\n💶 Обязательный выкуп: <b>${buyout}</b>${cond}.\n⏳ ${statusLine}${sellOnStr}${noteLine}${siteLink}`;
  }
  if (isLoan) {
    const feeTxt = feeAmt > 0 && fee ? ` за <b>${__srvCtx.esc(fee)}</b>` : "";
    const statusLine = offer.adminApproval === "approved" && offer.clubApproval === "pending"
      ? `Ожидает решения клуба «${fromName}».`
      : offer.isRplToRpl
        ? `Ожидает согласия клуба «${fromName}» и администратора.`
        : "Ожидает решения администратора.";
    return `📨 <b>Новое предложение об аренде!</b>\nКлуб «${toName}» предлагает арендовать <b>${pName}</b>${posStr} у «${fromName}»${untilStr}${feeTxt}.\n⏳ ${statusLine}${sellOnStr}${noteLine}${siteLink}`;
  }
  const feePart = feeAmt > 0 && fee ? ` на сумму <b>${__srvCtx.esc(fee)}</b>` : (fee && fee !== "€0" ? ` (${__srvCtx.esc(fee)})` : "");
  const statusLine = offer.adminApproval === "approved" && offer.clubApproval === "pending"
    ? `Ожидает решения клуба «${fromName}».`
    : offer.isRplToRpl
      ? `Ожидает согласия клуба «${fromName}» и администратора.`
      : "Ожидает решения администратора.";
  return `📨 <b>Новое предложение о трансфере!</b>\nКлуб «${toName}» сделал предложение по игроку <b>${pName}</b>${posStr} («${fromName}»)${feePart}.\n⏳ ${statusLine}${sellOnStr}${noteLine}${siteLink}`;
}
function tgNotifyTransferOffer(offer: any) {
  const msg = buildTransferOfferTgMessage(offer);
  if (msg) {
    const { primary, extra } = __srvCtx.resolveCompsForTransfer(offer);
    tgComp(primary, msg, { ruleKey: "transfersAndNews", extraComps: extra, kind: "transfer_offer", onlyMatchTv: true });
  }
}
__srvCtx.app.get("/api/admin/ai-history", __srvCtx.admin, async (req, res) => {
  if (__srvCtx.pgActive && !__srvCtx.aiHistoryLoadedFromPg) {
    try {
      const fromPg = await __srvCtx.pgLoadAiHistory(50);
      const mem = Array.isArray(__srvCtx.db.aiHistory) ? __srvCtx.db.aiHistory : [];
      const seen = new Set(mem.map((x: any) => x?.id).filter(Boolean));
      const merged = [...mem];
      for (const item of fromPg) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      merged.sort((a: any, b: any) => (Number(b?.ts) || 0) - (Number(a?.ts) || 0));
      if (merged.length > 50) merged.length = 50;
      __srvCtx.db.aiHistory = merged;
      __srvCtx.aiHistoryLoadedFromPg = true;
    } catch (e: any) {
      console.error("PostgreSQL: загрузка ai_history:", e?.message || e);
    }
  }
  const history = __srvCtx.db.aiHistory || [];
  const q = __srvCtx.norm(req.query.q || "");
  const task = String(req.query.task || "").trim();
  const status = String(req.query.status || "").trim();
  const provider = String(req.query.provider || "").trim();

  let filtered = history;
  if (q) {
    filtered = filtered.filter(item =>
      __srvCtx.norm(item.userPrompt).includes(q) ||
      __srvCtx.norm(item.systemPrompt).includes(q) ||
      __srvCtx.norm(item.response).includes(q) ||
      __srvCtx.norm(item.task).includes(q) ||
      (item.err && __srvCtx.norm(item.err).includes(q))
    );
  }
  if (task) {
    filtered = filtered.filter(item => item.task === task);
  }
  if (status === "ok") {
    filtered = filtered.filter(item => item.ok);
  } else if (status === "error") {
    filtered = filtered.filter(item => !item.ok);
  }
  if (provider) {
    filtered = filtered.filter(item => item.provider === provider);
  }

  const total = history.length;
  const okCount = history.filter(i => i.ok).length;
  const errCount = history.filter(i => !i.ok).length;
  const avgMs = history.length ? Math.round(history.reduce((acc, i) => acc + (i.ms || 0), 0) / history.length) : 0;

  const limit = Math.min(200, Math.max(10, parseInt(req.query.limit, 10) || 100));
  const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);

  res.json({
    ok: 1,
    total,
    filteredTotal: filtered.length,
    stats: { total, ok: okCount, errors: errCount, avgMs },
    items: filtered.slice(offset, offset + limit),
    tasks: [...new Set(history.map(i => i.task).filter(Boolean))]
  });
});
__srvCtx.app.post("/api/admin/ai-history/clear", __srvCtx.admin, async (req, res) => {
  __srvCtx.db.aiHistory = [];
  __srvCtx.aiHistoryLoadedFromPg = true;
  await __srvCtx.pgClearAiHistory();
  __srvCtx.save("aiHistory");
  res.json({ ok: 1, message: "История запросов к ИИ очищена" });
});
function buildAdminAiStatusPayload() {
  __srvCtx.syncSecretsFromDisk();
  const now = Date.now();
  const keysMeta = getGeminiKeysWithMeta();
  const activeModel = getGeminiModel();
  const proxyUrl = workerBase();

  let readyKeys = 0;
  let coolingKeys = 0;
  let invalidKeys = 0;
  let totalRpdToday = 0;
  let totalTokensToday = 0;
  let totalOkToday = 0;
  let totalErrorsToday = 0;
  let totalRateLimitsToday = 0;
  let totalLatencySum = 0;
  let totalLatencyCount = 0;

  const keysOut = keysMeta.map((km, idx) => {
    const st = __srvCtx.ensureKeyStat(km.key);
    const kc = __srvCtx.getCooldownEntry(km.key, activeModel, now);
    const kcUntil = __srvCtx.getCooldownUntil(kc);
    const keyBlocked = !!kc && kcUntil > now;

    let status = "ready";
    let cooldownRemainingSec = 0;
    if (keyBlocked) {
      cooldownRemainingSec = Math.ceil((kcUntil - now) / 1000);
      if (kc?.authInvalid) {
        status = "auth_error";
        invalidKeys++;
      } else {
        status = kc?.daily ? "daily_limit" : "cooling";
        coolingKeys++;
      }
    } else {
      readyKeys++;
    }

    totalRpdToday += st.todayRequests;
    totalTokensToday += st.todayTotalTokens;
    totalOkToday += st.todayOk;
    totalErrorsToday += st.todayErrors;
    totalRateLimitsToday += st.todayRateLimits;
    totalLatencySum += st.totalLatencyMs;
    totalLatencyCount += st.latencySamples;

    return {
      index: idx + 1,
      keyId: km.keyId,
      tail: km.tail,
      source: km.source,
      status,
      cooldownRemainingSec,
      rpdToday: st.todayRequests,
      okToday: st.todayOk,
      errorsToday: st.todayErrors,
      rateLimitsToday: st.todayRateLimits,
      promptTokensToday: st.todayPromptTokens,
      outputTokensToday: st.todayOutputTokens,
      thoughtTokensToday: st.todayThoughtTokens,
      tokensToday: st.todayTotalTokens,
      avgMs: st.latencySamples ? Math.round(st.totalLatencyMs / st.latencySamples) : 0,
      lastUsedAt: st.lastUsedAt,
      lastOkAt: st.lastOkAt,
      lastErrorAt: st.lastErrorAt,
      lastError: st.lastErrorMsg,
      lastErrorStatus: st.lastErrorStatus
    };
  });

  return {
    ok: 1,
    today: __srvCtx.aiTodayStr(),
    models: {
      primary: activeModel,
      effective: getEffectiveGeminiModel(now),
      presets: __srvCtx.GEMINI_PRESET_MODELS,
      mistral: __srvCtx.HARDCODED.mistralKeys.length || process.env.MISTRAL_API_KEY ? getEffectiveMistralModel(now) : "",
      mistralPrimary: __srvCtx.HARDCODED.mistralModel,
      mistralFallback: __srvCtx.HARDCODED.mistralFallbackModel,
      mistralUsingFallback: isMistralUsingFallback(now),
      openrouter: __srvCtx.HARDCODED.openrouterKeys.length || process.env.OPENROUTER_API_KEY ? __srvCtx.HARDCODED.openrouterModel : ""
    },
    database: {
      active: __srvCtx.pgActive,
      configured: !!__srvCtx.HARDCODED.databaseUrl,
      maskedUrl: __srvCtx.maskDatabaseUrl(__srvCtx.HARDCODED.databaseUrl),
      error: __srvCtx.pgLastError
    },
    proxy: {
      active: !!proxyUrl,
      workerUrl: proxyUrl,
      hasWorkerSecret: !!__srvCtx.HARDCODED.workerSecret
    },
    appConfig: {
      maxAiCalls: Number(__srvCtx.db.settings.maxAiCalls || 12),
      aiParallel: Number(__srvCtx.db.settings.aiParallel || 2),
      aiLeadSec: Number(__srvCtx.db.settings.aiLeadSec ?? 240),
      chunks: 2,
      grounding: !!__srvCtx.db.settings.grounding,
      auto: !!__srvCtx.db.settings.auto,
      interviewLimit: 3
    },
    summary: {
      totalKeys: keysOut.length,
      readyKeys,
      coolingKeys,
      invalidKeys,
      rpdToday: totalRpdToday,
      tokensToday: totalTokensToday,
      okToday: totalOkToday,
      errorsToday: totalErrorsToday,
      rateLimitsToday: totalRateLimitsToday,
      avgMs: totalLatencyCount ? Math.round(totalLatencySum / totalLatencyCount) : 0,
      successRate: totalRpdToday ? Math.round((totalOkToday / totalRpdToday) * 100) : 100
    },
    keys: keysOut,
    recentLog: (__srvCtx.db.llmlog || []).slice(-30).reverse()
  };
}
__srvCtx.app.get("/api/admin/ai-status", __srvCtx.admin, (_req, res) => {
  res.json(buildAdminAiStatusPayload());
});
__srvCtx.app.post("/api/admin/ai/settings", __srvCtx.admin, (req, res) => {
  const b = req.body || {};
  const secUpdates: Record<string, any> = {};
  if (typeof b.primaryModel === "string") {
    secUpdates.geminiModel = resolveGeminiModel(b.primaryModel.trim() || __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL);
  }
  if (typeof b.workerUrl === "string") {
    secUpdates.workerUrl = normalizeWorkerUrl(b.workerUrl);
  }
  if (b.clearWorkerSecret) {
    secUpdates.workerSecret = "";
  } else if (typeof b.workerSecret === "string") {
    const ws = b.workerSecret.trim();
    if (ws && !ws.includes("\u2022")) secUpdates.workerSecret = ws;
  }
  for (const k of ["maxAiCalls", "aiParallel"]) {
    if (b[k] !== void 0 && +b[k] > 0) __srvCtx.db.settings[k] = +b[k];
  }
  if (b.aiLeadSec !== void 0 && +b.aiLeadSec >= 0) __srvCtx.db.settings.aiLeadSec = Math.min(900, +b.aiLeadSec);
  if (b.chunks !== void 0) __srvCtx.db.settings.chunks = 2;
  if (b.grounding !== void 0) __srvCtx.db.settings.grounding = !!b.grounding;
  if (b.auto !== void 0) __srvCtx.db.settings.auto = !!b.auto;

  if (Object.keys(secUpdates).length > 0) {
    __srvCtx.saveSecretsFile(secUpdates);
  }
  __srvCtx.resetAllAiFailoverState();
  __srvCtx.save(["llmlog", "settings"]);
  if (__srvCtx.db.settings.auto) setTimeout(__srvCtx.runAutoStartTick, 50);
  res.json(buildAdminAiStatusPayload());
});
__srvCtx.app.post("/api/admin/ai/reset-cooldowns", __srvCtx.admin, (req, res) => {
  const keyId = String(req.body?.keyId || "").trim();
  if (!keyId) {
    __srvCtx.resetAllAiFailoverState();
    if (__srvCtx.clearStaleFixtureAiErrors()) __srvCtx.save("fixtures");
  } else {
    const match = getGeminiKeysWithMeta().find((k) => k.keyId === keyId);
    if (match) {
      __srvCtx.clearKeyCooldown(match.key);
    }
    __srvCtx.geminiFailStreak = 0;
  }
  res.json(buildAdminAiStatusPayload());
});
__srvCtx.app.post("/api/admin/ai/test-key", __srvCtx.admin, async (req, res) => {
  const keyId = String(req.body?.keyId || "").trim();
  const model = resolveGeminiModel(req.body?.model || getGeminiModel());
  const allMeta = getGeminiKeysWithMeta();
  const targets = keyId ? allMeta.filter((k) => k.keyId === keyId) : allMeta;
  if (!targets.length) {
    return __srvCtx.fail(res, "Ключи Gemini не найдены");
  }
  const results = [];
  for (const km of targets) {
    const t0 = Date.now();
    const callOpts: any = { json: false, temp: 0.1, max: 64, grounded: false, timeoutMs: 30000 };
    try {
      const reply = await __srvCtx.callProv({ n: "gemini", id: `test_${km.keyId}`, key: km.key, model, max: 8192 }, "", "Ответь одним словом: ОК", callOpts);
      const elapsed = Date.now() - t0;
      const usage = callOpts._lastUsage || {};
      __srvCtx.clearKeyCooldown(km.key, model);
      __srvCtx.recordAiKeyAttempt(km.key, model, { ok: true, ms: elapsed, usage });
      __srvCtx.llog({ task: "admin_key_test", p: `gemini(${km.tail})`, model, ok: 1, ms: elapsed, tokens: usage.totalTokens || 0 });
      results.push({ keyId: km.keyId, tail: km.tail, model, ok: true, ms: elapsed, reply: String(reply || "").trim().slice(0, 60), usage });
    } catch (e: any) {
      const elapsed = Date.now() - t0;
      __srvCtx.recordAiKeyAttempt(km.key, model, { ok: false, ms: elapsed, errMsg: e?.message || String(e), status: e?.status || 0 });
      __srvCtx.llog({ task: "admin_key_test", p: `gemini(${km.tail})`, model, ok: 0, ms: elapsed, err: String(e?.message || e).slice(0, 160) });
      if (e?.authInvalid || e?.status === 401 || e?.status === 403 || e?.status === 429 || e?.status === 404 || e?.status >= 500 || e?.name === "AbortError") {
        __srvCtx.coolKey({ n: "gemini", key: km.key, model }, e, model);
      }
      results.push({ keyId: km.keyId, tail: km.tail, model, ok: false, ms: elapsed, status: e?.status || 0, error: String(e?.message || e).slice(0, 260) });
    }
  }
  res.json({ ok: 1, results, status: buildAdminAiStatusPayload() });
});
__srvCtx.app.post("/api/admin/telegram/test", __srvCtx.admin, async (req, res) => {
  const token = typeof req.body?.tgToken === "string" && !req.body.tgToken.includes("\u2022") && req.body.tgToken.trim() ? req.body.tgToken.trim() : tgToken();
  const rawChat = typeof req.body?.tgChat === "string" && req.body.tgChat.trim() ? req.body.tgChat.trim() : tgChat();
  const chat = normalizeTgChat(rawChat);
  if (!token) {
    return __srvCtx.fail(res, "\u0422\u043E\u043A\u0435\u043D \u0431\u043E\u0442\u0430 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D. \u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u043E\u043A\u0435\u043D Telegram-\u0431\u043E\u0442\u0430 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, 123456:ABC... \u043E\u0442 @BotFather)");
  }
  if (!chat) {
    return __srvCtx.fail(res, "\u0418\u043C\u044F \u0438\u043B\u0438 ID \u043A\u0430\u043D\u0430\u043B\u0430 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u044B. \u0412\u0432\u0435\u0434\u0438\u0442\u0435 @\u0438\u043C\u044F_\u043A\u0430\u043D\u0430\u043B\u0430 \u0438\u043B\u0438 \u0447\u0438\u0441\u043B\u043E\u0432\u043E\u0439 ID");
  }
  tgCooldownUntil = 0;
  try {
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text: `\u{1F3DF} <b>\u0412\u0438\u0440\u0442 \u0420\u041F\u041B</b>: \u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0441\u0432\u044F\u0437\u0438 \u0441 Telegram-\u043A\u0430\u043D\u0430\u043B\u043E\u043C \u043F\u0440\u043E\u0448\u043B\u0430 \u0443\u0441\u043F\u0435\u0448\u043D\u043E!

\u0412\u0441\u0435 \u043C\u0430\u0442\u0447\u0438 \u0438 \u0441\u043E\u0431\u044B\u0442\u0438\u044F \u0442\u0440\u0430\u043D\u0441\u043B\u0438\u0440\u0443\u044E\u0442\u0441\u044F \u0432 \u043A\u0430\u043D\u0430\u043B \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u043E\u043C \u0432\u0440\u0435\u043C\u0435\u043D\u0438.`,
        parse_mode: "HTML",
        disable_web_page_preview: true
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      const desc = data.description || `HTTP ${resp.status}`;
      let hint = "";
      if (resp.status === 403 || desc.includes("not a member") || desc.includes("Forbidden") || desc.includes("administrator")) {
        hint = ` \u0411\u043E\u0442 @RPLVIRT_bot \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D \u0432 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u044B \u043A\u0430\u043D\u0430\u043B\u0430 ${chat}. \u041F\u0435\u0440\u0435\u0439\u0434\u0438\u0442\u0435 \u0432 Telegram, \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043A\u0430\u043D\u0430\u043B ${chat} \u2192 \u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043A\u0430\u043D\u0430\u043B\u043E\u043C \u2192 \u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u044B \u2192 \u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430 \u2192 \u043D\u0430\u0439\u0434\u0438\u0442\u0435 @RPLVIRT_bot \u0438 \u0432\u044B\u0434\u0430\u0439\u0442\u0435 \u043F\u0440\u0430\u0432\u043E \xAB\u041F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u044F \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439\xBB.`;
        tgLastStatus = { ok: false, status: 403, error: desc, at: (/* @__PURE__ */ new Date()).toISOString() };
      } else if (desc.includes("chat not found")) {
        hint = " \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u043A\u0430\u043D\u0430\u043B\u0430 \u0438 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0431\u043E\u0442\u0430 \u0432 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u044B \u043A\u0430\u043D\u0430\u043B\u0430 \u0441 \u043F\u0440\u0430\u0432\u043E\u043C \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439.";
        tgLastStatus = { ok: false, status: 400, error: desc, at: (/* @__PURE__ */ new Date()).toISOString() };
      } else if (desc.includes("Unauthorized") || desc.includes("Not Found")) {
        hint = " \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0442\u043E\u043A\u0435\u043D\u0430 \u0431\u043E\u0442\u0430 Telegram.";
        tgLastStatus = { ok: false, status: 401, error: desc, at: (/* @__PURE__ */ new Date()).toISOString() };
      } else if (desc.includes("can't parse entities")) {
        hint = " \u041E\u0448\u0438\u0431\u043A\u0430 \u043F\u0430\u0440\u0441\u0438\u043D\u0433\u0430 \u0440\u0430\u0437\u043C\u0435\u0442\u043A\u0438.";
      }
      return __srvCtx.fail(res, `\u041E\u0448\u0438\u0431\u043A\u0430 Telegram: ${desc}.${hint}`);
    }
    tgLastStatus = { ok: true, at: (/* @__PURE__ */ new Date()).toISOString() };
    return res.json({ ok: 1, message: `\u0422\u0435\u0441\u0442\u043E\u0432\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u0432 Telegram-\u043A\u0430\u043D\u0430\u043B ${chat}!` });
  } catch (err) {
    return __srvCtx.fail(res, `\u0421\u0435\u0442\u0435\u0432\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430 \u043F\u0440\u0438 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0435 \u0432 Telegram: ${err.message}`);
  }
});
__srvCtx.app.post("/api/admin/telegram/send-today", __srvCtx.admin, async (req, res) => {
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body?.date || "")) ? String(req.body.date) : __srvCtx.nowMskParts().dateStr;
  if (__srvCtx.channelsCtrl) {
    let count = 0;
    for (const c of ["rpl", "fnl", "cup", "national"]) {
      const items = __srvCtx.channelsCtrl.collectDailyItemsForComp(c, dateStr);
      if (items.length) {
        count += items.length;
        const pkg = await __srvCtx.channelsCtrl.buildPackage({ kind: "schedule", comp: c, date: dateStr });
        await __srvCtx.channelsCtrl.deliverNowToChannel("matchtv", { comp: c, kind: "schedule_0001", text: pkg.text, photoBuffer: pkg.photoBuffer, caption: pkg.caption });
        const own = c as "rpl" | "fnl" | "cup" | "national";
        const ownCreds = __srvCtx.channelsCtrl.resolveChannelCredentials(own);
        if (ownCreds.token && ownCreds.chatId) {
          await __srvCtx.channelsCtrl.deliverNowToChannel(own, { comp: c, kind: "schedule_0001", text: pkg.text, photoBuffer: pkg.photoBuffer, caption: pkg.caption });
        }
      }
    }
    return res.json({
      ok: 1,
      count,
      message: count > 0
        ? `Отправлено расписание на ${__srvCtx.ruDateStr(dateStr)} (${count} матчей) по каналам`
        : `На ${__srvCtx.ruDateStr(dateStr)} матчей РПЛ, ФНЛ, Кубка и Сборной не запланировано`
    });
  }
  const digest = __srvCtx.buildTodayMatchesTgMessage(dateStr);
  if (digest.count > 0 && digest.text) {
    tg(digest.text);
    return res.json({ ok: 1, count: digest.count, message: `Отправлено расписание на ${__srvCtx.ruDateStr(dateStr)} (${digest.count} матчей)` });
  }
  return res.json({ ok: 1, count: 0, message: `На ${__srvCtx.ruDateStr(dateStr)} матчей РПЛ и Кубка России не запланировано` });
});
function buildTelegramRecipientsList() {
  const byId = new Map<string, any>();
  const ensureRec = (rawId: any) => {
    const id = String(rawId || "").replace(/^tg_/, "").trim();
    if (!/^-?\d{4,20}$/.test(id)) return null;
    let rec = byId.get(id);
    if (!rec) {
      rec = {
        tgId: id,
        displayName: "",
        username: "",
        photoUrl: "",
        teamId: "",
        teamName: "",
        teamLogo: "",
        compName: "",
        roleLabel: "Пользователь",
        blockedBot: false,
        updatedAt: "",
        lastSeenAt: null as number | null,
        source: ""
      };
      byId.set(id, rec);
    }
    return rec;
  };

  for (const [key, u] of Object.entries(__srvCtx.db.telegramUsers || {}) as [string, any][]) {
    const rec = ensureRec(u?.tgId || key);
    if (!rec) continue;
    if (u?.displayName) rec.displayName = String(u.displayName);
    if (u?.username) rec.username = String(u.username).replace(/^@/, "");
    if (u?.photoUrl) rec.photoUrl = String(u.photoUrl);
    if (u?.blockedBot) rec.blockedBot = true;
    if (u?.updatedAt) rec.updatedAt = String(u.updatedAt);
    if (u?.source && !rec.source) rec.source = String(u.source);
  }

  for (const [key, tid] of Object.entries(__srvCtx.db.telegramClubLinks || {}) as [string, string][]) {
    const rec = ensureRec(key);
    if (!rec || !tid) continue;
    const t = __srvCtx.team(tid);
    if (t) {
      rec.teamId = t.id;
      rec.teamName = t.name;
      rec.teamLogo = __srvCtx.teamLogo(t.id);
      rec.compName = __srvCtx.compOf(t.comp)?.name || t.comp;
      rec.roleLabel = "Клуб";
    }
  }

  for (const [pkey, prof] of Object.entries(__srvCtx.db.ownerProfiles || {}) as [string, any][]) {
    const tgId = prof?.telegramId;
    if (!tgId) continue;
    const rec = ensureRec(tgId);
    if (!rec) continue;
    const profName = prof?.customName || prof?.displayName || "";
    if (profName && (!rec.displayName || pkey.startsWith("club:"))) {
      if (!rec.displayName) rec.displayName = profName;
    }
    if (prof?.telegramUsername && !rec.username) {
      rec.username = String(prof.telegramUsername).replace(/^@/, "");
    }
    if (pkey.startsWith("club:")) {
      const tid = pkey.slice(5);
      const t = __srvCtx.team(tid);
      if (t) {
        rec.teamId = t.id;
        rec.teamName = t.name;
        rec.teamLogo = __srvCtx.teamLogo(t.id);
        rec.compName = __srvCtx.compOf(t.comp)?.name || t.comp;
        rec.roleLabel = "Клуб";
        if (!rec.displayName || rec.displayName === t.name) {
          rec.displayName = prof?.customName || prof?.displayName || t.name;
        }
      }
    }
  }

  for (const rec of byId.values()) {
    if (rec.teamId) {
      const act = __srvCtx.db.clubActivity?.[rec.teamId];
      if (act?.lastSeenAt) rec.lastSeenAt = Number(act.lastSeenAt);
    } else if (rec.updatedAt) {
      const parsed = Date.parse(rec.updatedAt);
      if (Number.isFinite(parsed)) rec.lastSeenAt = parsed;
    }
    if (!rec.displayName) {
      rec.displayName = rec.username ? `@${rec.username}` : (rec.teamName || `ID ${rec.tgId}`);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (Boolean(b.teamId) !== Boolean(a.teamId)) return Boolean(b.teamId) ? 1 : -1;
    if ((b.lastSeenAt || 0) !== (a.lastSeenAt || 0)) return (b.lastSeenAt || 0) - (a.lastSeenAt || 0);
    return String(a.displayName || "").localeCompare(String(b.displayName || ""), "ru");
  });
}
async function sendTelegramDirectMessage(token: string, chatId: string, rawText: string, parseMode: "HTML" | "plain" = "HTML", replyMarkup?: any) {
  const chunks = __srvCtx.splitTgText(rawText, 3800);
  if (!chunks.length) return { ok: false, error: "Пустой текст сообщения" };
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  for (let idx = 0; idx < chunks.length; idx++) {
    const chunk = chunks[idx];
    const isLast = idx === chunks.length - 1;
    let attempts = 0;
    let currentParseMode: "HTML" | null = parseMode === "HTML" ? "HTML" : null;
    let currentMarkup = isLast && replyMarkup ? replyMarkup : undefined;
    while (attempts < 4) {
      attempts++;
      const bodyObj: any = {
        chat_id: chatId,
        text: chunk,
        disable_web_page_preview: true
      };
      if (currentParseMode) bodyObj.parse_mode = currentParseMode;
      if (currentMarkup) bodyObj.reply_markup = currentMarkup;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(bodyObj),
        signal: AbortSignal.timeout(15e3)
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.ok) break;
      const desc = String(data?.description || `HTTP ${resp.status}`);
      if (resp.status === 429 && attempts < 4) {
        const retrySec = Math.min(8, Math.max(1, Number(data?.parameters?.retry_after || 2)));
        await __srvCtx.sleep(retrySec * 1000);
        continue;
      }
      if (currentParseMode === "HTML" && desc.includes("can't parse entities")) {
        currentParseMode = null;
        continue;
      }
      if (currentMarkup && resp.status === 400 && /reply_markup|button|web_app|url/i.test(desc)) {
        currentMarkup = undefined;
        continue;
      }
      const blocked = resp.status === 403 || /blocked by the user|user is deactivated|chat not found|bot can't initiate conversation/i.test(desc);
      let friendly = desc;
      if (/blocked by the user/i.test(desc)) friendly = "Пользователь заблокировал бота";
      else if (/bot can't initiate conversation/i.test(desc)) friendly = "Пользователь ещё не нажал /start в боте";
      else if (/chat not found/i.test(desc)) friendly = "Чат не найден (пользователь не запускал бота)";
      else if (/user is deactivated/i.test(desc)) friendly = "Аккаунт Telegram удалён";
      return { ok: false, error: friendly, blocked, rawError: desc };
    }
  }
  return { ok: true };
}
__srvCtx.app.get("/api/admin/telegram/recipients", __srvCtx.admin, (_req, res) => {
  const recipients = buildTelegramRecipientsList();
  const linkedTeamIds = new Set(recipients.map((r) => r.teamId).filter(Boolean));
  const clubsWithoutTg = __srvCtx.db.teams
    .filter((t) => !linkedTeamIds.has(t.id))
    .map((t) => ({ id: t.id, name: t.name, comp: t.comp, compName: __srvCtx.compOf(t.comp)?.name || t.comp }))
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  res.json({
    ok: 1,
    hasBotToken: Boolean(tgToken()),
    defaultChannel: tgChat(),
    recipients,
    clubsWithoutTg,
    history: Array.isArray(__srvCtx.db.telegramAdminMessages) ? __srvCtx.db.telegramAdminMessages.slice(0, 30) : []
  });
});
__srvCtx.app.post("/api/admin/telegram/send-direct", __srvCtx.admin, async (req, res) => {
  const token = tgToken();
  if (!token) {
    return __srvCtx.fail(res, "Токен Telegram-бота не настроен. Укажите его во вкладке «Настройки» или в secrets.json.");
  }
  const text = String(req.body?.text || "").trim();
  if (!text) return __srvCtx.fail(res, "Введите текст сообщения");
  if (text.length > 8000) return __srvCtx.fail(res, "Сообщение слишком длинное (максимум 8000 символов)");
  const parseMode: "HTML" | "plain" = req.body?.parseMode === "plain" ? "plain" : "HTML";
  const mode = String(req.body?.mode || "selected").trim();

  const recipients = buildTelegramRecipientsList();
  const recMap = new Map(recipients.map((r) => [r.tgId, r]));
  const targets: string[] = [];

  if (mode === "all") {
    for (const r of recipients) targets.push(r.tgId);
  } else if (mode === "clubs") {
    for (const r of recipients) {
      if (r.teamId) targets.push(r.tgId);
    }
  } else if (mode === "custom_id") {
    const rawId = String(req.body?.customChatId || "").trim();
    if (!/^-?\d{4,20}$|^@[a-zA-Z0-9_]{4,64}$/.test(rawId)) {
      return __srvCtx.fail(res, "Укажите корректный числовой Telegram ID или @username канала");
    }
    targets.push(rawId);
  } else {
    const ids = Array.isArray(req.body?.recipientIds) ? req.body.recipientIds : [];
    for (const raw of ids) {
      const cid = String(raw || "").replace(/^tg_/, "").trim();
      if (/^-?\d{4,20}$|^@[a-zA-Z0-9_]{4,64}$/.test(cid) && !targets.includes(cid)) {
        targets.push(cid);
      }
    }
  }

  if (!targets.length) {
    return __srvCtx.fail(res, "Нет получателей для отправки. Выберите пользователей или дождитесь входа участников через Telegram-бота.");
  }
  if (targets.length > 500) {
    return __srvCtx.fail(res, "Слишком много получателей за одну отправку (максимум 500)");
  }

  let sentCount = 0;
  let failedCount = 0;
  const results: Array<{ tgId: string; label: string; ok: boolean; error?: string }> = [];

  for (let i = 0; i < targets.length; i++) {
    const chatId = targets[i];
    const rec = recMap.get(chatId);
    const label = rec ? (rec.teamName ? `${rec.displayName} (${rec.teamName})` : rec.displayName) : chatId;
    try {
      const r = await sendTelegramDirectMessage(token, chatId, text, parseMode);
      if (r.ok) {
        sentCount++;
        if (__srvCtx.db.telegramUsers?.[`tg_${chatId}`]?.blockedBot) {
          __srvCtx.db.telegramUsers[`tg_${chatId}`].blockedBot = false;
        }
        results.push({ tgId: chatId, label, ok: true });
      } else {
        failedCount++;
        if (r.blocked && __srvCtx.db.telegramUsers?.[`tg_${chatId}`]) {
          __srvCtx.db.telegramUsers[`tg_${chatId}`].blockedBot = true;
        }
        results.push({ tgId: chatId, label, ok: false, error: r.error || "Ошибка доставки" });
      }
    } catch (err: any) {
      failedCount++;
      results.push({ tgId: chatId, label, ok: false, error: err?.message || "Сетевая ошибка" });
    }
    if (i < targets.length - 1) await __srvCtx.sleep(45);
  }

  const targetSummary = mode === "all"
    ? `Всем пользователям (${targets.length})`
    : mode === "clubs"
      ? `Владельцам клубов (${targets.length})`
      : targets.length === 1
        ? results[0]?.label || targets[0]
        : `Выбранным (${targets.length})`;

  const historyEntry = {
    id: __srvCtx.uid(),
    at: Date.now(),
    mode,
    targetCount: targets.length,
    sentCount,
    failedCount,
    targetSummary,
    text: text.slice(0, 600),
    results: results.slice(0, 50)
  };
  __srvCtx.db.telegramAdminMessages ||= [];
  __srvCtx.db.telegramAdminMessages.unshift(historyEntry);
  if (__srvCtx.db.telegramAdminMessages.length > 100) __srvCtx.db.telegramAdminMessages.length = 100;
  __srvCtx.save(["telegramUsers", "telegramAdminMessages"]);

  res.json({
    ok: 1,
    sentCount,
    failedCount,
    totalTargets: targets.length,
    results,
    historyEntry
  });
});
__srvCtx.app.post("/api/admin/telegram/link-club", __srvCtx.admin, (req, res) => {
  const tgId = String(req.body?.tgId || "").replace(/^tg_/, "").trim();
  const teamId = String(req.body?.teamId || "").trim();
  const username = String(req.body?.username || "").replace(/^@/, "").trim();
  const displayName = String(req.body?.displayName || "").trim();
  if (!/^\d{5,20}$/.test(tgId)) {
    return __srvCtx.fail(res, "Укажите корректный числовой Telegram ID (только цифры)");
  }
  const tgKey = `tg_${tgId}`;
  __srvCtx.db.telegramUsers ||= {};
  const existingU = __srvCtx.db.telegramUsers[tgKey] || {};
  __srvCtx.db.telegramUsers[tgKey] = {
    tgId,
    displayName: displayName || existingU.displayName || (username ? `@${username}` : `ID ${tgId}`),
    username: username || existingU.username || "",
    photoUrl: existingU.photoUrl || "",
    verified: existingU.verified || false,
    blockedBot: false,
    source: existingU.source || "manual",
    updatedAt: new Date().toISOString()
  };

  __srvCtx.db.telegramClubLinks ||= {};
  if (teamId) {
    const t = __srvCtx.team(teamId);
    if (!t) return __srvCtx.fail(res, "Клуб не найден");
    __srvCtx.db.telegramClubLinks[tgKey] = t.id;
    t.hasOwner = true;
    __srvCtx.ensureOwnerProfile(__srvCtx.getAdsCtx(), `club:${t.id}`, displayName || __srvCtx.db.telegramUsers[tgKey].displayName, "", {
      tgId,
      username: __srvCtx.db.telegramUsers[tgKey].username
    });
  } else {
    delete __srvCtx.db.telegramClubLinks[tgKey];
  }
  __srvCtx.save(["telegramUsers", "telegramClubLinks"]);
  res.json({ ok: 1, recipients: buildTelegramRecipientsList() });
});
const BOT_START_WELCOME_TEXT =
  "Добро пожаловать в приложение — VRPL.\n\n" +
  "Хотите ощутить себя в роли спортивного директора любимого клуба? Тогда вам к нам.\n" +
  "Присоединяйтесь к нам в чат: https://t.me/vrplkw\n\n" +
  "Чтобы выбрать команду: напишите админу — @Maks_A77 или в чат.";

type TgBotCommandMode = "dynamic" | "custom_text";
type TgBotHandlerKey = "start" | "matches" | "table_rpl" | "table_fnl" | "my_club" | "help";

interface TgBotCommandItem {
  command: string;
  description: string;
  mode: TgBotCommandMode;
  handlerKey?: TgBotHandlerKey;
  replyText: string;
  enabled: boolean;
  showInMenu: boolean;
  attachWebAppButton: boolean;
  isBuiltin?: boolean;
}

const DEFAULT_TG_BOT_COMMANDS: TgBotCommandItem[] = [
  {
    command: "start",
    description: "Приветствие и запуск бота лиги",
    mode: "dynamic",
    handlerKey: "start",
    replyText: BOT_START_WELCOME_TEXT,
    enabled: true,
    showInMenu: true,
    attachWebAppButton: true,
    isBuiltin: true
  },
  {
    command: "matches",
    description: "Матчи на сегодня и ближайшие игры",
    mode: "dynamic",
    handlerKey: "matches",
    replyText: "",
    enabled: true,
    showInMenu: true,
    attachWebAppButton: true,
    isBuiltin: true
  },
  {
    command: "table",
    description: "Турнирная таблица РПЛ",
    mode: "dynamic",
    handlerKey: "table_rpl",
    replyText: "",
    enabled: true,
    showInMenu: true,
    attachWebAppButton: true,
    isBuiltin: true
  },
  {
    command: "fnl",
    description: "Турнирная таблица ФНЛ",
    mode: "dynamic",
    handlerKey: "table_fnl",
    replyText: "",
    enabled: true,
    showInMenu: true,
    attachWebAppButton: true,
    isBuiltin: true
  },
  {
    command: "club",
    description: "Мой клуб, бюджет и ближайший матч",
    mode: "dynamic",
    handlerKey: "my_club",
    replyText: "",
    enabled: true,
    showInMenu: true,
    attachWebAppButton: true,
    isBuiltin: true
  },
  {
    command: "help",
    description: "Список всех команд бота",
    mode: "dynamic",
    handlerKey: "help",
    replyText: "",
    enabled: true,
    showInMenu: true,
    attachWebAppButton: false,
    isBuiltin: true
  }
];

const VALID_HANDLER_KEYS = new Set<TgBotHandlerKey>(["start", "matches", "table_rpl", "table_fnl", "my_club", "help"]);

function sanitizeBotCommands(rawList: any): TgBotCommandItem[] {
  if (!Array.isArray(rawList)) {
    return DEFAULT_TG_BOT_COMMANDS.map((x) => ({ ...x }));
  }
  const seen = new Set<string>();
  const out: TgBotCommandItem[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const cmd = String(item.command || "")
      .trim()
      .replace(/^\/+/, "")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 32);
    if (!cmd || seen.has(cmd)) continue;
    seen.add(cmd);
    const defaultMatch = DEFAULT_TG_BOT_COMMANDS.find((d) => d.command === cmd);
    const desc = String(item.description || defaultMatch?.description || `Команда /${cmd}`)
      .replace(/[\r\n]+/g, " ")
      .trim()
      .slice(0, 256) || `Команда /${cmd}`;
    const rawMode = String(item.mode || (defaultMatch ? defaultMatch.mode : "custom_text"));
    const rawHandler = String(item.handlerKey || defaultMatch?.handlerKey || "") as TgBotHandlerKey;
    const hasValidHandler = VALID_HANDLER_KEYS.has(rawHandler);
    const mode: TgBotCommandMode = rawMode === "dynamic" && hasValidHandler ? "dynamic" : "custom_text";
    out.push({
      command: cmd,
      description: desc,
      mode,
      ...(hasValidHandler ? { handlerKey: rawHandler } : {}),
      replyText: String(item.replyText ?? (defaultMatch ? defaultMatch.replyText : "")).slice(0, 3800),
      enabled: item.enabled !== false,
      showInMenu: item.showInMenu !== false,
      attachWebAppButton: Boolean(item.attachWebAppButton),
      isBuiltin: Boolean(defaultMatch)
    });
  }
  return out;
}

function getConfiguredBotCommands(): TgBotCommandItem[] {
  const saved = __srvCtx.db?.settings?.tgBotCommands;
  if (!Array.isArray(saved) || !saved.length) {
    return DEFAULT_TG_BOT_COMMANDS.map((x) => ({ ...x }));
  }
  return sanitizeBotCommands(saved);
}

function getBotWebAppUrl(): string {
  const raw = String(__srvCtx.db?.settings?.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, "");
  return /^https:\/\//i.test(raw) ? raw : "";
}

function applyCommandPlaceholders(template: string, vars: { name: string; username: string; club: string; siteUrl: string }): string {
  return String(template || "")
    .replace(/\{name\}/gi, vars.name)
    .replace(/\{username\}/gi, vars.username ? `@${vars.username}` : vars.name)
    .replace(/\{club\}/gi, vars.club || "не привязан")
    .replace(/\{siteUrl\}/gi, vars.siteUrl || "");
}

function formatBotStandingsHtml(compId: "rpl" | "fnl", title: string): string {
  const rows = typeof __srvCtx.table === "function" ? __srvCtx.table(compId) : [];
  if (!Array.isArray(rows) || !rows.length) {
    return `🏆 <b>${__srvCtx.esc(title)}</b>\n\nТаблица пока пуста.`;
  }
  const top = rows.slice(0, 12);
  const lines = top.map((r: any, idx: number) => {
    const pos = idx + 1;
    const gd = Number(r.gf || 0) - Number(r.ga || 0);
    const gdStr = gd > 0 ? `+${gd}` : `${gd}`;
    const name = __srvCtx.esc(r.name || r.id || "Клуб");
    return `${pos}. <b>${name}</b> — ${Number(r.p || 0)} и · ${gdStr} · <b>${Number(r.pts || 0)} очк.</b>`;
  });
  const totalHint = rows.length > top.length ? `\n\n<i>Показаны топ-${top.length} из ${rows.length} команд.</i>` : "";
  return `🏆 <b>${__srvCtx.esc(title)}</b>\n\n${lines.join("\n")}${totalHint}`;
}

function formatBotMatchesHtml(): string {
  const msk = typeof __srvCtx.nowMskParts === "function" ? __srvCtx.nowMskParts() : { dateStr: new Date().toISOString().slice(0, 10) };
  const todayStr = msk.dateStr;
  const fixtures: any[] = Array.isArray(__srvCtx.db?.fixtures) ? __srvCtx.db.fixtures : [];
  const compMap: Record<string, string> = { rpl: "РПЛ", fnl: "ФНЛ", cup: "Кубок", supercup: "Суперкубок", playoff: "Стыки" };
  const teamName = (id: string) => __srvCtx.tn ? __srvCtx.tn(id) : (String(__srvCtx.team?.(id)?.name || id));

  let list = fixtures.filter((f) => String(f?.realDate || f?.date || "").slice(0, 10) === todayStr);
  let header = `📅 <b>Матчи на сегодня (${__srvCtx.esc(todayStr)} МСК)</b>`;
  if (!list.length) {
    list = fixtures
      .filter((f) => f && f.status !== "done" && f.status !== "cancelled")
      .slice()
      .sort((a, b) => String(a.realDate || a.date || "").localeCompare(String(b.realDate || b.date || "")))
      .slice(0, 10);
    header = "📅 <b>Ближайшие матчи</b>";
  } else {
    list = list.slice(0, 14);
  }

  if (!list.length) {
    return `${header}\n\nЗапланированных матчей пока нет.`;
  }

  const lines = list.map((f) => {
    const comp = compMap[String(f.comp || "")] || String(f.comp || "").toUpperCase();
    const h = __srvCtx.esc(teamName(f.home));
    const a = __srvCtx.esc(teamName(f.away));
    if (f.status === "done" || f.status === "live") {
      const sh = Number(f.score?.home ?? f.hg ?? 0);
      const sa = Number(f.score?.away ?? f.ag ?? 0);
      const badge = f.status === "live" ? " 🔴 LIVE" : "";
      return `• [${__srvCtx.esc(comp)}] <b>${h} ${sh}:${sa} ${a}</b>${badge}`;
    }
    const timePart = String(f.realTime || f.time || "").trim();
    const datePart = String(f.realDate || f.date || "").slice(0, 10);
    const when = [datePart !== todayStr ? datePart : "", timePart ? `${timePart} МСК` : ""].filter(Boolean).join(" ");
    return `• [${__srvCtx.esc(comp)}] ${h} — ${a}${when ? ` (${__srvCtx.esc(when)})` : ""}`;
  });
  return `${header}\n\n${lines.join("\n")}`;
}

function formatBotMyClubHtml(tgId: string): string {
  const tgKey = `tg_${tgId}`;
  const linkedTid = String(__srvCtx.db?.telegramClubLinks?.[tgKey] || "").trim();
  const team = linkedTid ? __srvCtx.team?.(linkedTid) : null;
  if (!team) {
    return (
      "🏟 <b>Ваш клуб пока не привязан</b>\n\n" +
      "Напишите администратору (<b>@Maks_A77</b>) или откройте приложение, чтобы выбрать свободный клуб.\n\n" +
      "Доступные команды: /matches · /table · /fnl · /help"
    );
  }
  const compId = String(team.comp || "rpl");
  const rows = typeof __srvCtx.table === "function" ? __srvCtx.table(compId) : [];
  const rankIdx = Array.isArray(rows) ? rows.findIndex((r: any) => r.id === team.id) : -1;
  const rankInfo = rankIdx >= 0 ? `Место в таблице: <b>${rankIdx + 1}</b> (${Number(rows[rankIdx]?.pts || 0)} очк.)` : "";
  const budgetVal = Number(team.budget ?? 0);
  const budgetStr = Number.isFinite(budgetVal) ? `Бюджет: <b>${budgetVal.toLocaleString("ru-RU")} ₽</b>` : "";

  const fixtures: any[] = Array.isArray(__srvCtx.db?.fixtures) ? __srvCtx.db.fixtures : [];
  const nextFx = fixtures
    .filter((f) => f && f.status === "scheduled" && (f.home === team.id || f.away === team.id))
    .sort((a, b) => String(a.realDate || a.date || "").localeCompare(String(b.realDate || b.date || "")))[0];
  let nextMatchLine = "Ближайший матч: <i>пока не назначен</i>";
  if (nextFx) {
    const isHome = nextFx.home === team.id;
    const oppId = isHome ? nextFx.away : nextFx.home;
    const oppName = __srvCtx.tn ? __srvCtx.tn(oppId) : String(__srvCtx.team?.(oppId)?.name || oppId);
    const when = [String(nextFx.realDate || nextFx.date || "").slice(0, 10), String(nextFx.realTime || nextFx.time || "").trim()].filter(Boolean).join(" ");
    const hasLineup = Boolean(__srvCtx.db?.lineups?.[nextFx.id]?.[team.id]?.start?.length);
    nextMatchLine = `Ближайший матч (${isHome ? "дома" : "в гостях"}): <b>${__srvCtx.esc(oppName)}</b>${when ? ` · ${__srvCtx.esc(when)} МСК` : ""}\nСостав на матч: ${hasLineup ? "✅ подан" : "⚠️ не подан"}`;
  }

  return [
    `🏟 <b>${__srvCtx.esc(team.name)}</b> (${__srvCtx.esc(compId.toUpperCase())})`,
    rankInfo,
    budgetStr,
    nextMatchLine,
  ].filter(Boolean).join("\n");
}

function buildBotCommandReply(
  cmdCfg: TgBotCommandItem,
  ctxInfo: { tgId: string; name: string; username: string; args: string }
): { text: string; parseMode: "HTML" | "plain"; replyMarkup?: any } {
  const siteUrl = getBotWebAppUrl();
  const linkedTid = ctxInfo.tgId ? String(__srvCtx.db?.telegramClubLinks?.[`tg_${ctxInfo.tgId}`] || "").trim() : "";
  const linkedTeam = linkedTid ? __srvCtx.team?.(linkedTid) : null;
  const clubName = String(linkedTeam?.name || "");

  let replyMarkup: any = undefined;
  if (cmdCfg.attachWebAppButton && siteUrl) {
    replyMarkup = {
      inline_keyboard: [[{ text: "⚽ Открыть VRPL", web_app: { url: siteUrl } }]]
    };
  }

  if (cmdCfg.mode === "custom_text") {
    const raw = applyCommandPlaceholders(cmdCfg.replyText || `Команда /${cmdCfg.command}`, {
      name: ctxInfo.name,
      username: ctxInfo.username,
      club: clubName,
      siteUrl
    });
    return { text: raw, parseMode: "HTML", replyMarkup };
  }

  const hKey = cmdCfg.handlerKey;
  if (hKey === "start") {
    const baseText = (cmdCfg.replyText || BOT_START_WELCOME_TEXT).trim();
    const escapedBase = __srvCtx.esc(
      applyCommandPlaceholders(baseText, {
        name: ctxInfo.name,
        username: ctxInfo.username,
        club: clubName,
        siteUrl
      })
    );
    const clubLine = clubName ? `\n\n🏟 <b>Ваш клуб:</b> ${__srvCtx.esc(clubName)}` : "";
    const enabledOthers = getConfiguredBotCommands().filter((c) => c.enabled && c.command !== "start");
    const cmdHints = enabledOthers.length
      ? `\n\n📌 <b>Команды:</b> ${enabledOthers.map((c) => `/${__srvCtx.esc(c.command)}`).join(" · ")}`
      : "";
    return {
      text: `${escapedBase}${clubLine}${cmdHints}`,
      parseMode: "HTML",
      replyMarkup
    };
  }
  if (hKey === "matches") {
    return { text: formatBotMatchesHtml(), parseMode: "HTML", replyMarkup };
  }
  if (hKey === "table_rpl") {
    return { text: formatBotStandingsHtml("rpl", "Турнирная таблица · МИР РПЛ"), parseMode: "HTML", replyMarkup };
  }
  if (hKey === "table_fnl") {
    return { text: formatBotStandingsHtml("fnl", "Турнирная таблица · ФНЛ"), parseMode: "HTML", replyMarkup };
  }
  if (hKey === "my_club") {
    return { text: formatBotMyClubHtml(ctxInfo.tgId), parseMode: "HTML", replyMarkup };
  }
  if (hKey === "help") {
    const enabled = getConfiguredBotCommands().filter((c) => c.enabled);
    const lines = enabled.map((c) => `/${__srvCtx.esc(c.command)} — ${__srvCtx.esc(c.description)}`);
    return {
      text: `📋 <b>Доступные команды бота</b>\n\n${lines.join("\n") || "Команды пока не настроены."}`,
      parseMode: "HTML",
      replyMarkup
    };
  }

  return {
    text: __srvCtx.esc(cmdCfg.replyText || `Команда /${cmdCfg.command}`),
    parseMode: "HTML",
    replyMarkup
  };
}

const handledBotUpdateIds = new Set<number>();
let botPollTimer: any = null;
let botPollAbortCtrl: AbortController | null = null;
let botPollActive = false;
let botPollStopped = false;
let botSyncInProgress = false;
let botLast409WarnAt = 0;

function resolvePersonalBotToken(): string {
  return String(__srvCtx.channelsCtrl?.resolveChannelCredentials?.("personal_bot")?.token || tgToken() || "").trim();
}

async function processIncomingTelegramUpdates(
  token: string,
  updates: any[],
  opts?: {
    skipStaleBeforeSec?: number;
    sendReply?: (chatId: string, text: string) => Promise<any>;
  }
) {
  if (!Array.isArray(updates) || !updates.length) {
    return { updatesChecked: 0, usersFound: 0, added: 0, updated: 0, startRepliesSent: 0 };
  }
  __srvCtx.db.telegramUsers ||= {};
  __srvCtx.db.settings ||= {};
  let added = 0;
  let updated = 0;
  let startRepliesSent = 0;
  let maxUpdateId = Number(__srvCtx.db.settings.tgBotUpdateOffset || 0) - 1;
  const seenIds = new Set<string>();
  let dbChanged = false;

  for (const upd of updates) {
    const updId = Number(upd?.update_id);
    if (Number.isFinite(updId) && updId >= 0) {
      if (updId > maxUpdateId) maxUpdateId = updId;
      if (handledBotUpdateIds.has(updId)) continue;
      handledBotUpdateIds.add(updId);
      if (handledBotUpdateIds.size > 1000) {
        const firstVal = handledBotUpdateIds.values().next().value;
        if (firstVal !== undefined) handledBotUpdateIds.delete(firstVal);
      }
    }

    const msg = upd?.message || upd?.edited_message || upd?.callback_query?.message || upd?.my_chat_member;
    const from = upd?.callback_query?.from || msg?.from || upd?.my_chat_member?.from;
    const chat = msg?.chat || upd?.my_chat_member?.chat;
    if (from && !from.is_bot && (!chat || chat.type === "private")) {
      const idStr = String(from.id || "");
      if (/^\d{4,20}$/.test(idStr)) {
        seenIds.add(idStr);
        const tgKey = `tg_${idStr}`;
        const fullName = [from.first_name, from.last_name].filter(Boolean).join(" ").trim() || from.username || `User ${idStr}`;
        const prevUser = __srvCtx.db.telegramUsers[tgKey];
        const nextUser = {
          ...(prevUser || {}),
          tgId: idStr,
          displayName: fullName,
          username: from.username || prevUser?.username || "",
          blockedBot: false,
          source: prevUser?.source || "bot_updates",
          updatedAt: new Date().toISOString()
        };
        const changed =
          !prevUser ||
          prevUser.displayName !== nextUser.displayName ||
          prevUser.username !== nextUser.username ||
          prevUser.blockedBot !== false;
        __srvCtx.db.telegramUsers[tgKey] = nextUser;
        if (!prevUser) {
          added++;
          dbChanged = true;
        } else if (changed) {
          updated++;
          dbChanged = true;
        }
      }
    }

    const rawMsg = upd?.message;
    const msgText = String(rawMsg?.text || "").trim();
    const msgChatId = String(rawMsg?.chat?.id || "").trim();
    const isPrivate = rawMsg?.chat?.type === "private";
    const cmdMatch = msgText.match(/^\/([a-z0-9_]{1,32})(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/i);
    if (isPrivate && cmdMatch && /^-?\d{4,20}$/.test(msgChatId) && !rawMsg?.from?.is_bot) {
      const msgDateSec = Number(rawMsg?.date || 0);
      const isStale = Boolean(
        opts?.skipStaleBeforeSec &&
        Number.isFinite(msgDateSec) &&
        msgDateSec > 0 &&
        msgDateSec < opts.skipStaleBeforeSec
      );
      if (!isStale) {
        const invokedCmd = String(cmdMatch[1] || "").toLowerCase();
        const cmdArgs = String(cmdMatch[2] || "").trim();
        const allCmds = getConfiguredBotCommands();
        const matchedCmd = allCmds.find((c) => c.enabled && c.command === invokedCmd);
        const userIdStr = String(rawMsg?.from?.id || msgChatId);
        const userName = [rawMsg?.from?.first_name, rawMsg?.from?.last_name].filter(Boolean).join(" ").trim() || rawMsg?.from?.username || "Игрок";
        const userNick = String(rawMsg?.from?.username || "");

        let replyPayload: { text: string; parseMode: "HTML" | "plain"; replyMarkup?: any } | null = null;
        if (matchedCmd) {
          replyPayload = buildBotCommandReply(matchedCmd, {
            tgId: userIdStr,
            name: userName,
            username: userNick,
            args: cmdArgs
          });
        } else {
          const unknownTxt = String(__srvCtx.db?.settings?.tgBotUnknownCommandReply || "").trim();
          if (unknownTxt) {
            replyPayload = {
              text: __srvCtx.esc(applyCommandPlaceholders(unknownTxt, {
                name: userName,
                username: userNick,
                club: "",
                siteUrl: getBotWebAppUrl()
              })),
              parseMode: "HTML"
            };
          }
        }

        if (replyPayload) {
          try {
            const replyRes = opts?.sendReply
              ? await opts.sendReply(msgChatId, replyPayload.text)
              : (token ? await sendTelegramDirectMessage(token, msgChatId, replyPayload.text, replyPayload.parseMode, replyPayload.replyMarkup) : { ok: false });
            if (replyRes?.ok) {
              startRepliesSent++;
            }
          } catch (err: any) {
            console.warn(`[Telegram /${invokedCmd} reply]:`, err?.message || err);
          }
        }
      }
    }
  }

  const nextOffset = maxUpdateId + 1;
  if (Number.isFinite(nextOffset) && nextOffset > Number(__srvCtx.db.settings.tgBotUpdateOffset || 0)) {
    __srvCtx.db.settings.tgBotUpdateOffset = nextOffset;
    dbChanged = true;
  }
  if (dbChanged) __srvCtx.save("settings");

  return {
    updatesChecked: updates.length,
    usersFound: seenIds.size,
    added,
    updated,
    startRepliesSent
  };
}

async function pollTelegramBotOnce() {
  if (botPollStopped || botSyncInProgress || process.env.NODE_ENV === "test") return { delayMs: 5000 };
  const token = resolvePersonalBotToken();
  if (!token) return { delayMs: 15000 };

  const savedOffset = Number(__srvCtx.db?.settings?.tgBotUpdateOffset || 0);
  const hasOffset = Number.isFinite(savedOffset) && savedOffset > 0;
  const ctrl = new AbortController();
  botPollAbortCtrl = ctrl;
  const timeoutTimer = setTimeout(() => ctrl.abort(), 30000);
  timeoutTimer.unref?.();

  try {
    const allowed = encodeURIComponent(JSON.stringify(["message", "my_chat_member", "callback_query"]));
    const offsetPart = hasOffset ? `&offset=${savedOffset}` : "";
    const url = `https://api.telegram.org/bot${token}/getUpdates?limit=50&timeout=20&allowed_updates=${allowed}${offsetPart}`;
    const resp = await fetch(url, { signal: ctrl.signal });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.ok) {
      const desc = String(data?.description || `HTTP ${resp.status}`);
      if (resp.status === 409 || /webhook|terminated by other getUpdates/i.test(desc)) {
        const now = Date.now();
        if (now - botLast409WarnAt > 300000) {
          botLast409WarnAt = now;
          console.warn(`[Telegram Bot Polling] 409 Conflict (${desc}) — пауза 60с.`);
        }
        return { delayMs: 60000 };
      }
      if (resp.status === 401 || resp.status === 404) {
        return { delayMs: 60000 };
      }
      return { delayMs: 5000 };
    }
    const updates = Array.isArray(data.result) ? data.result : [];
    if (updates.length) {
      const skipStaleBeforeSec = hasOffset ? undefined : Math.floor(Date.now() / 1000) - 600;
      await processIncomingTelegramUpdates(token, updates, { skipStaleBeforeSec });
    }
    return { delayMs: 300 };
  } catch (err: any) {
    if (err?.name === "AbortError") {
      return { delayMs: botSyncInProgress ? 1500 : 1000 };
    }
    return { delayMs: 5000 };
  } finally {
    clearTimeout(timeoutTimer);
    if (botPollAbortCtrl === ctrl) botPollAbortCtrl = null;
  }
}

function scheduleNextBotPoll(delayMs: number) {
  if (botPollStopped || process.env.NODE_ENV === "test") return;
  if (botPollTimer) clearTimeout(botPollTimer);
  botPollTimer = setTimeout(async () => {
    botPollTimer = null;
    if (botPollStopped) return;
    const res = await pollTelegramBotOnce();
    scheduleNextBotPoll(res?.delayMs ?? 2000);
  }, delayMs);
  botPollTimer.unref?.();
}

function startTelegramBotPolling() {
  if (process.env.NODE_ENV === "test" || botPollActive) return;
  botPollStopped = false;
  botPollActive = true;
  scheduleNextBotPoll(3000);
}

function stopTelegramBotPolling() {
  botPollStopped = true;
  botPollActive = false;
  if (botPollTimer) {
    clearTimeout(botPollTimer);
    botPollTimer = null;
  }
  try {
    botPollAbortCtrl?.abort();
  } catch {
  }
  botPollAbortCtrl = null;
}

__srvCtx.app.post("/api/telegram/bot-webhook", async (req, res) => {
  const expectedSecret = String(process.env.TG_WEBHOOK_SECRET || "").trim();
  if (expectedSecret) {
    const gotSecret = String(req.headers["x-telegram-bot-api-secret-token"] || "").trim();
    if (gotSecret !== expectedSecret) {
      return res.status(403).json({ ok: false, error: "Forbidden" });
    }
  }
  const upd = req.body;
  if (!upd || typeof upd !== "object" || upd.update_id === undefined) {
    return res.status(400).json({ ok: false, error: "Invalid update payload" });
  }
  const token = resolvePersonalBotToken();
  await processIncomingTelegramUpdates(token, [upd]);
  return res.json({ ok: true });
});

__srvCtx.app.post("/api/admin/telegram/sync-bot-users", __srvCtx.admin, async (_req, res) => {
  const token = resolvePersonalBotToken();
  if (!token) {
    return __srvCtx.fail(res, "Токен Telegram-бота не настроен.");
  }
  botSyncInProgress = true;
  try {
    if (botPollAbortCtrl) {
      try { botPollAbortCtrl.abort(); } catch {}
      await __srvCtx.sleep(150);
    }
    const savedOffset = Number(__srvCtx.db?.settings?.tgBotUpdateOffset || 0);
    const offsetPart = Number.isFinite(savedOffset) && savedOffset > 0 ? `&offset=${savedOffset}` : "";
    const url = `https://api.telegram.org/bot${token}/getUpdates?limit=100&timeout=0${offsetPart}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(12e3) });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.ok) {
      const desc = String(data?.description || `HTTP ${resp.status}`);
      if (resp.status === 409 || /webhook/i.test(desc)) {
        return __srvCtx.fail(res, "У бота активен webhook — getUpdates недоступен. Новые пользователи автоматически добавляются при открытии Mini App в боте или вручную по Telegram ID.");
      }
      return __srvCtx.fail(res, `Ошибка Telegram API: ${desc}`);
    }
    const updates = Array.isArray(data.result) ? data.result : [];
    const skipStaleBeforeSec = savedOffset > 0 ? undefined : Math.floor(Date.now() / 1000) - 600;
    const summary = await processIncomingTelegramUpdates(token, updates, { skipStaleBeforeSec });
    res.json({
      ok: 1,
      updatesChecked: summary.updatesChecked,
      usersFound: summary.usersFound,
      added: summary.added,
      updated: summary.updated,
      recipients: buildTelegramRecipientsList()
    });
  } catch (err: any) {
    return __srvCtx.fail(res, `Сетевая ошибка при обращении к Telegram: ${err?.message || "неизвестно"}`);
  } finally {
    botSyncInProgress = false;
  }
});

function isValidTgBotToken(token: string): boolean {
  return /^\d{5,16}:[A-Za-z0-9_-]{20,120}$/.test(String(token || "").trim());
}

function maskTgBotToken(token: string): string {
  const clean = String(token || "").trim();
  if (!clean) return "";
  const colonIdx = clean.indexOf(":");
  const prefix = colonIdx > 0 ? clean.slice(0, colonIdx) : "";
  const tail = clean.slice(-4);
  return prefix ? `${prefix}:•••${tail}` : `•••${tail}`;
}

async function callTelegramBotMethod(token: string, method: string, payload?: Record<string, any>) {
  if (!isValidTgBotToken(token)) {
    return { ok: false, status: 400, description: "Неверный формат токена бота (ожидается вид 123456789:ABC...)" };
  }
  const url = `https://api.telegram.org/bot${token}/${method}`;
  try {
    const resp = await fetch(url, {
      method: payload !== undefined ? "POST" : "GET",
      headers: payload !== undefined ? { "content-type": "application/json" } : undefined,
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(10e3)
    });
    const data = await resp.json().catch(() => ({}));
    return {
      ok: Boolean(resp.ok && data?.ok),
      status: resp.status,
      result: data?.result,
      description: String(data?.description || (!resp.ok ? `HTTP ${resp.status}` : ""))
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      description: `Сетевая ошибка при обращении к Telegram (${method}): ${err?.message || "timeout"}`
    };
  }
}

function getOwnAppHosts(): Set<string> {
  const hosts = new Set<string>();
  const candidates = [
    process.env.APP_URL,
    __srvCtx.db?.settings?.siteUrl,
  ];
  for (const raw of candidates) {
    const val = String(raw || "").trim();
    if (!val) continue;
    try {
      const u = new URL(/^https?:\/\//i.test(val) ? val : `https://${val}`);
      if (u.hostname) hosts.add(u.hostname.toLowerCase());
    } catch {}
  }
  return hosts;
}

function detectExternalServiceFromUrl(rawUrl: string) {
  const cleanUrl = String(rawUrl || "").trim();
  if (!cleanUrl) {
    return null;
  }
  let hostname = "";
  let pathname = "";
  try {
    const parsed = new URL(cleanUrl);
    hostname = parsed.hostname.toLowerCase();
    pathname = parsed.pathname;
  } catch {
    hostname = cleanUrl.toLowerCase();
  }
  const hay = `${hostname}${pathname}`.toLowerCase();
  const known: Array<{ re: RegExp; id: string; name: string; hint: string }> = [
    { re: /puzzle\.?bot|puzzlebot/i, id: "puzzlebot", name: "PuzzleBot", hint: "Именно PuzzleBot перехватывает команды и отвечает «This bot is currently paused»." },
    { re: /bothelp/i, id: "bothelp", name: "BotHelp", hint: "Конструктор чат-ботов и автоворонок BotHelp." },
    { re: /salebot/i, id: "salebot", name: "Salebot", hint: "Конструктор чат-ботов Salebot." },
    { re: /sendpulse/i, id: "sendpulse", name: "SendPulse", hint: "Сервис рассылок и ботов SendPulse." },
    { re: /manybot/i, id: "manybot", name: "ManyBot", hint: "Конструктор ботов ManyBot." },
    { re: /chatforma/i, id: "chatforma", name: "Chatforma", hint: "Конструктор ботов Chatforma." },
    { re: /smartsender/i, id: "smartsender", name: "SmartSender", hint: "Конструктор ботов SmartSender." },
    { re: /leadtex/i, id: "leadtex", name: "LeadTex", hint: "Конструктор ботов LeadTex." },
    { re: /botmother/i, id: "botmother", name: "BotMother", hint: "Конструктор ботов BotMother." },
    { re: /aimylogic/i, id: "aimylogic", name: "Aimylogic", hint: "Платформа чат-ботов Aimylogic." },
    { re: /botkits/i, id: "botkits", name: "BotKits", hint: "Конструктор ботов BotKits." },
    { re: /n8n|make\.com|integromat|zapier|pipedream/i, id: "automation", name: "Платформа автоматизации (n8n / Make / Zapier)", hint: "Внешний сценарий автоматизации принимает все сообщения бота." },
    { re: /telepost|controllerbot/i, id: "telepost", name: "Сервис автопостинга", hint: "Сторонний сервис управления публикациями." },
  ];
  for (const item of known) {
    if (item.re.test(hay)) {
      return {
        id: item.id,
        name: item.name,
        category: "third_party" as const,
        hostname,
        hint: item.hint
      };
    }
  }
  const ownHosts = getOwnAppHosts();
  if (pathname.endsWith("/api/telegram/bot-webhook") && hostname && ownHosts.has(hostname)) {
    return {
      id: "self",
      name: "Этот сервер (VRPL)",
      category: "self" as const,
      hostname,
      hint: "Webhook привязан к текущему серверу приложения."
    };
  }
  if (pathname.endsWith("/api/telegram/bot-webhook")) {
    return {
      id: "self_other_host",
      name: `Другой адрес сервера (${hostname || cleanUrl})`,
      category: "warning" as const,
      hostname,
      hint: "Webhook указывает на /api/telegram/bot-webhook другого домена или старого деплоя."
    };
  }
  return {
    id: "external",
    name: `Сторонний сервис (${hostname || "внешний URL"})`,
    category: "third_party" as const,
    hostname,
    hint: "Все сообщения и команды пользователей пересылаются на этот внешний адрес."
  };
}

function detectThirdPartyTextSignature(text: string): string | null {
  const s = String(text || "").trim();
  if (!s) return null;
  const rules: Array<[RegExp, string]> = [
    [/puzzle\.?bot|puzzlebot/i, "PuzzleBot"],
    [/bothelp/i, "BotHelp"],
    [/salebot/i, "Salebot"],
    [/sendpulse/i, "SendPulse"],
    [/manybot/i, "ManyBot"],
    [/chatforma/i, "Chatforma"],
    [/smartsender/i, "SmartSender"],
    [/leadtex/i, "LeadTex"],
    [/botmother/i, "BotMother"],
    [/this bot is currently paused/i, "PuzzleBot (paused notice)"]
  ];
  for (const [re, label] of rules) {
    if (re.test(s)) return label;
  }
  return null;
}

function resolveInspectionToken(reqBody: any) {
  const rawCustom = typeof reqBody?.botToken === "string" ? reqBody.botToken.trim() : "";
  const globalTok = tgToken();
  const personalTok = String(__srvCtx.channelsCtrl?.resolveChannelCredentials?.("personal_bot")?.token || "").trim();
  const effectivePersonalTok = personalTok || globalTok;
  const scopeReq = String(reqBody?.tokenScope || "personal_bot");

  let token = "";
  let source: "custom" | "personal_bot" | "global" = "personal_bot";
  if (rawCustom && !rawCustom.includes("•")) {
    token = rawCustom;
    source = "custom";
  } else if (scopeReq === "global") {
    token = globalTok;
    source = "global";
  } else {
    token = effectivePersonalTok;
    source = personalTok && personalTok !== globalTok ? "personal_bot" : (globalTok ? "global" : "personal_bot");
  }

  return {
    token,
    source,
    isActiveServerToken: Boolean(token && (token === effectivePersonalTok || token === globalTok)),
    tokensInfo: {
      hasGlobalToken: Boolean(globalTok),
      hasPersonalBotToken: Boolean(personalTok),
      usesSeparatePersonalToken: Boolean(personalTok && globalTok && personalTok !== globalTok),
      globalTokenMasked: maskTgBotToken(globalTok),
      personalTokenMasked: maskTgBotToken(personalTok || globalTok),
      inspectedTokenMasked: maskTgBotToken(token)
    }
  };
}

const TG_COMMAND_SCOPES: Array<{ id: string; label: string; scopeObj: Record<string, any> }> = [
  { id: "default", label: "Все чаты (по умолчанию)", scopeObj: { type: "default" } },
  { id: "all_private_chats", label: "Личные чаты с ботом", scopeObj: { type: "all_private_chats" } },
  { id: "all_group_chats", label: "Группы и супергруппы", scopeObj: { type: "all_group_chats" } },
  { id: "all_chat_administrators", label: "Администраторы групп", scopeObj: { type: "all_chat_administrators" } }
];
const TG_COMMAND_LANGS = ["", "ru", "en"];

async function inspectTelegramBotBindings(token: string, opts: { source: string; isActiveServerToken: boolean; tokensInfo: any }) {
  if (!token) {
    return {
      ok: 1,
      configured: false,
      source: opts.source,
      tokensInfo: opts.tokensInfo,
      message: "Токен Telegram-бота не настроен. Укажите токен в Настройках или вставьте его в поле проверки выше."
    };
  }
  if (!isValidTgBotToken(token)) {
    return {
      ok: 0,
      configured: false,
      source: opts.source,
      tokensInfo: opts.tokensInfo,
      error: "Некорректный формат токена Telegram-бота. Токен от @BotFather выглядит как 123456789:ABCdef..."
    };
  }

  const [meRes, whRes, menuRes, descRes, shortDescRes] = await Promise.all([
    callTelegramBotMethod(token, "getMe"),
    callTelegramBotMethod(token, "getWebhookInfo"),
    callTelegramBotMethod(token, "getChatMenuButton", {}),
    callTelegramBotMethod(token, "getMyDescription", {}),
    callTelegramBotMethod(token, "getMyShortDescription", {})
  ]);

  if (!meRes.ok) {
    return {
      ok: 0,
      configured: true,
      source: opts.source,
      tokensInfo: opts.tokensInfo,
      error: meRes.status === 401 || meRes.status === 404
        ? "Токен бота отклонён Telegram (Unauthorized). Проверьте токен или перевыпустите его в @BotFather."
        : (meRes.description || "Не удалось получить данные бота из Telegram")
    };
  }

  const cmdChecks: Array<{ scopeId: string; scopeLabel: string; lang: string; resPromise: Promise<any> }> = [];
  for (const sc of TG_COMMAND_SCOPES) {
    for (const lang of TG_COMMAND_LANGS) {
      cmdChecks.push({
        scopeId: sc.id,
        scopeLabel: sc.label,
        lang,
        resPromise: callTelegramBotMethod(token, "getMyCommands", {
          scope: sc.scopeObj,
          ...(lang ? { language_code: lang } : {})
        })
      });
    }
  }
  const cmdResults = await Promise.all(cmdChecks.map((c) => c.resPromise));
  const commandEntries: Array<{
    scopeId: string;
    scopeLabel: string;
    languageCode: string;
    commands: Array<{ command: string; description: string }>;
  }> = [];
  for (let i = 0; i < cmdChecks.length; i++) {
    const r = cmdResults[i];
    const list = Array.isArray(r?.result) ? r.result : [];
    if (r?.ok && list.length > 0) {
      commandEntries.push({
        scopeId: cmdChecks[i].scopeId,
        scopeLabel: cmdChecks[i].scopeLabel,
        languageCode: cmdChecks[i].lang,
        commands: list.map((x: any) => ({
          command: String(x?.command || ""),
          description: String(x?.description || "")
        }))
      });
    }
  }

  const wh = whRes.ok ? (whRes.result || {}) : {};
  const webhookUrl = String(wh.url || "").trim();
  const webhookService = webhookUrl ? detectExternalServiceFromUrl(webhookUrl) : null;

  let pollingConflict = false;
  let pollingProbeError = "";
  if (!webhookUrl) {
    const shouldPauseOwnPoll = opts.isActiveServerToken;
    if (shouldPauseOwnPoll) {
      botSyncInProgress = true;
      if (botPollAbortCtrl) {
        try { botPollAbortCtrl.abort(); } catch {}
        await __srvCtx.sleep(150);
      }
    }
    try {
      const probe = await callTelegramBotMethod(token, "getUpdates?limit=1&timeout=0");
      if (!probe.ok) {
        const desc = String(probe.description || "");
        if (probe.status === 409 || /terminated by other getUpdates|webhook/i.test(desc)) {
          pollingConflict = true;
          pollingProbeError = desc;
        } else {
          pollingProbeError = desc;
        }
      }
    } finally {
      if (shouldPauseOwnPoll) {
        botSyncInProgress = false;
      }
    }
  }

  const menuBtn = menuRes.ok ? (menuRes.result || { type: "default" }) : { type: "default" };
  const menuWebAppUrl = String(menuBtn?.web_app?.url || "").trim();
  const menuService = menuWebAppUrl ? detectExternalServiceFromUrl(menuWebAppUrl) : null;

  const descriptionText = String(descRes.result?.description || "");
  const shortDescriptionText = String(shortDescRes.result?.short_description || "");
  const descThirdParty = detectThirdPartyTextSignature(descriptionText);
  const shortDescThirdParty = detectThirdPartyTextSignature(shortDescriptionText);

  const responders: Array<{
    id: string;
    type: "webhook" | "polling_conflict" | "self_polling" | "commands" | "menu_button" | "profile_text";
    severity: "danger" | "warning" | "ok" | "info";
    title: string;
    serviceName: string;
    target: string;
    detail: string;
    canUnbindDirectly: boolean;
  }> = [];

  if (webhookUrl && webhookService) {
    responders.push({
      id: "webhook",
      type: "webhook",
      severity: webhookService.category === "self" ? "ok" : (webhookService.category === "warning" ? "warning" : "danger"),
      title: webhookService.category === "self" ? "Активный Webhook (наш сервер)" : "Активный сторонний Webhook",
      serviceName: webhookService.name,
      target: webhookUrl,
      detail: [
        webhookService.hint,
        wh.ip_address ? `IP: ${wh.ip_address}` : "",
        Number(wh.pending_update_count || 0) > 0 ? `В очереди: ${wh.pending_update_count}` : "",
        wh.last_error_message ? `Последняя ошибка: ${wh.last_error_message}` : ""
      ].filter(Boolean).join(" · "),
      canUnbindDirectly: true
    });
  } else if (pollingConflict) {
    responders.push({
      id: "polling_conflict",
      type: "polling_conflict",
      severity: "danger",
      title: "Сторонний обработчик getUpdates (конфликт 409)",
      serviceName: "Внешний скрипт или сервис (Polling)",
      target: "Telegram getUpdates (конфликтный запрос)",
      detail: "Webhook не задан, но другой внешний сервер или конструктор прямо сейчас забирает команды через getUpdates. Чтобы мгновенно отвязать его, перевыпустите токен командой /revoke в @BotFather и вставьте новый токен.",
      canUnbindDirectly: false
    });
  } else {
    responders.push({
      id: "self_polling",
      type: "self_polling",
      severity: "ok",
      title: opts.isActiveServerToken ? "Работает только ваш сервер (Polling)" : "Свободен (сторонних обработчиков не найдено)",
      serviceName: opts.isActiveServerToken ? "VRPL" : "Нет активного webhook/polling",
      target: opts.isActiveServerToken ? "Встроенный обработчик /start" : "Прямой режим",
      detail: opts.isActiveServerToken
        ? "Сторонние вебхуки и конфликтующие обработчики отсутствуют — на /start отвечает только ваше приложение."
        : "У этого токена нет активного webhook и нет конфликта getUpdates.",
      canUnbindDirectly: false
    });
  }

  if (commandEntries.length > 0) {
    const totalCmds = commandEntries.reduce((acc, e) => acc + e.commands.length, 0);
    responders.push({
      id: "commands",
      type: "commands",
      severity: "warning",
      title: `Установлены слэш-команды в меню (${totalCmds})`,
      serviceName: "Меню команд Telegram (/)",
      target: commandEntries.map((e) => `${e.scopeId}${e.languageCode ? `[${e.languageCode}]` : ""}: ${e.commands.map((c) => "/" + c.command).join(", ")}`).join(" | "),
      detail: "Команды, оставленные прошлыми сервисами в меню «/».",
      canUnbindDirectly: true
    });
  }

  if (menuBtn.type === "web_app" && menuService && menuService.category !== "self") {
    responders.push({
      id: "menu_button",
      type: "menu_button",
      severity: "warning",
      title: "Кнопка меню ведёт на сторонний Mini App",
      serviceName: menuService.name,
      target: menuWebAppUrl,
      detail: `Кнопка «${menuBtn.text || "Меню"}» внизу чата открывает внешний адрес.`,
      canUnbindDirectly: true
    });
  }

  if (descThirdParty || shortDescThirdParty) {
    responders.push({
      id: "profile_text",
      type: "profile_text",
      severity: "warning",
      title: "Реклама стороннего сервиса в описании бота",
      serviceName: descThirdParty || shortDescThirdParty || "Сторонний текст",
      target: shortDescriptionText || descriptionText,
      detail: "В описании профиля бота найдена ссылка или упоминание конструктора.",
      canUnbindDirectly: true
    });
  }

  const hasThirdPartyWebhook = Boolean(webhookUrl && webhookService && webhookService.category !== "self");
  const hasExternalMenuButton = Boolean(menuBtn.type === "web_app" && menuService && menuService.category !== "self");
  const hasThirdPartyRisk = hasThirdPartyWebhook || pollingConflict || commandEntries.length > 0 || hasExternalMenuButton || Boolean(descThirdParty || shortDescThirdParty);

  const rawSiteUrl = String(__srvCtx.db?.settings?.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, "");
  const canBindSelfWebhook = /^https:\/\//i.test(rawSiteUrl);

  return {
    ok: 1,
    configured: true,
    source: opts.source,
    isActiveServerToken: opts.isActiveServerToken,
    tokensInfo: opts.tokensInfo,
    bot: meRes.result ? {
      id: meRes.result.id,
      username: meRes.result.username || "",
      firstName: meRes.result.first_name || "",
      canJoinGroups: Boolean(meRes.result.can_join_groups),
      canReadAllGroupMessages: Boolean(meRes.result.can_read_all_group_messages),
      supportsInlineQueries: Boolean(meRes.result.supports_inline_queries),
      hasMainWebApp: Boolean(meRes.result.has_main_web_app)
    } : null,
    webhook: {
      url: webhookUrl,
      hasCustomCertificate: Boolean(wh.has_custom_certificate),
      pendingUpdateCount: Number(wh.pending_update_count || 0),
      ipAddress: String(wh.ip_address || ""),
      lastErrorDate: Number(wh.last_error_date || 0),
      lastErrorMessage: String(wh.last_error_message || ""),
      maxConnections: wh.max_connections ?? null,
      allowedUpdates: Array.isArray(wh.allowed_updates) ? wh.allowed_updates : [],
      service: webhookService
    },
    pollingConflict,
    pollingProbeError,
    commandEntries,
    menuButton: {
      type: String(menuBtn.type || "default"),
      text: String(menuBtn.text || ""),
      webAppUrl: menuWebAppUrl,
      service: menuService
    },
    profile: {
      description: descriptionText,
      shortDescription: shortDescriptionText,
      descThirdParty,
      shortDescThirdParty
    },
    responders,
    hasThirdPartyRisk,
    canBindSelfWebhook,
    selfWebhookUrl: canBindSelfWebhook ? `${rawSiteUrl}/api/telegram/bot-webhook` : ""
  };
}

__srvCtx.app.post("/api/admin/telegram/inspect-bindings", __srvCtx.admin, async (req, res) => {
  const resolved = resolveInspectionToken(req.body);
  const result = await inspectTelegramBotBindings(resolved.token, resolved);
  if (!result.ok) {
    return __srvCtx.fail(res, result.error || "Ошибка проверки бота", 400);
  }
  return res.json(result);
});

__srvCtx.app.post("/api/admin/telegram/unbind-services", __srvCtx.admin, async (req, res) => {
  const resolved = resolveInspectionToken(req.body);
  const token = resolved.token;
  if (!token) {
    return __srvCtx.fail(res, "Токен Telegram-бота не задан.");
  }
  if (!isValidTgBotToken(token)) {
    return __srvCtx.fail(res, "Некорректный формат токена Telegram-бота.");
  }

  const b = req.body || {};
  const unbindAll = b.action === "unbind_all";
  const doDeleteWebhook = unbindAll || Boolean(b.deleteWebhook);
  const doDropPending = b.dropPendingUpdates !== false;
  const doClearCommands = unbindAll || Boolean(b.clearCommands);
  const doResetMenuButton = unbindAll || Boolean(b.resetMenuButton);
  const doClearDescription = Boolean(b.clearDescription);
  const doClearShortDescription = Boolean(b.clearShortDescription);
  const doClearThirdPartyDescriptions = unbindAll && (b.clearThirdPartyDescriptions !== false);
  const doRestoreStartCommand = Boolean(b.restoreStartCommand);
  const doBindSelfWebhook = Boolean(b.bindSelfWebhook);

  const actionsApplied: string[] = [];
  const errors: string[] = [];

  let preDescriptions: { description: string; shortDescription: string } | null = null;
  if (doClearThirdPartyDescriptions && !doClearDescription && !doClearShortDescription) {
    const [d1, d2] = await Promise.all([
      callTelegramBotMethod(token, "getMyDescription", {}),
      callTelegramBotMethod(token, "getMyShortDescription", {})
    ]);
    preDescriptions = {
      description: String(d1.result?.description || ""),
      shortDescription: String(d2.result?.short_description || "")
    };
  }

  if (doDeleteWebhook) {
    const r = await callTelegramBotMethod(token, "deleteWebhook", {
      drop_pending_updates: doDropPending
    });
    if (r.ok) {
      actionsApplied.push(doDropPending ? "Webhook удалён и очередь старых сообщений очищена" : "Webhook удалён");
      botLast409WarnAt = 0;
    } else {
      errors.push(`deleteWebhook: ${r.description}`);
    }
  }

  if (doClearCommands) {
    const delCalls: Array<Promise<any>> = [];
    for (const sc of TG_COMMAND_SCOPES) {
      for (const lang of [...TG_COMMAND_LANGS, "uk"]) {
        delCalls.push(
          callTelegramBotMethod(token, "deleteMyCommands", {
            scope: sc.scopeObj,
            ...(lang ? { language_code: lang } : {})
          })
        );
      }
    }
    const delResults = await Promise.all(delCalls);
    const failedDel = delResults.find((x) => !x.ok);
    if (!failedDel) {
      actionsApplied.push("Все слэш-команды (/) очищены во всех чатах и языках");
    } else {
      errors.push(`deleteMyCommands: ${failedDel.description}`);
    }
  }

  if (doRestoreStartCommand) {
    const r = await callTelegramBotMethod(token, "setMyCommands", {
      commands: [{ command: "start", description: "Запустить бот лиги" }],
      scope: { type: "default" }
    });
    if (r.ok) {
      actionsApplied.push("Установлена чистая команда /start");
    } else {
      errors.push(`setMyCommands: ${r.description}`);
    }
  }

  if (doResetMenuButton) {
    const r = await callTelegramBotMethod(token, "setChatMenuButton", {
      menu_button: { type: "default" }
    });
    if (r.ok) {
      actionsApplied.push("Кнопка меню в чате сброшена на стандартную");
    } else {
      errors.push(`setChatMenuButton: ${r.description}`);
    }
  }

  if (doClearDescription || (preDescriptions && detectThirdPartyTextSignature(preDescriptions.description))) {
    const r = await callTelegramBotMethod(token, "setMyDescription", { description: "" });
    if (r.ok) {
      actionsApplied.push("Описание бота (bio) очищено от сторонней рекламы");
    } else {
      errors.push(`setMyDescription: ${r.description}`);
    }
  }

  if (doClearShortDescription || (preDescriptions && detectThirdPartyTextSignature(preDescriptions.shortDescription))) {
    const r = await callTelegramBotMethod(token, "setMyShortDescription", { short_description: "" });
    if (r.ok) {
      actionsApplied.push("Короткое описание бота очищено");
    } else {
      errors.push(`setMyShortDescription: ${r.description}`);
    }
  }

  if (doBindSelfWebhook) {
    const rawSiteUrl = String(__srvCtx.db?.settings?.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, "");
    if (!/^https:\/\//i.test(rawSiteUrl)) {
      errors.push("Для привязки webhook к нашему серверу нужен HTTPS-адрес сайта (APP_URL или Адрес сайта в Настройках).");
    } else {
      const targetUrl = `${rawSiteUrl}/api/telegram/bot-webhook`;
      const secret = String(process.env.TG_WEBHOOK_SECRET || "").trim();
      const r = await callTelegramBotMethod(token, "setWebhook", {
        url: targetUrl,
        drop_pending_updates: true,
        allowed_updates: ["message", "my_chat_member", "callback_query"],
        ...(secret ? { secret_token: secret } : {})
      });
      if (r.ok) {
        actionsApplied.push(`Webhook привязан к нашему серверу (${targetUrl})`);
      } else {
        errors.push(`setWebhook: ${r.description}`);
      }
    }
  }

  if (resolved.isActiveServerToken && !doBindSelfWebhook) {
    startTelegramBotPolling();
  }

  const inspection = await inspectTelegramBotBindings(token, resolved);
  if (!actionsApplied.length && errors.length) {
    return __srvCtx.fail(res, errors.join("; "));
  }
  return res.json({
    ok: 1,
    actionsApplied,
    errors,
    inspection
  });
});

async function syncBotCommandsToTelegramMenu(token: string, commands: TgBotCommandItem[]) {
  if (!token || !isValidTgBotToken(token)) {
    return { synced: false, error: "Токен бота не задан или имеет неверный формат" };
  }
  const menuList = commands
    .filter((c) => c.enabled && c.showInMenu)
    .slice(0, 100)
    .map((c) => ({
      command: c.command,
      description: c.description.slice(0, 256) || `Команда /${c.command}`
    }));

  if (!menuList.length) {
    const r = await callTelegramBotMethod(token, "deleteMyCommands", { scope: { type: "default" } });
    return { synced: r.ok, error: r.ok ? "" : r.description };
  }
  const r = await callTelegramBotMethod(token, "setMyCommands", {
    commands: menuList,
    scope: { type: "default" }
  });
  return { synced: r.ok, error: r.ok ? "" : r.description };
}

__srvCtx.app.get("/api/admin/telegram/commands", __srvCtx.admin, (_req, res) => {
  const webAppUrl = getBotWebAppUrl();
  res.json({
    ok: 1,
    commands: getConfiguredBotCommands(),
    defaults: DEFAULT_TG_BOT_COMMANDS,
    unknownCommandReply: String(__srvCtx.db?.settings?.tgBotUnknownCommandReply || ""),
    hasBotToken: Boolean(resolvePersonalBotToken()),
    webAppUrl,
    hasWebAppUrl: Boolean(webAppUrl)
  });
});

__srvCtx.app.post("/api/admin/telegram/commands", __srvCtx.admin, async (req, res) => {
  const b = req.body || {};
  const nextCommands = sanitizeBotCommands(b.commands);
  __srvCtx.db.settings ||= {};
  __srvCtx.db.settings.tgBotCommands = nextCommands;
  if (typeof b.unknownCommandReply === "string") {
    __srvCtx.db.settings.tgBotUnknownCommandReply = b.unknownCommandReply.trim().slice(0, 1000);
  }
  __srvCtx.save("settings");

  let syncedToTelegram = false;
  let syncError = "";
  let inspection: any = null;
  if (b.syncMenu !== false) {
    const resolved = resolveInspectionToken(b);
    if (resolved.token) {
      const syncRes = await syncBotCommandsToTelegramMenu(resolved.token, nextCommands);
      syncedToTelegram = syncRes.synced;
      syncError = syncRes.error;
      inspection = await inspectTelegramBotBindings(resolved.token, resolved);
    } else {
      syncError = "Команды сохранены локально, но токен бота не задан — меню в Telegram не обновлено.";
    }
  }

  return res.json({
    ok: 1,
    commands: nextCommands,
    unknownCommandReply: String(__srvCtx.db.settings.tgBotUnknownCommandReply || ""),
    syncedToTelegram,
    syncError,
    inspection
  });
});

__srvCtx.app.post("/api/admin/telegram/commands/reset", __srvCtx.admin, async (req, res) => {
  const b = req.body || {};
  const mergeOnly = b.mode === "merge";
  const current = getConfiguredBotCommands();
  let nextCommands: TgBotCommandItem[];
  if (mergeOnly) {
    const existingSet = new Set(current.map((c) => c.command));
    nextCommands = [
      ...current,
      ...DEFAULT_TG_BOT_COMMANDS.filter((d) => !existingSet.has(d.command)).map((d) => ({ ...d }))
    ];
  } else {
    nextCommands = DEFAULT_TG_BOT_COMMANDS.map((d) => ({ ...d }));
  }

  __srvCtx.db.settings ||= {};
  __srvCtx.db.settings.tgBotCommands = nextCommands;
  __srvCtx.save("settings");

  let syncedToTelegram = false;
  let syncError = "";
  let inspection: any = null;
  if (b.syncMenu !== false) {
    const resolved = resolveInspectionToken(b);
    if (resolved.token) {
      const syncRes = await syncBotCommandsToTelegramMenu(resolved.token, nextCommands);
      syncedToTelegram = syncRes.synced;
      syncError = syncRes.error;
      inspection = await inspectTelegramBotBindings(resolved.token, resolved);
    }
  }

  return res.json({
    ok: 1,
    commands: nextCommands,
    syncedToTelegram,
    syncError,
    inspection
  });
});
function clampPortraitField(v: any, maxLen: number): string {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s.length <= maxLen) return s;
  const slice = s.slice(0, maxLen);
  const cut = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("!"), slice.lastIndexOf(";"), slice.lastIndexOf(" "));
  return (cut >= maxLen * 0.6 ? slice.slice(0, cut) : slice).trim().replace(/[,;:\-]+$/, "") + "…";
}
function applyPortrait(p, c) {
  if (!c || c.found === false) return false;
  const limits: Record<string, number> = { style: 280, stats2y: 200, form: 180, character: 160, news: 200 };
  for (const k of ["style", "stats2y", "form", "character", "news"]) {
    if (c[k]) p[k] = clampPortraitField(c[k], limits[k]);
  }
  const weaknessStr = clampPortraitField(c.weakness || "", 160);
  if (weaknessStr) {
    p.weakness = weaknessStr;
    const st = String(p.style || "").trim();
    if (!st.toLowerCase().includes(weaknessStr.toLowerCase().slice(0, 12))) {
      p.style = clampPortraitField(st ? `${st.replace(/\.+$/, "")}. Слабость: ${weaknessStr}.` : `Слабость: ${weaknessStr}.`, 340);
    }
  }
  if (Array.isArray(c.achievements)) p.achievements = c.achievements.map((x) => clampPortraitField(x, 80)).filter(Boolean).slice(0, 5);
  else if (typeof c.achievements === "string" && c.achievements.trim()) p.achievements = [clampPortraitField(c.achievements, 80)];
  if (c.realClub) p.realClub = clampPortraitField(c.realClub, 80);
  if (c.pos) {
    const np = __srvCtx.normPosCode(c.pos);
    if (__srvCtx.POSES.includes(np)) p.pos = np;
  }
  if (c.altPositions !== void 0) {
    p.altPositions = __srvCtx.normalizeAltPositions(c.altPositions, p.pos);
  }
  if (c.born && /^\d{4}(-\d{2}-\d{2})?$/.test(String(c.born).trim())) p.born = String(c.born).trim();
  if (c.nation && String(c.nation).trim()) p.nation = String(c.nation).trim();
  if (c.playedForOtherNationalTeam !== void 0) p.playedForOtherNationalTeam = !!c.playedForOtherNationalTeam;
  if (typeof c.otherNationalTeam === "string") p.otherNationalTeam = c.otherNationalTeam.trim();
  p.verified = true;
  delete p.portraitNotFound;
  p.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  return true;
}
async function portraitBatch(list, strongGround = false) {
  if (!hasLLM()) {
    throw new Error("\u041D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438 \u2014 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0440\u0442\u0440\u0435\u0442 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0441\u043E\u0437\u0434\u0430\u043D");
  }
  let updated = 0, notFound = 0;
  const lines = list.map((p, i) => `${i + 1}. ${p.name} (${__srvCtx.playerPosLabel(p) || "\u043F\u043E\u0437\u0438\u0446\u0438\u044F \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430"}${p.teamId ? `, \u043A\u043B\u0443\u0431 \u0432 \u0441\u0438\u043C\u0443\u043B\u044F\u0442\u043E\u0440\u0435: ${__srvCtx.tn(p.teamId)}` : ""}${p.realClub ? `, \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u043B\u0443\u0431: ${p.realClub}` : ""}${p.born ? `, \u0440\u043E\u0436\u0434\u0435\u043D\u0438\u0435: ${p.born}` : ""})`).join("; ");
  const prompt = `Игроки: ${lines}.
Проверь и укажи реальные основную позицию (pos), до 2 дополнительных позиций (altPositions), дату рождения (born) и гражданство (nation) каждого игрока — сверяй с реальными данными, не копируй их из подсказки в скобках, если они неверны.
Составь для каждого КРАТКИЙ честный скаутский портрет без прикрас и без длинных од:
- style (до 260 символов, 1–2 коротких предложения: как играет, плюсы и минусы);
- weakness (ОБЯЗАТЕЛЬНО для каждого игрока включая звёзд, до 140 символов: 1 конкретная реальная слабость/ограничение на поле);
- achievements (до 5 реальных титулов, или [] если их нет);
- stats2y (до 180 символов: реальная статистика за 2 последних сезона, включая запас/спад);
- form (до 160 символов: текущая форма);
- character (до 140 символов: реальный характер/дисциплина на поле, карточки, вспыльчивость, нестабильность);
- news (до 180 символов: спортивные новости за год).
Если игрока достоверно не знаешь — верни для него {"found":false} и ничего не выдумывай.`;
  const grounded = strongGround ? __srvCtx.provList()[0]?.n === "gemini" : !!__srvCtx.db.settings.grounding && __srvCtx.provList()[0]?.n === "gemini";
  const r = await llmJSON(__srvCtx.CARD_SYS, prompt, { task: "portrait", temp: 0.3, max: 8e3, grounded });
  const cards = Array.isArray(r?.players) ? r.players : (r?.found !== void 0 ? [r] : []);
  list.forEach((p, i) => {
    const byIdx = cards[i];
    const card = (cards.length === list.length && byIdx)
      ? byIdx
      : (cards.find((x) => x && x.name && __srvCtx.norm(x.name) === __srvCtx.norm(p.name)) || byIdx);
    if (applyPortrait(p, card)) {
      updated++;
    } else {
      p.portraitNotFound = true;
      notFound++;
    }
  });
  return { updated, notFound };
}
__srvCtx.app.post("/api/admin/player/portrait", __srvCtx.admin, async (req, res) => {
  const p = __srvCtx.player(req.body.playerId);
  if (!p) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  if (!hasLLM()) return __srvCtx.fail(res, "\u041D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438 \u2014 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0440\u0442\u0440\u0435\u0442 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0441\u043E\u0437\u0434\u0430\u043D");
  try {
    const r = await portraitBatch([p], true);
    __srvCtx.save("settings");
    if (!r.updated) {
      return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u0432 \u0434\u043E\u0441\u0442\u043E\u0432\u0435\u0440\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u2014 \u0437\u0430\u0433\u043B\u0443\u0448\u043A\u0430 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u0432\u0430\u043B\u0430\u0441\u044C, \u0437\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0432\u0440\u0443\u0447\u043D\u0443\u044E", 404);
    }
    res.json({ ok: 1, player: __srvCtx.pubPlayer(p, null, true) });
  } catch (e) {
    return __srvCtx.fail(res, "\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u044F \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u0430: " + (e?.message || e));
  }
});
__srvCtx.app.post("/api/admin/players/portraits-all", __srvCtx.admin, (req, res) => {
  if (__srvCtx.portraitJob.running) return __srvCtx.fail(res, "\u0413\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u044F \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u043E\u0432 \u0443\u0436\u0435 \u0438\u0434\u0451\u0442 \u2014 \u0434\u043E\u0436\u0434\u0438\u0442\u0435\u0441\u044C \u043E\u043A\u043E\u043D\u0447\u0430\u043D\u0438\u044F \u0438\u043B\u0438 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0435 \u0435\u0451");
  if (!hasLLM()) return __srvCtx.fail(res, "\u041D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438 \u0434\u043B\u044F \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u0438 \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u043E\u0432");
  const teamId = String(req.body.teamId || "");
  if (teamId && !__srvCtx.team(teamId)) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  let list = teamId ? __srvCtx.squadOf(teamId) : [...__srvCtx.db.players];
  if (teamId) list = [.../* @__PURE__ */ new Set([...list, ...__srvCtx.db.players.filter((p) => p.teamId === teamId)])];
  if (req.body.onlyEmpty) list = list.filter((p) => !p.verified);
  if (!list.length) return __srvCtx.fail(res, req.body.onlyEmpty ? "\u0423 \u0432\u0441\u0435\u0445 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0445 \u0438\u0433\u0440\u043E\u043A\u043E\u0432 \u043F\u043E\u0440\u0442\u0440\u0435\u0442 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C" : "\u041D\u0435\u0442 \u0438\u0433\u0440\u043E\u043A\u043E\u0432 \u0434\u043B\u044F \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438");
  Object.assign(__srvCtx.portraitJob, { running: true, cancel: false, total: list.length, done: 0, updated: 0, notFound: 0, failed: 0, error: "", scope: teamId ? __srvCtx.tn(teamId) : "\u0432\u0441\u044F \u0431\u0430\u0437\u0430", startedAt: Date.now(), finishedAt: 0 });
  (async () => {
    let streak = 0;
    for (let i = 0; i < list.length && !__srvCtx.portraitJob.cancel; i += 8) {
      const chunk = list.slice(i, i + 8);
      try {
        const r = await portraitBatch(chunk);
        __srvCtx.portraitJob.updated += r.updated;
        __srvCtx.portraitJob.notFound += r.notFound;
        streak = 0;
        __srvCtx.save("players");
      } catch (e) {
        __srvCtx.portraitJob.failed += chunk.length;
        __srvCtx.portraitJob.error = e.message;
        console.error("portraits-all:", e.message);
        if (++streak >= 3) {
          __srvCtx.portraitJob.error = "\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u043F\u043E\u0441\u043B\u0435 3 \u043E\u0448\u0438\u0431\u043E\u043A \u043F\u043E\u0434\u0440\u044F\u0434 (\u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E, \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D \u043B\u0438\u043C\u0438\u0442 \u043A\u043B\u044E\u0447\u0435\u0439): " + e.message;
          break;
        }
      }
      __srvCtx.portraitJob.done += chunk.length;
      await __srvCtx.sleep(600);
    }
    __srvCtx.portraitJob.running = false;
    __srvCtx.portraitJob.finishedAt = Date.now();
    __srvCtx.save("players");
  })().catch((e) => {
    __srvCtx.portraitJob.running = false;
    __srvCtx.portraitJob.error = e.message;
  });
  res.json({ ok: 1, total: list.length, scope: __srvCtx.portraitJob.scope });
});
__srvCtx.app.get("/api/admin/players/portraits-status", __srvCtx.admin, (req, res) => {
  res.json({ ...__srvCtx.portraitJob });
});
__srvCtx.app.post("/api/admin/players/portraits-stop", __srvCtx.admin, (req, res) => {
  __srvCtx.portraitJob.cancel = true;
  res.json({ ok: 1 });
});
__srvCtx.app.get("/api/admin/ai-queue", __srvCtx.admin, (req, res) => {
  const now = Date.now(), lead = (__srvCtx.db.settings.aiLeadSec !== void 0 ? +__srvCtx.db.settings.aiLeadSec : 240) * 1e3, horizon = now + 14 * 864e5;
  const items = [];
  for (const f of __srvCtx.seasonFx()) {
    const auto = __srvCtx.isAutoFx(f), t = __srvCtx.realAt(f).getTime();
    const busy = ["queued", "generating", "live"].includes(f.status);
    if (!busy && !(auto && f.status === "scheduled" && t <= horizon)) continue;
    let state = "wait";
    if (f.status === "queued") state = "queued";
    else if (f.status === "generating") state = f.hold ? "hold" : "gen";
    else if (f.status === "live") state = "live";
    else if (f.err && !f.noAuto && (f.autoRetries || 0) > 0) state = "retry";
    else if (f.err) state = "error";
    else if (f.noAuto) state = "excluded";
    else if (now - t > __srvCtx.AI_MAX_LATE_MS) state = "overdue";
    items.push({
      id: f.id,
      home: __srvCtx.tn(f.home),
      away: __srvCtx.tn(f.away),
      comp: __srvCtx.compName(f),
      round: __srvCtx.roundLabel(f),
      startAt: t,
      triggerAt: t - lead,
      auto,
      light: __srvCtx.isLightFx(f),
      requests: __srvCtx.isLightFx(f) ? 1 : 2,
      aiCalls: f.aiCalls || 0,
      err: f.err || "",
      genProgress: f.genProgress || null,
      noAuto: !!f.noAuto,
      state
    });
  }
  items.sort((x, y) => x.startAt - y.startAt);
  const log = __srvCtx.db.llmlog.filter((l) => now - l.ts < 36e5);
  res.json({
    auto: !!__srvCtx.db.settings.auto,
    leadSec: lead / 1e3,
    maxAiCalls: +__srvCtx.db.settings.maxAiCalls || 12,
    parallel: +__srvCtx.db.settings.aiParallel || 2,
    running: __srvCtx.running,
    queued: __srvCtx.queue.length,
    keys: __srvCtx.provList().length,
    keysCooling: __srvCtx.provList().filter((p) => __srvCtx.isKeyBlocked(p.key, now, p.model)).length,
    lastHour: { ok: log.filter((l) => l.ok).length, fail: log.filter((l) => !l.ok).length },
    items: items.slice(0, 80)
  });
});
__srvCtx.app.post("/api/admin/ai-queue/toggle", __srvCtx.admin, (req, res) => {
  const f = __srvCtx.fx(req.body.id);
  if (!f) return __srvCtx.fail(res, "\u041C\u0430\u0442\u0447 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  f.noAuto = !!req.body.noAuto;
  if (!f.noAuto) {
    f.err = "";
    f.autoRetries = 0;
    f.autoRetryAt = 0;
  }
  __srvCtx.save("fixtures");
  res.json({ ok: 1 });
});
__srvCtx.app.post("/api/admin/ai-queue/dequeue", __srvCtx.admin, (req, res) => {
  const f = __srvCtx.fx(req.body.id);
  const i = __srvCtx.queue.findIndex((j) => j.id === req.body.id);
  if (!f || i < 0) return __srvCtx.fail(res, "\u041C\u0430\u0442\u0447\u0430 \u043D\u0435\u0442 \u0432 \u043E\u0447\u0435\u0440\u0435\u0434\u0438");
  __srvCtx.queue.splice(i, 1);
  f.status = "scheduled";
  f.noAuto = true;
  __srvCtx.save("fixtures");
  res.json({ ok: 1 });
});
__srvCtx.app.post("/api/admin/ask", __srvCtx.admin, async (req, res) => {
  const f = __srvCtx.fx(req.body.fid), m = f ? await __srvCtx.ensureMatch(f.id) : null;
  if (!m || f.status !== "done") return __srvCtx.fail(res, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0434\u043E\u0436\u0434\u0438\u0442\u0435\u0441\u044C \u043A\u043E\u043D\u0446\u0430 \u043C\u0430\u0442\u0447\u0430");
  if (!req.body.question) return __srvCtx.fail(res, "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0432\u043E\u043F\u0440\u043E\u0441");
  if (!hasLLM()) return __srvCtx.fail(res, "\u041D\u0443\u0436\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438");
  const ev = m.events.map((e) => `${e.min}:${String(e.sec).padStart(2, "0")} [${e.type}] ${e.team} ${e.players.join(" / ")} \u2014 ${e.text}${e.xg ? ` (xG ${e.xg})` : ""}`).join("\n");
  const st = m.stats, H = m.ctx.sides.home.name, A = m.ctx.sides.away.name;
  const sys = "\u0422\u044B \u2014 \u0430\u043D\u0430\u043B\u0438\u0442\u0438\u043A \u0441\u0438\u043C\u0443\u043B\u044F\u0442\u043E\u0440\u0430 \xAB\u0412\u0438\u0440\u0442 \u0420\u041F\u041B\xBB. \u041E\u0442\u0432\u0435\u0447\u0430\u0439 \u043D\u0430 \u0432\u043E\u043F\u0440\u043E\u0441\u044B \u0430\u0434\u043C\u0438\u043D\u0430 \u0422\u041E\u041B\u042C\u041A\u041E \u043F\u043E \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u043C \u0434\u0430\u043D\u043D\u044B\u043C \u043C\u0430\u0442\u0447\u0430 (\u0441\u043E\u0431\u044B\u0442\u0438\u044F, \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430, \u0441\u043E\u0441\u0442\u0430\u0432\u044B, \u043A\u043E\u043D\u0442\u0435\u043A\u0441\u0442). \u0421\u0441\u044B\u043B\u0430\u0439\u0441\u044F \u043D\u0430 \u043A\u043E\u043D\u043A\u0440\u0435\u0442\u043D\u044B\u0435 \u043C\u0438\u043D\u0443\u0442\u044B \u0438 \u0438\u0433\u0440\u043E\u043A\u043E\u0432. \u0415\u0441\u043B\u0438 \u0434\u0430\u043D\u043D\u044B\u0445 \u0434\u043B\u044F \u043E\u0442\u0432\u0435\u0442\u0430 \u043D\u0435\u0442 \u2014 \u0442\u0430\u043A \u0438 \u0441\u043A\u0430\u0436\u0438. \u041F\u0438\u0448\u0438 \u043F\u043E-\u0440\u0443\u0441\u0441\u043A\u0438, \u044F\u0441\u043D\u043E \u0438 \u043F\u043E \u0434\u0435\u043B\u0443.";
  const user = `\u041C\u0410\u0422\u0427 ${H} ${f.hg}:${f.ag} ${A}${f.pen ? ` (\u043F\u0435\u043D. ${f.pen.hg}:${f.pen.ag})` : ""}. ${m.ctx.comp}, ${m.ctx.roundLabel}.
\u041A\u043E\u043D\u0442\u0435\u043A\u0441\u0442: ${m.ctx.motiv.home} | ${m.ctx.motiv.away} | \u041F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435: ${m.ctx.derby} | \u041F\u043E\u0433\u043E\u0434\u0430: ${m.ctx.weather}
\u0423\u0441\u0442\u0430\u043B\u043E\u0441\u0442\u044C: ${m.ctx.fat.home} | ${m.ctx.fat.away}
Тактика ${H}: «${m.ctx.lineup.home.tactics || "—"}» Речь ${H}: «${m.ctx.lineup.home.speech || "молчание"}» Тренировки: «${m.ctx.lineup.home.training || "—"}»
Тактика ${A}: «${m.ctx.lineup.away.tactics || "—"}» Речь ${A}: «${m.ctx.lineup.away.speech || "молчание"}» Тренировки: «${m.ctx.lineup.away.training || "—"}»
\u0421\u0445\u0435\u043C\u044B: ${m.ctx.lineup.home.formation} / ${m.ctx.lineup.away.formation}
\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430: ${JSON.stringify(st.teams)} \u0432\u043B\u0430\u0434\u0435\u043D\u0438\u0435 ${st.poss.join("-")}
\u0418\u0433\u0440\u043E\u043A\u0438: ${Object.values(st.players).map((p) => `${p.n}: ${p.min}', ${p.g}\u0433 ${p.a}\u043F ${p.sh}\u0443\u0434 xG${p.xg} ${p.tk}\u043E\u0442\u0431 ${p.sv}\u0441\u0435\u0439\u0432 ${p.yc}\u0436\u043A ${p.rc}\u043A\u043A`).join("; ")}
\u0421\u041E\u0411\u042B\u0422\u0418\u042F:
${ev}

\u0412\u041E\u041F\u0420\u041E\u0421 \u0410\u0414\u041C\u0418\u041D\u0410: ${req.body.question}`;
  try {
    res.json({ answer: (await llm(sys, user, { json: false, task: "ask", temp: 0.4, max: 4e3 })).trim() });
  } catch (e) {
    __srvCtx.fail(res, e.message);
  }
});
function applyStaffPortrait(m, c) {
  if (!c || typeof c !== "object" || c.found === false) return false;
  if (c.name && __srvCtx.cleanStr(c.name, 80).length >= 3) m.name = __srvCtx.cleanStr(c.name, 80);
  const a = Number(c.age);
  if (a >= 25 && a <= 85) m.age = Math.round(a);
  if (c.nationality) m.nationality = __srvCtx.cleanStr(c.nationality, 40);
  if (c.specialty) m.specialty = __srvCtx.cleanStr(c.specialty, 300);
  if (c.bio) m.bio = __srvCtx.cleanStr(c.bio, 900);
  if (m.role === "head") {
    if (["possession", "press", "counter", "attack", "bus"].includes(c.style)) m.style = c.style;
    if (c.styleTitle) m.styleTitle = __srvCtx.cleanStr(c.styleTitle, 80);
    if (/^\d(-\d){1,3}$/.test(String(c.favoriteFormation || "").trim())) m.favoriteFormation = String(c.favoriteFormation).trim();
    if (c.reputation !== undefined && c.reputation !== null && String(c.reputation).trim() !== "") {
      const tmComp = m.teamId ? __srvCtx.team(m.teamId)?.comp : "";
      m.reputation = normalizeCoachReputation(c.reputation, tmComp || 65);
    }
    if (c.temperament) m.temperament = __srvCtx.cleanStr(c.temperament, 60);
    if (c.quote) m.quote = __srvCtx.cleanStr(c.quote, 200);
  }
  m.pending = false;
  m.verified = true;
  delete m.portraitStatus;
  m.portraitAt = (/* @__PURE__ */ new Date()).toISOString();
  m.updatedAt = m.portraitAt;
  return true;
}
async function staffPortrait(m) {
  if (!hasLLM()) {
    throw new Error("\u041D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438 \u2014 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0440\u0442\u0440\u0435\u0442 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0441\u043E\u0437\u0434\u0430\u043D");
  }
  const tm = __srvCtx.team(m.teamId);
  const meta = __srvCtx.STAFF_ROLES[m.role] || {};
  const prompt = `\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442: ${m.name}. \u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C: ${meta.title || m.role}.${tm ? ` \u041A\u043B\u0443\u0431 \u0432 \u0441\u0438\u043C\u0443\u043B\u044F\u0442\u043E\u0440\u0435: ${tm.name}.` : ""}${m.nationality ? ` \u0413\u0440\u0430\u0436\u0434\u0430\u043D\u0441\u0442\u0432\u043E: ${m.nationality}.` : ""}${m.age ? ` \u0412\u043E\u0437\u0440\u0430\u0441\u0442: ${m.age}.` : ""}\n\u041A\u0440\u0430\u0442\u043A\u0430\u044F \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u043E\u0442 \u043A\u043B\u0443\u0431\u0430: ${m.brief || "\u2014 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u0430"}.\n\u0421\u043E\u0441\u0442\u0430\u0432\u044C \u0447\u0435\u0441\u0442\u043D\u044B\u0439 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0440\u0442\u0440\u0435\u0442 (\u0432\u043A\u043B\u044E\u0447\u0430\u044F \u0441\u043B\u0430\u0431\u044B\u0435 \u0441\u0442\u043E\u0440\u043E\u043D\u044B, \u043E\u0442\u0441\u0442\u0430\u0432\u043A\u0438, \u043F\u0440\u043E\u0432\u0430\u043B\u044B \u0438 \u043A\u043E\u043D\u0444\u043B\u0438\u043A\u0442\u044B, \u0435\u0441\u043B\u0438 \u043E\u043D\u0438 \u0431\u044B\u043B\u0438). \u0415\u0441\u043B\u0438 \u044D\u0442\u043E\u0433\u043E \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 \u043D\u0435 \u0437\u043D\u0430\u0435\u0448\u044C \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u043E\u043C \u0444\u0443\u0442\u0431\u043E\u043B\u0435 \u2014 \u0432\u0435\u0440\u043D\u0438 \u0441\u0442\u0440\u043E\u0433\u043E {"found":false}.`;
  const grounded = __srvCtx.provList()[0]?.n === "gemini";
  const r = await llmJSON(__srvCtx.STAFF_SYS, prompt, { task: "portrait", temp: 0.3, max: 2e3, grounded });
  const card = Array.isArray(r?.players) ? r.players[0] : r;
  const applied = applyStaffPortrait(m, card);
  if (!applied) return { ok: false, notFound: true };
  return { ok: true };
}
__srvCtx.app.post("/api/admin/staff/portrait", __srvCtx.admin, async (req, res) => {
  const m = (__srvCtx.db.staff || []).find((x) => x.id === req.body.id);
  if (!m) return __srvCtx.fail(res, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  if (!hasLLM()) return __srvCtx.fail(res, "\u041D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438 \u2014 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0440\u0442\u0440\u0435\u0442 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0441\u043E\u0437\u0434\u0430\u043D");
  try {
    const r = await staffPortrait(m);
    if (!r.ok) {
      m.pending = false;
      m.verified = false;
      m.portraitStatus = "not_found";
      m.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      __srvCtx.save("staff");
      return __srvCtx.fail(res, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u2014 \u0437\u0430\u0433\u043B\u0443\u0448\u043A\u0430 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u0432\u0430\u043B\u0430\u0441\u044C, \u0437\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0432\u0440\u0443\u0447\u043D\u0443\u044E", 404);
    }
    __srvCtx.save("staff");
    res.json({ ok: 1, member: m });
  } catch (e) {
    return __srvCtx.fail(res, "\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0437\u0434\u0430\u043D\u0438\u044F \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u0430: " + (e?.message || e));
  }
});
__srvCtx.app.post("/api/admin/staff/portraits-all", __srvCtx.admin, async (req, res) => {
  if (!hasLLM()) return __srvCtx.fail(res, "\u041D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438 \u2014 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0435 \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u044B \u043D\u0435 \u043C\u043E\u0433\u0443\u0442 \u0431\u044B\u0442\u044C \u0441\u043E\u0437\u0434\u0430\u043D\u044B");
  let list = (__srvCtx.db.staff || []).filter((x) => req.body.all ? true : x.pending);
  if (req.body.teamId) list = list.filter((x) => x.teamId === req.body.teamId);
  const total = list.length;
  list = list.slice(0, 25);
  let updated = 0, notFound = 0, failed = 0;
  for (const m of list) {
    try {
      const r = await staffPortrait(m);
      if (r.ok) {
        updated++;
      } else {
        m.pending = false;
        m.verified = false;
        m.portraitStatus = "not_found";
        m.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
        notFound++;
      }
    } catch {
      failed++;
    }
    __srvCtx.save("staff");
  }
  res.json({ ok: 1, updated, notFound, failed, left: Math.max(0, total - list.length) });
});
function buildNationalSquadTelegramMessages(
  enriched: any,
  teamType: "main" | "u21",
  mode: "extended" | "final" | "both"
): string[] {
  const isU21 = teamType === "u21";
  const teamHeader = isU21 ? "🇷🇺 <b>МОЛОДЁЖНАЯ СБОРНАЯ РОССИИ U21</b>" : "🇷🇺 <b>СБОРНАЯ РОССИИ</b>";
  const teamShort = isU21 ? "Россия U21" : "Россия";
  const titleStr = __srvCtx.esc(String(enriched?.title || (isU21 ? "Сбор молодёжной сборной U21" : "Сбор национальной команды")).trim());
  const matches: any[] = Array.isArray(enriched?.matches) ? enriched.matches : [];
  const matchesBlock = matches.length
    ? "\n\n📅 <b>Товарищеские матчи:</b>\n" + matches.map((m) => {
      const gDate = m.gameDate || m.date || "";
      const gTime = m.gameTime || m.time || "19:00";
      const pair = m.home !== false
        ? `${__srvCtx.esc(teamShort)} — ${__srvCtx.esc(m.opponent || "Соперник")}`
        : `${__srvCtx.esc(m.opponent || "Соперник")} — ${__srvCtx.esc(teamShort)}`;
      return `• ${pair} (${__srvCtx.esc(__srvCtx.ruDateStr(gDate))} ${__srvCtx.esc(gTime)})`;
    }).join("\n")
    : "";
  const rawSiteUrl = String(__srvCtx.db?.settings?.siteUrl || "").trim().replace(/\/+$/, "");
  const siteLink = rawSiteUrl ? `\n\n🔗 <a href="${__srvCtx.esc(rawSiteUrl)}/#/${isU21 ? "national/u21" : "national"}">Открыть состав сборной на сайте</a>` : "";

  const posGroups: Array<{ icon: string; label: string; poses: Set<string> }> = [
    { icon: "🧤", label: "Вратари", poses: new Set(["ВР"]) },
    { icon: "🛡", label: "Защитники", poses: new Set(["ЛЗ", "ЛФЗ", "ЦЗ", "ПЗ", "ПФЗ"]) },
    { icon: "⚙️", label: "Полузащитники", poses: new Set(["ОП", "ЛП", "ЦП", "ПП", "АП"]) },
    { icon: "⚽", label: "Нападающие", poses: new Set(["ЛВ", "ЦФ", "СТ", "ПВ"]) },
  ];

  const formatSection = (list: any[], stageTitle: string): string => {
    const sorted = [...(Array.isArray(list) ? list : [])].sort(__srvCtx.compareNationalPlayersPosClubAge);
    const lines: string[] = [`${stageTitle} <b>(${sorted.length})</b>`];
    const usedIds = new Set<string>();
    let num = 1;
    for (const grp of posGroups) {
      const chunk = sorted.filter((p) => grp.poses.has(String(p?.pos || "")));
      if (!chunk.length) continue;
      lines.push("");
      lines.push(`${grp.icon} <b>${grp.label} (${chunk.length}):</b>`);
      for (const p of chunk) {
        usedIds.add(String(p.id));
        const abroadMark = p.isAbroad ? " 🌍" : "";
        lines.push(`${num++}. <b>${__srvCtx.esc(p.name)}</b> (${__srvCtx.esc(p.pos || "—")}) — ${__srvCtx.esc(p.teamName || "—")}${abroadMark}`);
      }
    }
    const rest = sorted.filter((p) => !usedIds.has(String(p.id)));
    if (rest.length) {
      lines.push("");
      lines.push(`🔹 <b>Другие (${rest.length}):</b>`);
      for (const p of rest) {
        const abroadMark = p.isAbroad ? " 🌍" : "";
        lines.push(`${num++}. <b>${__srvCtx.esc(p.name)}</b> (${__srvCtx.esc(p.pos || "—")}) — ${__srvCtx.esc(p.teamName || "—")}${abroadMark}`);
      }
    }
    return lines.join("\n");
  };

  const extList = Array.isArray(enriched?.extendedPlayers) ? enriched.extendedPlayers : [];
  const finList = Array.isArray(enriched?.finalPlayers) ? enriched.finalPlayers : [];

  if (mode === "extended") {
    return [`${teamHeader}\n🏆 <b>${titleStr}</b>${matchesBlock}\n\n${formatSection(extList, "📋 <b>РАСШИРЕННЫЙ СОСТАВ</b>")}${siteLink}`];
  }
  if (mode === "final") {
    return [`${teamHeader}\n🏆 <b>${titleStr}</b>${matchesBlock}\n\n${formatSection(finList, "✅ <b>ИТОГОВЫЙ СОСТАВ (КОГО ВЫЗВАЛИ)</b>")}${siteLink}`];
  }

  const extSec = formatSection(extList, "📋 <b>РАСШИРЕННЫЙ СОСТАВ</b>");
  const finSec = formatSection(finList, "✅ <b>ИТОГОВЫЙ СОСТАВ (КОГО ВЫЗВАЛИ)</b>");
  const combined = `${teamHeader}\n🏆 <b>${titleStr}</b>${matchesBlock}\n\n${extSec}\n\n${finSec}${siteLink}`;
  if (combined.length <= 3700) {
    return [combined];
  }
  return [
    `${teamHeader}\n🏆 <b>${titleStr}</b>${matchesBlock}\n\n${extSec}`,
    `${teamHeader}\n🏆 <b>${titleStr}</b>\n\n${finSec}${siteLink}`
  ];
}
}

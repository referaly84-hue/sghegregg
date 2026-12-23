// AI provider failover/circuit-breaker, usage tracking, JSON recovery, cardFrom, createPlayers & weather cache
// Extracted from server.ts (50 top-level statements).

import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import crypto2 from "crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import type { AiRuntimeContextStore, ServerContext } from "./server_types.ts";

export function registerAiRuntimeModule(__srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    CARD_SYS: { enumerable: true, configurable: true, get: () => CARD_SYS },
    GEMINI_CIRCUIT_WINDOW_MS: { enumerable: true, configurable: true, get: () => GEMINI_CIRCUIT_WINDOW_MS },
    MISTRAL_CIRCUIT_WINDOW_MS: { enumerable: true, configurable: true, get: () => MISTRAL_CIRCUIT_WINDOW_MS },
    MISTRAL_FALLBACK_WINDOW_MS: { enumerable: true, configurable: true, get: () => MISTRAL_FALLBACK_WINDOW_MS },
    aiAllowed: { enumerable: true, configurable: true, get: () => aiAllowed },
    aiCtx: { enumerable: true, configurable: true, get: () => aiCtx },
    aiHistoryLoadedFromPg: { enumerable: true, configurable: true, get: () => aiHistoryLoadedFromPg, set: (v: any) => { aiHistoryLoadedFromPg = v; } },
    aiTodayStr: { enumerable: true, configurable: true, get: () => aiTodayStr },
    areAllProvidersAuthBlocked: { enumerable: true, configurable: true, get: () => areAllProvidersAuthBlocked },
    callProv: { enumerable: true, configurable: true, get: () => callProv },
    cardFrom: { enumerable: true, configurable: true, get: () => cardFrom },
    clearKeyCooldown: { enumerable: true, configurable: true, get: () => clearKeyCooldown },
    coolKey: { enumerable: true, configurable: true, get: () => coolKey },
    createPlayers: { enumerable: true, configurable: true, get: () => createPlayers },
    ensureKeyStat: { enumerable: true, configurable: true, get: () => ensureKeyStat },
    findPlayerByName: { enumerable: true, configurable: true, get: () => findPlayerByName },
    geminiFailStreak: { enumerable: true, configurable: true, get: () => geminiFailStreak, set: (v: any) => { geminiFailStreak = v; } },
    geminiLastFailAt: { enumerable: true, configurable: true, get: () => geminiLastFailAt, set: (v: any) => { geminiLastFailAt = v; } },
    geminiRoundRobinIndex: { enumerable: true, configurable: true, get: () => geminiRoundRobinIndex, set: (v: any) => { geminiRoundRobinIndex = v; } },
    getCooldownEntry: { enumerable: true, configurable: true, get: () => getCooldownEntry },
    getCooldownUntil: { enumerable: true, configurable: true, get: () => getCooldownUntil },
    isKeyBlocked: { enumerable: true, configurable: true, get: () => isKeyBlocked },
    keyCooldown: { enumerable: true, configurable: true, get: () => keyCooldown },
    llog: { enumerable: true, configurable: true, get: () => llog },
    mistralFallbackFailStreak: { enumerable: true, configurable: true, get: () => mistralFallbackFailStreak, set: (v: any) => { mistralFallbackFailStreak = v; } },
    mistralFallbackLastFailAt: { enumerable: true, configurable: true, get: () => mistralFallbackLastFailAt, set: (v: any) => { mistralFallbackLastFailAt = v; } },
    mistralFallbackUntil: { enumerable: true, configurable: true, get: () => mistralFallbackUntil, set: (v: any) => { mistralFallbackUntil = v; } },
    mistralPrimaryFailStreak: { enumerable: true, configurable: true, get: () => mistralPrimaryFailStreak, set: (v: any) => { mistralPrimaryFailStreak = v; } },
    mistralPrimaryLastFailAt: { enumerable: true, configurable: true, get: () => mistralPrimaryLastFailAt, set: (v: any) => { mistralPrimaryLastFailAt = v; } },
    mistralRoundRobinIndex: { enumerable: true, configurable: true, get: () => mistralRoundRobinIndex, set: (v: any) => { mistralRoundRobinIndex = v; } },
    mistralSkipUntil: { enumerable: true, configurable: true, get: () => mistralSkipUntil, set: (v: any) => { mistralSkipUntil = v; } },
    modelErrorStreak: { enumerable: true, configurable: true, get: () => modelErrorStreak },
    parseJSON: { enumerable: true, configurable: true, get: () => parseJSON },
    provList: { enumerable: true, configurable: true, get: () => provList },
    recordAiKeyAttempt: { enumerable: true, configurable: true, get: () => recordAiKeyAttempt },
    recordModelSuccess: { enumerable: true, configurable: true, get: () => recordModelSuccess },
    resetAllAiFailoverState: { enumerable: true, configurable: true, get: () => resetAllAiFailoverState },
    stickyFallbackModel: { enumerable: true, configurable: true, get: () => stickyFallbackModel, set: (v: any) => { stickyFallbackModel = v; } },
    weather: { enumerable: true, configurable: true, get: () => weather },
  });

function getKeyId(key: string): string {
  return crypto2.createHash("sha256").update(String(key || "")).digest("hex").slice(0, 12);
}

var aiCtx = new AsyncLocalStorage<AiRuntimeContextStore>();

var aiAllowed = () => !!aiCtx.getStore()?.ai;

function provList() {
  __srvCtx.syncSecretsFromDisk();
  const L = [];
  const gKeys = __srvCtx.getGeminiKeys();
  const mKeys = __srvCtx.secList(__srvCtx.HARDCODED.mistralKeys, process.env.MISTRAL_API_KEY);
  const oKeys = __srvCtx.secList(__srvCtx.HARDCODED.openrouterKeys, process.env.OPENROUTER_API_KEY);
  const gModel = __srvCtx.getGeminiModel();
  for (let i = 0; i < gKeys.length; i++) {
    L.push({ n: "gemini", id: `gemini_proj_${i + 1}`, key: gKeys[i], model: gModel, max: 32e3 });
  }
  for (let i = 0; i < mKeys.length; i++) {
    L.push({
      n: "mistral",
      id: `mistral_${i + 1}`,
      key: mKeys[i],
      base: "https://api.mistral.ai/v1",
      model: __srvCtx.HARDCODED.mistralModel || __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL,
      fallbackModel: __srvCtx.HARDCODED.mistralFallbackModel || __srvCtx.DEFAULT_MISTRAL_FALLBACK_MODEL,
      max: 32e3
    });
  }
  for (let i = 0; i < oKeys.length; i++) {
    L.push({ n: "openrouter", id: `openrouter_${i + 1}`, key: oKeys[i], base: "https://openrouter.ai/api/v1", model: __srvCtx.HARDCODED.openrouterModel, max: 32e3 });
  }
  return L;
}

function httpErr(status: number, body: any) {
  const raw = JSON.stringify(body);
  const cleanMsg = __srvCtx.extractReadableGeminiMessage(raw);
  let msg = `HTTP ${status}: ${cleanMsg.slice(0, 220)}`;
  if (status === 401) {
    msg = `HTTP 401: Недействительный API-ключ или истёк токен. Проверьте ключ в Settings > Secrets или в настройках администратора.`;
  } else if (status === 402) {
    msg = `HTTP 402: Необходима подписка или пополнение баланса для этого API-ключа (${cleanMsg.slice(0, 160)}).`;
  } else if (status === 403) {
    msg = `HTTP 403: Доступ запрещён (${cleanMsg.slice(0, 180)}). Проверьте API-ключ.`;
  }
  const authInvalid = status === 401 || status === 403;
  const billingInvalid = status === 402;
  const leaked = /reported\s+as\s+leaked|key\s+was\s+leaked|\bleaked\b/i.test(cleanMsg);
  return Object.assign(new Error(msg), { status, body, authInvalid, billingInvalid, leaked, daily: /PerDay|per day|daily/i.test(raw) });
}

var aiKeyStats = /* @__PURE__ */ new Map();

function aiTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function ensureKeyStat(key: string) {
  const keyId = crypto2.createHash("sha256").update(key).digest("hex").slice(0, 12);
  const tail = "\u2026" + key.slice(-4);
  const today = aiTodayStr();
  let st = aiKeyStats.get(key);
  if (!st) {
    const savedDaily = __srvCtx.db?.settings?.aiUsageDaily?.[today]?.keys?.[keyId];
    st = {
      keyId,
      tail,
      todayDate: today,
      rpmTimestamps: [] as number[],
      tpmEvents: [] as Array<{ ts: number; tokens: number }>,
      todayRequests: Number(savedDaily?.requests || 0),
      todayOk: Number(savedDaily?.ok || 0),
      todayErrors: Number(savedDaily?.errors || 0),
      todayRateLimits: Number(savedDaily?.rateLimits || 0),
      todayPromptTokens: Number(savedDaily?.promptTokens || 0),
      todayOutputTokens: Number(savedDaily?.outputTokens || 0),
      todayThoughtTokens: Number(savedDaily?.thoughtTokens || 0),
      todayTotalTokens: Number(savedDaily?.totalTokens || 0),
      totalLatencyMs: Number(savedDaily?.totalLatencyMs || 0),
      latencySamples: Number(savedDaily?.latencySamples || 0),
      lastUsedAt: Number(savedDaily?.lastUsedAt || 0),
      lastOkAt: Number(savedDaily?.lastOkAt || 0),
      lastErrorAt: Number(savedDaily?.lastErrorAt || 0),
      lastErrorMsg: __srvCtx.extractReadableGeminiMessage(savedDaily?.lastErrorMsg || ""),
      lastErrorStatus: Number(savedDaily?.lastErrorStatus || 0),
      byModel: new Map<string, any>()
    };
    if (savedDaily?.byModel && typeof savedDaily.byModel === "object") {
      for (const [mName, mData] of Object.entries(savedDaily.byModel as Record<string, any>)) {
        st.byModel.set(mName, {
          rpmTimestamps: [] as number[],
          tpmEvents: [] as Array<{ ts: number; tokens: number }>,
          todayRequests: Number(mData?.requests || 0),
          todayOk: Number(mData?.ok || 0),
          todayErrors: Number(mData?.errors || 0),
          todayRateLimits: Number(mData?.rateLimits || 0),
          todayTotalTokens: Number(mData?.totalTokens || 0),
          totalLatencyMs: Number(mData?.totalLatencyMs || 0),
          latencySamples: Number(mData?.latencySamples || 0),
          lastUsedAt: Number(mData?.lastUsedAt || 0),
          lastOkAt: Number(mData?.lastOkAt || 0),
          lastErrorAt: Number(mData?.lastErrorAt || 0),
          lastErrorMsg: __srvCtx.extractReadableGeminiMessage(mData?.lastErrorMsg || ""),
          lastErrorStatus: Number(mData?.lastErrorStatus || 0)
        });
      }
    }
    aiKeyStats.set(key, st);
  }
  if (st.todayDate !== today) {
    st.todayDate = today;
    st.todayRequests = 0;
    st.todayOk = 0;
    st.todayErrors = 0;
    st.todayRateLimits = 0;
    st.todayPromptTokens = 0;
    st.todayOutputTokens = 0;
    st.todayThoughtTokens = 0;
    st.todayTotalTokens = 0;
    st.totalLatencyMs = 0;
    st.latencySamples = 0;
    st.byModel.clear();
  }
  return st;
}

function ensureModelStat(st: any, model: string) {
  let ms = st.byModel.get(model);
  if (!ms) {
    ms = {
      rpmTimestamps: [] as number[],
      tpmEvents: [] as Array<{ ts: number; tokens: number }>,
      todayRequests: 0,
      todayOk: 0,
      todayErrors: 0,
      todayRateLimits: 0,
      todayTotalTokens: 0,
      totalLatencyMs: 0,
      latencySamples: 0,
      lastUsedAt: 0,
      lastOkAt: 0,
      lastErrorAt: 0,
      lastErrorMsg: "",
      lastErrorStatus: 0
    };
    st.byModel.set(model, ms);
  }
  return ms;
}

function pruneWindow(arr: any[], now: number) {
  const cutoff = now - 60000;
  while (arr.length && (typeof arr[0] === "number" ? arr[0] : arr[0].ts) < cutoff) arr.shift();
}

var aiUsageSaveTimer: any = null;

function persistAiUsageToSettings() {
  if (!__srvCtx.db || !__srvCtx.db.settings) return;
  const today = aiTodayStr();
  __srvCtx.db.settings.aiUsageDaily ||= {};
  for (const d of Object.keys(__srvCtx.db.settings.aiUsageDaily)) {
    if (d < today) {
      const diffDays = (Date.parse(today) - Date.parse(d)) / 86400000;
      if (diffDays > 3) delete __srvCtx.db.settings.aiUsageDaily[d];
    }
  }
  const dayBucket: Record<string, any> = {};
  for (const st of aiKeyStats.values()) {
    if (st.todayDate !== today) continue;
    const byM: Record<string, any> = {};
    for (const [mName, ms] of st.byModel.entries()) {
      byM[mName] = {
        requests: ms.todayRequests,
        ok: ms.todayOk,
        errors: ms.todayErrors,
        rateLimits: ms.todayRateLimits,
        totalTokens: ms.todayTotalTokens,
        totalLatencyMs: ms.totalLatencyMs,
        latencySamples: ms.latencySamples,
        lastUsedAt: ms.lastUsedAt,
        lastOkAt: ms.lastOkAt,
        lastErrorAt: ms.lastErrorAt,
        lastErrorMsg: ms.lastErrorMsg,
        lastErrorStatus: ms.lastErrorStatus
      };
    }
    dayBucket[st.keyId] = {
      tail: st.tail,
      requests: st.todayRequests,
      ok: st.todayOk,
      errors: st.todayErrors,
      rateLimits: st.todayRateLimits,
      promptTokens: st.todayPromptTokens,
      outputTokens: st.todayOutputTokens,
      thoughtTokens: st.todayThoughtTokens,
      totalTokens: st.todayTotalTokens,
      totalLatencyMs: st.totalLatencyMs,
      latencySamples: st.latencySamples,
      lastUsedAt: st.lastUsedAt,
      lastOkAt: st.lastOkAt,
      lastErrorAt: st.lastErrorAt,
      lastErrorMsg: st.lastErrorMsg,
      lastErrorStatus: st.lastErrorStatus,
      byModel: byM
    };
  }
  __srvCtx.db.settings.aiUsageDaily[today] = { keys: dayBucket };
  if (!aiUsageSaveTimer) {
    aiUsageSaveTimer = setTimeout(() => {
      aiUsageSaveTimer = null;
      try { __srvCtx.save("settings"); } catch {}
    }, 3000);
  }
}

function recordAiKeyAttempt(key: string, model: string, info: { ok: boolean; ms: number; usage?: any; errMsg?: string; status?: number }) {
  if (!key) return;
  const now = Date.now();
  const st = ensureKeyStat(key);
  const ms = ensureModelStat(st, model);

  pruneWindow(st.rpmTimestamps, now);
  pruneWindow(st.tpmEvents, now);
  pruneWindow(ms.rpmTimestamps, now);
  pruneWindow(ms.tpmEvents, now);

  st.rpmTimestamps.push(now);
  ms.rpmTimestamps.push(now);
  st.todayRequests++;
  ms.todayRequests++;
  st.lastUsedAt = now;
  ms.lastUsedAt = now;

  if (info.ok) {
    st.todayOk++;
    ms.todayOk++;
    st.lastOkAt = now;
    ms.lastOkAt = now;
    st.totalLatencyMs += info.ms || 0;
    st.latencySamples++;
    ms.totalLatencyMs += info.ms || 0;
    ms.latencySamples++;
    const u = info.usage || {};
    const tot = Number(u.totalTokens || 0);
    st.todayPromptTokens += Number(u.promptTokens || 0);
    st.todayOutputTokens += Number(u.outputTokens || 0);
    st.todayThoughtTokens += Number(u.thoughtTokens || 0);
    st.todayTotalTokens += tot;
    ms.todayTotalTokens += tot;
    if (tot > 0) {
      st.tpmEvents.push({ ts: now, tokens: tot });
      ms.tpmEvents.push({ ts: now, tokens: tot });
    }
  } else {
    st.todayErrors++;
    ms.todayErrors++;
    if (info.status === 429) {
      st.todayRateLimits++;
      ms.todayRateLimits++;
    }
    st.lastErrorAt = now;
    ms.lastErrorAt = now;
    st.lastErrorMsg = String(info.errMsg || "").slice(0, 240);
    ms.lastErrorMsg = st.lastErrorMsg;
    st.lastErrorStatus = Number(info.status || 0);
    ms.lastErrorStatus = st.lastErrorStatus;
  }
  persistAiUsageToSettings();
}

async function callProv(p: any, sys: string, user: string, o: any = {}) {
  const defaultTimeoutMs = p.n === "gemini" && __srvCtx.workerBase()
    ? (o.max >= 16e3 ? 15e4 : o.max >= 4e3 ? 6e4 : 3e4)
    : (o.max >= 16e3 ? 18e4 : o.max >= 4e3 ? 6e4 : 3e4);
  const timeoutMs = o.timeoutMs || defaultTimeoutMs;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    if (p.n === "gemini") {
      const model = __srvCtx.resolveGeminiModel(p.model);
      const ai = new GoogleGenAI({
        apiKey: p.key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
            ...(__srvCtx.workerBase() && __srvCtx.HARDCODED.workerSecret ? { "x-proxy-secret": __srvCtx.HARDCODED.workerSecret } : {})
          },
          ...(__srvCtx.workerBase() ? { baseUrl: __srvCtx.workerBase() + "/gemini" } : {})
        }
      });
      const config: any = {
        abortSignal: ctl.signal
      };
      if (sys && String(sys).trim()) {
        config.systemInstruction = String(sys);
      }
      if (o.grounded) {
        config.tools = [{ googleSearch: {} }];
      } else if (o.json) {
        config.responseMimeType = "application/json";
        if (o.schema && typeof o.schema === "object") {
          config.responseSchema = o.schema;
        }
      }
      const isGemini4 = /^gemini-4-/i.test(model);
      const isGemini3Or4 = /^gemini-(?:3(?:\.\d+)?(?:-flash)?|4-)/i.test(model) && !/flash-lite/i.test(model);
      if (isGemini3Or4 && o.thinking !== false) {
        config.thinkingConfig = { thinkingLevel: o.thinkingLevel || ThinkingLevel.LOW };
      }
      if (!isGemini4 && o.temp !== undefined) {
        config.temperature = o.temp;
      }
      const reqMax = Number(o.max || 8192);
      // Always pass explicit maxOutputTokens (including gemini-4-*), reserving headroom for thinking tokens
      const safeMax = isGemini3Or4 ? Math.max(reqMax, 4096) : reqMax;
      config.maxOutputTokens = Math.min(safeMax, p.max || 32768);
      const extractUsage = (resp: any) => {
        const um = resp?.usageMetadata || {};
        const promptTokens = Number(um.promptTokenCount || 0);
        const outputTokens = Number(um.candidatesTokenCount || 0);
        const thoughtTokens = Number(um.thoughtsTokenCount || 0);
        const totalTokens = Number(um.totalTokenCount || (promptTokens + outputTokens + thoughtTokens));
        return { promptTokens, outputTokens, thoughtTokens, totalTokens };
      };
      const runGeminiOnce = async (reqConfig: any) => {
        let lastFinishReason = "";
        let textOut = "";
        if (Number(o.max || 0) >= 4000) {
          let fullText = "";
          let lastUsageMeta: any = null;
          const stream = await ai.models.generateContentStream({
            model,
            contents: user,
            config: reqConfig
          });
          for await (const chunk of stream) {
            const t = chunk?.text;
            if (t) fullText += t;
            if (chunk?.usageMetadata) lastUsageMeta = chunk.usageMetadata;
            const fr = chunk?.candidates?.[0]?.finishReason;
            if (fr) lastFinishReason = String(fr);
          }
          o._lastUsage = extractUsage({ usageMetadata: lastUsageMeta });
          textOut = fullText;
        } else {
          const resp = await ai.models.generateContent({
            model,
            contents: user,
            config: reqConfig
          });
          o._lastUsage = extractUsage(resp);
          lastFinishReason = String(resp?.candidates?.[0]?.finishReason || "");
          textOut = resp.text || "";
        }
        o._finishReason = lastFinishReason;
        if (lastFinishReason === "MAX_TOKENS") {
          throw Object.assign(
            new Error("Ответ Gemini оборвался по лимиту токенов (finishReason: MAX_TOKENS)"),
            { truncated: true, finishReason: "MAX_TOKENS", badJson: true }
          );
        }
        return textOut;
      };
      try {
        return await runGeminiOnce(config);
      } catch (err: any) {
        if (err?.truncated) throw err;
        const d = __srvCtx.parseGeminiErrorDetails(err);
        const canDropThinking = d.status === 400 && config.thinkingConfig && /thinking/i.test(d.msg);
        const canDropSchema = d.status === 400 && config.responseSchema && /schema|response_schema|responseSchema|invalid.*argument|nesting|properties/i.test(d.msg);
        if (canDropThinking || canDropSchema) {
          try {
            const fallbackConfig: any = { ...config };
            if (canDropThinking) delete fallbackConfig.thinkingConfig;
            if (canDropSchema) delete fallbackConfig.responseSchema;
            return await runGeminiOnce(fallbackConfig);
          } catch (err2: any) {
            if (err2?.truncated) throw err2;
            const d2 = __srvCtx.parseGeminiErrorDetails(err2);
            if (d2.status || d2.networkError) {
              throw Object.assign(new Error(d2.msg), {
                status: d2.status,
                daily: d2.daily,
                authInvalid: d2.authInvalid,
                leaked: d2.leaked,
                networkError: d2.networkError,
                retryAfterMs: d2.retryAfterMs
              });
            }
            throw err2;
          }
        }
        if (d.status || d.networkError) {
          throw Object.assign(new Error(d.msg), {
            status: d.status,
            daily: d.daily,
            authInvalid: d.authInvalid,
            leaked: d.leaked,
            networkError: d.networkError,
            retryAfterMs: d.retryAfterMs
          });
        }
        throw err;
      }
    }
    const messages: any[] = [];
    const sysTxt = sys && String(sys).trim() ? String(sys) : "";
    const userTxt = String(user || "");
    if (sysTxt) messages.push({ role: "system", content: sysTxt });
    messages.push({ role: "user", content: userTxt });
    const reqBody: any = {
      model: p.model,
      messages,
      temperature: o.temp ?? 0.7,
      max_tokens: Math.max(64, Math.min(Math.round(Number(o.max || 16000)), p.max || 32000))
    };
    if (o.json) reqBody.response_format = { type: "json_object" };
    const execOpenAiLike = async (payloadBody: any) => {
      const r = await fetch(p.base + "/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + p.key },
        body: JSON.stringify(payloadBody),
        signal: ctl.signal
      });
      const j = await r.json().catch(() => ({}));
      return { r, j };
    };
    let { r, j } = await execOpenAiLike(reqBody);
    if (!r.ok && r.status === 400) {
      const errRaw = JSON.stringify(j || {});
      const retryBody: any = { ...reqBody };
      let shouldRetry = false;
      if (retryBody.response_format && /response_format|json_object|structured|unsupported/i.test(errRaw)) {
        delete retryBody.response_format;
        shouldRetry = true;
      }
      if (retryBody.max_tokens > 8192 && /max_tokens|context|length|too\s+large|maximum/i.test(errRaw)) {
        retryBody.max_tokens = 8192;
        shouldRetry = true;
      }
      if (shouldRetry) {
        ({ r, j } = await execOpenAiLike(retryBody));
      }
    }
    if (!r.ok) throw httpErr(r.status, j);
    if (j?.usage) {
      o._lastUsage = {
        promptTokens: Number(j.usage.prompt_tokens || 0),
        outputTokens: Number(j.usage.completion_tokens || 0),
        thoughtTokens: 0,
        totalTokens: Number(j.usage.total_tokens || 0)
      };
    }
    const finishReason = String(j.choices?.[0]?.finish_reason || "");
    o._finishReason = finishReason;
    if (finishReason === "length") {
      throw Object.assign(
        new Error("Ответ ИИ оборвался по лимиту токенов (finish_reason: length)"),
        { truncated: true, finishReason: "MAX_TOKENS", badJson: true }
      );
    }
    const rawContent = j.choices?.[0]?.message?.content;
    if (typeof rawContent === "string") return rawContent;
    if (Array.isArray(rawContent)) {
      return rawContent.map((part: any) => typeof part === "string" ? part : (part?.text || "")).join("");
    }
    return "";
  } finally {
    clearTimeout(to);
  }
}

function llog(e: any) {
  __srvCtx.db.llmlog ||= [];
  __srvCtx.db.llmlog.push({ ts: Date.now(), ...e });
  if (__srvCtx.db.llmlog.length > 200) __srvCtx.db.llmlog.shift();
}

var aiHistoryLoadedFromPg = false;

var keyCooldown = /* @__PURE__ */ new Map();

var modelErrorStreak = /* @__PURE__ */ new Map<string, { streak: number; lastFailAt: number; lastOkAt: number; lastErr: string }>();

var stickyFallbackModel: { model: string; until: number; replacedModel: string } | null = null;

var geminiRoundRobinIndex = 0;

var mistralRoundRobinIndex = 0;

const GEMINI_CIRCUIT_WINDOW_MS = 90 * 1000;

const MISTRAL_FALLBACK_WINDOW_MS = 10 * 60 * 1000;

const MISTRAL_CIRCUIT_WINDOW_MS = 90 * 1000;

var geminiFailStreak = 0;

var geminiLastFailAt = 0;

var mistralPrimaryFailStreak = 0;

var mistralPrimaryLastFailAt = 0;

var mistralFallbackUntil = 0;

var mistralFallbackFailStreak = 0;

var mistralFallbackLastFailAt = 0;

var mistralSkipUntil = 0;

function resetAllAiFailoverState() {
  keyCooldown.clear();
  modelErrorStreak.clear();
  stickyFallbackModel = null;
  geminiFailStreak = 0;
  geminiLastFailAt = 0;
  mistralPrimaryFailStreak = 0;
  mistralPrimaryLastFailAt = 0;
  mistralFallbackUntil = 0;
  mistralFallbackFailStreak = 0;
  mistralFallbackLastFailAt = 0;
  mistralSkipUntil = 0;
}

function recordModelSuccess(model: string) {
  if (!model) return;
  const now = Date.now();
  const prev = modelErrorStreak.get(model);
  modelErrorStreak.set(model, {
    streak: 0,
    lastFailAt: prev?.lastFailAt || 0,
    lastOkAt: now,
    lastErr: ""
  });
  const primary = __srvCtx.getGeminiModel();
  if (model === primary) {
    if (stickyFallbackModel) stickyFallbackModel = null;
    return;
  }
  const pStreak = modelErrorStreak.get(primary);
  const pFailedRecently = !!pStreak && pStreak.streak >= 2 && (now - pStreak.lastFailAt < 15 * 60 * 1000);
  const pCooling = __srvCtx.getGeminiKeys().some((k) => !!getCooldownEntry(k, primary, now));
  if (pFailedRecently || pCooling) {
    stickyFallbackModel = {
      model,
      until: now + 15 * 60 * 1000,
      replacedModel: primary
    };
  }
}

function coolKeyId(key: string, model = ""): string {
  return model ? `${key}::${model}` : key;
}

var coolKey = (p: any, e: any, modelOverride?: string) => {
  const now = Date.now();
  const model = modelOverride || (p?.n === "gemini" ? (p.model || __srvCtx.getGeminiModel()) : (p?.model || ""));
  const isLeaked = !!(e.leaked || /reported\s+as\s+leaked|key\s+was\s+leaked|\bleaked\b/i.test(String(e.message || "")));
  const isBilling = !!(e.billingInvalid || e.status === 402);
  const isAuth = !!(e.authInvalid || isLeaked || isBilling || e.status === 401 || e.status === 403);
  let streak = 1;
  if (model && !isAuth) {
    const prev = modelErrorStreak.get(model);
    const sameWindow = prev && (now - prev.lastFailAt < 30 * 60 * 1000);
    streak = sameWindow ? prev.streak + 1 : 1;
    modelErrorStreak.set(model, {
      streak,
      lastFailAt: now,
      lastOkAt: prev?.lastOkAt || 0,
      lastErr: String(e.message || "").slice(0, 160)
    });
    if (stickyFallbackModel && stickyFallbackModel.model === model) {
      stickyFallbackModel = null;
    }
  }
  const transientMs = streak >= 3 ? 3 * 6e4 : streak === 2 ? 45e3 : 20e3;
  const rateLimitMs = p?.n === "mistral"
    ? (e.retryAfterMs || (streak >= 2 ? 25e3 : 10e3))
    : (e.retryAfterMs || (streak >= 2 ? 12e4 : 6e4));
  const ms = isBilling
    ? 60 * 6e4
    : isAuth
      ? 30 * 6e4
      : e.status === 404
        ? 60 * 6e4
        : e.daily
          ? 4 * 60 * 6e4
          : e.status === 429
            ? rateLimitMs
            : e.status >= 500 || e.name === "AbortError" || e.networkError
              ? transientMs
              : 30e3;
  const ck = isAuth ? coolKeyId(p.key, "__AUTH__") : coolKeyId(p.key, model);
  keyCooldown.set(ck, {
    until: now + ms,
    status: e.status || 0,
    daily: !!e.daily,
    authInvalid: isAuth,
    billingInvalid: isBilling,
    leaked: isLeaked,
    notFound: e.status === 404,
    model,
    streak,
    reason: String(e.message || "").slice(0, 220)
  });
  if (isAuth && p?.n === "gemini" && p?.key && __srvCtx.db?.settings) {
    const kid = getKeyId(p.key);
    const prevIds = Array.isArray(__srvCtx.db.settings.lastAuthFailedKeyIds) ? __srvCtx.db.settings.lastAuthFailedKeyIds : [];
    if (!prevIds.includes(kid)) {
      __srvCtx.db.settings.lastAuthFailedKeyIds = [...prevIds.slice(-19), kid];
      try { __srvCtx.save("settings"); } catch {}
    }
  }
};

function getCooldownUntil(entry: any): number {
  if (!entry) return 0;
  return typeof entry === "number" ? entry : Number(entry.until || 0);
}

function getCooldownEntry(key: string, model = "", now = Date.now()) {
  const authCk = coolKeyId(key, "__AUTH__");
  const authEntry = keyCooldown.get(authCk);
  if (authEntry) {
    if (getCooldownUntil(authEntry) > now) return authEntry;
    keyCooldown.delete(authCk);
  }
  const ck = coolKeyId(key, model);
  const entry = keyCooldown.get(ck);
  if (entry) {
    if (getCooldownUntil(entry) > now) return entry;
    keyCooldown.delete(ck);
  }
  if (model) {
    const legacy = keyCooldown.get(key);
    if (legacy) {
      if (getCooldownUntil(legacy) > now) return legacy;
      keyCooldown.delete(key);
    }
  }
  return null;
}

function clearKeyCooldown(key: string, model?: string) {
  if (!key) return;
  if (model) {
    keyCooldown.delete(coolKeyId(key, model));
    keyCooldown.delete(key);
    return;
  }
  for (const k of Array.from(keyCooldown.keys())) {
    if (k === key || String(k).startsWith(`${key}::`)) {
      keyCooldown.delete(k);
    }
  }
}

function isKeyBlocked(key: string, now = Date.now(), model = __srvCtx.getGeminiModel()): boolean {
  return !!getCooldownEntry(key, model, now);
}

function areAllProvidersAuthBlocked(now = Date.now()): boolean {
  const all = provList();
  if (!all.length) return false;
  const gModel = __srvCtx.getEffectiveGeminiModel(now);
  const mModel = __srvCtx.getEffectiveMistralModel(now);
  for (const p of all) {
    const model = p.n === "gemini" ? gModel : (p.n === "mistral" ? mModel : p.model);
    const kc = getCooldownEntry(p.key, model, now);
    if (!kc || !kc.authInvalid) return false;
  }
  return true;
}

function repairJsonCandidate(raw: string) {
  let out = "";
  let nonStr = "";
  let inStr = false;
  let esc = false;
  const flushNonStr = () => {
    if (!nonStr) return;
    out += nonStr
      .replace(/([:\[,]\s*-?)0+(\d+)/g, "$1$2")
      .replace(/([:\[,]\s*)\+(\d+)/g, "$1$2");
    nonStr = "";
  };
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      if (esc) {
        out += ch;
        esc = false;
      } else if (ch === "\\") {
        out += ch;
        esc = true;
      } else if (ch === "\"") {
        out += ch;
        inStr = false;
      } else if (ch === "\n") {
        out += "\\n";
      } else if (ch === "\r") {
        out += "\\r";
      } else if (ch === "\t") {
        out += "\\t";
      } else if (ch.charCodeAt(0) < 32) {
        out += " ";
      } else {
        out += ch;
      }
      continue;
    }
    if (ch === "\"") {
      flushNonStr();
      inStr = true;
      out += ch;
      continue;
    }
    if (ch === "/" && raw[i + 1] === "/") {
      while (i < raw.length && raw[i] !== "\n") i++;
      continue;
    }
    nonStr += ch;
  }
  flushNonStr();
  return out.replace(/,\s*([}\]])/g, "$1");
}

function parseJSON(t: any) {
  let s = String(t || "").replace(/^\uFEFF/, "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*?(?=[{\[])/gi, "")
    .trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) s = fence[1].trim();
  else s = s.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi, "").trim();
  const tryParse = (c: string) => {
    try {
      return JSON.parse(c);
    } catch {
      try {
        return JSON.parse(repairJsonCandidate(c));
      } catch {
        return void 0;
      }
    }
  };
  let parsed = tryParse(s);
  if (parsed !== void 0) return parsed;
  const firstObj = s.indexOf("{"), lastObj = s.lastIndexOf("}");
  const firstArr = s.indexOf("["), lastArr = s.lastIndexOf("]");
  if (firstArr >= 0 && lastArr > firstArr && (firstObj < 0 || firstArr < firstObj)) {
    parsed = tryParse(s.slice(firstArr, lastArr + 1));
    if (parsed !== void 0) return parsed;
  }
  if (firstObj >= 0 && lastObj > firstObj) {
    parsed = tryParse(s.slice(firstObj, lastObj + 1));
    if (parsed !== void 0) return parsed;
  }
  if (firstArr >= 0 && lastArr > firstArr) {
    parsed = tryParse(s.slice(firstArr, lastArr + 1));
    if (parsed !== void 0) return parsed;
  }
  throw new Error("\u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u044C \u0432\u0435\u0440\u043D\u0443\u043B\u0430 \u043D\u0435-JSON");
}

function clampCardText(v: any, maxLen: number): string {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s.length <= maxLen) return s;
  const slice = s.slice(0, maxLen);
  const cut = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("!"), slice.lastIndexOf(";"), slice.lastIndexOf(" "));
  return (cut >= maxLen * 0.6 ? slice.slice(0, cut) : slice).trim().replace(/[,;:\-]+$/, "") + "…";
}

var CARD_SYS = `Ты — жёсткий, объективный футбольный скаут-аналитик для симулятора. По имени игрока верни КРАТКУЮ честную карточку в JSON.
ГЛАВНЫЕ ПРАВИЛА:
1. ТОЛЬКО РЕАЛЬНЫЕ ДАННЫЕ: используй строго достоверные факты о реальном футболисте. Если игрока не знаешь или не уверен, кто это — верни СТРОГО {"found":false}. Никогда не выдумывай клубы, статистику, даты рождения, трофеи и характеристики.
2. ОБЯЗАТЕЛЬНАЯ ЧЕСТНАЯ СЛАБОСТЬ (БЕЗ ИСКЛЮЧЕНИЙ): у ЛЮБОГО футболиста (включая звёзд) обязательно укажи минимум 1 конкретную реальную игровую слабость или ограничение в поле "weakness" И отрази его в разборе стиля (нехватка скорости, слабая нерабочая нога, нестабильная реализация 1-в-1, ошибки в позиционной обороне, плохая игра головой, потеря концентрации, проигрыш конкуренции, спад формы, грубость/карточки, слабый пас под прессингом и т.п.). НЕ пиши панегирики и хвалебные оды!
3. ЖЁСТКИЕ ЛИМИТЫ ДЛИНЫ: запрещено писать полотна текста! Каждый текстовый пункт — строго короткий и фактологический:
   - style: 1–2 коротких предложения, МАКСИМУМ 260 символов;
   - weakness: 1 короткая конкретная фраза, МАКСИМУМ 140 символов (ОБЯЗАТЕЛЬНО, нельзя оставлять пустым!);
   - stats2y: МАКСИМУМ 180 символов;
   - form: 1 короткое предложение, МАКСИМУМ 160 символов;
   - character: 1 короткая фраза, МАКСИМУМ 140 символов;
   - news: 1 короткое предложение, МАКСИМУМ 180 символов;
   - achievements: до 5 кратких пунктов.
4. НЕ ПИШИ про личную жизнь, семью и бытовые болезни — только спорт, карьера, игра и поведение на поле и вокруг команды.
Формат одного игрока: {"found":true,"name":"Имя Фамилия по-русски","pos":"одна из: ${__srvCtx.POSES.join(", ")}","altPositions":["до 2 дополнительных реальных позиций игрока из того же списка, либо [] если играет только на одной"],"born":"YYYY-MM-DD или YYYY","nation":"страна/гражданство (Россия, Белоруссия, Армения, Казахстан, Бразилия и т.д.)","playedForOtherNationalTeam":false,"otherNationalTeam":"если игрок заигран за национальную сборную другой страны (напр. Армения, Грузия, Сербия, Казахстан), указать точное название этой сборной, иначе пустая строка","realClub":"","style":"краткий честный разбор игры: плюсы и минусы, 1–2 предложения, до 260 символов","weakness":"ОБЯЗАТЕЛЬНАЯ реальная игровая слабость/ограничение, до 140 символов","achievements":["до 5 реальных главных достижений, или [] если серьёзных титулов нет"],"stats2y":"реальная статистика за 2 последних сезона кратко, до 180 символов","form":"реальная текущая форма и спады/подъёмы, до 160 символов","character":"честный темперамент и характер на поле, до 140 символов","news":"реальные спортивные новости за год кратко, до 180 символов"}
Для списка имён верни {"players":[...]} строго в том же порядке.`;

function cardFrom(c: any, extra: any = {}) {
  const hasOtherCap = !!(c.playedForOtherNationalTeam || c.otherNationalTeam && __srvCtx.norm(c.otherNationalTeam) !== "\u0440\u043E\u0441\u0441\u0438\u044F" || extra.otherNationalTeam && __srvCtx.norm(extra.otherNationalTeam) !== "\u0440\u043E\u0441\u0441\u0438\u044F" || extra.playedForOtherNationalTeam);
  const cPos = c.pos ? __srvCtx.normPosCode(c.pos) : "";
  const ePos = extra.pos ? __srvCtx.normPosCode(extra.pos) : "";
  const primaryPos = __srvCtx.POSES.includes(cPos) ? cPos : (__srvCtx.POSES.includes(ePos) ? ePos : "\u0426\u041F");
  const altPositions = __srvCtx.normalizeAltPositions(c.altPositions ?? extra.altPositions, primaryPos);
  const resolvedTeamId = extra.teamId || null;
  const resolvedAbroadClub = !resolvedTeamId ? (String(extra.abroadClub || c.abroadClub || "").trim() || null) : null;
  const resolvedAbroadCountry = !resolvedTeamId && resolvedAbroadClub ? String(extra.abroadCountry || c.abroadCountry || "").trim() : "";
  const weaknessStr = clampCardText(c.weakness || extra.weakness || "", 160);
  const rawStyle = clampCardText(c.style || "", 280);
  const styleStr = weaknessStr && rawStyle && !rawStyle.toLowerCase().includes(weaknessStr.toLowerCase().slice(0, 12))
    ? clampCardText(`${rawStyle.replace(/\.+$/, "")}. Слабость: ${weaknessStr}.`, 340)
    : (rawStyle || (weaknessStr ? `Слабость: ${weaknessStr}.` : ""));
  const achArr = (Array.isArray(c.achievements) ? c.achievements : c.achievements ? [c.achievements] : [])
    .map((x: any) => clampCardText(x, 80))
    .filter(Boolean)
    .slice(0, 5);
  const obj: any = {
    id: __srvCtx.uid(),
    teamId: resolvedTeamId,
    name: String(c.name || extra.name || "").trim(),
    pos: primaryPos,
    altPositions,
    born: c.born || "",
    nation: c.nation || extra.nation || "\u0420\u043E\u0441\u0441\u0438\u044F",
    playedForOtherNationalTeam: hasOtherCap,
    otherNationalTeam: c.otherNationalTeam || extra.otherNationalTeam || "",
    realClub: clampCardText(c.realClub || "", 80),
    style: styleStr,
    ...(weaknessStr ? { weakness: weaknessStr } : {}),
    achievements: achArr,
    stats2y: clampCardText(c.stats2y || "", 200),
    form: clampCardText(c.form || "", 180),
    character: clampCardText(c.character || "", 160),
    news: clampCardText(c.news || "", 200),
    verified: !!c.__llm,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    out: null,
    banLeft: 0,
    seasonYC: 0,
    banByComp: {},
    ycByComp: {}
  };
  if (resolvedAbroadClub) {
    obj.abroadClub = resolvedAbroadClub;
    if (resolvedAbroadCountry) obj.abroadCountry = resolvedAbroadCountry;
  }
  return obj;
}

var findPlayerByName = (n: any) => {
  const k = __srvCtx.norm(n);
  return __srvCtx.db.players.find((p) => __srvCtx.norm(p.name) === k);
};

async function createPlayers(names: any[], teamId?: string | null, hint?: string) {
  const out: any[] = [];
  const todo: string[] = [];
  for (const raw of names) {
    const nm = String(raw).trim();
    if (!nm) continue;
    const ex = findPlayerByName(nm);
    if (ex) out.push(ex);
    else todo.push(nm);
  }
  let cards: any[] = [];
  if (todo.length && __srvCtx.hasLLM()) {
    try {
      const r = await __srvCtx.llmJSON(CARD_SYS, `\u0418\u0433\u0440\u043E\u043A\u0438: ${todo.map((n, i) => `${i + 1}. ${n}`).join("; ")}${hint ? `. \u041F\u043E\u0434\u0441\u043A\u0430\u0437\u043A\u0430: ${hint}` : ""}`, { task: "card", temp: 0.3, max: 8e3, grounded: !!__srvCtx.db.settings.grounding && provList()[0]?.n === "gemini" });
      cards = r.players || (r.found !== void 0 ? [r] : []);
    } catch (e: any) {
      console.error("card:", e?.message || e);
    }
  }
  todo.forEach((nm, i) => {
    const c = cards[i];
    const p = c && c.found !== false ? cardFrom({ ...c, __llm: 1 }, { teamId, name: nm }) : cardFrom({ name: nm, style: "\u0414\u0430\u043D\u043D\u044B\u0445 \u043D\u0435\u0442 \u2014 \u0437\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0432\u0440\u0443\u0447\u043D\u0443\u044E." }, { teamId, name: nm });
    if (!p.name) p.name = nm;
    __srvCtx.db.players.push(p);
    out.push(p);
  });
  __srvCtx.save("players");
  return out;
}

var wcache = /* @__PURE__ */ new Map<string, string>();

async function weather(tm: any, date?: string, time?: string) {
  const rawCity = typeof tm === "string" ? tm : (tm?.city || "\u041C\u043E\u0441\u043A\u0432\u0430");
  const city = String(rawCity || "\u041C\u043E\u0441\u043A\u0432\u0430").trim() || "\u041C\u043E\u0441\u043A\u0432\u0430";
  const cleanTime = time || "17:00";
  const key = [city, date, cleanTime].join(":");
  if (wcache.has(key)) return wcache.get(key);
  const dbKey = `${city}_${date}`;
  const cached = __srvCtx.db?.dailyWeather?.[dbKey];
  if (__srvCtx.isValidRichWeather(cached) && cached.text && !cached.isStatistical && (!cached.time || cached.time === cleanTime)) {
    wcache.set(key, cached.text);
    return cached.text;
  }
  try {
    const w = await __srvCtx.fetchRealMatchWeather(city, date, cleanTime);
    if (w && !w.isStatistical && w.text) {
      if (!__srvCtx.db.dailyWeather) __srvCtx.db.dailyWeather = {};
      __srvCtx.db.dailyWeather[dbKey] = w;
      wcache.set(key, w.text);
      return w.text;
    }
  } catch {
  }
  return "";
}
}

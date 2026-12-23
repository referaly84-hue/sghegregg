// @ts-nocheck
// Admin stadiums management, catalog sync & photo search helpers
import type { Express } from "express";
import type { ServerContext } from "../server_types.ts";
import type { StadiumCatalogEntry, StadiumRecord } from "../src/stadiums_catalog.ts";
import type { StadiumActivitiesServerContext } from "../server_stadium_activities.ts";

export function registerAdminStadiumsModule(_app: Express, __srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    buildEnrichedStadiumsList: { enumerable: true, configurable: true, get: () => buildEnrichedStadiumsList },
    ensureStadiumsSynced: { enumerable: true, configurable: true, get: () => ensureStadiumsSynced },
    findStadiumById: { enumerable: true, configurable: true, get: () => findStadiumById },
    findStadiumByNameCity: { enumerable: true, configurable: true, get: () => findStadiumByNameCity },
    findStadiumForTeam: { enumerable: true, configurable: true, get: () => findStadiumForTeam },
    getStadiumActCtx: { enumerable: true, configurable: true, get: () => getStadiumActCtx },
    isBadStadiumImageName: { enumerable: true, configurable: true, get: () => isBadStadiumImageName },
    resolveFixtureStadiumId: { enumerable: true, configurable: true, get: () => resolveFixtureStadiumId },
  });

function sanitizeStadiumPhoto(raw: any): string | null {
  let s = String(raw || "").trim();
  if (!s) return null;
  if (s.startsWith("/public/assets/")) s = s.slice("/public".length);
  if (
    s.startsWith("/assets/") ||
    s.startsWith("/logos/") ||
    s.startsWith("/uploads/") ||
    /^https?:\/\/\S+$/i.test(s)
  ) {
    return s;
  }
  return null;
}
function normalizeStadiumRecord(raw: any): StadiumRecord {
  const pitchRaw = String(raw?.pitchType || "Гибридный");
  const pitchType = (__srvCtx.STADIUM_PITCH_TYPES as readonly string[]).includes(pitchRaw)
    ? (pitchRaw as StadiumRecord["pitchType"])
    : "Гибридный";
  const roofRaw = String(raw?.roof || "Козырёк над трибунами");
  const roof = (__srvCtx.STADIUM_ROOF_TYPES as readonly string[]).includes(roofRaw)
    ? (roofRaw as StadiumRecord["roof"])
    : "Козырёк над трибунами";
  const teamIds = Array.isArray(raw?.teamIds)
    ? [...new Set(raw.teamIds.map((x: any) => String(x || "").trim()).filter(Boolean))]
    : (raw?.teamId ? [String(raw.teamId).trim()] : []);
  const primaryTeamId = teamIds[0] || (raw?.teamId ? String(raw.teamId).trim() : null);
  return {
    id: String(raw?.id || `st_${__srvCtx.uid()}`),
    name: String(raw?.name || "Стадион").trim(),
    city: String(raw?.city || "Москва").trim(),
    country: String(raw?.country || "Россия").trim(),
    capacity: Math.max(0, Math.round(Number(raw?.capacity || 0))),
    opened: raw?.opened != null && raw.opened !== "" && Number.isFinite(Number(raw.opened)) ? Number(raw.opened) : null,
    renovated: raw?.renovated != null && raw.renovated !== "" && Number.isFinite(Number(raw.renovated)) ? Number(raw.renovated) : null,
    pitchType,
    heating: raw?.heating !== false,
    roof,
    lightsLux: raw?.lightsLux != null && raw.lightsLux !== "" && Number.isFinite(Number(raw.lightsLux)) ? Number(raw.lightsLux) : null,
    category: String(raw?.category || "Категория 2").trim(),
    address: String(raw?.address || "").trim(),
    lat: raw?.lat != null && raw.lat !== "" && Number.isFinite(Number(raw.lat)) ? Number(raw.lat) : null,
    lon: raw?.lon != null && raw.lon !== "" && Number.isFinite(Number(raw.lon)) ? Number(raw.lon) : null,
    recordAttendance: raw?.recordAttendance != null && raw.recordAttendance !== "" && Number.isFinite(Number(raw.recordAttendance)) ? Number(raw.recordAttendance) : null,
    photo: sanitizeStadiumPhoto(raw?.photo),
    description: String(raw?.description || "").trim(),
    teamIds,
    teamId: primaryTeamId,
    updatedAt: String(raw?.updatedAt || new Date().toISOString())
  };
}
function createStadiumFromCatalog(cat: StadiumCatalogEntry, teamIds: string[] = []): StadiumRecord {
  return normalizeStadiumRecord({
    id: `st_${__srvCtx.uid()}`,
    name: cat.name,
    city: cat.city,
    country: cat.country || "Россия",
    capacity: cat.capacity,
    opened: cat.opened,
    renovated: cat.renovated ?? null,
    pitchType: cat.pitchType,
    heating: cat.heating,
    roof: cat.roof,
    lightsLux: cat.lightsLux ?? null,
    category: cat.category,
    address: cat.address,
    lat: cat.lat,
    lon: cat.lon,
    recordAttendance: cat.recordAttendance ?? null,
    photo: cat.photo || null,
    description: cat.description,
    teamIds,
    teamId: teamIds[0] || null,
    updatedAt: new Date().toISOString()
  });
}
function ensureStadiumIndex() {
  const arr = __srvCtx.db?.stadiums;
  if (!Array.isArray(arr)) return;
  if (__srvCtx._stadiumIdxRef === arr && __srvCtx._stadiumIdxLen === arr.length) return;
  __srvCtx._stadiumIdIdx.clear();
  __srvCtx._stadiumTeamIdx.clear();
  for (const s of arr) {
    if (!s) continue;
    if (s.id) __srvCtx._stadiumIdIdx.set(s.id, s);
    if (Array.isArray(s.teamIds)) {
      for (const tid of s.teamIds) {
        if (tid && !__srvCtx._stadiumTeamIdx.has(tid)) __srvCtx._stadiumTeamIdx.set(tid, s);
      }
    }
    if (s.teamId && !__srvCtx._stadiumTeamIdx.has(s.teamId)) __srvCtx._stadiumTeamIdx.set(s.teamId, s);
  }
  __srvCtx._stadiumIdxRef = arr;
  __srvCtx._stadiumIdxLen = arr.length;
}
function findStadiumById(id: any): StadiumRecord | null {
  const sid = String(id || "").trim();
  if (!sid || !Array.isArray(__srvCtx.db?.stadiums)) return null;
  ensureStadiumIndex();
  const hit = __srvCtx._stadiumIdIdx.get(sid);
  if (hit && hit.id === sid) return hit;
  const fb = __srvCtx.db.stadiums.find((s: any) => s && s.id === sid) || null;
  if (fb) __srvCtx._stadiumIdIdx.set(sid, fb);
  return fb;
}
function findStadiumByNameCity(name: any, city?: any): StadiumRecord | null {
  if (!Array.isArray(__srvCtx.db?.stadiums)) return null;
  const nName = __srvCtx.normStadStr(__srvCtx.stripVenueDecorations(name));
  if (!nName) return null;
  const nCity = __srvCtx.normStadStr(city);
  if (nCity) {
    const exact = __srvCtx.db.stadiums.find((s: any) => __srvCtx.normStadStr(s.name) === nName && __srvCtx.normStadStr(s.city) === nCity);
    if (exact) return exact;
  }
  return __srvCtx.db.stadiums.find((s: any) => __srvCtx.normStadStr(s.name) === nName) || null;
}
function findStadiumForTeam(t: any): StadiumRecord | null {
  if (!t || !Array.isArray(__srvCtx.db?.stadiums)) return null;
  if (t.stadiumId) {
    const byId = findStadiumById(t.stadiumId);
    if (byId) return byId;
  }
  ensureStadiumIndex();
  const byTeamArr = __srvCtx._stadiumTeamIdx.get(t.id);
  if (byTeamArr && ((Array.isArray(byTeamArr.teamIds) && byTeamArr.teamIds.includes(t.id)) || byTeamArr.teamId === t.id)) {
    return byTeamArr;
  }
  const fallbackTeam = __srvCtx.db.stadiums.find((s: any) => (Array.isArray(s.teamIds) && s.teamIds.includes(t.id)) || s.teamId === t.id);
  if (fallbackTeam) {
    __srvCtx._stadiumTeamIdx.set(t.id, fallbackTeam);
    return fallbackTeam;
  }
  if (t.stadium) {
    const byName = findStadiumByNameCity(t.stadium, t.city);
    if (byName) return byName;
  }
  return null;
}
function resolveFixtureStadiumId(f: any): string | null {
  if (!f) return null;
  if (f.stadiumId && findStadiumById(f.stadiumId)) return f.stadiumId;
  const isFinal = __srvCtx.isFinalMatch(f);
  if (isFinal) {
    if (f.comp === "cup") return findStadiumByNameCity("БСА Лужники", "Москва")?.id || null;
    if (f.comp === "supercup") {
      if (f.season === "2026/27" || String(f.date || "").startsWith("2026")) {
        return findStadiumByNameCity("Стадион Нижний Новгород", "Нижний Новгород")?.id || null;
      }
      const v = __srvCtx.getSuperCupVenue(f.season || __srvCtx.S());
      return findStadiumByNameCity(v.stadium, v.city)?.id || null;
    }
  }
  if (f.stadium) {
    const byFx = findStadiumByNameCity(f.stadium, f.city || (f.home ? __srvCtx.team(f.home)?.city : ""));
    if (byFx) return byFx.id;
  }
  const ht = f.home ? __srvCtx.team(f.home) : null;
  return ht ? (findStadiumForTeam(ht)?.id || ht.stadiumId || null) : null;
}
function ensureStadiumsSynced() {
  if (!__srvCtx.db) return;
  if (!Array.isArray(__srvCtx.db.stadiums)) __srvCtx.db.stadiums = [];
  __srvCtx.db.stadiums = __srvCtx.db.stadiums.filter(Boolean).map(normalizeStadiumRecord);
  const firstSync = !__srvCtx.db.settings?.stadiumsCatalogSyncedV1;
  const byNameCity = new Map<string, StadiumRecord>();
  for (const st of __srvCtx.db.stadiums) {
    const k = `${__srvCtx.normStadStr(st.name)}|${__srvCtx.normStadStr(st.city)}`;
    if (!byNameCity.has(k)) byNameCity.set(k, st);
  }
  const changedCitiesForTeams = new Set<string>();
  for (const t of __srvCtx.db.teams || []) {
    if (!t || !t.id) continue;
    const cat = __srvCtx.getCatalogArenaForTeam(t.name, t.stadium, t.city);
    const prevCity = String(t.city || "");
    if (firstSync && cat) {
      const hadPlaceholderMoscow = !__srvCtx.ALL_TEAMS_GEO[t.name] && (!t.stadium || !String(t.stadium).trim()) && t.city === "Москва" && cat.city !== "Москва";
      if (!t.stadium || !String(t.stadium).trim()) {
        t.stadium = cat.name;
        t.city = cat.city;
        t.lat = cat.lat;
        t.lon = cat.lon;
      } else if (__srvCtx.normStadStr(t.stadium) === __srvCtx.normStadStr(cat.name) || hadPlaceholderMoscow) {
        if (!t.city || hadPlaceholderMoscow) t.city = cat.city;
        if (t.lat == null || hadPlaceholderMoscow) t.lat = cat.lat;
        if (t.lon == null || hadPlaceholderMoscow) t.lon = cat.lon;
      }
    } else if (cat) {
      if (!t.stadium || !String(t.stadium).trim()) t.stadium = cat.name;
      if (!t.city || !String(t.city).trim()) t.city = cat.city;
      if (t.lat == null) t.lat = cat.lat;
      if (t.lon == null) t.lon = cat.lon;
    }
    if (t.city && t.city !== prevCity) changedCitiesForTeams.add(t.id);
    if (t.city && __srvCtx.db.cityClimates && !__srvCtx.db.cityClimates[t.city]) {
      __srvCtx.db.cityClimates[t.city] = __srvCtx.getOrCreateCityClimate(t.city);
    }
    let stRec: StadiumRecord | null = t.stadiumId ? findStadiumById(t.stadiumId) : null;
    if (!stRec) {
      stRec = __srvCtx.db.stadiums.find((s: StadiumRecord) => s.teamIds.includes(t.id) || s.teamId === t.id) || null;
    }
    if (!stRec && (t.stadium || cat)) {
      const key = `${__srvCtx.normStadStr(t.stadium || cat?.name)}|${__srvCtx.normStadStr(t.city || cat?.city)}`;
      stRec = byNameCity.get(key) || null;
    }
    if (!stRec) {
      const foreignPreset = !cat ? __srvCtx.getForeignPresetArena(t.name) : null;
      if (cat && (!t.stadium || __srvCtx.normStadStr(t.stadium) === __srvCtx.normStadStr(cat.name))) {
        stRec = createStadiumFromCatalog(cat, [t.id]);
      } else {
        stRec = normalizeStadiumRecord(__srvCtx.makeDefaultStadiumFromTeam(t, __srvCtx.uid));
        if (cat && (!stRec.description || stRec.description.startsWith("Домашний стадион клуба"))) {
          stRec.capacity = stRec.capacity || cat.capacity;
          if (!stRec.address || stRec.address.startsWith("г. ")) stRec.address = cat.address;
        } else if (foreignPreset) {
          if (foreignPreset.capacity) stRec.capacity = foreignPreset.capacity;
          if (foreignPreset.opened) stRec.opened = foreignPreset.opened;
          if (foreignPreset.renovated) stRec.renovated = foreignPreset.renovated;
          if (foreignPreset.pitchType) stRec.pitchType = foreignPreset.pitchType;
          if (foreignPreset.roof) stRec.roof = foreignPreset.roof;
          if (foreignPreset.category) stRec.category = foreignPreset.category;
        }
      }
      __srvCtx.db.stadiums.push(stRec);
      byNameCity.set(`${__srvCtx.normStadStr(stRec.name)}|${__srvCtx.normStadStr(stRec.city)}`, stRec);
    } else if (cat && __srvCtx.normStadStr(stRec.name) === __srvCtx.normStadStr(cat.name) && __srvCtx.normStadStr(stRec.city) === __srvCtx.normStadStr(cat.city)) {
      if (!stRec.capacity) stRec.capacity = cat.capacity;
      if (!stRec.opened && cat.opened) stRec.opened = cat.opened;
      if (!stRec.renovated && cat.renovated) stRec.renovated = cat.renovated;
      if (!stRec.lightsLux && cat.lightsLux) stRec.lightsLux = cat.lightsLux;
      if (!stRec.address) stRec.address = cat.address;
      if (stRec.lat == null) stRec.lat = cat.lat;
      if (stRec.lon == null) stRec.lon = cat.lon;
      if (!stRec.recordAttendance && cat.recordAttendance) stRec.recordAttendance = cat.recordAttendance;
      if (!stRec.photo && cat.photo) stRec.photo = cat.photo;
      if (!stRec.description || stRec.description.startsWith("Домашний стадион клуба")) stRec.description = cat.description;
    }
    t.stadiumId = stRec.id;
    if (!t.stadium) t.stadium = stRec.name;
    if (!t.city) t.city = stRec.city;
    if (t.lat == null && stRec.lat != null) t.lat = stRec.lat;
    if (t.lon == null && stRec.lon != null) t.lon = stRec.lon;
  }
  const catalogByNameCity = new Map<string, StadiumCatalogEntry>();
  for (const cat of __srvCtx.getAllCatalogArenas()) {
    const cKey = `${__srvCtx.normStadStr(cat.name)}|${__srvCtx.normStadStr(cat.city)}`;
    catalogByNameCity.set(cKey, cat);
    if (cat.photo && !byNameCity.has(cKey)) {
      const neutralRec = createStadiumFromCatalog(cat, []);
      __srvCtx.db.stadiums.push(neutralRec);
      byNameCity.set(cKey, neutralRec);
    }
  }
  const teamsByStadium = new Map<string, string[]>();
  for (const t of __srvCtx.db.teams || []) {
    if (!t?.id || !t.stadiumId) continue;
    const arr = teamsByStadium.get(t.stadiumId) || [];
    arr.push(t.id);
    teamsByStadium.set(t.stadiumId, arr);
  }
  for (const st of __srvCtx.db.stadiums as StadiumRecord[]) {
    const linked = teamsByStadium.get(st.id) || [];
    st.teamIds = [...new Set(linked)];
    st.teamId = st.teamIds[0] || null;
    if (!st.photo) {
      const catMatch = catalogByNameCity.get(`${__srvCtx.normStadStr(st.name)}|${__srvCtx.normStadStr(st.city)}`);
      if (catMatch?.photo) st.photo = catMatch.photo;
    }
  }
  for (const f of __srvCtx.db.fixtures || []) {
    if (!f || f.neutralField || __srvCtx.isFinalMatch(f)) continue;
    const ht = f.home ? __srvCtx.team(f.home) : null;
    if (!ht) continue;
    if (!f.stadiumId && ht.stadiumId) f.stadiumId = ht.stadiumId;
    if (!f.stadium && ht.stadium) f.stadium = ht.stadium;
    if (!f.city && ht.city) f.city = ht.city;
    if (firstSync && changedCitiesForTeams.has(ht.id) && f.status === "scheduled") {
      f.stadium = ht.stadium;
      f.city = ht.city;
      f.stadiumId = ht.stadiumId;
      __srvCtx.assignFixtureWeather(f);
    }
  }
  if (__srvCtx.db.settings) __srvCtx.db.settings.stadiumsCatalogSyncedV1 = true;
}
function buildEnrichedStadiumsList() {
  ensureStadiumsSynced();
  const teamMap = new Map((__srvCtx.db.teams || []).map((t: any) => [t.id, t]));
  const compMap = new Map((__srvCtx.db.comps || []).map((c: any) => [c.id, c.name]));
  const doneFixtures = (__srvCtx.db.fixtures || []).filter((f: any) => f && f.status === "done");
  const countByStad = new Map<string, number>();
  for (const f of doneFixtures) {
    const sid = resolveFixtureStadiumId(f);
    if (sid) countByStad.set(sid, (countByStad.get(sid) || 0) + 1);
  }
  return (__srvCtx.db.stadiums || []).map((st: StadiumRecord) => {
    const linkedTeams = (st.teamIds || [])
      .map((tid) => teamMap.get(tid))
      .filter(Boolean)
      .map((t: any) => ({
        id: t.id,
        name: t.name,
        comp: t.comp,
        compName: compMap.get(t.comp) || t.comp || "",
        logo: __srvCtx.getTeamLogo(t.name, t.logo, t.comp),
        city: t.city || st.city
      }));
    return {
      ...st,
      teams: linkedTeams,
      matchesCount: countByStad.get(st.id) || 0
    };
  });
}
__srvCtx.app.post("/api/admin/stadium", __srvCtx.admin, async (req, res) => {
  try {
    ensureStadiumsSynced();
    const b = req.body || {};
    const existing = b.id ? findStadiumById(b.id) : null;
    if (b.delete) {
      if (!existing) return __srvCtx.fail(res, "Стадион не найден", 404);
      __srvCtx.db.stadiums = (__srvCtx.db.stadiums || []).filter((s: any) => s.id !== existing.id);
      for (const t of __srvCtx.db.teams || []) {
        if (t.stadiumId === existing.id) {
          t.stadiumId = null;
        }
      }
      __srvCtx.save(["stadiums", "teams"]);
      return res.json({ ok: 1, stadiums: buildEnrichedStadiumsList() });
    }
    const name = String(b.name || "").trim();
    const city = String(b.city || "").trim();
    if (!name) return __srvCtx.fail(res, "Укажите название стадиона");
    if (!city) return __srvCtx.fail(res, "Укажите город стадиона");
    const targetTeamIds: string[] = Array.isArray(b.teamIds)
      ? [...new Set(b.teamIds.map((x: any) => String(x || "").trim()).filter((tid: string) => !!__srvCtx.team(tid)))]
      : (existing ? existing.teamIds.slice() : []);
    const nextId = existing ? existing.id : `st_${__srvCtx.uid()}`;
    let nextPhoto = b.photo !== void 0 ? sanitizeStadiumPhoto(b.photo) : (existing?.photo ?? null);
    if (nextPhoto && /^https:\/\/upload\.wikimedia\.org\//i.test(nextPhoto)) {
      const cached = await cacheStadiumPhotoLocally(nextId, nextPhoto);
      if (cached) nextPhoto = cached;
    }
    const nextRec = normalizeStadiumRecord({
      ...(existing || {}),
      id: nextId,
      name,
      city,
      country: b.country !== void 0 ? String(b.country || "Россия").trim() : (existing?.country || "Россия"),
      capacity: b.capacity !== void 0 ? Number(b.capacity || 0) : (existing?.capacity || 0),
      opened: b.opened !== void 0 ? (b.opened === "" || b.opened == null ? null : Number(b.opened)) : (existing?.opened ?? null),
      renovated: b.renovated !== void 0 ? (b.renovated === "" || b.renovated == null ? null : Number(b.renovated)) : (existing?.renovated ?? null),
      pitchType: b.pitchType || existing?.pitchType || "Гибридный",
      heating: b.heating !== void 0 ? !!b.heating : (existing?.heating ?? true),
      roof: b.roof || existing?.roof || "Козырёк над трибунами",
      lightsLux: b.lightsLux !== void 0 ? (b.lightsLux === "" || b.lightsLux == null ? null : Number(b.lightsLux)) : (existing?.lightsLux ?? null),
      category: b.category || existing?.category || "Категория 2",
      address: b.address !== void 0 ? String(b.address || "").trim() : (existing?.address || ""),
      lat: b.lat !== void 0 ? (b.lat === "" || b.lat == null ? null : Number(b.lat)) : (existing?.lat ?? null),
      lon: b.lon !== void 0 ? (b.lon === "" || b.lon == null ? null : Number(b.lon)) : (existing?.lon ?? null),
      recordAttendance: b.recordAttendance !== void 0 ? (b.recordAttendance === "" || b.recordAttendance == null ? null : Number(b.recordAttendance)) : (existing?.recordAttendance ?? null),
      photo: nextPhoto,
      description: b.description !== void 0 ? String(b.description || "").trim() : (existing?.description || ""),
      teamIds: targetTeamIds,
      teamId: targetTeamIds[0] || null,
      updatedAt: new Date().toISOString()
    });
    if (existing) {
      const idx = __srvCtx.db.stadiums.findIndex((s: any) => s.id === existing.id);
      if (idx >= 0) __srvCtx.db.stadiums[idx] = nextRec;
      else __srvCtx.db.stadiums.push(nextRec);
    } else {
      __srvCtx.db.stadiums.push(nextRec);
    }
    const syncTeams = b.syncTeams !== false;
    const targetSet = new Set(targetTeamIds);
    for (const t of __srvCtx.db.teams || []) {
      if (t.stadiumId === nextRec.id && !targetSet.has(t.id)) {
        t.stadiumId = null;
      }
      if (targetSet.has(t.id)) {
        t.stadiumId = nextRec.id;
        if (syncTeams) {
          t.stadium = nextRec.name;
          t.city = nextRec.city;
          if (nextRec.lat != null) t.lat = nextRec.lat;
          if (nextRec.lon != null) t.lon = nextRec.lon;
        }
      }
    }
    if (nextRec.city && !__srvCtx.db.cityClimates?.[nextRec.city]) {
      __srvCtx.db.cityClimates ||= {};
      __srvCtx.db.cityClimates[nextRec.city] = __srvCtx.getOrCreateCityClimate(nextRec.city);
    }
    if (syncTeams) {
      for (const f of __srvCtx.db.fixtures || []) {
        if (f && f.status === "scheduled" && !f.neutralField && !__srvCtx.isFinalMatch(f) && targetSet.has(f.home)) {
          f.stadium = nextRec.name;
          f.city = nextRec.city;
          f.stadiumId = nextRec.id;
          __srvCtx.assignFixtureWeather(f);
        }
      }
    }
    ensureStadiumsSynced();
    __srvCtx.save(["stadiums", "teams", "fixtures", "cityClimates"]);
    res.json({ ok: 1, stadium: findStadiumById(nextRec.id) || nextRec, stadiums: buildEnrichedStadiumsList() });
  } catch (err: any) {
    console.error("[POST /api/admin/stadium]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка сохранения стадиона", 500);
  }
});
function isBadStadiumImageName(urlStr: string, title = ""): boolean {
  const s = `${urlStr} ${title}`.toLowerCase();
  if (/\.(svg|gif|ico|bmp|tif|tiff)(?:$|\?)/i.test(urlStr)) return true;
  if (!/\.(jpe?g|png|webp)(?:$|\?)/i.test(urlStr)) return true;
  if (/(?:^|[/_.-])(logo|emblem|crest|coat_of_arms|flag_of|locator|location_map|map_of|diagram|seating|scheme|floorplan|plan|kit|shirt|jersey|badge|icon|symbol|award|trophy|portrait|headshot)(?:[/_.-]|$)/i.test(s)) {
    return true;
  }
  return false;
}
async function queryCommonsStadiumImages(query: string): Promise<Array<{ url: string; thumbUrl: string; title: string; width: number; height: number; source: string }>> {
  const cleanQ = String(query || "").trim();
  if (!cleanQ) return [];
  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(cleanQ)}&gsrlimit=6&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280&format=json&origin=*`;
  const fetched = await __srvCtx.fetchAllowlistedBytes(
    apiUrl,
    __srvCtx.ALLOWED_WIKI_API_HOSTS,
    { "User-Agent": "RPLFootballSim/1.0 (https://localhost; stadium-photo-lookup)", "Accept": "application/json" },
    1024 * 1024,
    8000
  ).catch(() => null);
  if (!fetched || fetched.status !== 200) return [];
  try {
    const data = JSON.parse(fetched.buf.toString("utf8"));
    const pages = Object.values(data?.query?.pages || {}) as any[];
    pages.sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
    const out: Array<{ url: string; thumbUrl: string; title: string; width: number; height: number; source: string }> = [];
    for (const pg of pages) {
      const ii = Array.isArray(pg?.imageinfo) ? pg.imageinfo[0] : null;
      if (!ii) continue;
      const mime = String(ii.mime || "").toLowerCase();
      if (!/^image\/(jpeg|jpg|png|webp)$/.test(mime)) continue;
      const url = String(ii.url || "").trim();
      const thumbUrl = String(ii.thumburl || url).trim();
      if (!url || !__srvCtx.validateExternalHttpsUrl(url, __srvCtx.ALLOWED_WIKI_MEDIA_HOSTS)) continue;
      if (isBadStadiumImageName(url, String(pg?.title || ""))) continue;
      const w = Number(ii.width || 0);
      const h = Number(ii.height || 0);
      if ((w && w < 500) || (h && h < 260)) continue;
      if (w && h && h > w * 1.1) continue;
      out.push({
        url,
        thumbUrl: (thumbUrl && __srvCtx.validateExternalHttpsUrl(thumbUrl, __srvCtx.ALLOWED_WIKI_MEDIA_HOSTS)) ? thumbUrl : url,
        title: String(pg?.title || "").replace(/^File:/i, ""),
        width: w,
        height: h,
        source: "commons.wikimedia.org"
      });
    }
    return out;
  } catch {
    return [];
  }
}
async function searchWikimediaStadiumPhotos(
  name: string,
  city = "",
  country = "",
  teamNames: string[] = []
): Promise<Array<{ url: string; thumbUrl: string; title: string; width: number; height: number; source: string }>> {
  const cleanName = __srvCtx.stripVenueDecorations(name).replace(/[«»"']/g, "").trim();
  const cleanCity = String(city || "").trim();
  const cleanCountry = String(country || "").trim();
  const results: Array<{ url: string; thumbUrl: string; title: string; width: number; height: number; source: string }> = [];
  const seen = new Set<string>();
  const pushAll = (items: any[]) => {
    for (const it of items) {
      const key = String(it?.url || "");
      if (!key || seen.has(key)) continue;
      seen.add(key);
      results.push(it);
    }
  };

  // 1) Local catalog photo if known
  const cat = __srvCtx.getCatalogArenaForTeam(teamNames[0] || "", cleanName, cleanCity);
  if (cat?.photo) {
    pushAll([{ url: cat.photo, thumbUrl: cat.photo, title: cat.name, width: 1200, height: 675, source: "catalog" }]);
  }

  const isGenericStadName = !cleanName || /^стадион\s/i.test(cleanName) && cleanName.length < 18 || /^городской стадион$/i.test(cleanName);
  const queriesRu: string[] = [];
  if (cleanName) queriesRu.push(`${cleanName} ${cleanCity ? cleanCity + " " : ""}стадион`.trim());
  if (teamNames[0] && (isGenericStadName || !cleanCity)) queriesRu.push(`стадион ${teamNames[0]} ${cleanCity}`.trim());
  if (cleanName && cleanCity) queriesRu.push(cleanName);

  for (const q of queriesRu) {
    if (results.length >= 5) break;
    pushAll(await __srvCtx.queryWikiPageImages("ru.wikipedia.org", q));
  }

  if (results.length < 6) {
    const qEn = [cleanName, cleanCity, cleanCountry && cleanCountry !== "Россия" ? cleanCountry : "", "stadium"].filter(Boolean).join(" ");
    pushAll(await __srvCtx.queryWikiPageImages("en.wikipedia.org", qEn));
  }

  if (results.length < 8 && cleanName) {
    pushAll(await queryCommonsStadiumImages(`${cleanName} ${cleanCity} stadium`.trim()));
    if (results.length < 6) {
      pushAll(await queryCommonsStadiumImages(`${cleanName} ${cleanCity}`.trim()));
    }
  }

  return results.slice(0, 8);
}
async function cacheStadiumPhotoLocally(stadiumId: string, imageUrl: string): Promise<string | null> {
  const s = sanitizeStadiumPhoto(imageUrl);
  if (!s) return null;
  if (s.startsWith("/assets/") || s.startsWith("/uploads/")) return s;
  if (!__srvCtx.validateExternalHttpsUrl(s, __srvCtx.ALLOWED_WIKI_MEDIA_HOSTS)) {
    return null;
  }
  try {
    const fetched = await __srvCtx.fetchAllowlistedBytes(
      s,
      __srvCtx.ALLOWED_WIKI_MEDIA_HOSTS,
      { "User-Agent": "RPLFootballSim/1.0 (https://localhost; stadium-photo-cache)", "Accept": "image/*" },
      6 * 1024 * 1024,
      12000
    );
    if (!fetched || fetched.status !== 200 || !fetched.buf.length) return s;
    const ct = fetched.contentType;
    let ext = ".jpg";
    if (ct.includes("png") || /\.png(?:$|\?)/i.test(s)) ext = ".png";
    else if (ct.includes("webp") || /\.webp(?:$|\?)/i.test(s)) ext = ".webp";
    else if (!ct.includes("jpeg") && !ct.includes("jpg") && !/\.jpe?g(?:$|\?)/i.test(s)) return s;

    await __srvCtx.fs3.promises.mkdir(__srvCtx.STADIUM_PHOTOS_DIR, { recursive: true });
    const safeId = String(stadiumId || __srvCtx.uid()).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64) || __srvCtx.uid();
    const fileName = `${safeId}${ext}`;
    const baseResolved = __srvCtx.path3.resolve(__srvCtx.STADIUM_PHOTOS_DIR);
    const destResolved = __srvCtx.path3.resolve(__srvCtx.STADIUM_PHOTOS_DIR, fileName);
    if (!destResolved.startsWith(baseResolved + __srvCtx.path3.sep)) return s;
    await __srvCtx.fs3.promises.writeFile(destResolved, fetched.buf);
    return `/uploads/stadiums/${fileName}?v=${Date.now().toString(36)}`;
  } catch {
    return s;
  }
}
__srvCtx.app.post("/api/admin/stadium/find-photo", __srvCtx.admin, async (req, res) => {
  try {
    ensureStadiumsSynced();
    const b = req.body || {};
    const existing = b.stadiumId ? findStadiumById(b.stadiumId) : null;
    const name = String(b.name || existing?.name || "").trim();
    const city = String(b.city || existing?.city || "").trim();
    const country = String(b.country || existing?.country || "").trim();
    const teamNames: string[] = [];
    if (b.teamName) teamNames.push(String(b.teamName).trim());
    if (existing?.teamIds?.length) {
      for (const tid of existing.teamIds) {
        const tm = __srvCtx.team(tid);
        if (tm?.name) teamNames.push(tm.name);
      }
    }
    if (!name && !teamNames.length) return __srvCtx.fail(res, "Укажите название стадиона для поиска фото");
    const candidates = await searchWikimediaStadiumPhotos(name, city, country, teamNames);
    if (!candidates.length) {
      return res.json({ ok: 1, candidates: [], bestUrl: null, message: "Фото не найдено — попробуйте уточнить название арены" });
    }
    let bestUrl = candidates[0].url;
    if (b.cacheLocal && b.selectedUrl && existing) {
      const cached = await cacheStadiumPhotoLocally(existing.id, String(b.selectedUrl));
      if (cached) {
        bestUrl = cached;
        existing.photo = cached;
        existing.updatedAt = new Date().toISOString();
        __srvCtx.save("stadiums");
      }
    }
    return res.json({ ok: 1, candidates, bestUrl, stadium: existing || undefined });
  } catch (err: any) {
    console.error("[POST /api/admin/stadium/find-photo]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка поиска фото стадиона", 500);
  }
});
__srvCtx.app.post("/api/admin/stadium/save-photo", __srvCtx.admin, async (req, res) => {
  try {
    ensureStadiumsSynced();
    const b = req.body || {};
    const rawList: Array<{ stadiumId: string; photoUrl: string }> = Array.isArray(b.selections)
      ? b.selections
      : (b.stadiumId && b.photoUrl ? [{ stadiumId: String(b.stadiumId), photoUrl: String(b.photoUrl) }] : []);
    if (!rawList.length) {
      return __srvCtx.fail(res, "Не выбрана фотография для сохранения");
    }
    const savedItems: Array<{ stadiumId: string; photo: string }> = [];
    let updatedCount = 0;
    for (const item of rawList) {
      const sid = String(item?.stadiumId || "").trim();
      const rawUrl = String(item?.photoUrl || "").trim();
      if (!sid || !rawUrl) continue;
      const st = findStadiumById(sid);
      if (!st) continue;
      const cached = await cacheStadiumPhotoLocally(st.id, rawUrl);
      const finalUrl = cached || sanitizeStadiumPhoto(rawUrl);
      if (!finalUrl) continue;
      st.photo = finalUrl;
      st.updatedAt = new Date().toISOString();
      savedItems.push({ stadiumId: st.id, photo: finalUrl });
      updatedCount++;
    }
    if (!updatedCount) {
      return __srvCtx.fail(res, "Не удалось сохранить выбранную фотографию (проверьте ссылку или формат)");
    }
    __srvCtx.save("stadiums");
    return res.json({
      ok: 1,
      updatedCount,
      savedItems,
      stadiums: buildEnrichedStadiumsList()
    });
  } catch (err: any) {
    console.error("[POST /api/admin/stadium/save-photo]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка сохранения фотографии стадиона", 500);
  }
});
__srvCtx.app.post("/api/admin/stadiums/auto-photos", __srvCtx.admin, async (req, res) => {
  try {
    ensureStadiumsSynced();
    const b = req.body || {};
    const overwrite = !!b.overwrite;
    const previewOnly = b.previewOnly !== false;
    const targetIds = Array.isArray(b.stadiumIds) ? new Set(b.stadiumIds.map((x: any) => String(x || "").trim()).filter(Boolean)) : null;
    const maxCount = Math.min(200, Math.max(1, Number(b.limit || (previewOnly ? 40 : 120))));
    const pool = (__srvCtx.db.stadiums || []).filter((st: StadiumRecord) => {
      if (!st) return false;
      if (targetIds && !targetIds.has(st.id)) return false;
      if (!overwrite && st.photo) return false;
      return true;
    }).slice(0, maxCount);

    if (previewOnly) {
      const items: Array<{
        stadiumId: string;
        name: string;
        city: string;
        country: string;
        teams: string[];
        currentPhoto: string | null;
        candidates: Array<{ url: string; thumbUrl: string; title: string; width: number; height: number; source: string }>;
      }> = new Array(pool.length);
      const concurrency = 4;
      let cursor = 0;
      const workers = Array.from({ length: Math.min(concurrency, Math.max(1, pool.length)) }, async () => {
        while (cursor < pool.length) {
          const idx = cursor++;
          const st = pool[idx];
          if (!st) continue;
          const tNames = (st.teamIds || []).map((tid: string) => __srvCtx.team(tid)?.name || "").filter(Boolean);
          const candidates = await searchWikimediaStadiumPhotos(st.name, st.city, st.country, tNames);
          items[idx] = {
            stadiumId: st.id,
            name: st.name,
            city: st.city || "",
            country: st.country || "Россия",
            teams: tNames,
            currentPhoto: st.photo || null,
            candidates
          };
        }
      });
      await Promise.all(workers);
      return res.json({
        ok: 1,
        previewOnly: true,
        totalChecked: pool.length,
        items: items.filter(Boolean)
      });
    }

    let updatedCount = 0;
    let skippedCount = 0;
    const failedNames: string[] = [];

    const concurrency = 4;
    let cursor = 0;
    const workers = Array.from({ length: Math.min(concurrency, Math.max(1, pool.length)) }, async () => {
      while (cursor < pool.length) {
        const st = pool[cursor++];
        if (!st) continue;
        const tNames = (st.teamIds || []).map((tid: string) => __srvCtx.team(tid)?.name || "").filter(Boolean);
        const candidates = await searchWikimediaStadiumPhotos(st.name, st.city, st.country, tNames);
        if (!candidates.length) {
          failedNames.push(st.name);
          skippedCount++;
          continue;
        }
        let savedUrl: string | null = null;
        for (const cand of candidates.slice(0, 2)) {
          const tryUrl = cand.thumbUrl || cand.url;
          const cached = await cacheStadiumPhotoLocally(st.id, tryUrl);
          if (cached) {
            savedUrl = cached;
            break;
          }
        }
        if (savedUrl) {
          st.photo = savedUrl;
          st.updatedAt = new Date().toISOString();
          updatedCount++;
        } else {
          failedNames.push(st.name);
          skippedCount++;
        }
      }
    });
    await Promise.all(workers);

    if (updatedCount > 0) __srvCtx.save("stadiums");
    res.json({
      ok: 1,
      totalChecked: pool.length,
      updatedCount,
      skippedCount,
      failedNames: failedNames.slice(0, 20),
      stadiums: buildEnrichedStadiumsList()
    });
  } catch (err: any) {
    console.error("[POST /api/admin/stadiums/auto-photos]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка автоподбора фото стадионов", 500);
  }
});
function getStadiumActCtx(): StadiumActivitiesServerContext {
  return {
    getDb: () => __srvCtx.db,
    save: (dirtyKeys?: string | string[] | Set<string>) => __srvCtx.save(dirtyKeys ?? ["staff", "stadiumMatchPlans", "clubFanRatings", "clubSeasonTickets", "communityActivities", "communityPromises", "communityPendingVisits", "budgetHistory", "clubNotifications", "teams", "stadiums"]),
    S: __srvCtx.S,
    team: __srvCtx.team,
    tn: __srvCtx.tn,
    teamLogo: __srvCtx.teamLogo,
    fx: __srvCtx.fx,
    pubFx: __srvCtx.pubFx,
    isIntraSquad: __srvCtx.isIntraSquad,
    isFinalMatch: __srvCtx.isFinalMatch,
    realAt: __srvCtx.realAt,
    needClub: __srvCtx.needClub,
    admin: __srvCtx.admin,
    fail: __srvCtx.fail,
    uid: __srvCtx.uid,
    compName: (id: string) => __srvCtx.db.comps?.find((c: any) => c.id === id)?.name || id,
    isClubOwned: __srvCtx.isClubOwned,
    findStadiumForTeam,
    findStadiumById,
    resolveFixtureStadiumId,
    getMatchOfTheTourInfo: __srvCtx.getMatchOfTheTourInfo,
    table: __srvCtx.table,
    getCurrentGameDate: __srvCtx.getCurrentGameDate,
    getCoachForTeam: __srvCtx.getCoachForTeam,
    playersOfTeam: (tid: string) => (__srvCtx.db.players || []).filter((p: any) => p.teamId === tid),
    hasLLM: () => __srvCtx.provList().length > 0,
    llmJSON: (sys: string, user: string, opts?: any) => __srvCtx.llmJSON(sys, user, opts),
    aiCtxRun: <T>(fn: () => Promise<T>) => __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, fn),
  };
}
}

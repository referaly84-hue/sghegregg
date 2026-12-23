import { B, fmtCountdown, fmtEuro, fmtShortCooldown } from './styles_and_auth.ts';
import { runAdsgramBlock, runLinkniFlow, runMgramBlock, startMgramCooldownTick } from './ad_providers_client.ts';

// ─── Club Tab: Sponsors + RFS Bonus ───────────────────────────────────────────
let sponsorTimerHandle: any = null;

export function renderClubSponsorsTab(cb: HTMLElement, c: any, reloadClub: () => void) {
  const { api, e, toast, S, getClubTid } = B();
  const sp = c.sponsors;
  if (!sp) {
    cb.innerHTML = '<div class="panel">Данные спонсоров недоступны.</div>';
    return;
  }
  const curTid = getClubTid ? getClubTid() : '';
  const teamParam = curTid ? { teamId: curTid } : {};
  const pct = Math.min(100, Math.round((sp.totalViews / sp.totalRequired) * 100));

  const nowSp = Date.now();
  const sponsorCards = sp.sponsors
    .map((s: any) => {
      const isUnlimited = !!s.unlimited || Number(s.maxViews || 0) <= 0;
      const done = !isUnlimited && s.views >= s.maxViews;
      const cdTarget = Number(s.nextAvailableAt || 0);
      const inCd = !done && cdTarget > nowSp;
      const btnDisabled = done || inCd;
      const barPct = isUnlimited ? (s.views > 0 ? 100 : 0) : Math.min(100, Math.round((s.views / Math.max(1, s.maxViews)) * 100));
      return `
      <div class="panel" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:space-between;border-top:3px solid ${s.accentColor}">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">
            <div>
              <div style="font:700 16px Unbounded,sans-serif">${e(s.name)}</div>
              <div class="small muted">${e(s.tagline)}</div>
            </div>
            <div style="font-variant-numeric:tabular-nums;font-weight:700;font-size:15px;color:#15803d;white-space:nowrap">+${fmtEuro(s.rewardEur)}</div>
          </div>
          <div class="small" style="margin-bottom:10px;line-height:1.4">${e(s.description)}</div>
          <div class="small muted" style="margin-bottom:10px;font-variant-numeric:tabular-nums">
            ${e(s.formatLabel)} · Одобрение 95/5 · Лимит: <b>${isUnlimited ? 'безлимит' : `${s.maxViews} / 24ч`}</b> · Блок: <code>${e(s.blockId)}</code>
          </div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:4px;font-variant-numeric:tabular-nums">
            <span>Показов Adsgram</span>
            <span>${isUnlimited ? `${s.views} (безлимит)` : `${s.views} / ${s.maxViews}`} · одобрено: ${s.approvedCount}${s.declinedCount ? `, отказ: ${s.declinedCount}` : ''}</span>
          </div>
          <div style="height:7px;background:var(--soft);border-radius:99px;overflow:hidden;margin-bottom:12px">
            <div style="height:100%;width:${barPct}%;background:${s.accentColor}"></div>
          </div>
          <button class="btn" data-sp-ask="${e(s.id)}" data-sp-block="${e(s.blockKey)}" data-sp-name="${e(s.name)}" ${btnDisabled ? 'disabled' : ''} style="width:100%;min-height:44px;font-variant-numeric:tabular-nums;${btnDisabled ? 'opacity:0.6' : ''}">
            ${done
              ? `Лимит Adsgram ${s.maxViews}/${s.maxViews}`
              : inCd
                ? `<span data-sp-cd="${cdTarget}">Перерыв ${fmtShortCooldown(cdTarget - nowSp)}</span>`
                : `Смотреть Adsgram (+${fmtEuro(s.rewardEur)})`}
          </button>
        </div>
      </div>`;
    })
    .join('');

  const rfsCdTarget = Number(sp.rfsNextAvailableAt || 0);
  const rfsInCd = sp.rfsUnlocked && sp.rfsExtraViews < sp.rfsMaxViews && rfsCdTarget > nowSp;
  const rfsDisabled = !sp.rfsUnlocked || sp.rfsExtraViews >= sp.rfsMaxViews || rfsInCd;
  const mgSp = sp.mgramSponsor || {
    id: 'mgram',
    name: 'MGRAM — Безлимитный спонсор',
    description: 'Отдельный блок рекламы MGRAM без суточных лимитов и ограничений по показам: +€1 000 в бюджет за каждый одобренный просмотр (одобрение 95/5, пауза 2 сек). Не тратит лимиты Adsgram и не идёт в прогресс РФС.',
    rewardEur: 1000,
    views: 0,
    approvedCount: 0,
    declinedCount: 0,
    configured: !!sp.mgram?.configured,
    enabled: sp.mgram?.enabled !== false,
  };

  cb.innerHTML = `
    <div class="panel">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px">
        <div>
          <h2 style="margin:0 0 4px">Спонсорская программа клуба</h2>
          <div class="small muted">3 блока рекламы <b>Adsgram</b> со своими лимитами (по 10 показов на каждый за 24ч, одобрение 95/5) — суммарно ${sp.totalRequired} просмотров открывают бонус от РФС. Ниже также доступен отдельный безлимитный блок <b>⚡ MGRAM</b>.</div>
        </div>
        <div style="text-align:right;font-variant-numeric:tabular-nums">
          <div class="small muted">Общий сброс (24 часа)</div>
          <div id="sp_reset_timer" style="font:700 18px Unbounded,sans-serif;color:var(--deep)">${sp.resetAt ? fmtCountdown(sp.remainingMs) : 'Цикл не начат'}</div>
        </div>
      </div>

      <div style="background:var(--soft);border-radius:10px;padding:12px 14px;border:1px solid var(--line);margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:6px;font-variant-numeric:tabular-nums">
          <span>Прогресс Adsgram до бонуса РФС</span>
          <span>${sp.totalViews} / ${sp.totalRequired} реклам Adsgram · Заработано за сутки: ${fmtEuro(sp.earnedEurCycle + sp.rfsEarnedEur)}</span>
        </div>
        <div style="height:10px;background:#dce6de;border-radius:99px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:var(--green);transition:width 0.3s"></div>
        </div>
        <div class="small muted" style="margin-top:6px">
          Важно: если не успеть посмотреть ${sp.totalRequired} реклам Adsgram за 24 часа с момента первого просмотра, прогресс до бонуса РФС сбросится на 0/${sp.totalRequired}. Реклама MGRAM в этот счётчик не идёт.
        </div>
      </div>

      <div class="sp-cards-grid">${sponsorCards}</div>
    </div>

    <div class="panel" style="border:1.5px solid #6d28d9;background:linear-gradient(135deg,#f5f3ff 0%,#ffffff 100%)">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
        <div style="flex:1;min-width:240px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <h3 style="margin:0;color:#4c1d95">⚡ ${e(mgSp.name)}</h3>
            <span class="adcab-badge" style="background:#ede9fe;color:#5b21b6;border:1px solid #c4b5fd">Без ограничений</span>
            <span class="adcab-badge ok">+${fmtEuro(mgSp.rewardEur || 1000)}</span>
          </div>
          <div class="small" style="line-height:1.45;margin-bottom:6px">${e(mgSp.description)}</div>
          <div class="small muted" style="font-variant-numeric:tabular-nums">
            Показов MGRAM за сутки: <b>${Number(mgSp.views || 0)}</b> (без ограничений) · одобрено: <b>${Number(mgSp.approvedCount || 0)}</b>${mgSp.declinedCount ? `, отказ: ${mgSp.declinedCount}` : ''} · Пауза: 2 сек
          </div>
        </div>
        <button type="button" class="btn mgram-btn" id="sp_mgram_btn" data-mgram-btn="1" style="min-height:46px;min-width:240px;font-variant-numeric:tabular-nums">
          ⚡ Смотреть MGRAM (+${fmtEuro(mgSp.rewardEur || 1000)}) · без ограничений
        </button>
      </div>
    </div>

    ${sp.linkni && sp.linkni.enabled !== false ? (() => {
      const ln = sp.linkni;
      const lnDone = Number(ln.views || 0) >= Number(ln.maxViews || 10);
      const lnCdTarget = Number(ln.nextAvailableAt || 0);
      const lnInCd = !lnDone && lnCdTarget > nowSp;
      const lnDisabled = lnDone || lnInCd;
      const lnPct = Math.min(100, Math.round((Number(ln.views || 0) / Math.max(1, Number(ln.maxViews || 10))) * 100));
      return `
      <div class="panel" style="border:1.5px solid #2563eb;background:linear-gradient(135deg,#eff6ff 0%,#ffffff 100%)">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
          <div style="flex:1;min-width:240px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <h3 style="margin:0;color:#1e3a8a">${e(ln.name)}</h3>
              <span class="adcab-badge info">+${fmtEuro(ln.rewardEur)}</span>
            </div>
            <div class="small" style="line-height:1.45;margin-bottom:8px">${e(ln.description)}</div>
            <div style="display:flex;align-items:center;gap:10px;max-width:340px">
              <div style="flex:1;height:7px;background:#dbeafe;border-radius:99px;overflow:hidden">
                <div style="height:100%;width:${lnPct}%;background:#2563eb"></div>
              </div>
              <span class="small muted" style="font-weight:700;font-variant-numeric:tabular-nums">${ln.views}/${ln.maxViews} за 24ч</span>
            </div>
          </div>
          <button class="btn" id="sp_linkni_btn" ${lnDisabled ? 'disabled' : ''} style="min-height:46px;background:#1d4ed8;font-variant-numeric:tabular-nums;${lnDisabled ? 'opacity:0.55' : ''}">
            ${lnDone
              ? `Лимит ${ln.maxViews}/${ln.maxViews} выполнен`
              : lnInCd
                ? `<span data-sp-cd="${lnCdTarget}">Перерыв ${fmtShortCooldown(lnCdTarget - nowSp)}</span>`
                : `Выполнить в Linkni (+${fmtEuro(ln.rewardEur)})`}
          </button>
        </div>
      </div>`;
    })() : ''}

    <div class="panel" style="border:1.5px solid ${sp.rfsUnlocked ? '#15803d' : 'var(--line)'};background:${sp.rfsUnlocked ? '#f0fdf4' : 'var(--panel)'}">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
        <div style="flex:1;min-width:240px">
          <h3 style="margin:0 0 4px">Бонус от РФС — Премиум-финансирование</h3>
          <div class="small" style="line-height:1.45">
            ${sp.rfsUnlocked
              ? `Все ${sp.totalRequired} реклам Adsgram просмотрены! ${sp.rfsClaimed
                  ? `Бонус активирован. Каждая дополнительная реклама в этом блоке приносит +€1 000 в бюджет клуба (просмотрено: ${sp.rfsExtraViews}/${sp.rfsMaxViews}, заработано: ${fmtEuro(sp.rfsEarnedEur)}).`
                  : 'Нажмите кнопку и посмотрите 1 бонусную рекламу РФС, чтобы получить +€1 000 и открыть режим выплат по €1 000 за каждый следующий показ до 24-часового сброса!'}`
              : `Откроется после ${sp.totalRequired} просмотров рекламы Adsgram у спонсора (осталось ${Math.max(0, sp.totalRequired - sp.totalViews)}). После активации каждая дополнительная реклама приносит по €1 000 до конца 24-часового цикла.`}
          </div>
          <div class="small muted" style="margin-top:4px">Рекламный блок Adsgram: <code>${e(sp.rfsBlockId)}</code> · Перерыв между показами: 2 мин</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;min-width:220px">
          <button class="btn" id="sp_rfs_btn" ${rfsDisabled ? 'disabled' : ''} style="min-height:44px;font-variant-numeric:tabular-nums;${rfsDisabled ? 'opacity:0.55' : ''}">
            ${!sp.rfsUnlocked
              ? `Заблокировано (${sp.totalViews}/${sp.totalRequired})`
              : sp.rfsExtraViews >= sp.rfsMaxViews
                ? 'Лимит Adsgram 30/30 исчерпан'
                : rfsInCd
                  ? `<span data-sp-cd="${rfsCdTarget}">Перерыв ${fmtShortCooldown(rfsCdTarget - nowSp)}</span>`
                  : sp.rfsClaimed
                    ? 'Adsgram РФС (+€1 000)'
                    : 'Получить бонус от РФС (+€1 000)'}
          </button>
          <button type="button" class="btn mgram-btn" id="sp_rfs_mgram_btn" ${!sp.rfsUnlocked ? 'disabled data-mgram-locked="1"' : 'data-mgram-btn="1"'} style="min-height:40px;font-variant-numeric:tabular-nums;${!sp.rfsUnlocked ? 'opacity:0.55' : ''}">
            ${!sp.rfsUnlocked ? `⚡ MGRAM РФС (после ${sp.totalRequired}/${sp.totalRequired})` : '⚡ MGRAM РФС (+€1 000) · безлимит'}
          </button>
        </div>
      </div>
    </div>

    <div class="panel">
      <h3 style="margin:0 0 10px">История обращений к спонсорам и РФС</h3>
      ${sp.history.length
        ? `<div class="wrap"><table><thead><tr><th class="l">Источник</th><th class="l">Решение</th><th>Сумма</th><th class="l">Время</th></tr></thead><tbody>
          ${sp.history.map((h: any) => `
            <tr>
              <td class="l"><b>${e(h.sponsorName)}</b></td>
              <td class="l">${h.approved ? '<span style="color:#15803d;font-weight:600">Одобрено</span>' : '<span style="color:#b91c1c;font-weight:600">Отказ (5%)</span>'}</td>
              <td style="font-variant-numeric:tabular-nums">${h.approved ? `+${fmtEuro(h.amount)}` : '€0'}</td>
              <td class="l small muted">${new Date(h.date).toLocaleString('ru-RU')}</td>
            </tr>`).join('')}
        </tbody></table></div>`
        : '<div class="small muted">Обращений в этом цикле пока нет.</div>'}
    </div>
  `;

  if (sponsorTimerHandle) clearInterval(sponsorTimerHandle);
  const hasSpCd = !!cb.querySelector('[data-sp-cd]');
  if (sp.resetAt || hasSpCd) {
    sponsorTimerHandle = setInterval(() => {
      const el = document.getElementById('sp_reset_timer');
      if (!el) {
        clearInterval(sponsorTimerHandle);
        return;
      }
      const nowTick = Date.now();
      let needReload = false;
      if (sp.resetAt) {
        const left = sp.resetAt - nowTick;
        if (left > 0) el.textContent = fmtCountdown(left);
        else {
          el.textContent = 'Сброс…';
          needReload = true;
        }
      }
      cb.querySelectorAll('[data-sp-cd]').forEach((cdEl) => {
        const target = Number((cdEl as HTMLElement).dataset.spCd || 0);
        const rem = target - nowTick;
        if (rem > 0) {
          cdEl.textContent = `Перерыв ${fmtShortCooldown(rem)}`;
        } else {
          needReload = true;
        }
      });
      if (needReload) {
        clearInterval(sponsorTimerHandle);
        setTimeout(() => reloadClub(), 500);
      }
    }, 1000);
  }

  cb.querySelectorAll('[data-sp-ask]').forEach((btn) => {
    (btn as HTMLButtonElement).onclick = async () => {
      const bEl = btn as HTMLButtonElement;
      if (bEl.disabled) return;
      bEl.disabled = true;
      try {
        const sponsorId = bEl.dataset.spAsk!;
        const blockKey = bEl.dataset.spBlock!;
        const spName = bEl.dataset.spName!;
        const adRes = await runAdsgramBlock(
          blockKey,
          `Запрос к спонсору «${spName}»`,
          'После просмотра спонсор рассмотрит заявку (вероятность одобрения 95/5).',
          teamParam
        );
        if (!adRes) return;
        const res = await api('/club/sponsors/request', { ...teamParam, sponsorId, adProof: adRes.adProof });
        toast(res.message, !res.approved);
        reloadClub();
      } catch (err: any) {
        toast(err?.message || 'Ошибка обращения к спонсору', true);
      } finally {
        if (document.body.contains(bEl)) bEl.disabled = false;
      }
    };
  });

  const spMgramBtn = document.getElementById('sp_mgram_btn') as HTMLButtonElement | null;
  if (spMgramBtn) {
    spMgramBtn.onclick = async () => {
      if (spMgramBtn.disabled) return;
      spMgramBtn.disabled = true;
      spMgramBtn.dataset.busy = '1';
      try {
        const adRes = await runMgramBlock(
          'sponsor_mgram',
          'MGRAM · Спонсорская реклама',
          'Отдельный блок MGRAM без ограничений и лимитов (пауза 2 сек).',
          teamParam
        );
        if (!adRes) return;
        const res = await api('/club/sponsors/request', { ...teamParam, sponsorId: 'mgram', adProof: adRes.adProof });
        toast(res.message, !res.approved);
        reloadClub();
      } catch (err: any) {
        toast(err?.message || 'Ошибка обращения к спонсору через MGRAM', true);
      } finally {
        delete spMgramBtn.dataset.busy;
        if (document.body.contains(spMgramBtn)) spMgramBtn.disabled = false;
        startMgramCooldownTick();
      }
    };
  }

  const rfsBtn = document.getElementById('sp_rfs_btn') as HTMLButtonElement | null;
  if (rfsBtn && !rfsBtn.disabled) {
    rfsBtn.onclick = async () => {
      if (rfsBtn.disabled) return;
      rfsBtn.disabled = true;
      try {
        const adRes = await runAdsgramBlock(
          'rfs_bonus',
          'Бонус от РФС (+€1 000)',
          `Премиум-показ после выполнения ${sp.totalRequired}/${sp.totalRequired} реклам спонсоров.`,
          teamParam
        );
        if (!adRes) return;
        const res = await api('/club/sponsors/rfs-claim', { ...teamParam, adProof: adRes.adProof });
        toast(res.message);
        reloadClub();
      } catch (err: any) {
        toast(err?.message || 'Ошибка получения бонуса РФС', true);
      } finally {
        if (document.body.contains(rfsBtn)) rfsBtn.disabled = false;
      }
    };
  }

  const rfsMgBtn = document.getElementById('sp_rfs_mgram_btn') as HTMLButtonElement | null;
  if (rfsMgBtn && !rfsMgBtn.disabled) {
    rfsMgBtn.onclick = async () => {
      if (rfsMgBtn.disabled) return;
      rfsMgBtn.disabled = true;
      rfsMgBtn.dataset.busy = '1';
      try {
        const adRes = await runMgramBlock(
          'rfs_bonus',
          'MGRAM · Бонус от РФС (+€1 000)',
          'Безлимитное получение бонуса РФС через MGRAM (пауза 2 сек).',
          teamParam
        );
        if (!adRes) return;
        const res = await api('/club/sponsors/rfs-claim', { ...teamParam, adProof: adRes.adProof });
        toast(res.message);
        reloadClub();
      } catch (err: any) {
        toast(err?.message || 'Ошибка получения бонуса РФС через MGRAM', true);
      } finally {
        delete rfsMgBtn.dataset.busy;
        if (document.body.contains(rfsMgBtn)) rfsMgBtn.disabled = false;
        startMgramCooldownTick();
      }
    };
  }
  startMgramCooldownTick();

  const spLinkniBtn = document.getElementById('sp_linkni_btn') as HTMLButtonElement | null;
  if (spLinkniBtn && !spLinkniBtn.disabled) {
    spLinkniBtn.onclick = async () => {
      if (spLinkniBtn.disabled) return;
      spLinkniBtn.disabled = true;
      try {
        await runLinkniFlow('sponsors', {
          ...teamParam,
          onCredited: () => reloadClub(),
        });
      } finally {
        if (document.body.contains(spLinkniBtn)) spLinkniBtn.disabled = false;
      }
    };
  }
}


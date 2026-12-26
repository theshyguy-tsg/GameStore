/**
 * Mùa lễ ở đầu thẻ Sự kiện: tranh lớn, đếm ngày, lịch quà mỗi ngày một ô, và gói đồ của mùa.
 * Cấu hình: shared/data/hub/season.json. Máy chủ quyết ô nào mở được (server/src/shop/gacha.js).
 */
export function createSeason({ api, esc, notify, render, icons, isGuest, openAuth, sfx, itemOf, pictureOf, onWallet }) {
  let now = null; let busy = false; let justOpened = null;
  const set = (s) => { now = s; };
  const packId = () => now?.pack || null;
  /** Số ngày còn lại, tính cả hôm nay. */
  const daysLeft = () => Math.max(1, Math.round((Date.parse(`${now.to}T00:00:00+07:00`) - Date.now()) / 86400000 + 1.5) - 0);

  function gift(g, i) {
    const item = g.item && itemOf(g.item); const open = i < now.opened; const today = i === now.opened && now.canOpen; const big = Boolean(item);
    const inside = item ? `<img src="${esc(pictureOf(item))}" alt="" /><small>${esc(item.nameVi)}</small>` : `<span class="sn-coin">${icons.coin}</span><small>${g.gold} xu</small>`;
    const tag = today ? '<em class="sn-now">Mở ngay</em>' : big && !open ? '<em class="sn-star" aria-hidden="true">★</em>' : '';
    return `<li class="${open ? 'is-open' : ''} ${today ? 'is-today' : ''} ${big ? 'is-big' : ''} ${justOpened === i ? 'is-new' : ''}"><button type="button" data-sn="${today ? 'open' : 'wait'}" ${open ? 'disabled' : ''} aria-label="Ô quà ${i + 1}${open ? ', đã mở' : today ? ', mở được hôm nay' : ''}"><i class="sn-lid" aria-hidden="true"><b>${i + 1}</b>${tag}</i><span class="sn-in">${inside}</span>${open ? '<i class="sn-done" aria-hidden="true">✓</i>' : ''}</button></li>`;
  }

  function renderHero(pack, { find, owns, preview, packPrice, vnd }) {
    if (!now || !pack) return '';
    const items = find(pack.items); const cover = pictureOf(items.find((x) => x.slot === 'profile_cover')); const more = find(now.more || []); const { rest, gold, full } = packPrice(pack);
    return `
      <section class="sn-hero" style="--cover:url('${esc(cover)}')" aria-label="${esc(now.nameVi)}">
        <div class="sn-garland" aria-hidden="true"></div>
        <div class="sn-snow" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
        <header><div class="sn-meta"><small>Còn ${daysLeft()} ngày</small><span class="sn-count">Đã mở ${Math.min(now.opened, now.gifts.length)}/${now.gifts.length} quà</span></div><h3>${esc(now.nameVi)}</h3><p>${esc(now.noteVi)}</p></header>
        <ol class="sn-days">${now.gifts.map(gift).join('')}</ol>
        <p class="sn-say">${isGuest() ? 'Đăng nhập để mở quà mỗi ngày.' : now.canOpen ? 'Quà hôm nay đang chờ bạn — bấm vào hộp sáng vàng để mở.' : now.opened >= now.gifts.length ? 'Bạn đã mở hết quà mùa này.' : 'Hôm nay mở rồi, mai ghé lại nhận tiếp nhé.'}</p>
        <div class="sn-shelf">
          <div class="sn-shelf-text"><b>Bộ ${esc(pack.nameVi)}</b><span>${esc(pack.descriptionVi)}</span>${rest.length ? `<button type="button" class="sp-btn is-main" data-sp="item" data-id="${esc(pack.items[0])}" data-whole="1">Xem cả bộ, ${vnd(gold)} xu${gold < full ? ` <s>${vnd(full)}</s>` : ''}</button>` : '<em>Bạn đã có đủ bộ.</em>'}</div>
          <div class="sn-items">${[...items, ...more].map((x) => `<button type="button" class="is-${esc(x.slot)} ${owns(x) ? 'is-own' : ''}" data-sp="item" data-id="${esc(x.id)}" aria-label="${esc(x.nameVi)}">${preview(x)}<span>${esc(x.nameVi)}</span></button>`).join('')}</div>
        </div>
      </section>`;
  }

  async function open() {
    if (isGuest()) return openAuth();
    if (busy) return undefined;
    busy = true;
    const res = await api('/api/season/open', { method: 'POST', body: '{}' }).catch(() => ({ error: 'Mất kết nối, bạn thử lại nhé.' }));
    busy = false;
    if (!res.ok) return notify(res.error || 'Chưa mở được quà.');
    justOpened = now.opened; now = res.season || now; onWallet(res); sfx?.('skill');
    const item = res.gift.id && itemOf(res.gift.id);
    notify(res.gift.isNew ? `Bạn nhận được ${item?.nameVi}. Mở Hồ sơ hoặc cửa hàng để dùng.` : `Bạn nhận được ${res.gift.gold.toLocaleString('vi-VN')} xu.`);
    render(); setTimeout(() => { justOpened = null; }, 1600);
    return undefined;
  }
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-sn]'); if (el?.dataset.sn === 'open') void open(); else if (el && now) notify(isGuest() ? 'Đăng nhập để mở quà.' : now.canOpen ? `Mở ô số ${now.opened + 1} trước nhé.` : 'Mỗi ngày mở một ô, mai ghé lại nhé.'); });
  return { set, packId, render: renderHero };
}

/**
 * Trang VIP và nạp Kim Cương Sapphire, mở từ số kim cương ở đầu trang hoặc từ Cửa hàng.
 * Bậc, gói và cổng nạp do máy chủ gửi (server/src/shop/vip.js). Mã QR tự vẽ tại chỗ (qr.js). Chủ game duyệt đơn trong Studio rồi kim cương mới vào ví.
 */
import { qrSvg } from './qr.js?v=20270131w';
import { setLooks } from './skin-tag.js?v=20270131w';
import { setRoster, vipArt } from './vip-tag.js?v=20270131w';

const vnd = (n) => Number(n || 0).toLocaleString('vi-VN');
const STATE = { wait: 'Chờ chuyển khoản', sent: 'Đang đối chiếu', paid: 'Đã nhận', refused: 'Chưa được duyệt', expired: 'Hết hạn', cancelled: 'Đã hủy' };

export function createVip({ state, api, esc, notify, render, icons, isGuest, openAuth, sfx, onWallet, itemsOf, preview }) {
  const ui = { data: null, sheet: null, busy: false, look: 0 };
  /** Đơn đang mở trên màn vừa có tiền về thì đổi tờ chuyển khoản thành lời báo đã nhận. */
  function arrived(was) { const s = ui.sheet; const o = s?.pay && ui.data?.orders.find((x) => x.id === s.order.id); if (o?.status !== 'paid') return; ui.sheet = { order: o, done: true, up: level() > was ? level() : 0 }; sfx?.('heal'); }
  async function load() { const was = level(); const [a, b] = await Promise.all([api('/api/vip').catch(() => ({})), api('/api/vip/roster').catch(() => ({}))]); if (a.vip) ui.data = a.vip; if (b.roster) setRoster(b.roster); if (b.looks) setLooks(b.looks); arrived(was); }
  const level = () => ui.data?.level || 0;

  function hero(d) {
    const next = d.levels[d.level]; const from = d.levels[d.level - 1]?.need || 0; const part = next ? Math.max(0, Math.min(1, (d.points - from) / (next.need - from))) : 1; const short = next ? next.need - d.points : 0;
    return `
      <section class="vp-hero" data-v="${d.level}">
        <img src="${vipArt(Math.max(1, d.level))}" alt="" class="${d.level ? '' : 'is-off'}" />
        <div class="vp-hero-text"><h3>${d.level ? `VIP ${d.level}` : 'Chưa có VIP'}</h3>
          <p>${next ? (short > 0 ? `Thêm ${vnd(short)} điểm nữa là lên VIP ${d.level + 1}. Nạp 1.000đ được 1 điểm.` : `Bạn đang được tặng VIP ${d.level}.`) : 'Bạn đang ở bậc cao nhất.'}</p>
          <i class="vp-bar" role="progressbar" aria-valuenow="${Math.round(part * 100)}" aria-valuemin="0" aria-valuemax="100"><em style="width:${part * 100}%"></em></i>
          ${d.level ? `<button type="button" class="sp-btn ${d.daily.ready ? 'is-main' : ''}" data-vp="daily" ${d.daily.ready && !ui.busy ? '' : 'disabled'}>${d.daily.ready ? `Nhận ${vnd(d.daily.coins)} xu hôm nay` : 'Đã nhận quà hôm nay'}</button>` : ''}</div>
      </section>`;
  }
  function levels(d) {
    const at = ui.look || Math.min(d.levels.length, d.level + 1 > d.levels.length ? d.level : Math.max(1, d.level)); const l = d.levels[at - 1]; const gifts = itemsOf().filter((x) => x.vip && x.vip <= at); const now = gifts.filter((x) => x.vip === at);
    return `
      <section class="vp-levels"><div class="vp-tabs" role="tablist" aria-label="Các bậc VIP">${d.levels.map((x, i) => `<button type="button" role="tab" aria-selected="${at === i + 1}" class="${d.level > i ? 'is-got' : ''}" data-vp="look" data-id="${i + 1}"><img src="${vipArt(i + 1)}" alt="" /><b>VIP ${i + 1}</b><small>${vnd(x.need)}<span> điểm</span></small></button>`).join('')}</div>
        <div class="vp-perks" data-key="perk-${at}"><ul><li><b>${vnd(l.daily)} xu</b> mỗi ngày</li><li><b>Thêm ${l.bonus}%</b> xu sau mỗi trận</li><li><b>Huy hiệu VIP ${at}</b> cạnh tên ở phòng chờ, chat, hồ sơ và bảng hạng</li>${d.levels.slice(0, at).map((x) => `<li>${esc(x.perk)}</li>`).reverse().join('')}</ul>
          <div class="vp-gifts">${(now.length ? now : gifts.slice(-1)).map((x) => `<button type="button" class="is-${esc(x.slot)}" data-sp="item" data-id="${esc(x.id)}">${preview(x)}<span>${esc(x.nameVi)}</span></button>`).join('')}</div></div>
        <p class="vp-fair">VIP chỉ đổi diện mạo và xu. Không ai mua được lợi thế trong trận.</p></section>`;
  }
  const packs = (d) => `
    <section class="vp-packs"><h3>Nạp Kim Cương Sapphire</h3><p>${d.open ? 'Quét mã bằng ứng dụng ngân hàng. ' + (d.auto ? 'Tiền về là kim cương tự vào ví.' : 'Người quản lý đối chiếu rồi kim cương vào ví.') : 'Cổng nạp đang chuẩn bị, các gói dưới đây sắp mở.'}</p>
      <div>${d.packs.map((p, i) => `<button type="button" class="${i === 2 ? 'is-hot' : ''}" data-vp="buy" data-id="${esc(p.id)}" ${d.open ? '' : 'disabled'}><span class="vp-gem" style="--n:${i}">${icons.gem}</span><b>${vnd(p.gem)}</b>${p.extra ? `<em>tặng ${vnd(p.extra)}</em>` : '<em></em>'}<strong>${vnd(p.vnd)}đ</strong><small>+${vnd(p.vnd / 1000)} điểm VIP</small></button>`).join('')}</div>
      <p class="vp-fair">Kim cương mua thẳng đồ trong cửa hàng, không đổi ngược ra tiền và không dùng để quay quà. Dưới 18 tuổi cần người lớn trong nhà đồng ý trước khi nạp.</p></section>`;
  const orders = (d) => (d.orders.length ? `<section class="vp-orders"><h3>Đơn nạp của bạn</h3><ul>${d.orders.map((o) => `<li class="is-${o.status}"><b>${esc(o.code)}</b><span>${vnd(o.vnd)}đ, ${vnd(o.gem)} kim cương${o.note ? `<small>${esc(o.note)}</small>` : ''}</span><em>${STATE[o.status]}</em>${o.status === 'wait' ? `<button type="button" class="sp-btn" data-vp="open" data-id="${esc(o.id)}">Xem mã</button>` : ''}</li>`).join('')}</ul></section>` : '');

  function renderPage() { const d = ui.data; if (!d) return '<p class="sp-none">Đang mở trang VIP…</p>'; return `<div class="vp">${hero(d)}${levels(d)}${packs(d)}${orders(d)}</div>`; }

  /** Dải mời ở thẻ Sự kiện. */
  const band = () => { const d = ui.data; if (!d) return ''; return `<button type="button" class="vp-band" data-sp="vip"><img src="${vipArt(d.level || 6)}" alt="" /><span><b>${d.level ? `Bạn đang là VIP ${d.level}` : 'VIP Tụ Bàn'}</b><small>${d.daily.ready ? `Có ${vnd(d.daily.coins)} xu hôm nay đang chờ` : 'Huy hiệu, bộ Rồng Vàng và xu mỗi ngày'}</small></span><em>${d.daily.ready ? 'Nhận quà' : 'Xem VIP'}</em></button>`; };

  const line = (label, value, copy = value) => `<div><dt>${label}</dt><dd>${esc(value)}</dd><button type="button" data-vp="copy" data-id="${esc(copy)}" aria-label="Chép ${esc(label.toLowerCase())}">Chép</button></div>`;
  function renderSheet() {
    const s = ui.sheet; if (!s || state.nav !== 'shop') return ''; const { order: o, pay: p } = s; const auto = ui.data?.auto;
    if (s.done) return `
      <div class="tb-modal-bg sp-over" data-vp-back><div class="sp-detail vp-pay is-done" role="dialog" aria-modal="true" aria-label="Đã nhận kim cương">
        <span class="vp-got">${icons.gem}</span><h3>Đã nhận ${vnd(o.gem)} kim cương</h3>
        <p>${s.up ? `Bạn vừa lên VIP ${s.up}.` : `Cộng thêm ${vnd(o.points)} điểm VIP.`}</p>${s.up ? `<img class="vp-up" src="${vipArt(s.up)}" alt="VIP ${s.up}" />` : ''}
        <div class="sp-acts"><button type="button" class="sp-btn is-main" data-vp="shut">Vào cửa hàng</button></div></div></div>`;
    return `
      <div class="tb-modal-bg sp-over" data-vp-back><div class="sp-detail vp-pay" role="dialog" aria-modal="true" aria-label="Chuyển khoản đơn ${esc(o.code)}">
        <button type="button" class="tb-modal-x sp-x" data-vp="shut" aria-label="Đóng"></button>
        <h3>Chuyển ${vnd(o.vnd)}đ</h3><p>Nhận ${vnd(o.gem)} kim cương và ${vnd(o.points)} điểm VIP</p>
        <div class="vp-qr">${qrSvg(p.qr)}</div>
        <dl>${line('Ngân hàng', p.bankName)}${line('Số tài khoản', p.account)}${line('Tên', p.holder)}${line('Số tiền', `${vnd(p.amount)}đ`, String(p.amount))}${line('Nội dung', p.memo)}</dl>
        <p class="vp-warn">Giữ nguyên nội dung <b>${esc(p.memo)}</b> để đơn được tìm thấy. Đơn chờ trong 24 giờ.</p>
        ${auto ? '<p class="vp-wait" role="status"><i></i>Đang chờ tiền về, xong màn này tự đổi</p>' : ''}
        <div class="sp-acts">${o.status === 'wait' ? `<button type="button" class="sp-btn" data-vp="cancel" data-id="${esc(o.id)}">Hủy đơn</button><button type="button" class="sp-btn is-main" data-vp="sent" data-id="${esc(o.id)}">${auto ? 'Đã chuyển, chờ sau' : 'Tôi đã chuyển'}</button>` : '<button type="button" class="sp-btn is-main" data-vp="shut">Xong</button>'}</div>
      </div></div>`;
  }

  async function call(path, body) {
    if (ui.busy) return null; ui.busy = true;
    const res = await api(path, body ? { method: 'POST', body: JSON.stringify(body) } : {}).catch(() => ({ error: 'Mất kết nối, bạn thử lại nhé.' })); ui.busy = false;
    if (!res.ok) { notify(res.error || 'Chưa làm được, bạn thử lại nhé.'); return null; }
    return res;
  }
  const act = {
    look: (id) => { ui.look = Number(id); render(); },
    daily: async () => { const r = await call('/api/vip/daily', {}); if (r) { ui.data = r.vip; onWallet({ wallet: r.wallet }); sfx?.('heal'); notify(`Bạn nhận ${vnd(r.coins)} xu từ VIP.`); } render(); },
    buy: async (id) => { if (isGuest()) return openAuth(); const r = await call('/api/vip/order', { packId: id }); if (r) { ui.sheet = r; await load(); } return render(); },
    open: async (id) => { const r = await call(`/api/vip/order?id=${encodeURIComponent(id)}`); if (r?.pay) ui.sheet = r; render(); },
    shut: () => { ui.sheet = null; render(); },
    sent: async (id) => { const r = await call('/api/vip/mark', { id, act: 'sent' }); if (r) { ui.sheet = null; notify(ui.data?.auto ? 'Tiền về là kim cương tự vào ví, bạn sẽ nhận thư.' : 'Đã báo cho người quản lý. Đối chiếu xong bạn sẽ nhận thư.'); await load(); } render(); },
    cancel: async (id) => { const r = await call('/api/vip/mark', { id, act: 'cancel' }); if (r) { ui.sheet = null; await load(); } render(); },
    copy: async (text) => { try { await navigator.clipboard.writeText(text); notify('Đã chép.'); } catch { notify(text); } },
  };
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-vp]'); if (el) return void act[el.dataset.vp]?.(el.dataset.id); if (e.target.matches('[data-vp-back]')) act.shut(); return undefined; });
  return { band, load, level, renderPage, renderSheet, changed: () => load().then(render) };
}

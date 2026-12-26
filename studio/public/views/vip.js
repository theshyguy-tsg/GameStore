/** Đơn nạp kim cương và VIP: đối chiếu với sổ ngân hàng rồi duyệt. Máy chủ game cộng kim cương trong vài giây, mỗi đơn đúng một lần. */
import { api, esc, fold, on, toast } from '../lib/core.js';

export const name = 'vip';
const vnd = (n) => Number(n || 0).toLocaleString('vi-VN');
const STATE = { wait: 'Chờ chuyển khoản', sent: 'Người chơi báo đã chuyển', paid: 'Đã cộng', refused: 'Từ chối', expired: 'Hết hạn', cancelled: 'Người chơi hủy' };

export function mount(el) {
  let data = null; let find = ''; let all = false; let ask = ''; let busy = false; let timer = 0;
  const load = async () => { try { data = await api('/api/admin/vip'); render(); } catch (e) { el.innerHTML = `<p class="empty">Không đọc được đơn nạp: ${esc(e.message)}</p>`; } };
  const orderRow = (o) => {
    const open = ['wait', 'sent', 'expired'].includes(o.status); const key = `approve|${o.id}`; const no = `reject|${o.id}`;
    return `<tr><td><strong>${esc(o.code)}</strong><br><small>${new Date(o.createdAt).toLocaleString('vi-VN')}</small></td><td>@${esc(o.username)}</td><td>${vnd(o.vnd)}đ</td><td>${vnd(o.gem)}</td><td>${o.waiting ? 'Đang xử lý' : STATE[o.status]}${o.paidBy === 'sepay' ? ' (SePay)' : ''}${o.error ? `<br><small>${esc(o.error)}</small>` : ''}</td>
      <td>${open && !o.waiting ? `<span class="bar"><button type="button" class="btn ${ask === key ? 'primary' : ''}" data-act="${key}" ${busy ? 'disabled' : ''}>${ask === key ? `Đã thấy ${vnd(o.vnd)}đ về?` : 'Duyệt'}</button><button type="button" class="btn quiet" data-act="${no}" ${busy ? 'disabled' : ''}>${ask === no ? 'Chắc chắn từ chối?' : 'Từ chối'}</button></span>` : ''}</td></tr>`;
  };
  const WHY = { short: 'Chuyển thiếu tiền', again: 'Đơn này đã cộng rồi, có thể chuyển hai lần', account: 'Vào tài khoản khác với tài khoản đã nhập', unknown: 'Mã đơn gõ sai', gone: 'Tài khoản người chơi không còn' };
  const link = () => { const s = data.sepay; return s.key || s.token ? `SePay đã nối, tiền về là tự cộng. ${s.seen ? `Tin gần nhất ${new Date(s.seen).toLocaleString('vi-VN')}.` : s.key ? 'Chưa nhận tin nào từ SePay, bấm Gửi thử bên SePay để kiểm.' : ''}` : 'Chưa nối SePay, đang duyệt tay.'; };
  const oddTable = () => (data.odd.length ? `<h2>Tiền về chưa cộng được</h2><div class="vip-scroll"><table><thead><tr><th>Lúc</th><th>Số tiền</th><th>Nội dung</th><th>Lý do</th></tr></thead><tbody>${data.odd.map((t) => `<tr><td>${esc(t.at || new Date(t.seenAt).toLocaleString('vi-VN'))}</td><td>${vnd(t.amount)}đ</td><td>${esc(t.content)}</td><td>${WHY[t.result] || esc(t.result)}</td></tr>`).join('')}</tbody></table></div>` : '');
  function render() {
    if (!data) return; const list = data.orders.filter((o) => all || ['wait', 'sent'].includes(o.status) || o.waiting); const q = fold(find); const people = data.players.filter((p) => (q ? fold(p.username).includes(q) : p.points || p.gift)).slice(0, 30);
    el.innerHTML = `
      <div class="bar"><p>${data.stats.sent} đơn chờ đối chiếu. Tháng này đã nhận ${vnd(data.stats.month)}đ, tổng cộng ${vnd(data.stats.total)}đ.<br>${link()}</p><button type="button" class="btn" data-act="all" aria-pressed="${all}">Xem cả đơn cũ</button></div>
      ${list.length ? `<div class="vip-scroll"><table><thead><tr><th>Mã đơn</th><th>Người chơi</th><th>Số tiền</th><th>Kim cương</th><th>Tình trạng</th><th></th></tr></thead><tbody>${list.map(orderRow).join('')}</tbody></table></div>` : '<p class="empty">Không có đơn nào đang chờ.</p>'}
      ${oddTable()}
      <h2>Cấp VIP</h2>
      <div class="bar"><p>Bậc cấp ở đây giữ mãi, người chơi nạp vượt bậc này thì lên tiếp. Chọn “Không” để thu lại.</p><input type="search" data-ref="find" placeholder="Tìm người chơi" value="${esc(find)}" aria-label="Tìm người chơi" /></div>
      ${people.length ? `<div class="vip-scroll"><table><thead><tr><th>Người chơi</th><th>Điểm nạp</th><th>Bậc được cấp</th></tr></thead><tbody>${people.map((p) => `<tr><td>@${esc(p.username)}</td><td>${vnd(p.points)}</td><td><select data-grant="${esc(p.id)}" aria-label="Bậc VIP của ${esc(p.username)}">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === p.gift ? 'selected' : ''}>${n ? `VIP ${n}` : 'Không'}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${q ? 'Không tìm thấy ai.' : 'Chưa ai có VIP. Gõ tên để tìm người muốn cấp.'}</p>`}`;
  }
  async function send(body, done) {
    busy = true; render();
    try { await api('/api/admin/players/action', body); toast(done); } catch (e) { toast(e.message, true); }
    busy = false; ask = ''; await load(); clearTimeout(timer); timer = setTimeout(load, 5000); // máy chủ game đọc lệnh sau vài giây
  }
  on(el, 'click', '[data-act]', (b) => {
    const act = b.dataset.act; if (act === 'all') { all = !all; return render(); }
    if (ask !== act) { ask = act; return render(); }
    const [kind, id] = act.split('|'); return send({ action: kind === 'approve' ? 'vip_approve' : 'vip_reject', orderId: id, reason: kind === 'approve' ? '' : 'Chưa thấy tiền về tài khoản.' }, kind === 'approve' ? 'Đã duyệt, kim cương sẽ vào ví trong vài giây' : 'Đã từ chối đơn');
  });
  on(el, 'input', '[data-ref="find"]', (x) => { find = x.value; const at = x.selectionStart; render(); const next = el.querySelector('[data-ref="find"]'); next.focus(); next.setSelectionRange(at, at); });
  on(el, 'change', '[data-grant]', (x) => send({ action: 'vip_grant', userId: x.dataset.grant, level: Number(x.value) }, Number(x.value) ? `Đã cấp VIP ${x.value}` : 'Đã thu lại VIP'));
  load(); const beat = setInterval(() => { if (!document.hidden && !ask && document.activeElement?.dataset?.ref !== 'find') load(); }, 20000);
  return { destroy() { clearInterval(beat); clearTimeout(timer); } };
}

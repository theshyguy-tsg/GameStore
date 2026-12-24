/** Kênh thế giới, một mục của Bảng cá nhân (features/desk.js). Máy chủ đẩy tin vào `state.worldChat`. */
import { delegate } from './page-kit.js?v=20270119m';
import { followTalk, renderTalk, toEnd } from './talk.js?v=20270119m';

export function createWorldChat({ state, api, render, notify, isGuest, openAuth, faceOf, icon }) {
  async function send(text) {
    if (!text) return false;
    if (isGuest()) { openAuth(); return false; }
    const res = await api('/api/chat/world', { method: 'POST', body: JSON.stringify({ text }) }).catch(() => ({}));
    if (!res.ok) notify(res.error || 'Chưa gửi được, thử lại nhé.');
    return Boolean(res.ok);
  }
  delegate('ct', {
    send: async (el) => {
      const input = el.querySelector('input');
      const { id, value } = input;
      if (!value.trim()) return;
      toEnd('world');
      if (await send(value.trim())) { const now = document.getElementById(id); if (now) now.value = ''; }
    },
    quick: (el) => send(el.dataset.text),
  });

  const renderBody = () => renderTalk({
    id: 'world',
    messages: state.worldChat || [],
    meId: state.account?.user?.id,
    face: faceOf,
    icon: icon('smile'),
    form: { 'data-ct': 'send' },
    placeholder: 'Nhắn cho thế giới',
    quick: (state.worldChat || []).length ? null : { on: { 'data-ct': 'quick' }, list: ['Chào cả nhà', 'Có ai chơi Loạn Biển không?'] },
    hello: 'Chưa ai lên tiếng. Bạn mở lời trước nhé.',
  });
  return { renderBody, send, refresh: render, open: () => { toEnd('world'); followTalk(); } };
}

/** Kênh thế giới, Tin riêng, Nhóm và hội, nằm trong mục Chat của Bảng cá nhân (features/desk.js). Khung và cách gửi ở talk-hub.js. */
import { followTalk } from './talk.js?v=20270127a';

export function createWorldChat({ state, api, render, notify, isGuest, openAuth, talk, dm, groups }) {
  async function send(text) {
    if (isGuest()) { openAuth(); return false; }
    const res = await api('/api/chat/world', { method: 'POST', body: JSON.stringify({ text }) }).catch(() => ({}));
    if (!res.ok) notify(res.error || 'Chưa gửi được, thử lại nhé.');
    return Boolean(res.ok);
  }
  talk.add('world', () => ({
    messages: state.worldChat || [],
    send,
    page: 50,
    history: 'world',
    placeholder: 'Nhắn cho thế giới',
    quick: (state.worldChat || []).length ? null : ['Chào cả nhà', 'Có ai chơi Loạn Biển không?'],
    hello: 'Chưa ai lên tiếng. Bạn mở lời trước nhé.',
  }));

  return {
    renderBody: () => `<div class="ct-wrap">${dm.renderSubTabs([{ id: 'group', icon: 'people', label: 'Nhóm & hội', unread: groups.unread() }])}${{ dm: dm.renderDmBody, group: groups.renderBody }[dm.getTab()]?.() || talk.view('world', 'desk')}</div>`,
    /** Có tin mới ở kênh thế giới: khung nào đang mở kênh này, ở sảnh, phòng chờ hay trong trận, đều vẽ lại. */
    refresh: () => {
      if (!talk.isShown('world')) return false;
      render();
      followTalk();
      return true;
    },
    open: () => {
      if (!isGuest()) { void dm.loadConversations(); void groups.load().then(render); }
      if (dm.getTab() === 'world') talk.jump('world', 'desk');
      else followTalk();
    },
  };
}

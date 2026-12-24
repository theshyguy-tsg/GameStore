/** Thẻ của một người trong phòng chờ: chân dung, số liệu, trêu nhau, kết bạn, mời rời phòng. Kiểu dáng ở themes/profile.css (.pc-*). */
import { POKES } from './poke-fx.js?v=20270120c';
import { button, delegate, esc, facts, sheet } from './page-kit.js?v=20270119m';

/** face(player, size) vẽ chân dung; send(msg) gửi lên máy chủ; editOwn() mở phần sửa hồ sơ. */
export function createPlayerCard({ state, render, friends, voice, isGuest, face, plate, send, editOwn, miniLook, pokeArt }) {
  const target = () => state.room?.players.find((p) => p.id === state.inspectedRoomPlayerId);
  const close = () => { state.inspectedRoomPlayerId = null; render(); };
  const act = (msg) => { send({ targetId: state.inspectedRoomPlayerId, ...msg }); close(); };

  delegate('pc', {
    close,
    poke: (el) => act({ type: 'room_interact', actionId: el.dataset.id }),
    kick: () => act({ type: 'kick_player' }),
    key: () => { state.keyAsk = state.inspectedRoomPlayerId; close(); }, // hỏi lại ngay trên hàng ghế của người đó
    friend: () => friends.request(target().username),
    edit: () => { state.inspectedRoomPlayerId = null; editOwn(); },
  });

  return function renderSheet() {
    const p = target();
    if (!p) return '';
    const mine = p.id === state.room.youId;
    const { wins = 0, matches = 0 } = p.stats || {};
    const canAdd = !mine && !p.isBot && p.username && !friends.isFriend(p.userId) && !isGuest();
    const foot = [
      mine ? button('Sửa hồ sơ', { kind: 'main', on: { 'data-pc': 'edit' } }) : '',
      canAdd ? button('Kết bạn', { kind: 'main', on: { 'data-pc': 'friend' } }) : '',
      mine || p.isBot ? '' : voice.muteButton(p.id),
      !mine && !p.isBot && p.link !== 'lost' && state.room.hostId === state.room.youId ? button('Trao chìa khóa', { on: { 'data-pc': 'key' } }) : '',
      !mine && state.room.hostId === state.room.youId ? button('Mời rời phòng', { kind: 'danger', on: { 'data-pc': 'kick' } }) : '',
    ].join('');
    const look = miniLook(p.skins?.mini_profile); // nền thẻ hồ sơ mua trong cửa hàng của sảnh
    return sheet({
      title: mine ? 'Thẻ của bạn' : 'Người chơi', close: { 'data-pc': 'close' }, cls: 'pc', foot,
      body: `
        <div class="pc-id ${look ? 'has-art' : ''}" style="--np:${plate(p).accent};${esc(look)}">
          ${face(p, 104)}
          <div>
            <h4>${esc(p.name)}</h4>
            <p class="pg-hint">${esc([p.isBot ? 'Máy chơi' : p.username && `@${p.username}`, p.id === state.room.hostId && 'chủ phòng'].filter(Boolean).join(', '))}</p>
            ${p.isBot ? '' : facts([['swords', matches ? `Thắng ${wins} trên ${matches} trận` : 'Chưa chơi trận nào']])}
          </div>
        </div>
        ${p.bio ? `<p class="pc-bio">${esc(p.bio)}</p>` : ''}
        ${mine ? '' : `<h4>Trêu một cái</h4><div class="pc-pokes">${POKES.map((a) => `<button type="button" data-pc="poke" data-id="${a.id}"><img src="${esc(pokeArt(a.id))}" alt="" />${esc(a.label)}</button>`).join('')}</div>`}`,
    });
  };
}

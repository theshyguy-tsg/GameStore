/** Bang hội. Chat và gọi thoại của hội đi chung đường với nhóm, xem groups.js. */
import { hubStore } from '../db/hubStore.js';
import { clanNote, inviteToClan, kickFromClan } from '../social/groups.js';
import { tellChannel } from './groups.js';

/** Vào, ra, lập hội: làm xong thì để lại một dòng trong kênh của hội. */
const note = (rooms, clanId, me, what) => tellChannel(rooms, `clan:${clanId}`, clanNote(clanId, me, what));

export default {
  id: 'clans',
  nameVi: 'Bang hội',
  routes: {
    'GET /api/clans': { who: 'all', about: 'Danh sách bang hội', run: () => ({ items: hubStore.listClans() }) },
    'GET /api/clans/mine': { who: 'user', about: 'Bang hội của mình', run: ({ me }) => ({ clan: hubStore.getMyClan(me) }) },
    'POST /api/clans/create': {
      who: 'user', about: 'Lập bang hội (name, tag)',
      run({ me, body, rooms }) { const out = hubStore.createClan(me, body); if (out.ok) note(rooms, out.clan.id, me, 'lập'); return out; },
    },
    'POST /api/clans/join': {
      who: 'user', about: 'Vào bang hội (clanId)',
      run({ me, body, rooms }) { const out = hubStore.joinClan(me, body.clanId); if (out.ok) note(rooms, out.clan.id, me, 'vào'); return out; },
    },
    'POST /api/clans/leave': {
      who: 'user', about: 'Rời bang hội',
      run({ me, rooms }) { const id = hubStore.getMyClan(me)?.id; const out = hubStore.leaveClan(me); if (out.ok) { note(rooms, id, me, 'rời'); rooms.calls.recheck(); } return out; },
    },
    'POST /api/clans/invite': { who: 'user', limit: [15, 600, 'Mời quá nhanh.'], about: 'Mời bạn vào hội của mình (userId)', run: ({ me, body }) => inviteToClan(me, { userId: String(body.userId || '') }) },
    'POST /api/clans/kick': {
      who: 'user', about: 'Mời một người ra khỏi hội, trưởng hội (userId)',
      run({ me, body, rooms }) { const out = kickFromClan(me, { userId: String(body.userId || '') }); if (out.message) { tellChannel(rooms, out.channel, out.message); rooms.calls.recheck(); } return out; },
    },
  },
};

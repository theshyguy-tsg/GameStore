/** Bang hội. */
import { hubStore } from '../db/hubStore.js';

export default {
  id: 'clans',
  nameVi: 'Bang hội',
  routes: {
    'GET /api/clans': { who: 'all', about: 'Danh sách bang hội', run: () => ({ items: hubStore.listClans() }) },
    'GET /api/clans/mine': { who: 'user', about: 'Bang hội của mình', run: ({ me }) => ({ clan: hubStore.getMyClan(me) }) },
    'POST /api/clans/create': { who: 'user', about: 'Lập bang hội', run: ({ me, body }) => hubStore.createClan(me, body) },
    'POST /api/clans/join': { who: 'user', about: 'Vào bang hội (clanId)', run: ({ me, body }) => hubStore.joinClan(me, body.clanId) },
    'POST /api/clans/leave': { who: 'user', about: 'Rời bang hội', run: ({ me }) => hubStore.leaveClan(me) },
  },
};

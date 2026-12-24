/** Trận đã chơi: lịch sử, xem lại và bảng xếp hạng. */
import { hubStore } from '../db/hubStore.js';
import { leaderboard } from '../progression.js';
import { fail } from './http.js';

export default {
  id: 'matches',
  nameVi: 'Trận đã chơi và xếp hạng',
  routes: {
    'GET /api/matches': { who: 'user', about: '10 trận gần nhất của mình', run: ({ me }) => ({ matches: hubStore.getRecentMatches(me, 10) }) },
    'GET /api/matches/:id/replay': {
      who: 'all', about: 'Diễn biến một trận',
      run({ params }) {
        const replay = hubStore.getMatchReplay(params.id);
        if (!replay) throw fail(404, 'Không tìm thấy Replay trận đấu.');
        return { replay };
      },
    },
    'GET /api/leaderboard': {
      who: 'all', about: 'Bảng xếp hạng (game, scope=friends)',
      run: ({ me, query }) => leaderboard(hubStore, { gameId: query.get('game') || undefined, viewerId: me, friendsOnly: Boolean(me) && query.get('scope') === 'friends' }),
    },
  },
};

/** Nhiệm vụ: điểm danh, nhận thưởng nhiệm vụ và mã quà. */
import { hubStore } from '../db/hubStore.js';
import { claimDaily, claimQuest, missionsView } from '../progression.js';

/** Vừa có thưởng thì báo mọi máy đang mở tài khoản này. */
const paid = (out, { me, rooms }) => {
  if (!out.error) rooms.syncPlayerProfile(me, hubStore.getAccount(me));
  return out;
};

export default {
  id: 'missions',
  nameVi: 'Nhiệm vụ và quà',
  routes: {
    'GET /api/missions': { who: 'all', about: 'Nhiệm vụ và tiến độ, khách chưa đăng nhập thấy tiến độ bằng 0', run: ({ me }) => ({ missions: missionsView(hubStore, me || undefined) }) },
    'POST /api/daily/claim': { who: 'user', about: 'Điểm danh hôm nay', run: ({ me }) => claimDaily(hubStore, me) },
    'POST /api/quests/claim': { who: 'user', about: 'Nhận thưởng nhiệm vụ (questId)', run: (c) => paid(claimQuest(hubStore, c.me, c.body.questId), c) },
    'POST /api/gift/redeem': { who: 'user', limit: [8, 60, 'Nhập mã quá nhanh.'], about: 'Đổi mã quà (code)', run: (c) => paid(hubStore.redeemGiftCode(c.me, c.body.code), c) },
  },
};

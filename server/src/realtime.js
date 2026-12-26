/**
 * Thời gian thực: mọi thay đổi trong kho dữ liệu tự tới đúng người đang mở app, trên mọi thiết bị của họ.
 *
 * Kho phát `changes` -> suy ra ai bị ảnh hưởng và phần nào -> gom lại trong một nhịp -> gửi một tin `sync`.
 * Thêm màn hình mới chỉ cần đọc `sync`, không phải thêm lời gọi ở nơi sửa dữ liệu.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { store } from './db/store.js';
import { hubStore } from './db/hubStore.js';
import { groupsView } from './social/groups.js';
import { shopService } from './shop/shopService.js';
import { missionsView } from './progression.js';
import { logger } from './logger.js';

const SHARED = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../shared/data');

const friendIds = (userId) => store.db.friendships
  .filter((f) => f.status === 'accepted' && (f.fromUserId === userId || f.toUserId === userId))
  .map((f) => (f.fromUserId === userId ? f.toUserId : f.fromUserId));

/** Danh sách bạn kèm trạng thái và bàn đang ngồi. Bàn riêng tư chỉ báo "đang ở phòng", không lộ mã. */
export function friendsView(rooms, userId) {
  const data = hubStore.getFriendsData(userId);
  return { ...data, friends: data.friends.map((f) => ({ ...f, presence: rooms.presenceOf(f.id) })) };
}

export class Realtime {
  constructor(rooms) {
    this.rooms = rooms;
    this.queue = new Map(); // userId -> Set(phần cần gửi)
    this.summaryUsers = new Set(); // userId cần đẩy thông báo cập nhật mini-profile realtime
    this.summaryTimer = null;
    this.timer = null;
    this.shopRevision = Date.now();
    store.on('changes', (changes) => this._onChanges(changes));
    rooms.onPresence = (userId) => friendIds(userId).forEach((id) => this.mark(id, 'friends'));
    rooms.voice.onEars = rooms.onPresence;
  }

  mark(userId, part) {
    if (!userId) return;
    if (!this.queue.has(userId)) this.queue.set(userId, new Set());
    this.queue.get(userId).add(part);
    this.timer ??= setTimeout(() => this.flush(), 30);
  }

  _onChanges(changes) {
    for (const { name, row, before } of changes) {
      const r = row || before;
      if (name === 'friendships' || name === 'blockedUsers') {
        for (const id of [r.fromUserId, r.toUserId, r.userId, r.targetUserId]) {
          this.mark(id, 'friends');
          this.mark(id, 'missions');
        }
        if (name === 'blockedUsers') this.rooms.voice.recheck();
      } else if (name === 'users') {
        this.mark(r.id, 'account');
        this.mark(r.id, 'loadout');
        this.mark(r.id, 'missions'); // xu, chuỗi ngày, cấp đều nằm trong dòng này
        this._markSummary(r.id);
        if (JSON.stringify(before?.ranks) !== JSON.stringify(r.ranks)) this._rankChanged();
      } else if (name === 'profiles') {
        this.mark(r.userId, 'account');
        this._markSummary(r.userId);
        if (before?.frameId !== r.frameId || before?.nameplateId !== r.nameplateId) this.rooms.broadcastAll({ type: 'look_updated', userId: r.userId, look: row ? hubStore.lookOf(r) : null });
        friendIds(r.userId).forEach((id) => this.mark(id, 'friends'));
      } else if (name === 'shopUsers') {
        this.mark(r.userId, 'loadout');
        this.rooms.refreshCosmetics(r.userId);
      } else if (name === 'chatGroups' || name === 'clans') {
        for (const id of new Set([...(row?.memberIds || []), ...(before?.memberIds || [])])) this.mark(id, 'groups');
      } else if (name === 'profileLikes') {
        this._markSummary(r.targetUserId);
      } else if (name === 'notifications') {
        this.mark(r.userId, 'notifications');
      } else if (name === 'matches' && !before) {
        for (const p of r.players) { this.mark(p.userId, 'matches'); this.mark(p.userId, 'friends'); this._markSummary(p.userId); }
      } else if (name === 'matchAwards' && !before) {
        this._markSummary(r.userId);
      }
    }
  }

  /** Báo nhẹ cho các client đang mở mini-profile của userId này để tự tải lại dữ liệu realtime. */
  _markSummary(userId) {
    if (!userId) return;
    this.summaryUsers.add(userId);
    this.summaryTimer ??= setTimeout(() => {
      const userIds = [...this.summaryUsers];
      this.summaryUsers.clear();
      this.summaryTimer = null;
      this.rooms.broadcastAll({ type: 'user_summary_updated', userIds });
    }, 200);
  }

  /** Bảng xếp hạng giống nhau với mọi người nên chỉ báo một tiếng; màn nào đang mở thì tự tải lại. */
  _rankChanged() {
    this.rankTimer ??= setTimeout(() => {
      this.rankTimer = null;
      this.rooms.broadcastAll({ type: 'rank_updated' });
    }, 300);
  }

  flush() {
    this.timer = null;
    const batch = this.queue;
    this.queue = new Map();
    for (const [userId, parts] of batch) {
      if (!this.rooms.isOnline(userId)) continue;
      const msg = { type: 'sync' };
      if (parts.has('account')) msg.account = hubStore.getAccount(userId);
      if (parts.has('friends')) msg.friends = friendsView(this.rooms, userId);
      if (parts.has('loadout')) msg.loadout = shopService.getUserLoadout(userId);
      if (parts.has('matches')) msg.matches = hubStore.getRecentMatches(userId, 10);
      if (parts.has('notifications')) msg.notifications = hubStore.getNotifications(userId);
      if (parts.has('groups')) msg.groups = groupsView(userId);
      if (parts.has('missions')) msg.missions = missionsView(hubStore, userId);
      this.rooms.pushToUser(userId, msg);
    }
  }

  /** Studio ghi file vào shared/data; ở đây chỉ nghe và báo cho người chơi. Cổng công khai không có API ghi. */
  watchContent() {
    const on = (dir, fn) => {
      let timer = null;
      fs.watch(path.join(SHARED, dir), () => {
        clearTimeout(timer);
        timer = setTimeout(fn, 150);
      });
    };
    on('shop', () => {
      try {
        shopService.reloadCatalogs();
      } catch (err) {
        logger.log('error', 'shop', 'catalog_invalid', { error: err.message }); // giữ nguyên bản đang bán
        return;
      }
      this.shopRevision = Date.now();
      this.rooms.broadcastAll({ type: 'shop_updated', revision: this.shopRevision });
      logger.info('shop', 'catalog_updated', { games: shopService.catalogs.size });
    });
    on('hub', () => this.rooms.broadcastAll({ type: 'hub_updated' }));
  }
}

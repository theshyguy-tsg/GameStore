/** Kiểm cửa hàng chung của sảnh: khung ảnh, biển tên, thẻ mini, cảnh sảnh, sóng giọng nói. node server/src/looksTest.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-looks-'));
process.env.TUBAN_DB = path.join(DIR, 'test.sqlite');
const { store } = await import('./db/store.js');
const { hubStore: hub } = await import('./db/hubStore.js');
const { HALL_SHOP, shopService: shop } = await import('./shop/shopService.js');
const { itemErrors, normalizeItem } = await import('./shop/catalogSchema.js');

const me = hub.findOrCreateGuest('Người thử').account.user.id;
const worn = () => shop.getUserLoadout(me, HALL_SHOP).equipped[HALL_SHOP];
const sell = (id, price) => Object.assign(shop.itemIndex.get(id), { free: false, isDefault: false, status: 'live', price: { gold: price, gem: 0 } });

try {
  // Đồ miễn phí: mặc được ngay, không mua được, ghi thẳng vào hồ sơ
  shop.equipSkin(me, HALL_SHOP, 'avatar_frame', 'frame_kraken');
  shop.equipSkin(me, HALL_SHOP, 'nameplate', 'np_admiral_gold');
  assert.deepEqual([hub.getProfile(me).frameId, hub.getProfile(me).nameplateId], ['frame_kraken', 'np_admiral_gold']);
  assert.deepEqual([worn().avatar_frame, worn().nameplate], ['frame_kraken', 'np_admiral_gold']);
  assert.throws(() => shop.purchaseSkin(me, 'frame_kraken'), /có sẵn/);
  // Bỏ dùng thì về món mặc định
  assert.equal(shop.equipSkin(me, HALL_SHOP, 'avatar_frame', null).look.frameId, 'frame_default');
  // Sửa ở Hồ sơ thì cửa hàng thấy theo
  assert.ok(!hub.updateProfile(me, { frameId: 'frame_pirate', nameplateId: 'np_pirate_crimson' }).error);
  assert.deepEqual([worn().avatar_frame, worn().nameplate], ['frame_pirate', 'np_pirate_crimson']);
  // Món chuyển sang bán: ai đang dùng giữ được, người khác phải mua, không đi vòng qua Hồ sơ
  sell('frame_pirate', 100); sell('frame_admiral', 100); sell('np_kraken_abyss', 100);
  assert.equal(hub.updateProfile(me, { frameId: 'frame_pirate', nameplateId: 'np_pirate_crimson' }).error, undefined);
  assert.equal(hub.updateProfile(me, { frameId: 'frame_admiral' }).field, 'frameId');
  assert.equal(hub.updateProfile(me, { nameplateId: 'np_kraken_abyss' }).field, 'nameplateId');
  assert.throws(() => shop.equipSkin(me, HALL_SHOP, 'avatar_frame', 'frame_admiral'), /chưa sở hữu/);
  hub.adjustCoins(me, 3000, 'thử');
  const before = hub.getCoins(me);
  shop.purchaseSkin(me, 'frame_admiral');
  assert.equal(hub.getCoins(me), before - 100);
  assert.ok(!hub.updateProfile(me, { frameId: 'frame_admiral' }).error);
  // Sóng giọng nói cả bàn thấy, cảnh sảnh chỉ mình thấy
  shop.purchaseSkin(me, 'tb_wave_aurora');
  shop.equipSkin(me, HALL_SHOP, 'voice_wave', 'tb_wave_aurora');
  shop.equipSkin(me, HALL_SHOP, 'hall_scene', 'tb_scene_firefly');
  const seen = shop.publicLoadout(me, HALL_SHOP);
  assert.equal(seen.voice_wave, 'tb_wave_aurora');
  assert.equal(seen.hall_scene, undefined);
  assert.equal(worn().hall_scene, 'tb_scene_firefly');
  assert.throws(() => shop.purchaseSkin(me, 'tb_scene_blossom'), /chưa mở bán/);
  // Đồ sai loại hoặc không có thật
  assert.throws(() => shop.equipSkin(me, HALL_SHOP, 'nameplate', 'tb_wave_aurora'), /không đúng loại/);
  assert.equal(hub.updateProfile(me, { frameId: 'np_default' }).field, 'frameId');
  assert.equal(hub.updateProfile(me, { frameId: 'khong_co' }).field, 'frameId');
  // Khuôn món chuyển động
  const table = JSON.parse(fs.readFileSync(new URL('../../shared/data/shop/currencies.json', import.meta.url)));
  const bad = (more) => itemErrors(normalizeItem({ id: 'tb_x_y', slot: 'hall_scene', nameVi: 'X', rarity: 'rare', status: 'live', price: { gold: 1 }, previewImage: '/assets/a.webp', ...more }, HALL_SHOP), table);
  assert.equal(bad({ fx: { kind: 'snow' } }).length, 0);
  assert.equal(bad({ fx: { kind: 'sprite', sprite: '/assets/x.webp', move: 'rise' } }).length, 0);
  for (const fx of [undefined, { kind: 'la' }, { kind: 'sprite' }, { kind: 'sprite', sprite: 'https://x.y/a.png' }, { kind: 'sprite', sprite: '/assets/x.webp', move: 'bay' }]) assert.ok(bad({ fx }).length, JSON.stringify(fx));
  console.log('✓ Cửa hàng chung: khung, biển tên, thẻ mini, cảnh sảnh, sóng giọng nói');
} finally {
  store.close?.();
  fs.rmSync(DIR, { recursive: true, force: true });
}

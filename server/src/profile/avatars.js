/** Avatar mặc định: đọc từ shared/data/hub/avatars.json. Người mới được cấp con ít người dùng nhất, nên một bàn hiếm khi có hai người trùng mặt. */
import crypto from 'node:crypto';
import fs from 'node:fs';

const DATA = JSON.parse(fs.readFileSync(new URL('../../../shared/data/hub/avatars.json', import.meta.url), 'utf8'));
export const PEOPLE = DATA.people;
export const BOTS = DATA.bots;
/** Bốn ảnh đời đầu, lấy từ hình lá vai của Loạn Biển. Vẫn dùng được cho ai đang giữ, không cấp cho người mới nữa. */
export const OLD_FACES = ['av_navy_01', 'av_pirate_01', 'av_navigator_01', 'av_admiral_01'];

/** Chọn con đang ít người dùng nhất, bằng nhau thì ngẫu nhiên. `used`: danh sách mã avatar đang dùng. */
export function pickFace(used = []) {
  const n = new Map(PEOPLE.map((p) => [p.id, 0]));
  for (const id of used) if (n.has(id)) n.set(id, n.get(id) + 1);
  const least = Math.min(...n.values());
  const free = [...n].filter(([, c]) => c === least).map(([id]) => id);
  return free[crypto.randomInt(free.length)];
}
export const botFace = (index) => BOTS[(Math.max(1, index) - 1) % BOTS.length];

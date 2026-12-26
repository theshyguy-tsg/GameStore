/** Hình minh họa cho Cẩm nang Bắn Tàu, ghép từ chính hình trong bàn chơi. Khóa dùng ở `card` trong shared/data/hub/guide.ban-tau.json. */
import { PROP, SEA, capUrl, shipUrl } from './art.js?v=20270131w';

/** Mỗi hình là một dải biển: [hình, x, y, rộng, cao] tính theo ô, trên khung `w` x `h` ô. `foe`: biển đối thủ. */
const SCENES = {
  dan_tran: { w: 5, h: 2, put: [[shipUrl('soai_ham'), 0, 0, 3, 2], [shipUrl('thuyen_thung'), 3, 0, 2, 1]] },
  ban_trung: { w: 5, h: 2, foe: 1, put: [[PROP.miss, 0, 0, 1, 1], [PROP.burn, 2, 1, 1, 1, 'burn'], [PROP.burn, 3, 1, 1, 1, 'burn'], [PROP.miss, 4, 0, 1, 1]] },
  chim: { w: 5, h: 2, foe: 1, put: [[shipUrl('phao_thuyen', true), 1, 0.5, 3, 1]] },
  bien: { w: 5, h: 2, put: [[PROP.reef, 0.5, 0.5, 1, 1], [PROP.beacon, 2, 0.2, 1.5, 1.5], [PROP.jar, 3.8, 0.5, 1, 1]] },
  den: { w: 3, h: 2, put: [[PROP.beacon, 0.6, 0.1, 1.8, 1.8]] }, da: { w: 3, h: 2, put: [[PROP.reef, 0.5, 0, 2, 2]] }, chum: { w: 3, h: 2, put: [[PROP.jar, 0.5, 0, 2, 2]] }, xoay: { w: 4, h: 2, put: [[PROP.swirl, 1, 0, 2, 2]] },
  ham_doi: { w: 7, h: 4, put: [[shipUrl('soai_ham'), 0, 0, 3, 2], [shipUrl('thuyen_rong'), 3.7, 0, 3, 1], [shipUrl('phao_thuyen'), 0.2, 2.6, 3, 1], [shipUrl('thuyen_buom'), 4, 1.7, 2, 2]] },
  co_dien: { w: 7, h: 3, put: [[shipUrl('chien_ham'), 0.1, 0, 5, 1], [shipUrl('khu_truc'), 0.1, 1, 4, 1], [shipUrl('thuyen_ngam'), 4, 2, 3, 1], [shipUrl('thuyen_nho'), 5, 0.6, 2, 1]] },
};
export function banTauFigure(id) {
  if (id?.startsWith('cap_')) return `<span class="bt-fig is-cap"><img src="${capUrl(id.slice(4))}" alt="" /></span>`;
  const s = SCENES[id]; if (!s) return '';
  return `<span class="bt-fig" style="--fw:${s.w};--fh:${s.h};background-image:url('${SEA[s.foe ? 'foe' : 'own']}')">${s.put.map(([src, x, y, w, h, kind]) => `<span class="${kind === 'burn' ? 'bt-burn' : ''}" style="left:${(x / s.w) * 100}%;top:${(y / s.h) * 100}%;width:${(w / s.w) * 100}%;height:${(h / s.h) * 100}%"><img src="${src}" alt="" />${kind === 'burn' ? '<i></i>' : ''}</span>`).join('')}</span>`;
}

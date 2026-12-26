/** Hình minh họa cho Cẩm nang Tắc Kè: ghép từ chính các lá bài. Khóa dùng ở `card` trong shared/data/hub/guide.tac-ke.json. */
import { BACK, cardUrl, lizardUrl, suitUrl } from './art.js?v=20270131w';

/** Mỗi hình: các lá từ trái sang phải; '>' là mũi tên, 'x' là dấu không được, 'lung' là lá úp. */
const SETS = {
  cung_mau: 'ot_5 > ot_9', cung_so: 'ot_5 > nuoc_5', doi_mau: 'la_3 > doi', rut: 'xoai_7 > lung', con_mot: 'nuoc_2', diem: 'ot_9 la_hai doi',
  so: 'ot_7 xoai_0 la_4 nuoc_9', mat: 'ot_mat', quay: 'la_quay', hai: 'nuoc_hai', doi: 'doi', bon: 'bon', mua: 'nuoc_mua', qua: 'xoai_qua', khien: 'khien', bao: 'bao',
  mua_vd: 'nuoc_mua nuoc_1 nuoc_6 nuoc_8', khien_vd: 'ot_hai > khien', chong: 'ot_hai > la_hai > bon', nghi: 'la_3 > bon', bay: 'la_7', khong: 'xoai_0', chen: 'ot_4 > ot_4', giu_mau: 'la_1 la_5 la_quay', de_danh: 'doi khien', bay_la: 'ot_7 nuoc_2 la_quay', lung_mat: 'lung > ot_5', cong_hai_vd: 'ot_9 > ot_hai', hai_hai: 'ot_hai > la_hai', bay_khong: 'la_7 xoai_0', chan: 'ot_mat ot_hai',
};
const face = (s) => (s === 'lung' ? BACK : cardUrl(s.includes('_') ? { c: s.split('_')[0], k: s.split('_')[1] } : { k: s }));
export function tacKeFigure(id) {
  if (id === 'bon_chat') return `<span class="tac-fig">${['ot', 'xoai', 'la', 'nuoc'].map((c) => `<img class="is-suit" src="${suitUrl(c)}" alt="" />`).join('')}</span>`;
  if (id === 'tac_ke') return `<span class="tac-fig"><img class="is-con" src="${lizardUrl(null)}" alt="" /></span>`;
  if (!SETS[id]) return '';
  return `<span class="tac-fig">${SETS[id].split(' ').map((s) => (s === '>' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>' : `<img src="${face(s)}" alt="" />`)).join('')}</span>`;
}

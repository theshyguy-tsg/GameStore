/** Hình của Bắn Tàu. Mọi đường dẫn nằm ở đây. Tàu nhìn từ trên cao, mũi quay sang phải; dựng bằng tools/render3d/bantau.mjs và tools/fx/bantau.py. */
import { Assets } from '../../assets-registry.js?v=20270131w';

const url = (file) => Assets.banTau(file);
export const SEA = { own: url('bien_ta.webp'), foe: url('bien_dich.webp') };
/** Thuyền Tuần Tra của bản cổ điển dùng chung thân với Pháo Thuyền. */
export const shipUrl = (id, sunk = false) => url(`${id === 'tuan_duong' ? 'phao_thuyen' : id}${sunk ? '_chim' : ''}.webp`);
export const capUrl = (id) => url(`cap_${id}.webp`);
export const PROP = { reef: url('da_ngam.webp'), beacon: url('den_bien.webp'), jar: url('thuy_loi.webp'), miss: url('vet_truot.webp'), burn: url('lo_chay.webp'), swirl: url('xoay_nuoc.webp') };

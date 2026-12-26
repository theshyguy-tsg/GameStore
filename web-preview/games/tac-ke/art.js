/** Hình của Tắc Kè. Mọi đường dẫn nằm ở đây, đổi bộ hình (skin) thì đổi một chỗ. */
import { Assets } from '../../assets-registry.js?v=20270131w';

const url = (file) => Assets.tacKe(file);
export const COLORS = ['ot', 'xoai', 'la', 'nuoc'];
export const cardUrl = (c) => url(`cards/${c.c ? `${c.c}_` : ''}${c.k}.webp`);
export const BACK = url(`cards/lung.webp`);
export const suitUrl = (c) => url(`${c}.webp`);
/** Con tắc kè mang màu đang đánh. `con_mau`: bốn màu, khi chưa chọn màu. */
export const lizardUrl = (color, mood = '') => url(`${mood === 'sleep' ? 'con_ngu' : mood === 'bite' ? 'con_luoi' : { ot: 'con_ot', xoai: 'con_xoai', la: 'con_la', nuoc: 'con_nuoc' }[color] || 'con_mau'}.webp`);

import { packText } from '../../../i18n/i18n.js?v=20270131w';
import en from './en.js?v=20270131w';
import vi from './vi.js?v=20270131w';

export const t = packText({ vi, en });
/** Tên một lá: "7 Đỏ Ớt", "Cộng Hai Xanh Lá", "Đổi Màu". */
export const cardName = (c) => [/^\d$/.test(c.k) ? c.k : t(`card.${c.k}`), c.c ? t(`color.${c.c}`) : ''].filter(Boolean).join(' ');

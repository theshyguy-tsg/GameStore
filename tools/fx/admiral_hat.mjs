/** Mũ đô đốc trên ghế Loạn Biển (thay vương miện): node tools/fx/admiral_hat.mjs <thư mục tạm>, rồi thu về 200 x 132 ở assets/games/loan-bien/seat/marshal_hat.webp. */
import path from 'node:path'; import { E, INK, f, flat, g, pen, star, tongue } from '../packs/brush.mjs'; import { shot } from '../packs/shot.mjs';
const hat = `${g(200, 70, 1, 24, f(tongue(104, 46, 22), '#fff6e2', { ink: 6, dy: 6, dark: '#d9b98c' }), 0, 0)}${g(224, 82, 1, 50, f(tongue(84, 38, 14), '#e8303a', { ink: 6, dy: 5 }), 0, 0)}
${f('M14 128Q20 74 74 58Q104 8 150 8T226 58Q280 74 286 128Q290 148 270 146Q212 112 150 112T30 146Q10 148 14 128z', '#23407f', { ink: 9, dy: 14, dx: 0, dark: '#13244f' })}
${pen('M26 132Q84 96 150 96T274 132', INK, 21)}${pen('M26 132Q84 96 150 96T274 132', '#ffc94a', 13)}${pen('M34 125Q88 92 150 92T266 125', '#fff0b8', 4)}
${pen('M82 62Q110 20 150 20T218 62', '#ffc94a', 6)}${f(E(150, 62, 25), '#ffc94a', { ink: 6, dy: 6 })}${flat(E(150, 62, 17), '#c8202f')}${flat(star(150, 62, 13, 0.46), '#fff0b8')}`;
shot(path.resolve(process.argv[2]), 'mu', 330, 230, `<svg width="330" height="230" viewBox="0 -48 330 230">${hat}</svg>`, 2);

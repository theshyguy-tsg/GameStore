/**
 * Bạch tuộc, linh vật của Tụ Bàn (người dùng chọn 2026-12-25 trong ba phương án). Nhiều tay chơi được nhiều trò, mỗi tay cầm một món.
 *   OUT=<thư mục tạm> node tools/render3d/build.mjs mascot [base_00 ...]     mỗi bản FRAMES khung nền trong
 *   python tools/fx/mascot.py <thư mục tạm>                                   ghép thành web-preview/assets/platform/brand/mascot_octo_*.webp
 * Thêm trang phục cho trò mới: thêm một dòng vào LOOKS, dùng mũ và đồ cầm tay ở HATS và THINGS, rồi thêm tên vào Assets.mascot (assets-registry.js).
 * Ảnh cả ba phương án: docs/mockups/batch-2026-12-25/linh_vat.webp.
 */
const FACE = `
void eye(inout H h, vec3 p, float r, float iris, vec2 look) { U(h, ell(p, vec3(r, r * 1.16, r * .55)), WHITE, p); vec3 q = p - vec3(look * r * .3, r * .30); U(h, ell(q, vec3(r * .66, r * .78, r * .36)), iris, q); U(h, ell(q - vec3(0, 0, r * .16), vec3(r * .42, r * .54, r * .28)), DARK, q); U(h, sph(q - vec3(-r * .22, r * .32, r * .36), r * .20), GLINT, q); U(h, sph(q - vec3(r * .22, -r * .26, r * .36), r * .10), GLINT, q); }
// mắt khép dần khi b tới 1
void eyeB(inout H h, vec3 p, float r, float iris, vec2 look, float b) { H k = H(9., 0., p); eye(k, vec3(p.x, p.y / (1. - .88 * b), p.z), r, iris, look); k.d *= mix(1., .16, b); U(h, k.d, k.m, k.q); }
void smile(inout H h, vec3 p, float w, float open) { float d = max(length(p.xy * vec2(1., 1. / open)) - w, p.y); U(h, ext(d, p.z, .05, .01) * .6, INK, p); vec2 t = (p.xy - vec2(0, -w * open * .72)) * vec2(1., 1.25); U(h, ext(max(length(t) - w * .55, d + .012), p.z - .02, .05, .01) * .6, P_RED, p); }
void tricorn(inout H h, vec3 q, float m) { float a = atan(q.x, q.z), r = length(q.xz), br = -.04 + .30 * smoothstep(.20, .56, r) * (.55 + .45 * cos(3. * a + PI)); U(h, max(abs(q.y - br) - .035, r - .58) * .55, m, q); U(h, max(abs(q.y - br) - .050, abs(r - .575) - .030) * .55, RGOLD, q); U(h, ell(q - vec3(0, .06, 0), vec3(.36, .33, .34)) * .9, m, q); U(h, ext(abs(length(q.xz) - .355) - .025, q.y - .03, .045, .015) * .8, RGOLD, q); }
void emblem(inout H h, vec3 q, float s) { q /= s; vec2 a = vec2(abs(q.x), q.y); float d = min(length(q.xy - vec2(0, .05)) - .13, bx2(q.xy + vec2(0, .09), vec2(.075, .06), .02)); d = max(d, -(length(a - vec2(.052, .035)) - .036)); d = min(d, max(seg(a, vec2(.20, -.20), vec2(-.05, .06)) - .022, -(length(q.xy) - .16))); U(h, ext(d, q.z, .03, .01) * s, WHITE, q); }
void pcard(inout H h, vec3 p, float m) { U(h, box(p, vec3(.215, .30, .028), .03), WHITE, p); U(h, ext(bx2(p.xy, vec2(.180, .265), .02), abs(p.z) - .026, .012, .004), m, p); U(h, ext(abs(bx2(p.xy, vec2(.150, .235), .02)) - .009, p.z - .038, .012, .004), RGOLD, p); U(h, roof(star2(p.xy, 4., .13, .042), p.z - .032, .5, .05), RGOLD, p); }`;
export const HELP2 = FACE;
export const FRAMES = 12;
const v = (...n) => `vec3(${n.map((x) => x.toFixed(4)).join(', ')})`;

/** Mũ, đặt trong toạ độ đầu. */
const HATS = {
  tricorn: `{ vec3 c = rz(rx(o - vec3(.0, .60, .02), -8.), -8.); tricorn(h, c / 1.10, NAVY); emblem(h, rx(c - vec3(0, .19, .40), -8.), .98); }`,
  santa: `{ vec3 c = rz(o - vec3(0, .58, .02), -6.); float k = bez(c, vec3(-.02, -.02, 0), vec3(.02, .62, -.02), vec3(.50, .30, .10), .40, .075); k = max(k, -c.y - .02); U(h, k * .8, RED, c); U(h, (length(vec2(length(c.xz * vec2(1., 1.06)) - .43, c.y)) - .105 - .02 * noise(c * 26.)) * .75, WHITE, c); U(h, (sph(c - vec3(.55, .24, .13), .125) - .02 * noise(c * 26.)) * .85, WHITE, c);
    for (int i = 0; i < 2; i++) { vec3 g = c - vec3(-.20 + float(i) * .13, .10, .40); U(h, ell(rz(g, i == 0 ? 30. : -30.), vec3(.10, .045, .03)), P_OAK, g); } U(h, sph(c - vec3(-.135, .085, .44), .045), RED, c); }`,
  wolf: `{ vec3 e = vec3(abs(o.x) - .33, o.y - .74, o.z); e = rz(e, -16.); float k = max(conx(rz(e - vec3(0, .10, 0), 90.), .30, .235, .02, .03), -e.z - .13); U(h, k, BLACK, e); U(h, conx(rz(e - vec3(-.01, .05, .12), 90.), .21, .13, .01, .02), P_LEATHER, e); float f = ell(o - vec3(0, .30, -.07), vec3(.60, .565, .47)); f = max(f, -(length((o.xy - vec2(0, .15)) / vec2(.47, .46)) - 1.) * .4); f += .035 * (noise(o * vec3(20., 9., 20.)) - .5); U(h, f * .7, BLACK, o); }`,
  paper: `{ vec3 c = rz(o - vec3(.0, .66, .04), -7.); float k = poly3(c.xy, vec2(-.42, -.05), vec2(.42, -.05), vec2(0, .47)); U(h, ext(k, c.z - .02 * c.y, .15 - .26 * c.y, .012) * .7, WHITE, c); float b = poly4(c.xy, vec2(-.60, -.16), vec2(.60, -.16), vec2(.50, .09), vec2(-.50, .09)); U(h, ext(b, c.z + .55 * c.x * c.x - .10, .30, .015) * .6, WHITE, c); U(h, ext(max(abs(c.y + .125) - .014, abs(c.x) - .55), c.z + .55 * c.x * c.x - .40, .012, .004) * .6, SAPH, c);
    vec2 x = c.xy - vec2(-.17, -.025); x = abs(x); U(h, ext(seg(x, vec2(0), vec2(.055, .055)) - .017, c.z - .385, .015, .006) * .7, RED, c); U(h, ext(abs(length(c.xy - vec2(.15, -.025)) - .058) - .017, c.z - .388, .015, .006) * .7, SAPH, c); }`,
};
/** Đồ cầm trên tay phải phía trên; `c` là toạ độ của món đồ. */
const THINGS = {
  die: `c = ry(rx(rz(c, 14.), 24.), 32.); U(h, box(c, vec3(.150), .045), WHITE, c); vec3 e = abs(c); if (e.z > e.x && e.z > e.y) U(h, ell(vec3(abs(c.x) - .065, abs(c.y) - .065, e.z - .15), vec3(.030, .030, .012)), NAVY, c); else if (e.x > e.y) U(h, ell(vec3(e.x - .15, c.y, c.z), vec3(.012, .040, .040)), RED, c); else U(h, ell(vec3(abs(c.x) - .06, e.y - .15, c.z), vec3(.032, .012, .032)), NAVY, c);`,
  sword: `c = rz(c - vec3(.02, .14, 0), -14.); cutlass(h, c / .62, RGOLD); h.d = min(h.d, 9.);`,
  moon: `c -= vec3(.0, .05, 0); float k = max(length(c.xy) - .21, -(length(c.xy - vec2(.10, .06)) - .17)); U(h, ext(k, c.z, .05, .03), RGOLD, c);`,
  gift: `c = ry(rx(c, 18.), 28.); U(h, box(c, vec3(.165), .02), P_OAK, c); U(h, box(c - vec3(0, .13, 0), vec3(.182, .042, .182), .015), P_OAK, c); vec3 e = abs(c); U(h, min(box(c, vec3(.036, .180, .186), .006), box(c, vec3(.186, .180, .036), .006)), RED, c); for (int i = 0; i < 2; i++) { vec3 g = rz(c - vec3(i == 0 ? -.07 : .07, .235, 0), i == 0 ? 35. : -35.); U(h, torz(g * vec3(1., 1.5, 1.), .055, .024) * .6, RED, g); }`,
  pencil: `c = rz(c - vec3(.03, .10, 0), -28.); float k = length(c.xz) - .055; U(h, max(k, abs(c.y) - .23), RGOLD, c.yxz); U(h, conx((c - vec3(0, -.30, 0)).yxz, .07, .010, .055, .003), P_CREAM, c); U(h, sph(c - vec3(0, -.365, 0), .017), DARK, c); U(h, cyly(c - vec3(0, .25, 0), .028, .058, .006), SILVER, c); U(h, cyly(c - vec3(0, .305, 0), .035, .054, .02), P_LEATHER, c);`,
};

export const LOOKS = {
  base: { hat: 'tricorn', thing: 'die' },
  loan_bien: { hat: 'tricorn', thing: 'sword', patch: true },
  ma_soi: { hat: 'wolf', thing: 'moon' },
  co_caro: { hat: 'paper', thing: 'pencil' },
  xmas: { hat: 'santa', thing: 'gift', scarf: true },
};

/** Một khung hình. `t` từ 0 tới 1 là một vòng: thân nhún nhẹ, tay đưa lệch nhịp nhau, cuối vòng chớp mắt. `face`: chỉ đầu và mũ, dùng cho chỗ dưới 60 px. */
export function octopus({ hat, thing, patch = false, scarf = false }, t, face = false) {
  const wave = (k, amp) => Math.sin((t + k) * Math.PI * 2) * amp;
  const blink = [0, 0.75, 1, 0.45][[8, 9, 10].indexOf(Math.round(t * FRAMES)) + 1];
  const k = (face ? 1 : 0.78).toFixed(2);
  const lift = wave(0, 0.022);
  const arm = (x, k1) => [wave(k1, 0.035) * Math.sign(x), wave(k1 + 0.2, 0.05)];
  const [ax, ay] = arm(-1, 0.1); const [bx, by] = arm(1, 0.55); const [cx, cy] = arm(-1, 0.35); const [dx, dy] = arm(1, 0.8); const [ex] = arm(-1, 0.6); const [fx] = arm(1, 0.15);
  const tilt = wave(0.1, 4).toFixed(2);
  const head = `float d = ell(o - vec3(0, .24, 0), vec3(.52, .50, .46)); d = smin(d, ell(o - vec3(0, -.10, .04), vec3(.40, .26, .38)), .16); U(h, d, P_RED, o);
    ${hat === 'wolf' ? '' : 'for (int i = 0; i < 4; i++) { float t = float(i); vec3 s = o - vec3(.30 + .10 * sin(t * 2.), .50 - t * .13, .30 - .05 * t); U(h, max(length(s) - .055 + .006 * t, abs(d) - .012), P_LEATHER, s); }'}
    { vec3 e = o - vec3(-.19, .17, .42); eyeB(h, e, .165, SAPH, vec2(.2, .05), ${blink.toFixed(2)}); e = o - vec3(.20, .17, .42); ${patch ? 'U(h, ell(e, vec3(.175, .195, .085)), BLACK, e); U(h, ext(seg(o.xy, vec2(-.50, .47), vec2(.56, .02)) - .024, o.z - .44 + .75 * o.x * o.x, .028, .01) * .6, LEATHER, o);' : `eyeB(h, e, .165, SAPH, vec2(-.2, .05), ${blink.toFixed(2)});`} } smile(h, o - vec3(.0, -.075, .43), .105, .95); { vec3 c = a - vec3(.35, -.03, .34); U(h, ell(c, vec3(.075, .048, .03)), P_LEATHER, c); }
    ${HATS[hat]}`;
  if (face) return `vec3 o = p - vec3(.0, ${(-0.24 + lift).toFixed(4)}, -.12), q; o /= ${k}; o = rz(o, ${tilt}); vec3 a = vec3(abs(o.x), o.yz); ${head}
    { float t1 = 9.; for (int i = 0; i < 2; i++) { float m = i == 0 ? 1. : -1., w = m * ${(wave(0.3, 0.03)).toFixed(4)}; vec3 b = vec3(o.x * m, o.yz); t1 = min(t1, bez(b, vec3(.24, -.22, .12), vec3(.36, -.58, .24), vec3(.60 + w, -.44 + w, .26), .115, .05)); t1 = min(t1, bez(b, vec3(.08, -.26, .22), vec3(.10, -.66, .34), vec3(.27 - w, -.62, .38), .11, .05)); } U(h, smin(t1, d, .06), P_RED, o); }
    h.d *= ${k};`;
  const bez = (m, A, B, C, r) => `t1 = min(t1, bez(o, ${v(A[0] * m, A[1], A[2])}, ${v(B[0] * m, B[1], B[2])}, ${v(C[0] * m, C[1], C[2])}, ${r}));`;
  return `vec3 o = p - vec3(.055, ${lift.toFixed(4)}, -.1), q; o /= ${k}; vec3 body = o; vec3 a = vec3(abs(o.x), o.yz); ${head}
    float t1 = 9.; ${bez(-1, [0.30, -0.22, 0.10], [0.86, -0.40, 0.22], [0.80 - ax, 0.06 + ay, 0.34], '.125, .055')} ${bez(1, [0.30, -0.22, 0.10], [0.88, -0.42, 0.22], [0.84 + bx, 0.02 + by, 0.34], '.125, .055')}
    ${bez(-1, [0.20, -0.28, 0.20], [0.42, -0.86, 0.34], [0.74 - cx, -0.62 + cy, 0.38], '.125, .045')} ${bez(1, [0.20, -0.28, 0.20], [0.44, -0.86, 0.34], [0.76 + dx, -0.60 + dy, 0.38], '.125, .045')} ${bez(-1, [0.05, -0.28, 0.26], [0.10, -0.86, 0.40], [0.30 - ex, -0.80, 0.46], '.12, .045')} ${bez(1, [0.07, -0.28, 0.26], [0.10, -0.88, 0.40], [0.34 + fx, -0.82, 0.46], '.12, .045')} U(h, smin(t1, d, .06), P_RED, o);
    for (int i = 0; i < 4; i++) { float t = (float(i) + .8) / 5.; bool L = o.x < 0.; vec3 A = vec3(.20, -.28, .20), B = vec3(.43, -.86, .34), C = L ? ${v(0.74 - cx, -0.62 + cy, 0.38)} : ${v(0.76 + dx, -0.60 + dy, 0.38)}, c = mix(mix(A, B, t), mix(B, C, t), t); vec3 s = a - c - vec3(-.01, -.015, .10 - .06 * t); U(h, torz(s, .040 - .022 * t, .016), P_CREAM, s); }
    ${scarf ? 'U(h, (length(vec2(length(o.xz * vec2(1., 1.05)) - .40, o.y + .20 + .03 * cos(o.x * 5.))) - .085) * .75, mod(floor(atan(o.x, o.z) * 5.), 2.) < .5 ? RED : WHITE, o); { vec3 c = rz(o - vec3(.20, -.40, .42), 10.); U(h, box(c, vec3(.075, .17, .03), .02), mod(floor(c.y * 11.), 2.) < .5 ? RED : WHITE, c); }' : ''}
    for (int i = 0; i < 3; i++) { float t = float(i) - 1.; pcard(h, rz(o - vec3(${(-0.84 + ax).toFixed(4)} + t * .16, ${(0.32 + ay).toFixed(4)} - .05 * t * t, .34 + .05 * t), -t * 17. + 8. + ${wave(0.25, 3).toFixed(2)}), i == 0 ? TEAL : i == 1 ? RED : NAVY); }
    { vec3 c = o - ${v(0.86 + bx, 0.20 + by, 0.38)}; ${THINGS[thing]} }
    { vec3 c = rx(o - ${v(0.80 + dx, -0.50 + dy, 0.46)}, 10.); U(h, cylz(c, .03, .14, .02), RGOLD, c); U(h, ext(star2(c.xy, 4., .095, .035), c.z - .025, .02, .01), COPPER, c); }
    { vec3 c = rz(o - ${v(-0.80 + cx, -0.50 + cy, 0.46)}, 30.); U(h, cylx(c + vec3(.09, 0, 0), .08, .075, .015), RGOLD, c); U(h, cylx(c - vec3(.05, 0, 0), .10, .058, .015), LEATHER, c); U(h, cylx(c - vec3(.19, 0, 0), .06, .045, .01), RGOLD, c); } h.d *= ${k};`;
}
/** Mọi khung cần dựng: { base_00: mã, ..., base_face_00: mã }. */
export const MASCOT = Object.fromEntries(Object.entries(LOOKS).flatMap(([name, look]) => [false, true].flatMap((face) => Array.from({ length: FRAMES }, (_, i) => [`${name}${face ? '_face' : ''}_${String(i).padStart(2, '0')}`, octopus(look, i / FRAMES, face)]))));

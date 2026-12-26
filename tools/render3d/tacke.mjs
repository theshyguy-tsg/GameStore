/**
 * Bộ hình Tắc Kè, sơn tay bằng paint.glsl: OUT=<thư mục tạm> node tools/render3d/build.mjs tacke [tên...]
 * Rồi: python tools/fx/tacke_cards.py <thư mục tạm>    ghép thành lá bài trong web-preview/assets/games/tac-ke/
 * Bốn chất: ớt, xoài, lá, giọt nước. Mỗi chất có dáng riêng nên người khó phân biệt màu vẫn nhận ra.
 */
const HELP3 = `
#define T_OT 61.
#define T_XOAI 62.
#define T_LA 63.
#define T_NUOC 64.
#define T_BELLY 65.
#define T_PINK 66.
#define T_CLOUD 67.
#define T_TRE 68.
void eye(inout H h, vec3 p, float r, float iris, vec2 look) { U(h, ell(p, vec3(r, r * 1.10, r * .55)), WHITE, p); vec3 q = p - vec3(look * r * .3, r * .30); U(h, ell(q, vec3(r * .66, r * .74, r * .36)), iris, q); U(h, ell(q - vec3(0, 0, r * .16), vec3(r * .42, r * .52, r * .28)), DARK, q); U(h, sph(q - vec3(-r * .22, r * .32, r * .36), r * .20), GLINT, q); U(h, sph(q - vec3(r * .22, -r * .26, r * .36), r * .10), GLINT, q); }
// 0 xanh lá, 1 bốn màu theo khoang, 61 tới 64 là cả mình một màu
float skin(vec3 o, float mode) { if (mode < .5) return T_LA; if (mode > 2.) return mode; float w = o.x * 2.7 + .34 * sin(o.y * 7.5) + .16 * o.y + 2.35; float i = mod(floor(w), 4.); return i < .5 ? T_LA : i < 1.5 ? T_XOAI : i < 2.5 ? T_OT : T_NUOC; }
void leafy(inout H h, vec3 q, vec2 a, vec2 b, float w, float m) { U(h, roof(leaf2(q.xy, a, b, w), q.z, .5, .05), m, q); U(h, ext(seg(q.xy, a, mix(a, b, .86)) - .012, q.z - .055, .02, .008), T_BELLY, q); }
/** Ống cong thon dần, đủ mịn để không thấy khớp. */
float taper(vec3 p, vec3 a, vec3 b, vec3 c, float r0, float r1) { float best = 9.; for (int i = 0; i < 64; i++) { float t = float(i) / 63.; best = min(best, length(p - mix(mix(a, b, t), mix(b, c, t), t)) - mix(r0, r1, pow(t, 1.25))); } return best; }
/** Con tắc kè nhìn nghiêng, quay mặt sang trái. shut: nhắm mắt. */
void cham(inout H h, vec3 o, float mode, float shut, vec2 look) {
  float head = ell(o - vec3(-.40, .20, .10), vec3(.37, .315, .30)); head = smin(head, ell(o - vec3(-.66, .10, .12), vec3(.19, .17, .19)), .16);
  vec2 k = o.xy; float cas = poly4(k, vec2(-.50, .36), vec2(-.16, .66), vec2(-.03, .56), vec2(-.02, .22)) - .10; head = smin(head, ext(cas, o.z - .04, .15, .10) * .85, .14);
  float body = ell(rz(o - vec3(.14, -.10, 0), -10.), vec3(.47, .36, .30)); float d = smin(head, body, .16);
  // đuôi cuộn
  vec2 c = vec2(.62, .10); float t = 9.; vec3 a = vec3(.44, -.24, -.04); for (int i = 0; i < 26; i++) { float f = float(i) / 25., g = -1.95 + f * 10.6, r = .34 * (1. - .80 * f); vec3 b = vec3(c + r * vec2(cos(g), sin(g)), -.04 + .10 * f); t = min(t, cap(o, a, b, .105 - .062 * f)); a = b; }
  d = smin(d, t, .07); U(h, d, skin(o, mode), o);
  // sống lưng răng cưa
  for (int i = 0; i < 7; i++) { float f = float(i); vec3 s = o - vec3(.03 + f * .080, .285 - .012 * f * f * .55, .0); U(h, ell(s, vec3(.040, .060, .05)), T_XOAI, s); }
  // bụng sáng
  U(h, max(d - .010, ell(o - vec3(.02, -.36, .05), vec3(.34, .20, .40))), T_BELLY, o);
  // miệng cười dài, má hồng
  { vec2 m = o.xy - vec2(-.55, .22); float s = abs(length(m) - .215) - .016; s = max(s, m.y + .070 - .25 * max(m.x, 0.)); U(h, max(head - .012, max(s, -o.z)), INK, o); } { vec3 e = o - vec3(-.345, -.005, .355); U(h, ell(e, vec3(.075, .048, .06)), T_PINK, e); } U(h, sph(o - vec3(-.81, .175, .245), .016), INK, o);
  // mắt lồi
  { vec3 e = o - vec3(-.42, .30, .32); U(h, sph(e, .205), mode > 2. ? mode : T_LA, e); if (shut > .5) { float s = abs(length(e.xy - vec2(0, .06)) - .115) - .016; s = max(s, e.y + .02); U(h, max(sph(e, .218), max(s, -e.z)), INK, e); } else eye(h, e - vec3(-.02, .01, .150), .150, T_XOAI, look); }
  // chân
  for (int i = 0; i < 2; i++) { vec3 s = i == 0 ? vec3(-.14, -.30, .22) : vec3(.36, -.30, .20), f = i == 0 ? vec3(-.27, -.58, .24) : vec3(.27, -.58, .24); float l = cap(o, s, f, .085); l = smin(l, ell(o - f - vec3(-.05, -.01, .03), vec3(.125, .080, .10)), .05); U(h, l, mode > 2. ? mode : mode > .5 ? (i == 0 ? T_XOAI : T_NUOC) : T_LA, o); }
}
void branch(inout H h, vec3 o) { U(h, cap(o, vec3(-.92, -.735, .06), vec3(.95, -.70, .0), .085 + .012 * sin(o.x * 9.)) * .9, WOOD, o); leafy(h, rx(o - vec3(.72, -.62, .10), 0.), vec2(0), vec2(.26, .24), .13, T_LA); leafy(h, o - vec3(-.80, -.80, .12), vec2(0), vec2(-.16, -.20), .10, T_LA); }
void tcard(inout H h, vec3 p, float m) { U(h, box(p, vec3(.25, .35, .03), .035), WHITE, p); U(h, ext(bx2(p.xy, vec2(.205, .305), .025), abs(p.z) - .028, .014, .005), m, p); }`;
const ARC = `
float arc(vec2 p, vec2 c, vec2 r, float a0, float a1) { p -= c; float d = 9.; vec2 u = r * vec2(cos(a0), sin(a0)); for (int i = 1; i < 19; i++) { float a = mix(a0, a1, float(i) / 18.); vec2 v = r * vec2(cos(a), sin(a)); d = min(d, seg(p, u, v)); u = v; } return d; }`;
/** Nét của từng chữ số, tâm ở gốc, cao 1.7. Đầu nét tròn, chỗ gập hơi loe như chữ khắc gỗ. */
const DIGIT = [
  'arc(u, vec2(0), vec2(.40, .62), 0., 6.2832)',
  'min(seg(u, vec2(.08, .62), vec2(.08, -.62)), min(seg(u, vec2(.08, .62), vec2(-.24, .36)), seg(u, vec2(-.22, -.62), vec2(.38, -.62))))',
  'min(arc(u, vec2(0, .27), vec2(.39, .36), 2.9, -.62), min(seg(u, vec2(.315, .06), vec2(-.38, -.62)), seg(u, vec2(-.38, -.62), vec2(.42, -.62))))',
  'min(arc(u, vec2(-.02, .32), vec2(.37, .31), 2.7, -1.45), arc(u, vec2(-.02, -.30), vec2(.41, .33), 1.45, -2.75))',
  'min(seg(u, vec2(.18, -.64), vec2(.18, .62)), min(seg(u, vec2(.18, .62), vec2(-.44, -.24)), seg(u, vec2(-.44, -.24), vec2(.46, -.24))))',
  'min(seg(u, vec2(.34, .62), vec2(-.28, .62)), min(seg(u, vec2(-.28, .62), vec2(-.34, .08)), arc(u, vec2(-.03, -.22), vec2(.42, .41), 2.25, -2.6)))',
  'min(arc(u, vec2(0, -.24), vec2(.39, .39), 0., 6.2832), arc(u, vec2(.32, -.18), vec2(.71, .84), 3.05, 1.75))',
  'min(seg(u, vec2(-.38, .62), vec2(.40, .62)), min(seg(u, vec2(.40, .62), vec2(-.08, -.64)), seg(u, vec2(-.10, .0), vec2(.34, .0)) + .05))',
  'min(arc(u, vec2(0, .33), vec2(.32, .30), 0., 6.2832), arc(u, vec2(0, -.29), vec2(.40, .35), 0., 6.2832))',
  'min(arc(u, vec2(0, .24), vec2(.39, .39), 0., 6.2832), arc(u, vec2(-.32, .18), vec2(.71, .84), -.09, -1.39))',
];
const glyph = (parts) => `vec3 o = p - vec3(0, 0, -.05); ${parts.map(([d, x, y, k]) => `{ vec2 u = (o.xy - vec2(${x.toFixed(3)}, ${y.toFixed(3)})) / ${k.toFixed(3)}; U(h, roof((${d} - .165) * ${k.toFixed(3)}, o.z, .55, .09), T_BELLY + 0. * u.x, o); }`).join(' ')}`;
const PLUS = 'min(seg(u, vec2(-.34, 0), vec2(.34, 0)), seg(u, vec2(0, -.34), vec2(0, .34)))';
export const HELP4 = HELP3 + ARC;
const S = (k, x = 0, y = 0) => `vec3 o = (p - vec3(${x.toFixed(3)}, ${y.toFixed(3)}, -.1)) / ${k.toFixed(3)}, q; `; const E = (k) => ` h.d *= ${k.toFixed(3)};`;
const M = ['T_OT', 'T_XOAI', 'T_LA', 'T_NUOC'];
export const TACKE = {
  ...Object.fromEntries(DIGIT.map((d, i) => [`so_${i}`, glyph([[d, 0, 0, 1.08]])])),
  cong_2: glyph([[PLUS, -0.5, 0, 0.8], [DIGIT[2], 0.36, 0, 0.92]]),
  cong_4: glyph([[PLUS, -0.52, 0, 0.8], [DIGIT[4], 0.36, 0, 0.92]]),
  // ---------- Bốn chất ----------
  ot: `${S(0.92, 0, -0.03)} q = rz(o, 6.); float d = taper(q, vec3(-.20, .44, 0), vec3(.46, .10, .06), vec3(-.10, -.94, .10), .30, .040); U(h, d * .8, T_OT, q); U(h, ell(rz(q - vec3(-.25, .65, 0), 22.), vec3(.25, .12, .24)), T_LA, q); for (int i = 0; i < 5; i++) { float a = float(i) * 1.257 + .4; vec3 s = q - vec3(-.25 + .19 * cos(a), .58, .19 * sin(a)); U(h, ell(s, vec3(.075, .12, .075)), T_LA, s); } U(h, bez(q, vec3(-.27, .70, 0), vec3(-.30, .92, 0), vec3(-.12, 1.02, .04), .062, .05), T_LA, q);${E(0.92)}`,
  xoai: `${S(0.94, 0.02, -0.02)} q = rz(o, 24.); float d = ell(q - vec3(.06, .02, 0), vec3(.56, .56, .44)); d = smin(d, ell(q - vec3(-.10, -.34, 0), vec3(.40, .42, .34)), .30); d = smin(d, sph(q - vec3(-.34, -.62, .02), .12), .34); U(h, d, q.x + .55 * q.y + .05 * sin(q.x * 14. - q.y * 9.) > .50 ? T_OT : T_XOAI, q); U(h, cap(q, vec3(.02, .50, 0), vec3(-.02, .74, .02), .055), WOOD, q); leafy(h, q - vec3(.02, .66, .10), vec2(0), vec2(.62, .16), .20, T_LA);${E(0.94)}`,
  la: `${S(0.95)} q = rz(o, -20.); vec2 u = q.xy; float d = max(length((u - vec2(0, -.06)) / vec2(.74, .86)) - 1., 0.) * .7; d = (length((u - vec2(0, -.06)) / vec2(.74, .84)) - 1.) * .72; d = min(d, seg(u, vec2(0, -.5), vec2(0, -.90)) - .14 + .28 * smoothstep(-.6, -.98, u.y)); vec2 a = vec2(abs(u.x), u.y); d = max(d, -(length((a - vec2(.0, .86)) / vec2(.16, .24)) - 1.) * .16);
    for (int i = 0; i < 4; i++) { float f = float(i), y = .40 - f * .30; vec2 s = vec2(.80, y - .10); vec2 e = vec2(.36 + .03 * f, y - .30); d = max(d, -(seg(a, s, e) - .055 + .03 * smoothstep(.8, .3, a.x))); }
    U(h, ext(d, q.z + .20 * a.x * a.x, .055, .03) * .8, T_LA, q); U(h, cap(vec3(u, q.z), vec3(0, .62, .07), vec3(0, -.84, .06), .030), T_BELLY, q); for (int i = 0; i < 4; i++) { float y = .34 - float(i) * .30; U(h, cap(vec3(a, q.z + .20 * a.x * a.x), vec3(0, y, .065), vec3(.44, y - .10, .065), .015), T_BELLY, q); } U(h, cap(q, vec3(0, .62, .04), vec3(.05, 1.0, .0), .05), T_LA, q);${E(0.95)}`,
  nuoc: `${S(0.94, 0, -0.10)} float d = sph(o - vec3(0, -.24, 0), .60); d = smin(d, conx(rz(o - vec3(0, .40, 0), 90.), .52, .44, .01, .01), .30); U(h, d * .85, T_NUOC, o); { vec2 m = o.xy - vec2(0, -.24); float s = max(abs(length(m) - .42) - .040, -min(-m.x - .06, .16 - abs(m.y + .06) + .10)); U(h, max(d - .012, max(s, -o.z)), T_CLOUD, o); } U(h, max(d - .012, max(length((rz(o - vec3(-.25, -.52, 0), 40.)).xy * vec2(1., 1.6)) - .075, -o.z)), T_CLOUD, o);${E(0.94)}`,
  // ---------- Con tắc kè ----------
  con: `${S(0.86, -0.06, 0.04)} cham(h, o, 0., 0., vec2(-.3, .0)); branch(h, o);${E(0.86)}`,
  con_mau: `${S(0.86, -0.06, 0.04)} cham(h, o, 1., 0., vec2(-.3, .0)); branch(h, o);${E(0.86)}`,
  ...Object.fromEntries([['ot', 61], ['xoai', 62], ['nuoc', 64]].map(([n, m]) => [`con_${n}`, `${S(0.86, -0.06, 0.04)} cham(h, o, ${m}., 0., vec2(-.3, .0)); branch(h, o);${E(0.86)}`])),
  con_ngu: `${S(0.86, -0.06, 0.04)} cham(h, o, 0., 1., vec2(0)); branch(h, o);${E(0.86)}`,
  con_luoi: `${S(0.74, 0.14, -0.10)} cham(h, o, 1., 0., vec2(-.4, .4)); branch(h, o); U(h, bez(o, vec3(-.72, .06, .22), vec3(-.98, .10, .34), vec3(-1.18, .66, .34), .055, .045), T_PINK, o); U(h, ell(rz(o - vec3(-1.17, .72, .34), 20.), vec3(.13, .10, .11)), T_PINK, o);${E(0.74)}`,
  // ---------- Lá phép ----------
  mat: `${S(0.94)} float r = length(o.xy), a = atan(o.y, o.x); U(h, torz(o, .66, .135 - .018 * smoothstep(.06, .0, abs(fract(a / PI * 3.) - .5))), T_TRE, o); q = rz(o, 45.); U(h, cap(q, vec3(-.62, 0, .03), vec3(.62, 0, .03), .125 - .018 * smoothstep(.03, .0, abs(abs(q.x) - .22))), T_TRE, q); for (int i = 0; i < 2; i++) { vec3 s = rz(o, i == 0 ? 0. : 180.); leafy(h, s - vec3(.50, .46, .16), vec2(0), vec2(.34, .24), .13, T_LA); }${E(0.94)}`,
  quay: `${S(0.94)} for (int i = 0; i < 2; i++) { vec3 s = rz(o, i == 0 ? 0. : 180.); float m = i == 0 ? T_LA : T_XOAI; float a = atan(s.y, s.x), k = max(torz(s, .60, .105), max(-s.y + .02 - .0, -(s.x + .62) * .0 - 9.)); k = max(k, -(a - .35) * .5); U(h, k, m, s); vec2 u = s.xy - vec2(-.60, .06); U(h, ext(poly3(u, vec2(-.32, .06), vec2(.32, .06), vec2(.0, -.40)) - .03, s.z, .10, .06), m, s); }${E(0.94)}`,
  hai: `${S(0.98)} tcard(h, rz(o - vec3(-.22, .02, -.06), 14.) / 1.45, T_OT); tcard(h, rz(o - vec3(.20, -.04, .14), -12.) / 1.45, T_NUOC);${E(0.98)}`,
  bon: `${S(0.98)} ${[[-0.46, -0.1, -0.16, 30], [-0.17, 0.06, -0.06, 10], [0.15, 0.06, 0.04, -10], [0.44, -0.1, 0.14, -30]].map(([x, y, z, a], i) => `tcard(h, rz(o - vec3(${x}, ${y}, ${z.toFixed(2)}), ${a}.) / 1.18, ${M[i]});`).join(' ')}${E(0.98)}`,
  mua: `${S(0.94, 0, 0.02)} float d = sph(o - vec3(-.36, .26, 0), .30); d = smin(d, sph(o - vec3(.04, .42, .02), .38), .08); d = smin(d, sph(o - vec3(.44, .28, 0), .28), .08); d = smin(d, box(o - vec3(.04, .12, 0), vec3(.62, .14, .24), .13), .08); U(h, d, T_CLOUD, o); ${[[-0.46, -0.34, 0], [-0.13, -0.56, 1], [0.2, -0.32, 2], [0.5, -0.58, 3]].map(([x, y, i]) => `{ vec3 s = o - vec3(${x}, ${y}, .05); float k = smin(sph(s, .125), conx(rz(s - vec3(0, .13, 0), 90.), .12, .10, .005, .005), .06); U(h, k * .85, ${M[i]}, s); }`).join(' ')}${E(0.94)}`,
  qua: `${S(0.94, 0, -0.06)} q = ry(o, -24.); U(h, box(q - vec3(0, -.20, 0), vec3(.56, .44, .46), .08), T_LA, q); U(h, box(q - vec3(0, -.20, 0), vec3(.12, .455, .475), .03), T_XOAI, q); U(h, box(q - vec3(0, -.20, 0), vec3(.575, .455, .11), .03), T_XOAI, q); U(h, box(q - vec3(0, .26, 0), vec3(.62, .10, .52), .05), T_LA, q); U(h, box(q - vec3(0, .26, 0), vec3(.125, .115, .535), .03), T_XOAI, q); for (int i = 0; i < 2; i++) { float s = i == 0 ? 1. : -1.; vec3 k = rz(vec3(o.x * s, o.yz) - vec3(.27, .52, .10), 28.); U(h, max(ell(k, vec3(.28, .17, .13)), -ell(k - vec3(.03, 0, .10), vec3(.13, .06, .12))), T_OT, k); } U(h, sph(o - vec3(0, .43, .12), .125), T_OT, o);${E(0.94)}`,
  khien: `${S(0.94)} vec2 a = vec2(abs(o.x), o.y); float d = max(length(a - vec2(-.42, .18)) - 1.08, o.y - .66 - .12 * cos(a.x * 3.6) + .12); U(h, ext(d, o.z + .30 * a.x * a.x, .12, .07) * .85, T_TRE, o); U(h, ext(d + .13, o.z + .30 * a.x * a.x - .06, .10, .05) * .85, T_LA, o); U(h, cap(vec3(a, o.z + .30 * a.x * a.x), vec3(0, .50, .16), vec3(0, -.62, .16), .032), T_BELLY, o); for (int i = 0; i < 4; i++) { float y = .30 - float(i) * .24; U(h, cap(vec3(a, o.z + .30 * a.x * a.x), vec3(0, y - .10, .15), vec3(.40 - .05 * float(i), y + .08, .155), .018), T_BELLY, o); }${E(0.94)}`,
  bao: `${S(0.92)} ${[[0.0, 0.56, 0.62, 0], [0.09, 0.27, 0.5, 1], [-0.02, 0.0, 0.385, 2], [0.07, -0.25, 0.27, 3], [-0.03, -0.47, 0.17, 0], [0.03, -0.66, 0.085, 1]].map(([x, y, r, i]) => `{ vec3 s = rx(o - vec3(${x.toFixed(2)}, ${y.toFixed(2)}, 0), 16.); U(h, (length(vec2(length(s.xz) - ${(r * 0.78).toFixed(3)}, s.y * 1.35)) - ${(0.05 + r * 0.16).toFixed(3)}) * .74, ${M[i]}, s); }`).join(' ')} leafy(h, o - vec3(-.70, -.10, .2), vec2(0), vec2(-.20, .22), .10, T_LA); leafy(h, o - vec3(.62, -.34, .2), vec2(0), vec2(.26, .10), .10, T_LA);${E(0.92)}`,
};

/**
 * Băng rôn ở sảnh, sơn tay bằng paintview.glsl: `node tools/render3d/build.mjs banners [tên...]`
 * Mỗi cảnh ra hai ảnh: <tên>.webp 1600x600 cho máy tính (chủ thể nằm phía đối diện chữ), <tên>_m.webp 1080x720 cho điện thoại (chủ thể ở giữa, máy quay riêng).
 * Cảnh khai báo gì thì xem đầu file paintview.glsl. SHIP còn dùng cho hiệu ứng trong trận (fx.mjs).
 */
export const SHIP = `
void ship(inout H h, vec3 q, float k, float sail) { // thuyền nhìn ngang, mũi ở +x, dài khoảng 2
  if (length(q - vec3(0, .7, 0)) > 2.) { U(h, (length(q - vec3(0, .7, 0)) - 1.75) * k, WOOD, q); return; }
  float w = .30 * sqrt(clamp(1. - pow(abs(q.x + .1) / 1.15, 3.), 0., 1.)) * mix(.55, 1., smoothstep(-.35, .1, q.y));
  float s = poly8(q.xy, vec2(-1.05, .34), vec2(-.62, .30), vec2(-.55, .12), vec2(.5, .12), vec2(.98, .32), vec2(.72, -.22), vec2(.4, -.4), vec2(-.85, -.4)); U(h, ext(s, q.z, max(w, .02), .03) * .6 * k, WOOD, q);
  float r = min(abs(q.y - .10 - .12 * q.x * q.x), abs(q.y + .08 - .1 * q.x * q.x)); U(h, max(max(s - .02, abs(q.z) - w - .02), r - .016) * .6 * k, BRASS, q);
  vec3 c = q; c.x -= clamp(floor(c.x / .22 + .5), -2., 1.) * .22; c.z = abs(c.z); U(h, box(c - vec3(0, .0, w), vec3(.04, .04, .03), .005) * .6 * k, DARK, q);
  U(h, cap(q, vec3(.9, .28, 0), vec3(1.5, .58, 0), .022) * k, OAK, q);
  for (int i = 0; i < 3; i++) { float x = i == 0 ? -.62 : i == 1 ? .02 : .6, H0 = i == 1 ? 1.95 : 1.6; U(h, cap(q, vec3(x, .1, 0), vec3(x, H0, 0), .026) * k, OAK, q.yxz);
    for (int j = 0; j < 2; j++) { float y = j == 0 ? .62 : 1.18, hh = j == 0 ? .27 : .22; y *= H0 / 1.75; vec3 a = q - vec3(x, y, 0); float t = clamp(a.y / hh * .5 + .5, 0., 1.), ww = mix(.40, .31, t) - (j == 1 ? .06 : 0.);
      a.x -= .17 * sin(t * PI) * sail; vec3 b = ry(a, 28.); U(h, ext(max(abs(b.z) - ww, abs(b.y) - hh + .03 * cos(b.z * 7.)), b.x, .014, .01) * .55 * k, CLOTH, b.zyx); U(h, cap(ry(q - vec3(x, y + hh, 0), 28.), vec3(0, 0, -.42), vec3(0, 0, .42), .018) * k, OAK, q); }
    vec3 f = q - vec3(x - .13, H0 - .03, .02 * sin(q.x * 20.)); U(h, box(f, vec3(.13, .05, .008), .004) * .7 * k, RED, f); }
  if (KIND == 4) return; // xác tàu trong trận không thắp đèn
  vec3 l = q - vec3(-1.05, .52, 0); U(h, sph(l, .055) * k, LAMP, l); U(h, cyly(l - vec3(0, .07, 0), .02, .05, .01) * k, BRASS, l);
}
float waves(vec2 p, float k) { float s = 0.; s += .16 * (1. - abs(sin(p.x * .55 + p.y * .5 + 1.))); s += .11 * (1. - abs(sin(p.x * -.8 + p.y * 1.1 + 2.3 * noise(vec3(p * .4, 3.))))); s += .09 * fbm(vec3(p * 1.3, 1.)); return s * k; }`;
const CAM = (o, look, f) => `void cam(vec2 u, out vec3 o, out vec3 d) { o = ${o}; vec3 f = normalize(${look} - o), x = normalize(cross(f, vec3(0, 1, 0))), y = cross(x, f); d = normalize(f * ${f} + x * u.x + y * u.y); }`;

/** Mây vẽ thành mảng: ria sáng phía có nguồn sáng, bụng mây tối. */
const SKY = `
vec3 puff(vec3 s, vec2 u, float scale, float cover, vec3 dark, vec3 lit, float seed) { vec2 q = u * vec2(.62, 2.1) * scale; q.y += .22 * noise(vec3(q * 2.2, seed)); float a = fbm(vec3(q, seed)) + .22 * fbm(vec3(q * 3.1, seed + 3.)), b = fbm(vec3(q + vec2(.10, -.22), seed)) + .22 * fbm(vec3((q + vec2(.10, -.22)) * 3.1, seed + 3.)); float m = smoothstep(cover, cover + .045, a), e = smoothstep(.0, .06, a - b); vec3 c = mix(dark, mix(dark, lit, .45), smoothstep(cover + .06, cover + .11, a) * .6); c = mix(c, lit, e * .85); return mix(s, c, m * .78); }
float disc(vec2 u, vec2 c, float r) { return smoothstep(r + .004, r - .004, length(u - c)); }
vec2 flat2(vec3 d) { return d.xy / max(-d.z, .12); }`;

/** Thuyền lớn: thuyền của SHIP thêm dây buồm, cửa sổ đuôi tàu sáng đèn. */
const GALLEON = `${SHIP}
void galleon(inout H h, vec3 q, float k, float sail) {
  ship(h, q, k, sail); if (length(q - vec3(.1, .8, 0)) > 1.9) return;
  vec3 z = vec3(q.xy, abs(q.z)); U(h, cap(q, vec3(.6, 1.62, 0), vec3(1.5, .58, 0), .007) * k, ROPE, q); U(h, cap(q, vec3(.02, 1.95, 0), vec3(1.2, .45, 0), .007) * k, ROPE, q); U(h, cap(q, vec3(-.62, 1.6, 0), vec3(-1.04, .4, 0), .007) * k, ROPE, q);
  for (int i = 0; i < 3; i++) { float x = i == 0 ? -.62 : i == 1 ? .02 : .6; U(h, min(cap(z, vec3(x, 1.12, .02), vec3(x - .14, .2, .29), .007), min(cap(z, vec3(x, 1.12, .02), vec3(x + .02, .2, .30), .007), cap(z, vec3(x, 1.12, .02), vec3(x + .18, .2, .28), .007))) * k, ROPE, q); }
  vec3 w = z - vec3(-.86, .06, .19); w.x -= clamp(floor(w.x / .13 + .5), -1., 1.) * .13; U(h, box(w, vec3(.034, .05, .10), .01) * .7 * k, LAMP, w); U(h, box(z - vec3(-.86, .135, .20), vec3(.22, .014, .11), .005) * .7 * k, RGOLD, z);
}`;

export const BANNERS = {
  // Hoàng hôn: tàu hải tặc lao tới, tàu hải quân và ngọn hải đăng phía xa
  banner_loan_bien: { wide: CAM('vec3(0., 1.0, 9.)', 'vec3(0., 1.95, 0.)', '2.35'), tall: CAM('vec3(1.9, .95, 8.4)', 'vec3(1.75, 1.95, 0.)', '1.8'), code: `${SKY}${GALLEON}
#define HASSEA
#define NL 2
#define FOGA 9.
#define FOGK .045
const vec3 KEYD = normalize(vec3(-.55, .52, .62)), KEYC = vec3(1.10, .98, .80), AMB = vec3(.52, .60, .78), RIMC = vec3(.95, .55, .22) * .55, FOGC = vec3(.62, .46, .38), SEA0 = vec3(.035, .115, .155), SEA1 = vec3(.070, .215, .245), SEA2 = vec3(.26, .47, .45);
float seaH(vec2 p) { return waves(p, 1.9) - .22; }
vec3 lamp(int i, out vec3 c) { c = vec3(1., .60, .24) * (i == 0 ? .55 : .7); return i == 0 ? vec3(2.6, 1.5, 1.6) : vec3(4.35, 1.75, .3); }
vec3 sky(vec3 d) { vec2 u = flat2(d); float y = u.y; vec3 s = mix(vec3(.93, .60, .33), vec3(.42, .37, .42), smoothstep(.0, .24, y)); s = mix(s, vec3(.10, .16, .25), smoothstep(.16, .52, y)); s = mix(s, vec3(.055, .095, .16), smoothstep(-.05, -.75, u.x) * .85); float g = length((u - vec2(.42, .06)) * vec2(1., 1.5)); s += vec3(1., .62, .26) * (.42 * exp(-g * 5.)); s = mix(s, vec3(1., .90, .62), disc(u, vec2(.42, .085), .055));
  s = puff(s, u + vec2(0, -.02), 3.0, .60, vec3(.20, .22, .32), vec3(.90, .58, .40), 2.); return puff(s, u + vec2(.3, .05), 4.4, .64, vec3(.44, .30, .33), vec3(1., .78, .50), 8.); }
void gull(inout H h, vec3 p, float s) { p /= s; vec3 a = vec3(abs(p.x), p.yz); U(h, min(cap(a, vec3(0), vec3(.5, .24, 0), .05), cap(a, vec3(.5, .24, 0), vec3(1.05, .10, 0), .03)) * s, BONE, p); }
void solid(inout H h, vec3 p) {
  vec3 m = p - vec3(2.0, .74, .2); m.x = -m.x; m = rz(ry(m, 24.), 6.); galleon(h, m / 1.95, 1.95, 1.1);
  vec3 e = p - vec3(6.9, .42, -7.5); e.x = -e.x; ship(h, ry(e, 18.) / 1.5, 1.5, .8); e = p - vec3(-2.9, .42, -11.); ship(h, ry(e, -12.) / 1.5, 1.5, .8);
  { vec3 c = p - vec3(11.6, 0., -12.); float d = length(c * vec3(.55, 1., .7)) - 1.7 - .9 * fbm(p * .9); U(h, d * .5, ROCK, p); vec3 l = c - vec3(-.2, 2.9, 1.); U(h, max(length(l.xz) - .36 + .07 * l.y, abs(l.y) - 1.2) * .8, mod(floor(l.y / .5), 2.) < .5 ? WHITE : RED, l); U(h, cyly(l - vec3(0, 1.36, 0), .16, .22, .02), LAMP, l); U(h, conx((l - vec3(0, 1.72, 0)).yxz, .20, .34, .02, .01), RED, l); }
  gull(h, rz(p - vec3(.2, 3.55, -1.), 12.), .22); gull(h, rz(p - vec3(-.75, 3.1, -2.), -8.), .18); gull(h, rz(p - vec3(4.9, 3.75, -1.), 16.), .17);
  vec3 b = p - vec3(.15, .10, 3.9); b = rz(rx(b, 24.), 62.); cask(h, b / .30, .95, .62, OAK, IRON); 
}` },
  // Đêm trăng: người sói tru trên mỏm đá, làng bên dưới còn sáng đèn
  banner_ma_soi: { wide: '#define MOONAT vec2(.335, .275)\n' + CAM('vec3(0., 1.9, 9.4)', 'vec3(0., 2.15, 0.)', '2.3'), tall: '#define MOONAT vec2(.005, .30)\n' + CAM('vec3(2.9, 1.7, 9.2)', 'vec3(2.35, 2.35, 0.)', '2.1'), code: `${SKY}
void house(inout H h, vec3 p, float k, float side) { // một dãy nhà, ô rộng 1.55
  float id = floor(p.x / 1.55), r = hash(vec3(id, side, 2.)), r2 = hash(vec3(id, side, 7.)); vec3 q = p - vec3((id + .5) * 1.55, 0, 0); float H0 = 1.15 + 1.25 * r; vec3 b = q - vec3(0, H0 * .5, 0); float w = .66; U(h, box(b, vec3(w, H0 * .5, .8), .02) * k, WALL, q); float rf = H0 + .75 + .3 * r2; vec2 a = vec2(abs(q.x), q.y); vec2 n = normalize(vec2(rf - H0, w + .14)); float dd = max(dot(a - vec2(0, rf), n), H0 - .05 - a.y); U(h, max(dd, abs(q.z) - .9) * k * .8, WOOD, q.yxz); U(h, max(dd + .10, abs(q.z) - .92) * k * .8, WALL, q);
  vec3 f = q; f.x = abs(f.x); vec3 t = b; t.z = abs(t.z) - .8; U(h, min(box(vec3(abs(b.x) - w, b.y, t.z), vec3(.045, H0 * .5, .03), .005), box(vec3(b.x, abs(b.y) - H0 * .24, t.z), vec3(w, .035, .03), .005)) * k, WOOD, b);
  vec3 v = q - vec3(0, .45, .8); v.x = abs(v.x) - .32; float row = clamp(floor(v.y / .62 + .5), 0., floor((H0 - .3) / .62)); v.y -= row * .62; float on = hash(vec3(id * 3. + row, side, step(0., q.x))); U(h, box(v, vec3(.13, .17, .025), .01) * k, on > .28 ? LAMP : DARK, vec3(0)); U(h, min(box(v, vec3(.012, .18, .04), 0.), box(v, vec3(.14, .012, .04), 0.)) * k, WOOD, v); }

#define NL 3
#define FOGA 8.
#define FOGK .075
const vec3 KEYD = normalize(vec3(.12, .62, -.42)), KEYC = vec3(.62, .74, .96), AMB = vec3(.40, .50, .78), RIMC = vec3(.62, .80, 1.) * .8, FOGC = vec3(.20, .27, .38);
vec3 lamp(int i, out vec3 c) { c = vec3(1., .56, .20) * .8; return i == 0 ? vec3(.9, 1.0, .4) : i == 1 ? vec3(2.9, .9, 1.) : vec3(-1.4, .8, -2.); }
vec3 sky(vec3 d) { vec2 u = flat2(d), mc = MOONAT; vec3 s = mix(vec3(.30, .40, .52), vec3(.055, .085, .16), smoothstep(-.02, .5, u.y)); float r = length(u - mc); s += vec3(.36, .46, .56) * exp(-max(r - .20, 0.) * 7.) * .75; vec2 st = floor(u * 190.); s += .55 * step(.9965, hash(vec3(st, 3.))) * smoothstep(.12, .3, u.y);
  float cr = fbm(vec3((u - mc) * 13., 4.)); vec3 moon = mix(vec3(.96, .95, .84), vec3(.72, .77, .78), smoothstep(.47, .53, cr)); moon *= mix(.82, 1.04, smoothstep(.24, -.16, (u - mc).x + (u - mc).y * -.6)); s = puff(s, u + vec2(.1, .0), 3.4, .62, vec3(.12, .17, .27), vec3(.50, .60, .72), 5.); s = mix(s, moon, disc(u, mc, .205)); vec3 veil = puff(s, u * vec2(1., 1.2) + vec2(.6, .02), 3.0, .66, vec3(.16, .22, .33), vec3(.55, .66, .78), 11.); return mix(s, veil, smoothstep(.30, .12, u.y)); }
float gnd(vec2 p) { return .55 * fbm(vec3(p * .35, 2.)) - .35 + .22 * smoothstep(1., 6., abs(p.x - 1.)); }
void pine(inout H h, vec3 p, float s) { p /= s; if (abs(p.y - 1.3) > 2.2 || length(p.xz) > 1.4) { U(h, max(length(p - vec3(0, 1.3, 0)) - 1.75, .3) * s, LEAF, p); return; } float d = 9., a = atan(p.x, p.z); for (int i = 0; i < 4; i++) { float t = float(i), y = .45 + t * .55, r = .80 - t * .17; d = min(d, max((length(p.xz) - r * clamp((y + .75 - p.y) / .75, 0., 1.) + .05 * sin(a * 9. + t * 2.)) * .62, y - .06 * cos(a * 9. + t * 2.) - p.y)); } d = max(d, p.y - 2.72); U(h, d * s * .8, LEAF, p); U(h, cyly(p, .55, .09, .01) * s, WOOD, p.yxz); }
void wolf(inout H h, vec3 p, float s) { p /= s; if (length(p - vec3(0, 1.3, 0)) > 2.2) { U(h, (length(p - vec3(0, 1.3, 0)) - 1.9) * s, BLACK, p); return; } vec3 z = vec3(p.xy, abs(p.z)); float d = 9.;
  d = min(d, cap(z, vec3(.18, .98, .16), vec3(-.10, .58, .25), .165)); d = smin(d, cap(z, vec3(-.10, .58, .25), vec3(.22, .20, .24), .095), .06); d = smin(d, cap(z, vec3(.22, .20, .24), vec3(-.12, .05, .26), .075), .05);
  d = smin(d, ell(rz(p - vec3(.08, 1.16, 0), 14.), vec3(.24, .36, .24)), .14); d = smin(d, ell(rz(p - vec3(-.08, 1.62, 0), 24.), vec3(.38, .42, .38)), .16); d = smin(d, cap(p, vec3(-.10, 1.86, 0), vec3(-.17, 2.08, 0), .235), .14);
  d = smin(d, ell(rz(p - vec3(-.22, 2.20, 0), -48.), vec3(.235, .19, .18)), .08); d = smin(d, conx(rz(p - vec3(-.50, 2.50, 0), 133.), .24, .125, .065, .03), .06); d = smin(d, conx(rz(p - vec3(-.52, 2.33, 0), 146.), .20, .070, .035, .02), .03); { vec3 e = rz(z - vec3(-.02, 2.32, .115), 38.); d = min(d, conx(e, .15, .085, .008, .005)); }
  d = smin(d, cap(z, vec3(-.12, 1.76, .32), vec3(-.36, 1.36, .44), .105), .08); d = smin(d, cap(z, vec3(-.36, 1.36, .44), vec3(-.66, 1.52, .36), .080), .05); for (int i = 0; i < 3; i++) { float t = float(i) - 1.; d = min(d, cap(z, vec3(-.66, 1.52, .36 + t * .05), vec3(-.84, 1.52 + .05 * t, .34 + t * .09), .026)); }
  d = smin(d, cap(p, vec3(.26, 1.0, 0), vec3(.52, .74, 0), .08), .08); d = smin(d, cap(p, vec3(.52, .74, 0), vec3(.60, .34, 0), .125), .10); d += .035 * (noise(p * vec3(22., 9., 22.)) - .5) + .02 * sin(p.y * 26. + p.x * 18.) * smoothstep(1.2, 1.7, p.y) * smoothstep(2.3, 1.9, p.y); U(h, d * .62 * s, BLACK, p); U(h, sph(z - vec3(-.33, 2.30, .145), .026) * s, FIRE, p); }
void solid(inout H h, vec3 p) {
  float g = gnd(p.xz); U(h, (p.y - g) * .7, LEAF, p);
  { vec3 c = p - vec3(3.75, .0, .7); float d = max(length(c.xz * vec2(1., .9)) - .95 - .32 * (1.6 - c.y) - .5 * (fbm(p * 1.5) - .5), c.y - 1.42 - .22 * fbm(p * 2.)); d = min(d, max(box(rz(c - vec3(-.75, 1.36, 0), 10.), vec3(.75, .17, .5), .08), -9.)); U(h, d * .6, ROCK, p); wolf(h, c - vec3(-.62, 1.44, .1), 1.22); }
  { vec3 q = p - vec3(.35, .1, -1.1); q = ry(q, 16.); if (abs(q.x - .8) < 1.75) house(h, q, .62, 1.); else U(h, max(abs(q.x - .8) - 1.6, .1), WALL, q); q = ry(p - vec3(2.35, -.12, .2), -14.); q /= .8; if (abs(q.x + .8) < .85) house(h, q, .62 * .8, 3.); else U(h, max(abs(q.x + .8) - .75, .1) * .8, WALL, q); }
  { vec3 q = p - vec3(-.55, 1.2, -3.6); U(h, box(q, vec3(.42, 1.5, .42), .02), WALL, q); vec2 r = vec2(max(abs(q.x), abs(q.z)), q.y - 1.5); U(h, max(dot(r - vec2(0, 1.7), normalize(vec2(1.7, .52))), -r.y) * .9, WOOD, q.yxz); U(h, box(q - vec3(0, .9, .43), vec3(.11, .2, .03), .02), LAMP, q); }
  for (int i = 0; i < 9; i++) { float t = float(i); vec3 b = vec3(-6.4 + t * 1.55, 0., -4.4 + 1.5 * sin(t * 2.3)); b.y = gnd(b.xz) - .1; pine(h, p - b, 1.15 + .35 * sin(t * 1.7)); } pine(h, p - vec3(6.3, -.1, 1.7), 1.45); pine(h, p - vec3(-1.6, -.2, 1.3), .85); pine(h, p - vec3(-3.1, -.1, .2), 1.15); pine(h, p - vec3(6.4, 0., -.8), 1.7);
  { vec3 f = p - vec3(1.35, g + .22, 2.6); f.x -= clamp(floor(f.x / .34 + .5), -4., 4.) * .34; U(h, box(f, vec3(.03, .26, .03), .01), OAK, f.yxz); vec3 r = p - vec3(1.35, g + .28, 2.6); r.y = abs(r.y) - .08; U(h, box(r, vec3(1.45, .024, .02), .01) * .8, OAK, r); }
}` },
  // Đêm bão: Kraken trồi lên quấn con thuyền, sấm rạch trời
  banner_sea_monsters: { wide: CAM('vec3(0., 1.35, 9.2)', 'vec3(0., 1.95, 0.)', '2.2'), tall: CAM('vec3(4.4, 1.2, 9.8)', 'vec3(4.35, 2.0, 0.)', '1.75'), code: `${SKY}${GALLEON}
#define HASSEA
#define NL 3
#define FOGA 9.
#define FOGK .05
const vec3 KEYD = normalize(vec3(-.30, .66, .55)), KEYC = vec3(.86, 1.06, 1.02), AMB = vec3(.42, .60, .68), RIMC = vec3(.36, .85, .78) * .75, FOGC = vec3(.12, .27, .29), SEA0 = vec3(.020, .085, .105), SEA1 = vec3(.045, .175, .19), SEA2 = vec3(.24, .50, .47);
float seaH(vec2 p) { return waves(p, 2.5) - .30; }
vec3 lamp(int i, out vec3 c) { c = i == 0 ? vec3(1., .52, .18) : vec3(1., .74, .16) * .8; return i == 0 ? vec3(2.6, 1.5, 1.4) : vec3(i == 1 ? 5.4 : 8.05, 4.1, -2.9); }
vec3 sky(vec3 d) { vec2 u = flat2(d); vec3 s = mix(vec3(.23, .45, .45), vec3(.035, .085, .12), smoothstep(-.02, .46, u.y)); s += vec3(.22, .42, .38) * exp(-length((u - vec2(.34, .22)) * vec2(1., 1.3)) * 4.5); s = puff(s, u + vec2(.1, .02), 2.7, .55, vec3(.055, .13, .165), vec3(.28, .48, .48), 3.); s = puff(s, u + vec2(.4, -.1), 4.6, .62, vec3(.035, .085, .115), vec3(.20, .37, .39), 9.);
  for (int i = 0; i < 2; i++) { float f = float(i); float x = u.x - (i == 0 ? .085 : .60) - .06 * (noise(vec3(u.y * 13., 1. + f * 5., 1.)) - .5) - .03 * (noise(vec3(u.y * 44., 2. + f, 1.)) - .5) - (i == 0 ? .10 : -.12) * (u.y - .2); float on = smoothstep(.05, .10, u.y) * smoothstep(.62, .44, u.y) * (i == 0 ? 1. : .6); s = mix(s, vec3(.93, 1., .94), smoothstep(.0052, .0028, abs(x)) * on); s += vec3(.36, .66, .60) * exp(-abs(x) * 28.) * on * .75; } return s; }
float tent(vec3 p, vec3 b, float len, float r0, float lean, float curl, float yaw, out vec3 q) {
  p -= b; p = ry(p, yaw); if (length(p - vec3(0, len * .4, 0)) > len * .9) { q = p; return length(p - vec3(0, len * .4, 0)) - len * .78; }
  float a = lean, best = 9.; vec2 c = vec2(0, -.6); float L = len / 18.; q = p;
  for (int i = 0; i < 18; i++) { float t = float(i) / 18.; a += curl * t * t * .32 - lean * .05; vec2 dr = vec2(sin(a), cos(a)); float s = clamp(dot(p.xy - c, dr), 0., L); vec2 m = c + dr * s; float r = r0 * pow(1. - (t + s / L / 18.), .75) + .015, k = length(vec3(p.xy - m, p.z)) - r;
    if (k < best) { best = k; q = vec3(float(i) * L + s, dot(p.xy - m, vec2(dr.y, -dr.x)), p.z) ; q.z = p.z; q.x += 0.; }
    c += dr * L; }
  return best; }
void tentacle(inout H h, vec3 p, vec3 b, float len, float r0, float lean, float curl, float yaw) { vec3 q; float d = tent(p, b, len, r0, lean, curl, yaw, q); if (d > .5) { U(h, d * .8, SKIN, q); return; }
  U(h, d * .8, SKIN, q); float r = r0 * pow(max(1. - q.x / len, 0.), .75) + .015, st = max(r * .85, .06); vec3 s = q; s.x = mod(q.x, st) - st * .5; s.z = abs(s.z) - r * .42; s.y -= r * .86 * sign(curl); U(h, (length(vec2(length(s.xz) - r * .20, s.y)) - r * .10) * .7, BONE, q); }

void solid(inout H h, vec3 p) {
  { vec3 m = p - vec3(2.75, .78, 1.2); m.x = -m.x; galleon(h, rz(ry(m, 22.), 12.) / 1.55, 1.55, 1.); }
  vec3 k = (p - vec3(6.75, 2.05, -5.2)) / 1.45; float hd = ell(k, vec3(2.35, 2.75, 1.7)); vec3 e = vec3(abs(k.x) - .92, k.y - 1.42, k.z - 1.40); hd = smin(hd, ell(rz(e - vec3(0, .24, .06), -16.), vec3(.66, .21, .44)), .42); hd += .05 * (fbm(k * 3.) - .5); { float r = abs(fract(k.x * 1.7 + .5) - .5); hd -= .035 * smoothstep(.2, .0, r) * smoothstep(2.0, 3., k.y + 1.); } U(h, hd, SKIN, k * .6); vec3 q = e - vec3(0, -.02, .12); if (hd < 1.) { U(h, ell(q, vec3(.31, .20, .24)) * .7, FIRE, q); U(h, ell(q - vec3(0, 0, .19), vec3(.040, .21, .12)) * .7, DARK, q); }
  tentacle(h, p, vec3(.95, 0., .9), 4.9, .40, .30, -2.0, 12.); tentacle(h, p, vec3(6.95, 0., 1.4), 5.2, .46, -.35, 2.1, -14.); tentacle(h, p, vec3(2.7, 0., -2.6), 6.0, .40, -.30, 1.7, 0.); tentacle(h, p, vec3(8.6, 0., -1.6), 5.6, .44, .15, -1.9, 8.); tentacle(h, p, vec3(-.2, 0., -2.2), 3.2, .27, .2, 2.4, 30.);
}` },
  // Hang kho báu
  banner_hidden_chart: { wide: CAM('vec3(.75, 1.75, 5.6)', 'vec3(.75, .90, 0.)', '2.1'), tall: CAM('vec3(-1.5, 1.85, 5.7)', 'vec3(-1.75, .85, 0.)', '1.75'), code: `
#define NL 2
#define FOGA 7.
#define FOGK .05
const vec3 KEYD = normalize(vec3(.35, .80, .48)), KEYC = vec3(1.02, .84, .62), AMB = vec3(.50, .47, .56), RIMC = vec3(.95, .62, .26) * .55, FOGC = vec3(.10, .15, .24);
vec3 lamp(int i, out vec3 c) { c = vec3(1., .58, .22) * (i == 0 ? 1.35 : .9); return i == 0 ? vec3(-1.15, 2.05, 1.2) : vec3(-4.9, 1.0, 1.4); }
vec3 sky(vec3 d) { vec2 u = d.xy / max(-d.z, .12); vec3 s = mix(vec3(.38, .56, .64), vec3(.08, .16, .28), smoothstep(-.06, .26, u.y)); s = mix(s, vec3(.96, .95, .84), smoothstep(.034, .030, length(u - vec2(.98, .10)))); if (u.y < -.055) s = mix(vec3(.07, .18, .26), vec3(.62, .76, .74), smoothstep(.10, .02, abs(u.x - .98)) * step(.5, fract(u.y * 60. + sin(u.x * 40.) * .3))); return s; }
float pile(vec2 p) { return .95 * exp(-dot(p - vec2(-4.1, -.9), p - vec2(-4.1, -.9)) * .55) + .55 * exp(-dot(p - vec2(-1.2, -1.0), p - vec2(-1.2, -1.0)) * .9) + .30 * exp(-dot(p - vec2(-3.0, 1.3), p - vec2(-3.0, 1.3)) * 1.1); }
void coins(inout H h, vec3 p, float base, float sz, float seed) { vec2 id = floor(p.xz / sz); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) { vec2 g = id + vec2(x, y) - step(fract(p.xz / sz), vec2(.5)); float r = hash(vec3(g, seed)), r2 = hash(vec3(g, seed + 5.)); vec2 c = (g + .5 + (vec2(r, r2) - .5) * .35) * sz; vec3 q = p - vec3(c.x, base + (r - .5) * .04, c.y); q = rz(rx(q, (r - .5) * 95.), (r2 - .5) * 95.); float d = cyly(q, sz * .10, sz * .56, .006); d = max(d, -(cyly(q - vec3(0, sz * .10, 0), .008, sz * .44, 0.))); U(h, d * .75, GOLD, q); } }
void solid(inout H h, vec3 p) {
  float pl = pile(p.xz), gr = .05 * fbm(vec3(p.xz * 1.6, 1.)); U(h, (p.y - gr) * .8, SAND, p); if (pl > .05) { float b = gr + pl * 1.0 - .06; if (p.y - b < .5) { U(h, (p.y - b) * .6, GOLD, p * 2.); coins(h, p, b + .03, .23, 1.); coins(h, p + vec3(.11, 0, .11), b + .06, .23, 9.); } else U(h, (p.y - b - .25) * .6, GOLD, p); }
  float cave = 5.6 - length(vec2(p.x * .52, p.y - .2)) + .9 * (fbm(p * .8) - .5) + .35 * fbm(p * 2.2); cave = min(cave, p.z + 5.5 + 1.1 * (fbm(p * .9) - .5)); U(h, cave * .55, ROCK, p);
  vec3 q = ry(p - vec3(-2.75, .62, -.35), -20.); if (length(q) < 2.2) { vec3 w = q; float i = floor(w.y / .22); U(h, max(box(q, vec3(.92, .46, .56), .03), -box(q - vec3(0, .3, 0), vec3(.84, .5, .48), .02)) + .006 * smoothstep(.06, .0, abs(fract(q.y / .23) - .5)), WOOD, q + i);
    vec3 b = q; b.x = abs(b.x); float sh = max(box(q, vec3(.96, .485, .59), .03), -box(q - vec3(0, .3, 0), vec3(.86, .6, .5), .02)); U(h, max(sh, min(min(abs(b.x - .62) - .07, abs(b.x - .92) - .06), min(abs(q.y - .43) - .045, abs(q.y + .42) - .06))), BRASS, q); U(h, box(q - vec3(0, .3, .6), vec3(.13, .17, .03), .02), BRASS, q); U(h, sph(q - vec3(0, .28, .64), .035), DARK, q);
    vec3 r = b - vec3(.62, 0, .6); r.y = abs(abs(r.y) - .15) - .13; U(h, sph(r, .024), BRASS, r);
    vec3 l = rx(q - vec3(0, .46, -.56), -62.); l.z -= .56; float ar = length(vec2(l.y, l.z)) - .56; float lid = max(max(max(ar, -(ar + .07)), abs(l.x) - .92), -l.y); U(h, lid * .8, WOOD, l); vec3 lb = l; lb.x = abs(lb.x); U(h, max(max(max(ar - .03, -(ar + .09)), -l.y - .02), min(abs(lb.x - .62) - .07, abs(lb.x - .9) - .05)) * .8, BRASS, l);
    float m = .40 + .24 * exp(-dot(q.xz, q.xz) * 2.); if (max(abs(q.x) - .83, abs(q.z) - .47) < .08 && q.y < 1.) { H c = H(9., 0., q); U(c, (q.y - m) * .6, GOLD, q * 2.); coins(c, q, m + .03, .20, 3.); coins(c, q + vec3(.1, 0, .1), m + .06, .20, 7.); c.d = max(c.d, max(abs(q.x) - .84, abs(q.z) - .48)); U(h, c.d, c.m, c.q); } }
  else U(h, length(q) - 2., WOOD, q);
  vec3 a = ry(p - vec3(-.55, .16, 1.75), 24.); a = rx(a, 9.); float z = a.y - .05 * sin(a.x * 3.2 + .5) - .22 * smoothstep(.75, 1.15, abs(a.x)) * smoothstep(.75, 1.15, abs(a.x)); float s = bx2(a.xz, vec2(1.12, .74), .03) + .05 * (fbm(vec3(a.xz * 7., 0)) - .5); if (abs(a.y) < .6) { U(h, ext(s, z, .016, .01) * .7, PAPER, a.xzy); float n = fbm(vec3(a.xz * 1.9, 4.)); U(h, ext(max(abs(n - .5) * .3 - .008, s + .08), z - .014, .008, 0.) * .4, INK, a);
    vec2 v = a.xz; v.y -= .2 * sin(v.x * 3.4); U(h, ext(max(abs(v.y) - .02, max(abs(fract(v.x * 5.) - .5) / 5. - .055, abs(v.x + .15) - .55)), z - .014, .009, 0.) * .5, INK, a); vec2 x = abs(a.xz - vec2(.62, .22)); U(h, ext(seg(x, vec2(0), vec2(.12, .12)) - .03, z - .014, .012, .004) * .6, RED, a); }
  vec3 c = p - vec3(.72, .13, 2.1); U(h, cyly(c, .055, .27, .02), BRASS, c); U(h, tory(c - vec3(0, .06, 0), .25, .035), BRASS, c); U(h, cyly(c - vec3(0, .06, 0), .01, .225, 0.), PAPER, c.xzy); vec3 n = ry(c - vec3(0, .085, 0), 35.); U(h, max(abs(n.z) - .035 * (1. - abs(n.x) / .19), abs(n.y) - .008) * .8, n.x > 0. ? RED : STEEL, n);
  vec3 g = p - vec3(-1.15, 2.05, 1.2); U(h, max(sph(g * vec3(1., .75, 1.), .10), -9.) * .7, LAMP, g); vec3 k = g; float t = floor(atan(k.z, k.x) / (PI / 3.) + .5) * PI / 3.; k.xz -= .17 * vec2(cos(t), sin(t)); U(h, cyly(k, .2, .012, 0.), BRASS, k); vec3 y = g; y.y = abs(y.y) - .21; U(h, cyly(y, .025, .2, .01), BRASS, g); U(h, conx((g - vec3(0, .29, 0)).yxz, .06, .17, .04, .01), BRASS, g); U(h, cap(g, vec3(0, .35, 0), vec3(0, 3., 0), .018), ROPE, g);
  vec3 f = p - vec3(-4.9, .95, 1.4); U(h, cyly(f + vec3(0, .35, 0), .32, .07, .01), BONE, f); U(h, ell(f - vec3(0, .08, 0), vec3(.035, .09, .035)), LAMP, f); 
  { vec3 k = p - vec3(-4.35, .62, .75); k = rz(ry(k, 40.), 18.); cutlass(h, k / .85, RGOLD); } { vec3 k = p - vec3(-1.65, .42, 1.05); k.y += .02; crown(h, rx(rz(k, 14.), -14.), .52, RGOLD, RED); }
  for (int i = 0; i < 5; i++) { float t = float(i); vec3 g = p - vec3(-3.7 + t * .62, .42 + .16 * sin(t * 2.), 1.28 + .16 * cos(t * 3.)); g = rx(rz(g, t * 40.), 24.); gem(h, g, .125, i % 3 == 0 ? RED : i % 3 == 1 ? SAPH : TEAL); }
}` },
  // Cảng đêm hội
  banner_silver_port: { wide: CAM('vec3(0., 1.5, 10.)', 'vec3(0., 2.35, 0.)', '2.35'), tall: CAM('vec3(-4.6, 1.45, 9.6)', 'vec3(-4.75, 2.15, 0.)', '1.85'), code: `${SKY}${GALLEON}
#define HASSEA
#define NL 4
#define FOGA 9.
#define FOGK .05
const vec3 KEYD = normalize(vec3(-.3, .8, .55)), KEYC = vec3(.80, .78, 1.0), AMB = vec3(.46, .46, .72), RIMC = vec3(.70, .50, .75) * .45, FOGC = vec3(.22, .17, .28), SEA0 = vec3(.045, .055, .12), SEA1 = vec3(.095, .105, .19), SEA2 = vec3(.34, .30, .40);
float seaH(vec2 p) { return .10 * waves(p * 1.6, 1.); }
vec3 lamp(int i, out vec3 c) { c = vec3(1., .60, .24) * 1.15; return vec3(i == 0 ? -8.2 : i == 1 ? -4.6 : i == 2 ? 4.6 : 8.2, 2.5, .3); }
void bloom(inout vec3 s, vec2 u, vec2 c, float r, vec3 col, float seed) { vec2 q = u - c; float l = length(q) / r, a = atan(q.y, q.x) / (2. * PI) * 26. + seed, id = floor(a), k = hash(vec3(id, seed, 3.)), rr = .72 + .28 * k, f = abs(fract(a) - .5); float ray = smoothstep(.16, .05, f * l * 1.6) * smoothstep(.12, .3, l) * smoothstep(rr, rr - .05, l); s = mix(s, mix(vec3(1., .96, .82), col, smoothstep(.2, .7, l)), ray * .92); s = mix(s, vec3(1., .97, .86), smoothstep(.055, .035, length(vec2(l - rr, f * l * 1.1)))); s += col * exp(-l * 2.4) * .28; }
vec3 sky(vec3 d) { vec2 u = flat2(d); vec3 s = mix(vec3(.40, .26, .34), vec3(.075, .07, .17), smoothstep(-.02, .34, u.y)); vec2 st = floor(u * 210.); s += .6 * step(.9968, hash(vec3(st, 5.))) * smoothstep(.12, .3, u.y); s = puff(s, u, 3.2, .63, vec3(.13, .11, .23), vec3(.50, .36, .46), 4.); if (d.z > 0.) return s;
  bloom(s, u, vec2(-.56, .40), .17, vec3(1., .72, .30), 1.); bloom(s, u, vec2(.60, .43), .15, vec3(.36, .86, .78), 4.); bloom(s, u, vec2(.36, .33), .105, vec3(.95, .34, .34), 8.); bloom(s, u, vec2(-.33, .37), .085, vec3(.66, .52, .95), 12.); return s; }
void house(inout H h, vec3 p, float k, float side) { // một dãy nhà, ô rộng 1.55
  float id = floor(p.x / 1.55), r = hash(vec3(id, side, 2.)), r2 = hash(vec3(id, side, 7.)); vec3 q = p - vec3((id + .5) * 1.55, 0, 0); float H0 = 1.15 + 1.25 * r; vec3 b = q - vec3(0, H0 * .5, 0); float w = .66; U(h, box(b, vec3(w, H0 * .5, .8), .02) * k, WALL, q); float rf = H0 + .75 + .3 * r2; vec2 a = vec2(abs(q.x), q.y); vec2 n = normalize(vec2(rf - H0, w + .14)); float dd = max(dot(a - vec2(0, rf), n), H0 - .05 - a.y); U(h, max(dd, abs(q.z) - .9) * k * .8, WOOD, q.yxz); U(h, max(dd + .10, abs(q.z) - .92) * k * .8, WALL, q);
  vec3 f = q; f.x = abs(f.x); vec3 t = b; t.z = abs(t.z) - .8; U(h, min(box(vec3(abs(b.x) - w, b.y, t.z), vec3(.045, H0 * .5, .03), .005), box(vec3(b.x, abs(b.y) - H0 * .24, t.z), vec3(w, .035, .03), .005)) * k, WOOD, b);
  vec3 v = q - vec3(0, .45, .8); v.x = abs(v.x) - .32; float row = clamp(floor(v.y / .62 + .5), 0., floor((H0 - .3) / .62)); v.y -= row * .62; float on = hash(vec3(id * 3. + row, side, step(0., q.x))); U(h, box(v, vec3(.13, .17, .025), .01) * k, on > .28 ? LAMP : DARK, vec3(0)); U(h, min(box(v, vec3(.012, .18, .04), 0.), box(v, vec3(.14, .012, .04), 0.)) * k, WOOD, v); }

void solid(inout H h, vec3 p) {
  vec3 a = p; a.x = abs(a.x); float sd = sign(p.x); vec3 q = vec3(a.x - 2.7 - .25 * max(-a.z - 1., 0.) * 0., a.y - .5, a.z + 2.2); if (q.x > -1.5) { U(h, box(p - vec3(sd * 8.9, .1, -2.4), vec3(5.9, .42, 1.9), .04), ROCK, p); if (a.x > 2.9) house(h, vec3(a.x, p.y - .5, p.z + 2.6), .62, sd); else U(h, max(3.05 - a.x, .1), WALL, p); }
  { float z = p.z + 9.; if (z > 1.6) U(h, max(z - 1.2, .4), WALL, p); else house(h, vec3(p.x + 40., p.y - .1, z), .6, 5.); }
  vec3 s = a - vec3(3.1, 0., -.35); s.x -= clamp(floor(s.x / 1.3 + .5), 0., 5.) * 1.3; U(h, cyly(s, .85, .06, .02), OAK, s.yxz); 
  for (int i = 0; i < 2; i++) { float z0 = i == 0 ? .3 : -1.9, sp = 4.3; float x = p.x + (i == 0 ? 0. : 2.1); float u = fract(x / sp) - .5; float y = (i == 0 ? 3.72 : 3.45) + .62 * u * u * 4. * .75 - .15; vec3 r = vec3(0, p.y - y, p.z - z0); U(h, (length(r.yz) - .012) * .6, ROPE, p); float st = sp / 6.; vec3 l = vec3(mod(p.x + (i == 0 ? 0. : 2.1), st) - st * .5, p.y - y + .17, p.z - z0); U(h, ell(l, vec3(.115, .13, .115)) * .6, LAMP, l); vec3 c = l; c.y = abs(c.y) - .13; U(h, cyly(c, .018, .06, .005) * .6, BRASS, c); }
  galleon(h, ry(p - vec3(-6.1, .42, 2.2), 12.) / 1.05, 1.05, .6); vec3 m = p - vec3(6.2, .42, 2.0); m.x = -m.x; galleon(h, ry(m, 14.) / 1.1, 1.1, .6);
  { vec3 b = vec3(abs(p.x) - 3.35, p.y - .66, p.z + .55); cask(h, b / .24, .95, .62, OAK, IRON); b.x -= .36; cask(h, b / .24, .95, .62, OAK, IRON); U(h, box(b - vec3(.42, -.02, .05), vec3(.18, .18, .18), .02), WOOD, b); }
}` },
  // Tủ hàng của thuyền trưởng: ba ngăn sáng đèn, mỗi ngăn một món trang bị
  banner_shop: { wide: CAM('vec3(1.25, 2.0, 7.2)', 'vec3(1.05, 1.92, 0.)', '2.75'), tall: CAM('vec3(-1.1, 2.0, 7.2)', 'vec3(-1.5, 1.95, 0.)', '2.25'), code: `
#define NL 3
#define FOGA 20.
#define FOGK .03
const vec3 KEYD = normalize(vec3(-.42, .66, .62)), KEYC = vec3(1.02, .90, .72), AMB = vec3(.50, .46, .54), RIMC = vec3(1., .66, .30) * .4, FOGC = vec3(.12, .09, .09);
vec3 lamp(int i, out vec3 c) { c = vec3(1., .66, .32) * (i == 1 ? .75 : .55); return i == 0 ? vec3(-3.3, 2.75, 1.2) : i == 1 ? vec3(-1.45, 3.05, 1.5) : vec3(.35, 2.6, 1.3); }
vec3 sky(vec3 d) { return vec3(.10, .07, .07); }
void card(inout H h, vec3 p, float m, float g) { U(h, box(p, vec3(.27, .39, .022), .02), BONE, p); U(h, ext(bx2(p.xy, vec2(.235, .355), .02), p.z - .02, .012, .004), m, p); U(h, ext(abs(bx2(p.xy, vec2(.20, .32), .02)) - .010, p.z - .034, .012, .004), RGOLD, p); U(h, roof(star2(p.xy, 4., .17, .05), p.z - .03, .5, .05), g, p); U(h, roof(star2(rot(45.) * p.xy, 4., .11, .045), p.z - .03, .5, .04), RGOLD, p); }
void hat(inout H h, vec3 q) { float r = length(q.xz), br = .035 + .16 * smoothstep(.16, .42, r) * (.62 + .38 * cos(3. * atan(q.x, q.z))); U(h, max(abs(q.y + .08 - br) - .024, r - .39) * .6, NAVY, q); U(h, max(abs(q.y + .08 - br) - .034, abs(r - .385) - .022) * .6, RGOLD, q); U(h, ell(q - vec3(0, .03, 0), vec3(.22, .20, .21)) * .9, NAVY, q); U(h, ext(abs(length(q.xz) - .215) - .018, q.y + .015, .03, .01), RGOLD, q); U(h, ell(q - vec3(.0, .07, .22), vec3(.05, .05, .03)), RED, q); U(h, bez(q, vec3(.12, .1, .1), vec3(.45, .42, .0), vec3(.55, .12, -.15), .05, .02), WHITE, q); }
void solid(inout H h, vec3 p) {
  U(h, p.z + 1.0 + .012 * smoothstep(.05, .0, abs(fract(p.x / .52) - .5) - .46), ENAMEL, p.yxz); U(h, box(p - vec3(0, .46, -.95), vec3(40., .05, .10), .02), OAK, p); U(h, box(p - vec3(0, .2, -1.), vec3(40., .24, .06), .01), WOOD, p); U(h, p.y + .02 + .012 * smoothstep(.46, .5, abs(fract(p.z / .5) - .5)), WOOD, p);
  { vec3 q = p - vec3(-1.5, 0, 0); vec3 a = vec3(abs(q.x), q.yz); if (a.x < 3.2) { U(h, box(a - vec3(2.72, 1.75, -.2), vec3(.13, 1.75, .72), .03), OAK, a.yxz); U(h, box(a - vec3(.92, 1.75, -.2), vec3(.08, 1.6, .68), .02), OAK, a.yxz); U(h, box(q - vec3(0, 3.42, -.15), vec3(2.95, .14, .82), .04), OAK, q); U(h, box(q - vec3(0, 3.60, -.12), vec3(3.08, .06, .90), .03), RGOLD, q);
      U(h, box(q - vec3(0, .55, -.2), vec3(2.65, .06, .68), .02), OAK, q); U(h, box(q - vec3(0, 2.02, -.2), vec3(2.65, .055, .66), .02), OAK, q); U(h, box(q - vec3(0, 2.02, .465), vec3(2.65, .035, .02), .01), RGOLD, q); U(h, box(q - vec3(0, .55, .485), vec3(2.65, .035, .02), .01), RGOLD, q); U(h, box(q - vec3(0, .25, -.1), vec3(2.72, .25, .66), .02), WOOD, q); { vec3 b = q; b.x -= clamp(floor(b.x / 1.8 + .5), -1., 1.) * 1.8; U(h, ext(abs(bx2(b.xy - vec2(0, .26), vec2(.70, .14), .02)) - .014, b.z - .57, .02, .01), RGOLD, b); U(h, torz(b - vec3(0, .24, .60), .07, .02), RGOLD, b); }
      U(h, box(q - vec3(0, 1.9, -.86), vec3(2.65, 1.5, .05), .01), FELT, q); vec3 c = a - vec3(2.72, 3.42, .70); U(h, roof(star2(c.xy, 8., .17, .10), c.z, .7, .07), RGOLD, c); U(h, ell(c - vec3(0, 0, .06), vec3(.05, .05, .04)), SAPH, c); crown(h, q - vec3(0, 3.80, .55), .75, RGOLD, SAPH); } else U(h, max(a.x - 3.0, .1), OAK, a); }
  { vec3 q = p - vec3(-3.3, 2.30, .1); hat(h, ry(rx(q / 1.35, 8.), -20.)); q = p - vec3(-1.5, 2.64, .05); for (int i = 0; i < 3; i++) { float t = float(i) - 1.; card(h, rz(q - vec3(t * .36, -.07 * t * t, .08 - .06 * abs(t)), -t * 15.) / 1.22, i == 0 ? TEAL : i == 1 ? RED : NAVY, i == 1 ? RGOLD : SILVER); } }
  { vec3 q = p - vec3(.3, 2.70, .0); U(h, torz(q, .42, .055), OAK, q.zxy); U(h, torz(q - vec3(0, 0, .05), .42, .02), RGOLD, q); U(h, cylz(q, .07, .13, .02), RGOLD, q); vec2 f = fold(q.xy, 8.); U(h, cap(vec3(f, q.z), vec3(0, .1, 0), vec3(0, .60, 0), .032), OAK, vec3(f.y, f.x, q.z)); U(h, ell(vec3(f, q.z) - vec3(0, .63, 0), vec3(.045, .075, .045)), RGOLD, q); }
  { vec3 q = p - vec3(-1.5, .98, .05); q = ry(q, -10.); U(h, max(box(q, vec3(.62, .30, .38), .03), -box(q - vec3(0, .2, 0), vec3(.55, .34, .31), .02)), WOOD, q); vec3 b = vec3(abs(q.x), q.yz); U(h, max(max(box(q, vec3(.65, .325, .41), .03), -box(q - vec3(0, .2, 0), vec3(.56, .5, .33), .02)), min(min(abs(b.x - .40) - .05, abs(b.x - .62) - .045), min(abs(q.y - .29) - .035, abs(q.y + .28) - .045))), RGOLD, q); U(h, box(q - vec3(0, .20, .41), vec3(.09, .12, .025), .02), RGOLD, q);
    vec3 l = rx(q - vec3(0, .31, -.38), -64.); l.z -= .38; float ar = length(l.yz) - .38; U(h, max(max(max(ar, -(ar + .05)), abs(l.x) - .62), -l.y) * .8, WOOD, l); U(h, max(max(max(ar - .02, -(ar + .06)), -l.y - .02), min(abs(abs(l.x) - .40) - .05, abs(abs(l.x) - .61) - .035)) * .8, RGOLD, l); float m = .22 + .16 * exp(-dot(q.xz, q.xz) * 5.); if (max(abs(q.x) - .55, abs(q.z) - .31) < .06) { U(h, max((q.y - m) * .6, max(abs(q.x) - .55, abs(q.z) - .31)), RGOLD, q * 2.); vec2 id = floor(q.xz / .15) + .5; vec3 k = q - vec3(id.x * .15, m + .02, id.y * .15); k = rx(k, 50. * (hash(vec3(id, 1.)) - .5)); U(h, max(cyly(k, .014, .068, .004) * .7, max(abs(q.x) - .56, abs(q.z) - .32)), RGOLD, k); }
    gem(h, rx(q - vec3(.24, .46, .12), 20.), .15, SAPH); gem(h, rx(q - vec3(-.22, .47, .10), 20.), .13, RED); }
  { vec3 q = p - vec3(-3.3, 1.02, .1); U(h, cyly(q + vec3(0, .33, 0), .05, .34, .02), OAK, q); U(h, cyly(q + vec3(0, .27, 0), .02, .30, .01), RGOLD, q); gem(h, rx(q - vec3(0, .12, 0), 14.), .40, SAPH); }
  { vec3 q = p - vec3(.3, 1.06, .1); q = ry(q, 24.); vec3 c = rz(q - vec3(0, .02, .05), 24.); U(h, cylx(c + vec3(.34, 0, 0), .20, .17, .02), RGOLD, c); U(h, cylx(c, .24, .135, .02), LEATHER, c); U(h, cylx(c - vec3(.36, 0, 0), .18, .11, .02), RGOLD, c); U(h, torx(c + vec3(.54, 0, 0), .15, .03), RGOLD, c); U(h, torx(c - vec3(.17, 0, 0), .125, .025), RGOLD, c); U(h, cap(q, vec3(-.05, -.1, 0), vec3(-.26, -.45, .2), .03), OAK, q); U(h, cap(q, vec3(.0, -.1, 0), vec3(.24, -.45, .2), .03), OAK, q); U(h, cap(q, vec3(0, -.1, 0), vec3(0, -.45, -.24), .03), OAK, q); }
  { vec3 q = p - vec3(-4.75, 1.8, .55); float f = .07 * sin(q.x * 22. + .5 * sin(q.y * 2.)); U(h, box(q - vec3(.0, 0, f), vec3(.42 - .10 * smoothstep(-1.4, -.4, q.y) * smoothstep(.6, -.4, q.y), 2.2, .06), .03) * .55, FELT, q); q.y += .45; U(h, box(q - vec3(0, 0, .02), vec3(.36, .06, .16), .04), RGOLD, q); }
  for (int i = 0; i < 3; i++) { vec3 lc, lp = lamp(i, lc); vec3 g = p - lp; U(h, ell(g, vec3(.09, .12, .09)) * .8, LAMP, g); vec3 y = g; y.y = abs(y.y) - .17; U(h, cyly(y, .02, .13, .01), RGOLD, g); vec3 k = g; float t = floor(atan(k.z, k.x) / (PI / 3.) + .5) * PI / 3.; k.xz -= .115 * vec2(cos(t), sin(t)); U(h, cyly(k, .16, .010, 0.), RGOLD, k); U(h, cap(g, vec3(0, .18, 0), vec3(0, 3., 0), .012), ROPE, g); }
}` },
};

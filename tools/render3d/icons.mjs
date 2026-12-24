/** Hình 3D của từng lá đặt trước tàu. kind: 0 bẫy, 1 vũ khí, 2 trang bị luôn có tác dụng, 3 lá dùng một lần. p là toạ độ, h gom các khối. */
export const PLATE = `
float shape(vec2 p) {
  if (KIND == 0) { vec2 q = abs(p); return (q.x + q.y - .92) * .7071 + length(max(q - .9, 0.)) * 0. - .02; }
  if (KIND == 1) return length(p) - .92;
  if (KIND == 2) return poly13(vec2(abs(p.x), p.y), vec2(-.1, .9), vec2(.0, .9), vec2(.36, .8), vec2(.78, .74), vec2(.82, .72), vec2(.82, .1), vec2(.76, -.18), vec2(.62, -.46), vec2(.42, -.68), vec2(.2, -.84), vec2(0., -.94), vec2(-.1, -.94), vec2(-.1, 0.)) - .015;
  return bx2(p, vec2(.86), .2);
}
void plate(inout H h, vec3 p) {
  float s = shape(p.xy);
  U(h, ext(abs(s + .055) - .055, p.z + .02, .11, .045), RIM, p);
  U(h, ext(s + .06, p.z + .1, .1, .0), ENAMEL, p);
}`;
const P = (z = 0.42) => `vec3 o = p - vec3(0, 0, ${z.toFixed(2)}), q;`;
export const ICONS = {
  // ---------- bẫy ----------
  stockade: [0, `${P(0.2)} o *= 1.12; float b = 9.; for (int i = -2; i < 3; i++) b = min(b, cyly(o - vec3(float(i) * .19, 0, 0), .44, .042, .01));
    U(h, b / 1.12, STEEL, o); vec3 a = o; a.y = abs(a.y) - .43; U(h, box(a, vec3(.52, .085, .1), .03) / 1.12, OAK, a);
    a.x = abs(a.x) - .4; U(h, sph(a - vec3(0, 0, .1), .034) / 1.12, IRON, a);
    vec3 k = o - vec3(0, -.04, .16); U(h, box(k, vec3(.19, .155, .075), .04) / 1.12, BRASS, k); U(h, max(torz(k - vec3(0, .15, 0), .115, .034), -k.y + .1) / 1.12, SILVER, k);
    U(h, min(cylz(k - vec3(0, .02, .07), .02, .038, 0.), box(k - vec3(0, -.05, .07), vec3(.016, .055, .02), 0.)) / 1.12, DARK, k);`],
  powder_keg: [0, `${P(0.36)} q = rx(rz(o + vec3(0, .06, 0), -10.), 24.); cask(h, q, .40, .40, WOOD, IRON);
    U(h, cyly(q - vec3(0, .385, 0), .02, .3, .01), OAK, q.zyx);
    for (int i = 0; i < 7; i++) { float t = float(i) * 6.2832 / 7. + .5; vec3 e = vec3(cos(t), i % 2 == 0 ? .16 : -.18, sin(t)); vec3 s = vec3(e.x * .36, e.y, e.z * .36); U(h, cap(q, s, s * vec3(1.4, 1.1, 1.4), .05), BRASS, q); U(h, sph(q - s * vec3(1.42, 1.1, 1.42), .066), BRASS, q); }
    U(h, cyly(q - vec3(0, .43, 0), .05, .075, .02), IRON, q); U(h, cap(q, vec3(0, .45, 0), vec3(.07, .58, .02), .026), ROPE, q); U(h, cap(q, vec3(.07, .58, .02), vec3(.17, .64, .04), .026), ROPE, q);
    vec3 s = q - vec3(.2, .67, .05); float st = length(s) * (1. - .35 * cos(atan(s.y, s.x) * 7.)); U(h, (st - .085) * .6, FIRE, s);`],
  sm_bait: [0, `${P(0.24)} o -= vec3(.02, -.02, 0); float d = cap(o, vec3(.12, .42, 0), vec3(.12, -.14, 0), .055); vec3 a = o - vec3(-.09, -.14, 0); d = min(d, max(torz(a, .21, .055), a.y)); d = min(d, cap(o, vec3(-.3, -.14, 0), vec3(-.3, .0, 0), .05));
    U(h, d, STEEL, o); U(h, ext(poly3(o.xy, vec2(-.3, .19), vec2(-.4, -.04), vec2(-.16, -.02)), o.z, .05, .03), STEEL, o);
    U(h, torz(o - vec3(.12, .51, 0), .085, .035), BRASS, o); U(h, cap(o, vec3(.12, .6, 0), vec3(.3, .72, 0), .028), ROPE, o);
    vec3 f = rz(o - vec3(.17, -.17, .17), 28.); float b = ell(f, vec3(.31, .15, .1)); b = smin(b, ext(poly4(f.xy, vec2(.22, 0.), vec2(.46, .17), vec2(.4, 0.), vec2(.46, -.17)), f.z, .03, .02), .06); U(h, b * .9, BRASS, f); U(h, sph(f - vec3(-.17, .035, .078), .034), DARK, f); U(h, ext(poly3(f.xy, vec2(-.08, .1), vec2(.12, .1), vec2(.08, .25)), f.z, .025, .015), RED, f);`],
  vos_bounty: [0, `${P(0.24)} U(h, cyly(o + vec3(.36, .02, 0), .64, .042, .02), OAK, o.yxz); U(h, sph(o - vec3(-.36, .64, 0), .075), BRASS, o);
    float w = .055 * sin(o.x * 9. + 1.); vec3 f = o - vec3(.08, .2, w); float s = bx2(f.xy - vec2(0, .03 * sin(f.x * 7.)), vec2(.4, .29), .02); s = max(s, -(length(f.xy - vec2(.44, -.02)) - .1)); U(h, ext(s, f.z, .025, .02) * .8, BLACK, f);
    vec3 k = f - vec3(-.03, .05, .04); float b = smin(ell(k, vec3(.15, .135, .05)), box(k + vec3(0, .12, 0), vec3(.075, .06, .035), .02), .05);
    vec3 e = vec3(abs(k.x) - .06, k.y + .01, k.z); b = max(b, -(length(e.xy) - .038)); U(h, b * .8, BONE, k);
    vec3 c = f - vec3(-.03, -.15, .035); c.x = abs(c.x); U(h, min(cap(c, vec3(0), vec3(.17, .07, 0), .026), cap(c, vec3(0), vec3(.17, -.07, 0), .026)) * .8, BONE, c);`],
  vos_rattlesnake: [0, `${P(0.2)} q = rz(o, -8.); float y = q.y + .3, i = clamp(floor(y / .2 + .5), 0., 3.); vec3 b = vec3(q.x - .03 * sin(i * 5.), y - i * .2, q.z); U(h, box(b, vec3(.5, .093, .09), .025), WOOD, b + i);
    U(h, max(ell(q - vec3(.14, .1, .1), vec3(.23, .19, .12)), -9.), DARK, q);
    for (int k = 0; k < 7; k++) { float t = float(k); vec2 c = vec2(-.3 + .2 * mod(t, 4.) + .09 * floor(t / 4.), k < 4 ? -.24 + .05 * sin(t * 3.) : .0 + .13 * sin(t * 2.)); float r = .1 + .035 * sin(t * 4. + 1.); vec3 e = q - vec3(c, .09);
      float a = atan(e.y, e.x), l = length(e.xy), z = e.z; float s = max((l - mix(r * 1.25, r * .55, clamp(z / (r * 1.7), 0., 1.)) - .008 * cos(a * 9.)) * .75, abs(z - r * .8) - r * .85); s = max(s, -(length(e - vec3(0, 0, r * 1.75)) - r * .52)); U(h, s, BONE, e); U(h, sph(e - vec3(0, 0, r * 1.25), r * .3), FIRE, e); }
    vec3 g = q - vec3(.36, .3, .14); U(h, smin(sph(g + vec3(0, .06, 0), .1), cap(g, vec3(0), vec3(0, .15, 0), .012), .12), GLASS, g);`],
  // ---------- vũ khí ----------
  frontier_six: [1, `${P(0.4)} q = rx(ry(rz(o, 14.), 38.), 14.); vec3 a = q - vec3(0, .1, 0); a.z = abs(a.z) - .19; barrel(h, a, .60, .17, BRASS);
    U(h, box(q - vec3(-.08, -.16, 0), vec3(.56, .1, .32), .03), WOOD, q); U(h, box(q - vec3(-.42, -.02, 0), vec3(.13, .12, .34), .03), WOOD, q.zxy); vec3 w = q - vec3(-.1, -.3, 0); w.x = abs(w.x) - .32; w.z = abs(w.z) - .34; wheel(h, w, .14);`],
  // Một thanh katana rút trần chéo mặt gỗ: lưỡi cong đánh bóng có đường tôi thép, kiếm cách đồng chạm, chuôi quấn lụa đỏ
  twin_iron: [1, `${P(0.36)} q = rz(o - vec3(.035, .03, 0), 46.); q.x += .02; vec3 b = q; b.y -= .115 * (b.x + .3) * (b.x + .3) * step(-.3, b.x); b = rx(b, -30.);
      float w = mix(.072, .058, smoothstep(-.3, .95, b.x)); float e = max(abs(b.y) - w, abs(b.x - .36) - .66); e = max(e, dot(b.xy - vec2(.90, -.06), normalize(vec2(1., -1.15))) + .5 * max(b.y, 0.) * step(.8, b.x) * 0.);
      float bev = smoothstep(-w, w * .4, b.y); U(h, ext(e, b.z, mix(.005, .036, bev), .003) * .7, SILVER, b * .03 + vec3(.31, .12, .2));
      float ham = b.y + w * .34 + .006 * sin(b.x * 23.) + .004 * sin(b.x * 51. + 1.); U(h, ext(max(abs(ham) - .0032, max(b.x - .9, -b.x - .2)), b.z, mix(.005, .036, bev) + .002, .001) * .65, BONE, b);
      U(h, box(q - vec3(-.27, .0, 0), vec3(.05, .082, .06), .02), GOLD, q);
      vec3 g = q - vec3(-.335, 0, 0); g = ry(g, 24.); float gr = length(g.yz) - .175 - .014 * cos(atan(g.y, g.z) * 4.); U(h, ext(gr, g.x, .024, .014) * .8, BRASS, g.zyx); U(h, torx(g, .158, .016), GOLD, g);
      vec3 k = q - vec3(-.645, -.004, 0); k.y += .10 * k.x * k.x; float r0 = .068 + .006 * cos(k.x * 6.); U(h, cylx(k, .275, r0, .03) * .85, BONE, k);
      float a = atan(k.y, k.z), t = k.x * 21.; float cr = min(abs(fract((t + a) / PI) - .5), abs(fract((t - a) / PI) - .5)); U(h, (cylx(k, .275, r0 + .018, .02) + max(cr - .27, 0.) * .16) * .6, RED, k);
      U(h, cylx(q - vec3(-.385, .0, 0), .028, .082, .012), GOLD, q); U(h, ell(q - vec3(-.935, -.012, 0), vec3(.05, .09, .082)), GOLD, q);`],
  long_repeater: [1, `${P(0.38)} q = rx(ry(rz(o, 10.), 34.), 12.); barrel(h, q - vec3(.04, .16, 0), .66, .2, IRON);
    vec3 a = q; a.z = abs(a.z) - .2; U(h, ext(poly6(a.xy, vec2(-.56, -.24), vec2(-.56, -.06), vec2(-.3, .02), vec2(-.05, .16), vec2(.34, .16), vec2(.34, -.24)), a.z, .05, .02), WOOD, a); U(h, box(q - vec3(-.1, -.2, 0), vec3(.44, .05, .2), .02), WOOD, q);
    vec3 w = q - vec3(-.1, -.3, 0); w.x = abs(w.x) - .32; w.z = abs(w.z) - .32; wheel(h, w, .17); U(h, cylz(q - vec3(.05, .14, 0), .28, .05, .02), BRASS, q);`],
  cavalry_carbine: [1, `${P(0.4)} q = rx(ry(rz(o - vec3(0, .1, 0), 22.), 32.), 10.); barrel(h, q, .66, .165, BRONZE); U(h, cap(q, vec3(-.76, 0, 0), vec3(-.96, -.1, 0), .035), IRON, q);
    vec3 b = ry(o, 20.); vec3 y = b - vec3(0, -.1, 0); y.z = abs(y.z) - .17; U(h, box(y, vec3(.05, .17, .03), .02), IRON, y); U(h, cylz(b - vec3(0, .02, 0), .22, .06, .02), BRASS, b); U(h, cyly(b - vec3(0, -.34, 0), .1, .06, .01), IRON, b);
    vec3 r = b; r.y -= .16 * r.x * r.x; U(h, box(r - vec3(0, -.48, 0), vec3(.62, .085, .2), .03) * .9, WOOD, r); U(h, box(r - vec3(0, -.39, 0), vec3(.64, .025, .23), .015) * .9, BRASS, r);`],
  buffalo_rifle: [1, `${P(0.38)} q = rx(ry(rz(o - vec3(-.03, .1, 0), 50.), 40.), 0.); float d = conx(q, .34, .3, .33, .03); d = min(d, ell(q + vec3(.34, 0, 0), vec3(.2, .3, .3))); d = min(d, torx(q - vec3(.32, 0, 0), .32, .055)); d = min(d, torx(q + vec3(.12, 0, 0), .315, .035)); d = max(d, -cylx(q - vec3(.4, 0, 0), .32, .215, .02)); U(h, d, BRONZE, q); U(h, cylx(q - vec3(.08, 0, 0), .02, .22, 0.), DARK, q);
    vec3 b = rx(ry(o - vec3(-.04, -.42, 0), 24.), 14.); U(h, box(b, vec3(.52, .13, .3), .03), WOOD, b); vec3 e = b; e.x = abs(e.x) - .4; U(h, box(e, vec3(.045, .14, .31), .01), IRON, e); vec3 c = b - vec3(-.1, .2, 0); c.z = abs(c.z) - .27; U(h, box(c, vec3(.18, .12, .05), .03), WOOD, c);
    U(h, sph(o - vec3(.50, -.42, .28), .165), IRON, o);`],
  vos_lemat: [1, `${P(0.34)} q = rz(ry(o - vec3(-.02, .06, 0), 12.), -26.) / 1.06; q.x += .06; pistol(h, q, .88, 1.);`],
  vos_shotgun: [1, `${P(0.36)} q = rz(ry(o - vec3(-.02, .05, 0), -34.), -24.); q.x += .04; pistol(h, q, .7, 3.); for (int i = 0; i < 3; i++) { float t = float(i); U(h, sph(o - vec3(-.66 + .1 * t, -.12 - .19 * t, .1), .075), IRON, o); }`],
  hc_hunter_gun: [1, `${P(0.32)} q = rz(ry(o - vec3(.0, .02, 0), 6.), -38.); U(h, cylx(q - vec3(-.28, .1, 0), .52, .052, .01), STEEL, q); vec3 b = q - vec3(-.28, .1, 0); U(h, torx(b + vec3(.5, 0, 0), .05, .025), BRASS, b); U(h, torx(b + vec3(.16, .01, 0), .062, .026), BRASS, b);
    float s = poly10(q.xy, vec2(-.52, .08), vec2(.1, .1), vec2(.22, .11), vec2(.42, .03), vec2(.82, .02), vec2(.86, -.28), vec2(.76, -.3), vec2(.4, -.13), vec2(.16, -.04), vec2(-.52, .02)); U(h, ext(s, q.z, .075, .055), WOOD, q); U(h, box(q - vec3(.82, -.13, 0), vec3(.035, .16, .085), .02), BRASS, q);
    U(h, box(q - vec3(.16, .05, .07), vec3(.13, .05, .025), .02), SILVER, q); U(h, ext(poly4(q.xy, vec2(.18, .1), vec2(.28, .1), vec2(.36, .27), vec2(.26, .26)), q.z - .04, .035, .02), SILVER, q); U(h, max(torz(q - vec3(.2, -.08, 0), .1, .022), q.y + .03), BRASS, q);`],
  // ---------- trang bị luôn có tác dụng ----------
  iron_plate: [2, `${P(0.24)} q = rx(ry(rz(o + vec3(0, .03, 0), 7.), -16.), 10.); vec3 w = q; w.y -= clamp(floor(w.y / .26 + .5), -2., 2.) * .26; U(h, box(w + vec3(0, 0, .1), vec3(.56, .122, .05), .02), WOOD, q);
    vec3 a = q; a.xy = abs(a.xy) - vec2(.235, .235); float d = box(a, vec3(.218, .218, .07), .03); d = max(d, -(length(q - vec3(.1, .06, .3)) - .27)); U(h, d, IRON, q); vec3 r = abs(vec3(a.xy, 0)) - vec3(.155, .155, 0); r.z = a.z - .075; U(h, sph(r, .042), BRASS, r);`],
  brass_spyglass: [2, `${P(0.44)} q = ry(rz(o, 218.), 30.); U(h, max(cylx(q - vec3(.36, 0, 0), .27, .235, .02), -cylx(q - vec3(.62, 0, 0), .06, .19, 0.)), BRASS, q); U(h, ell(q - vec3(.57, 0, 0), vec3(.05, .195, .195)), GLASS, q); U(h, torx(q - vec3(.62, 0, 0), .215, .035), BRASS, q);
    U(h, cylx(q - vec3(-.08, 0, 0), .2, .185, .01), LEATHER, q); U(h, torx(q - vec3(.1, 0, 0), .195, .03), BRASS, q); U(h, torx(q + vec3(.27, 0, 0), .175, .035), BRASS, q); U(h, cylx(q + vec3(.44, 0, 0), .18, .135, .01), BRASS, q); U(h, torx(q + vec3(.61, 0, 0), .13, .04), BRASS, q); U(h, cylx(q + vec3(.68, 0, 0), .06, .1, .02), LEATHER, q);`],
  saddle_horse: [2, `${P(0.2)} o.y += .02; U(h, cyly(o, .68, .05, .02), OAK, o.yxz); U(h, cylx(o - vec3(0, .5, .06), .52, .042, .02), WOOD, o); U(h, cylx(o - vec3(0, -.4, .06), .44, .036, .02), WOOD, o);
    float t = clamp((o.y + .4) / .9, 0., 1.), w = mix(.4, .47, t) - .05 * sin(t * PI); float z = .30 * sin(t * PI) * (1. - .35 * o.x * o.x / .2) ; vec3 s = o - vec3(0, .05, .06 + z); s.z += .012 * cos(o.x * 34.); U(h, ext(max(abs(o.x) - w, abs(o.y - .05) - .445), s.z, .022, .015) * .62, CLOTH, o);
    U(h, max(ext(torz(vec3(o.xy - vec2(0, .08), 0), .13, .028), s.z - .02, .022, .01), -9.) * .62, RED, o);
    vec3 c = o; c.x = abs(c.x); U(h, min(cap(c, vec3(.46, .5, .04), vec3(0, .68, 0), .014), cap(c, vec3(.42, -.4, .06), vec3(.04, -.66, 0), .014)), ROPE, c);`],
  dc_hideout: [2, `${P(0.3)} float d = sph(o - vec3(-.02, .22, 0), .27); d = smin(d, sph(o - vec3(-.3, .06, .02), .2), .1); d = smin(d, sph(o - vec3(.28, .08, .03), .23), .1); d = smin(d, sph(o - vec3(.05, .02, .12), .22), .1); d = smin(d, cap(o, vec3(-.36, -.05, 0), vec3(.36, -.05, 0), .12), .08); U(h, d + .02 * (fbm(o * 8.) - .5), FOG, o);
    for (int i = 0; i < 2; i++) { float t = float(i); vec3 a = o - vec3(.06 - .12 * t, -.3 - .18 * t, .05); a.y -= .035 * sin(a.x * 11. + t * 2.); U(h, cap(a, vec3(-.38 + .1 * t, 0, 0), vec3(.38 - .1 * t, 0, 0), .052) * .85, FOG, a); }`],
  dc_silver_plate: [2, `${P(0.24)} o.y += .0; vec3 a = o - vec3(0, .48, 0); float r = length(a.xy), t = atan(a.x, -a.y); U(h, ext(max(abs(r - .98) - .075, abs(t) - .56), a.z, .05, .02), SILVER, a); U(h, ext(max(abs(r - .98) - .02, abs(t) - .5), a.z - .045, .02, .005), DARK, a);
    vec3 s = a; s.x = abs(s.x); U(h, cap(s, vec3(0), vec3(.5, -.84, 0), .045), SILVER, s); U(h, max(ext(abs(r - .52) - .03, a.z, .035, .015), abs(t) - .5), SILVER, a);
    vec3 b = rz(a, 14.); U(h, box(b - vec3(0, -.52, .09), vec3(.05, .54, .025), .02), BRASS, b); U(h, box(b - vec3(0, -.98, .1), vec3(.1, .09, .04), .03), BRASS, b); U(h, cylz(a, .13, .1, .03), BRASS, a);
    vec3 c = rz(o - vec3(-.16, .16, .2), 14.); U(h, max(conx(c, .24, .06, .095, .01), -cylx(c - vec3(.24, 0, 0), .04, .07, 0.)), BRASS, c); U(h, cylx(c - vec3(.21, 0, 0), .01, .075, 0.), GLASS, c);`],
  hc_compass: [2, `${P(0.2)} o.y += .1; q = rx(ry(o, -10.), -12.); U(h, torz(q - vec3(0, 0, .03), .5, .1), BRASS, q); U(h, cylz(q, .06, .52, .02), BRASS, q); U(h, cylz(q - vec3(0, 0, .06), .02, .46, 0.), PAPER, q); U(h, torz(q - vec3(0, .71, 0), .1, .035), BRASS, q);
    float a = atan(q.x, q.y), l = length(q.xy); float k = abs(fract(a / PI * 8. + .5) - .5) / 8. * PI * l; U(h, ext(max(k - .012, abs(l - .39) - .04), q.z - .08, .012, 0.), INK, q);
    vec2 e = abs(q.xy); U(h, ext(min(poly3(e, vec2(0, 0), vec2(.07, .07), vec2(.0, .3)), poly3(e, vec2(0, 0), vec2(.07, .07), vec2(.3, .0))), q.z - .08, .012, 0.), INK, q);
    vec3 n = rz(q - vec3(0, 0, .13), -32.); float w = .075 * (1. - abs(n.y) / .37); U(h, max(abs(n.x) - w, abs(n.z) - .03 + abs(n.x) * .2) * .8, n.y > 0. ? RED : STEEL, n); U(h, sph(n, .06), BRASS, n);`],
  sm_black_pearl: [2, `${P(0.18)} o *= 1.12; o.y += .03; vec3 a = o - vec3(0, -.34, -.02); a = rx(a, -14.); float t = atan(a.x, a.y), r = length(a.xy); float rim = .86 + .045 * cos(t * 13.); float z = a.z - .16 * r * r + .055 * cos(t * 13.) * smoothstep(.1, .7, r); U(h, ext(max(r - rim, abs(t) - 1.12), z, .035, .025) * .7, BONE, a);
    vec3 b = o - vec3(0, -.36, .2); b = rx(b, 62.); float t2 = atan(b.x, b.y), r2 = length(b.xy); U(h, ext(max(length(b.xy / vec2(1., .72)) - .6 - .02 * cos(t2 * 13.), -9.), b.z + .1 - .3 * r2 * r2, .04, .025) * .6, BONE, b);
    U(h, sph(o - vec3(0, -.06, .3), .285), PEARL, o);`],
  vos_ghost: [2, `${P(0.2)} o.y += .02; float s = poly8(o.xy, vec2(-.6, -.16), vec2(-.42, -.2), vec2(.3, -.2), vec2(.62, -.04), vec2(.46, -.42), vec2(.3, -.56), vec2(-.34, -.56), vec2(-.52, -.4)); U(h, ext(s, o.z, .16 - .1 * smoothstep(-.2, -.6, o.y), .06), GHOST, o); U(h, box(o - vec3(-.02, -.3, .15), vec3(.42, .02, .03), .01), BRASS, o);
    for (int i = 0; i < 2; i++) { float x = i == 0 ? -.22 : .2, k = i == 0 ? .86 : 1.; U(h, cap(o, vec3(x, -.2, 0), vec3(x, .72 * k, 0), .03), IRON, o); vec3 c = o - vec3(x + .02, .2 * k, .06); float t = clamp(c.y / (.36 * k) * .5 + .5, 0., 1.); float w = mix(.24, .15, t); float e = max(abs(c.x) - w, abs(c.y) - .34 * k + .05 * sin(c.x * 24. + x * 9.) * step(c.y, 0.)); e = max(e, -(length(c.xy - vec2(.08, -.08)) - .055)); U(h, ext(e, c.z - .13 * sin(t * PI), .02, .015) * .7, GHOST, c); }
    U(h, cap(o, vec3(.5, -.08, 0), vec3(.78, .14, 0), .025), IRON, o);`],
  // ---------- lá dùng một lần ----------
  dc_bible: [3, `${P(0.26)} q = rx(ry(rz(o, -9.), -24.), 8.); U(h, box(q - vec3(.02, 0, 0), vec3(.42, .54, .1), .01), PAPER, q); vec3 a = q; a.z = abs(a.z) - .125; U(h, box(a, vec3(.47, .6, .028), .025), LEATHER, q); U(h, box(q + vec3(.46, 0, 0), vec3(.035, .6, .15), .03), LEATHER, q);
    vec3 c = q; c.xy = abs(c.xy) - vec2(.47, .6); U(h, ext(max(max(c.x, c.y), -(c.x + c.y + .17) * .707), c.z - .13, .035, .02), BRASS, c);
    vec3 n = q - vec3(0, .02, .16); float d = torz(n - vec3(0, .26, 0), .055, .024); d = min(d, cap(n, vec3(0, .2, 0), vec3(0, -.24, 0), .032)); d = min(d, cap(n, vec3(-.12, .12, 0), vec3(.12, .12, 0), .028)); d = min(d, max(torz(n - vec3(0, -.02, 0), .22, .032), n.y + .07)); U(h, d, BRASS, n);`],
  dc_canteen: [3, `${P(0.34)} q = rx(o, 16.); cask(h, q, .54, .48, OAK, STEEL); U(h, cyly(q - vec3(0, .52, 0), .02, .4, 0.), WOOD, q.zyx); vec3 g = o - vec3(0, -.03, .46); U(h, smin(sph(g + vec3(0, .06, 0), .17), cap(g, vec3(0), vec3(0, .24, 0), .012), .2), GLASS, g);`],
  dc_derringer: [3, `${P(0.34)} q = rz(ry(o - vec3(-.1, .1, 0), 10.), -22.) / 1.15; q.x += .02; pistol(h, q, .52, 0.);`],
  dc_howitzer: [3, `${P(0.36)} U(h, sph(o - vec3(-.38, .36, 0), .31), IRON, o); U(h, sph(o - vec3(.38, -.36, 0), .31), IRON, o); for (int i = 0; i < 5; i++) { float t = (float(i) - 2.) * .125; vec3 a = rz(o - vec3(t, -t, .06), -45.); if (i % 2 == 0) a = a.xzy; a.x -= clamp(a.x, -.05, .05); U(h, length(vec2(length(a.xy) - .06, a.z)) - .027, STEEL, a); }
    U(h, torz(rz(o - vec3(-.38, .36, 0), 0.).yzx.zxy, .315, .02), BRASS, o); U(h, torz(o - vec3(.38, -.36, 0), .315, .02), BRASS, o);`],
  dc_knife: [3, `${P(0.3)} q = rz(o - vec3(-.08, -.06, 0), 52.); vec3 b = q; b.y += .38 * b.x * b.x - .06; float w = .085 + .05 * smoothstep(.1, .55, b.x) - .15 * smoothstep(.55, .92, b.x); float e = max(abs(b.y) - w, abs(b.x - .36) - .54); U(h, ext(e, b.z, mix(.045, .01, smoothstep(-w, w, -b.y)), .008) * .72, STEEL, b); U(h, box(b - vec3(.28, .02, .035), vec3(.3, .014, .012), .005) * .72, IRON, b);
    U(h, ell(q - vec3(-.2, .02, 0), vec3(.045, .2, .13)), BRASS, q); U(h, cylx(q - vec3(-.42, -.0, 0), .2, .062 + .008 * cos(q.x * 60.), .02) * .85, LEATHER, q); U(h, sph(q - vec3(-.65, 0, 0), .085), BRASS, q); vec3 g = q - vec3(-.42, -.02, 0); U(h, max(ext(abs(length(g.xy / vec2(1.25, 1.)) - .2) - .02, g.z, .07, .02), g.y) * .8, BRASS, g);`],
  dc_pepperbox: [3, `${P(0.36)} q = rz(ry(o - vec3(-.06, .08, 0), -20.), -22.) / 1.12; q.x += .03; pistol(h, q, .6, 2.);`],
  dc_pony_express: [3, `${P(0.24)} o.y -= .02; float s = poly6(o.xy, vec2(-.68, -.2), vec2(.68, -.2), vec2(.52, -.5), vec2(.36, -.6), vec2(-.36, -.6), vec2(-.52, -.5)); U(h, ext(s, o.z, .17, .05), WOOD, o); U(h, box(o - vec3(0, -.22, 0), vec3(.7, .035, .2), .02), BRASS, o);
    vec3 e = rx(o - vec3(0, .2, .02), -6.); U(h, box(e, vec3(.48, .34, .05), .025), PAPER, e); vec2 a = vec2(abs(e.x), e.y); U(h, ext(seg(a, vec2(0, -.02), vec2(.46, .32)) - .016, e.z - .05, .014, 0.), LEATHER, e); U(h, ext(seg(a, vec2(.13, .06), vec2(.46, -.32)) - .01, e.z - .05, .01, 0.), LEATHER, e);
    vec3 w = e - vec3(0, -.03, .07); float t = atan(w.y, w.x); U(h, ext(length(w.xy) - .135 - .014 * cos(t * 7.), w.z, .035, .03), RED, w); U(h, torz(w - vec3(0, 0, .035), .07, .016), RED, w);`],
  dc_sombrero: [3, `${P(0.2)} o.y += .02; o = rz(o, 6.); U(h, ell(o - vec3(0, .1, -.02), vec3(.36, .42, .28)), FELT, o); vec3 c = o; c.x = abs(c.x); float t = c.x / .78; float top = mix(-.02, .22, t * t) , bot = -.46 + .52 * pow(t, 1.7); float z = o.z - .24 * (1. - t * t) - .02;
    float e = max(max(c.y - top, bot - c.y) * .8, c.x - .78); U(h, ext(e, z, .05, .035) * .72, FELT, o); U(h, max(length(vec2((c.y - top) * .85, z - .01)) - .05, c.x - .8) * .72, BRASS, o); U(h, sph(c - vec3(.78, .21, .0), .065), BRASS, o);
    vec3 k = o - vec3(0, -.2, .3); float a = atan(k.y, k.x); U(h, ext(length(k.xy) - .125 - .02 * cos(a * 8.), k.z, .03, .02), BRASS, k); U(h, ell(k - vec3(0, 0, .03), vec3(.065, .065, .045)), GLASS, k);
    vec3 f = rz(o - vec3(.24, .3, .16), 48.); f.y -= .5 * f.x * f.x; float w = .1 * sqrt(clamp(1. - f.x * f.x / .13, 0., 1.)); U(h, max(ell(f, vec3(.36, .11 + .012 * cos(f.x * 60. + abs(f.y) * 40.), .05)), -9.) * .7, BONE, f);`],
  dc_iron_shield: [3, `${P(0.24)} q = rx(ry(rz(o, -5.), 14.), 8.); float i = clamp(floor(q.y / .24 + .5), -2., 2.); vec3 b = vec3(q.x - .03 * sin(i * 4.), q.y - i * .24, q.z); U(h, box(b, vec3(.62, .113, .11), .03), OAK, b + i * 1.7); vec3 s = q; s.x = abs(s.x) - .34; U(h, box(s - vec3(0, 0, .11), vec3(.075, .6, .03), .015), IRON, s); s.y -= i * .24; U(h, sph(s - vec3(0, 0, .14), .045), BRASS, s);`],
  dc_buffalo_bill: [3, `${P(0.3)} q = rz(ry(o, 10.), 45.); U(h, cylx(q + vec3(.28, 0, 0), .56, .055, .02), WOOD, q); U(h, cylx(q - vec3(.32, 0, 0), .1, .072, .02), BRASS, q); U(h, cylx(q - vec3(.5, 0, 0), .16, .045, .01), STEEL, q);
    vec2 a = vec2(q.x, abs(q.y)); U(h, ext(poly4(a, vec2(.92, -.02), vec2(.5, .24), vec2(.58, .06), vec2(.58, -.02)), q.z, .05, .03), STEEL, q);
    vec3 r = q + vec3(.36, 0, 0); r.x -= clamp(floor(r.x / .075 + .5), -2., 2.) * .075; U(h, torx(r, .085, .04), ROPE, r); vec3 c = o - vec3(-.02, -.46, .12); U(h, max(torz(c, .2, .034), -9.), ROPE, c.yxz * 2.); U(h, cap(o, vec3(-.3, -.26, .1), vec3(-.2, -.4, .12), .034), ROPE, o);`],
  dc_conestoga: [3, `${P(0.3)} q = rx(ry(o, -26.), 16.); float s = poly4(q.xy, vec2(-.68, -.14), vec2(.68, -.14), vec2(.52, -.46), vec2(-.52, -.46)); U(h, ext(s, q.z, .3, .04), WOOD, q); U(h, box(q - vec3(0, -.15, 0), vec3(.69, .035, .33), .02), BRASS, q);
    vec3 a = q - vec3(-.27, .1, 0); U(h, box(a, vec3(.23, .23, .23), .02), OAK, a); vec3 e = abs(a) - .215; float g = min(max(e.x, e.y), min(max(e.y, e.z), max(e.x, e.z))); U(h, max(-g - .035, box(a, vec3(.25), .02)), IRON, a);
    vec3 c = q - vec3(.27, .12, 0); cask(h, c, .25, .22, WOOD, BRASS); vec3 t = ry(q - vec3(-.22, .47, 0), 14.); U(h, box(t, vec3(.16, .13, .16), .02), OAK, t.yxz); U(h, box(t, vec3(.17, .03, .17), .01), ROPE, t);`],
  dc_can_can: [3, `${P(0.3)} vec3 c = o - vec3(.16, .2, .05); float a = atan(c.y, c.x), l = length(c.xy), k = pow(abs(cos(a * 4.)), 3.); float r = .2 + .34 * k; U(h, ext((l - r) * .55, c.z, .06 * (1. - .8 * smoothstep(.1, .5, l)) + .012, .01), BRASS, c); U(h, sph(c - vec3(0, 0, .03), .17), FIRE, c);
    q = rz(o - vec3(-.32, -.38, .04), 48.); U(h, cylx(q, .3, .1, .02), RED, q); U(h, cylx(q - vec3(.3, 0, 0), .04, .115, .015), BRASS, q); U(h, cylx(q + vec3(.27, 0, 0), .05, .115, .015), BRASS, q);`],
  dc_ten_gallon: [3, `${P(0.24)} o.y += .03; float t = clamp((o.y + .62) / 1.1, 0., 1.), w = mix(.6, .24, pow(t, .8)); float f = .035 * cos(o.x / w * 13.) * (1. - t); U(h, ext(max(abs(o.x) - w, abs(o.y + .07) - .55 + .03 * cos(o.x * 16.)), o.z - f, .11, .05) * .75, NAVY, o); U(h, ext(max(abs(abs(o.x) - w + .04) - .032, abs(o.y + .07) - .53), o.z - f - .09, .04, .015) * .75, BRASS, o);
    U(h, ext(max(abs(o.x) - .035 - .09 * (1. - t), abs(o.y + .1) - .5), o.z - .09 - f, .03, .01) * .75, RED, o);
    vec3 c = o - vec3(0, .46, .05); c.x = abs(c.x); U(h, cap(c, vec3(0, -.04, .08), vec3(.24, .1, -.02), .085), CLOTH, c); vec3 e = c - vec3(.31, -.06, 0); U(h, ell(e, vec3(.16, .07, .14)), BRASS, e); vec3 g = e; g.x -= clamp(floor(g.x / .055 + .5), -2., 2.) * .055; U(h, cap(g, vec3(0, -.04, .08), vec3(0, -.17, .1), .021), BRASS, g);
    U(h, ell(o - vec3(0, .4, .2), vec3(.09, .09, .06)), RED, o); U(h, torz(o - vec3(0, .4, .18), .095, .024), BRASS, o);`],
  hc_map_piece: [3, `${P(0.2)} q = rx(ry(rz(o, 8.), -14.), 6.); float z = q.z - .05 * sin(q.x * 6. + .6) - .1 * smoothstep(.3, .62, q.x + q.y * .4); float s = bx2(q.xy, vec2(.58, .5), .02) + .035 * (fbm(vec3(q.xy * 9., 0)) - .5) * 1.6; U(h, ext(s, z, .022, .012) * .75, PAPER, q);
    float n = fbm(vec3(q.xy * 3.4, 4.)); U(h, ext(max(abs(n - .5) * .16 - .004, s + .06), z - .02, .012, 0.) * .5, LEATHER, q);
    vec2 a = q.xy; a.y -= .16 * sin(a.x * 6.) - .06; U(h, ext(max(abs(a.y) - .024, max(abs(fract(a.x * 7.) - .5) / 7. - .042, abs(a.x + .12) - .32)), z - .02, .014, 0.) * .6, INK, q);
    vec2 x = abs(q.xy - vec2(.32, .2)); U(h, ext(seg(x, vec2(0), vec2(.11, .11)) - .032, z - .02, .025, .01) * .75, RED, q); vec3 c = rz(q - vec3(-.0, .53, .04), -4.); U(h, cylx(c, .56, .055, .02), PAPER, c); U(h, cylx(q - vec3(0, -.52, .04), .56, .05, .02), PAPER, q);`],
  hc_tomb_trap: [3, `${P(0.28)} o.y -= .1; float d = ell(o - vec3(0, .1, -.02), vec3(.48, .44, .36)); vec3 a = vec3(abs(o.x), o.yz); d = smin(d, box(o - vec3(0, -.32, .05), vec3(.27, .15, .2), .08), .14); d = smin(d, ell(a - vec3(.32, -.12, .16), vec3(.13, .1, .12)), .08); d = max(d, -ell(a - vec3(.2, .04, .34), vec3(.135, .13, .16))); d = max(d, -ext(poly3(a.xy, vec2(0, -.08), vec2(.06, -.18), vec2(0, -.18)) - .01, o.z - .4, .16, 0.)); U(h, d * .9, BONE, o); U(h, sph(a - vec3(.2, .04, .2), .07), FIRE, a);
    vec3 t = o - vec3(0, -.42, .1); t.x -= clamp(floor(t.x / .1 + .5), -2., 2.) * .1; U(h, box(t - vec3(0, .1, .13), vec3(.042, .055, .03), .015), BONE, t);
    vec3 b = rx(o - vec3(0, -.44, .2), -20.); U(h, max(cylz(b, .3, .19, .02), -cylz(b - vec3(0, 0, .3), .16, .115, 0.)), IRON, b); U(h, torz(b - vec3(0, 0, .28), .17, .045), BRASS, b); U(h, cylz(b - vec3(0, 0, .14), .02, .12, 0.), DARK, b);`],
  sm_diving_bell: [3, `${P(0.3)} o.y += .04; float l = length(o.xz), t = clamp((o.y + .42) / .95, 0., 1.), r = .46 * sqrt(max(1. - pow(t, 2.6), 0.)) + .04; U(h, max((l - r) * .8, abs(o.y - .05) - .48), BRASS, o); U(h, tory(o + vec3(0, .42, 0), .5, .075), BRONZE, o); U(h, tory(o - vec3(0, .1, 0), .46, .03), BRONZE, o);
    vec3 w = o - vec3(0, -.14, .44); U(h, torz(w, .19, .055), BRONZE, w); U(h, ell(w, vec3(.18, .18, .07)), GLASS, w); vec3 b = w; float a = floor(atan(b.y, b.x) / (PI / 4.) + .5) * PI / 4.; b.xy -= .19 * vec2(cos(a), sin(a)); U(h, sph(b - vec3(0, 0, .05), .03), BRASS, b);
    U(h, torz(o - vec3(0, .63, 0), .095, .035), STEEL, o); vec3 c = o; c.x = abs(c.x) - .4; U(h, sph(c - vec3(0, -.42, .3), .045), BRASS, c);`],
};

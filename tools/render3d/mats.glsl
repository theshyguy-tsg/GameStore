// Chất liệu thật: mỗi chất có màu, độ nhám, vết xước, chỗ xỉn trong khe và chỗ mòn ở cạnh. cav 0..1 là độ sâu khe, edge 0..1 là cạnh lồi.
H map(vec3 p);
uniform float SEED;
uvec4 rs;
float rnd() { rs = rs * 1664525u + 1013904223u; rs.x += rs.y * rs.w; rs.y += rs.z * rs.x; rs.z += rs.x * rs.y; rs.w += rs.y * rs.z; rs ^= rs >> 16u; rs.x += rs.y * rs.w; return float(rs.x) / 4294967296.; }
vec3 ball() { float z = rnd() * 2. - 1., a = rnd() * 2. * PI, r = sqrt(max(1. - z * z, 0.)); return vec3(r * cos(a), r * sin(a), z); }
vec3 nor(vec3 p) { vec3 n = vec3(0); for (int i = 0; i < 4; i++) { vec3 e = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.); n += e * map(p + .0015 * e).d; } return normalize(n); }
float occ(vec3 p, vec3 n) { float s = 0., w = 1.; for (int i = 1; i < 5; i++) { float t = .028 * float(i); s += (t - map(p + n * t).d) * w; w *= .75; } return clamp(1. - 5. * s, 0., 1.); }
float curve(vec3 p, vec3 n) { vec3 t = normalize(cross(n, abs(n.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), b = cross(n, t); float e = .022; return clamp(-(map(p + t * e).d + map(p - t * e).d + map(p + b * e).d + map(p - b * e).d) * -14., 0., 1.); }
float scratch(vec3 q) { float s = 0.; for (int i = 0; i < 3; i++) { float a = float(i) * 1.9 + .6; vec2 u = rot(a * 57.3) * (q.xy + q.zz * .7); float l = noise(vec3(u.x * 3., u.y * 95., float(i) * 7.)); s = max(s, smoothstep(.86, .93, l)); } return s; }
const mat3 TWIST = mat3(.36, .48, -.80, -.80, .60, 0., .48, .64, .60); // xoay nền nhiễu để vân không xếp ô vuông
float hgt(float m, vec3 q) { // vân nổi, chỉ dùng để nghiêng pháp tuyến
  if (m == ENAMEL && KIND == 1) return .008 * fbm(q * vec3(5., 60., 60.));
  if (m == ENAMEL && KIND == 3) return .006 * noise(q * 85.) + .004 * noise(q * 150.);
  if (m == WOOD || m == OAK) { float r = fbm(vec3(q.x * 1.3, q.yz * 7.)); return .010 * fbm(q * vec3(5., 60., 60.)) + .012 * smoothstep(.62, .75, noise(q * vec3(6., 95., 95.))) * -1. + .004 * r; }
  if (m == IRON) return .0045 * fbm(q * 24.) + .0016 * noise(q * 62.);
  if (m == BRASS || m == RIM || m == BRONZE) return .0055 * fbm(q * 7.) + .0009 * noise(q * 45.) - .0005 * scratch(q);
  if (m == STEEL || m == SILVER) return .0022 * noise(q * vec3(4., 110., 110.)) - .0006 * scratch(q + 3.) + .002 * fbm(q * 6.);
  if (m == LEATHER || m == ENAMEL) { vec3 u = q * 25. + 1.5 * fbm(q * 9.); float d = 1.; vec3 i = floor(u), f = fract(u); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec3 g = vec3(x, y, 0); d = min(d, length((g + vec3(hash(i + g), hash(i + g + 19.), .5) - f).xy)); } return .0062 * smoothstep(0., .75, d) * -1. + .0012 * noise(q * 90.); }
  if (m == CLOTH || m == NAVY || m == BLACK || m == GHOST) return .0035 * (sin(q.x * 150.) * sin(q.y * 150.)) + .028 * fbm(q * 4.5);
  if (m == FELT) return .007 * noise(q * 85.) + .004 * noise(q * 150.) + .02 * fbm(q * 4.);
  if (m == PAPER) return .012 * fbm(q * 11.) + .004 * noise(q * 75.);
  if (m == BONE) return .014 * fbm(q * 9.) - .010 * smoothstep(.03, .0, abs(fbm(q * 5. + 4.) - .5)) + .003 * noise(q * 60.);
  if (m == ROPE) return .02 * sin((q.x + q.y + q.z) * 95.);
  if (m == ROCK) return .10 * fbm(q * 2.6) + .03 * fbm(q * 11.);
  if (m == SAND) return .02 * fbm(q * 14.) + .008 * noise(q * 70.);
  if (m == SKIN) return .02 * fbm(q * 9.) + .010 * noise(q * 26.);
  if (m == KRAK) { vec3 u = TWIST * q; return .016 * fbm(u * 4.) + .007 * smoothstep(.60, .86, noise(u * 21.)) + .004 * smoothstep(.55, .8, noise(u * 44. + 5.)) + .003 * sin(fbm(u * 3.) * 40.); }
  if (m == LEAF) return .010 * fbm(q * 14.);
  if (m == PETAL) return .012 * fbm(q * vec3(16., 5., 16.));
  if (m == EGG) return .0016 * noise(q * 70.);
  if (m == TOMA) return .0025 * fbm(q * 8.);
  if (m == BOMB) return .0030 * fbm(q * 20.);
  if (m == SUCK) return .004 * noise(q * 30.);
  if (m == FOG) return .05 * fbm(q * 5.) + .012 * fbm(q * 15.);
  if (m == SEA) return .05 * fbm(q * vec3(2.2, 1., 3.2)) + .016 * noise(q * vec3(8., 1., 12.));
  if (m == COPPER || m == PLAT || m == RGOLD) return .0040 * fbm(q * 7.) + .0008 * noise(q * 45.);
  if (m == RED) return .003 * fbm(q * 11.);
  if (m >= 50.) return .0035 * fbm(q * vec3(8., 42., 42.)) + .0030 * noise(q * 13.);
  return 0.;
}
vec3 bump(float m, vec3 q, vec3 p, vec3 n, float k) { // q là toạ độ của vật nên vân đi theo vật
  float e = .004, h = hgt(m, q); vec3 g = vec3(hgt(m, q + vec3(e, 0, 0)) - h, hgt(m, q + vec3(0, e, 0)) - h, hgt(m, q + vec3(0, 0, e)) - h) / e; g -= n * dot(g, n); return normalize(n - g * k); }
void mats_w(vec3 q, out vec3 a, out float ro) { float w = fbm(q * vec3(1.2, 3., 3.)), ring = sin((q.y + w * .6) * 44.) * .5 + .5, g = fbm(q * vec3(3., 60., 60.)); a = mix(vec3(.125, .055, .024), vec3(.032, .013, .007), clamp(ring * .4 + g * .8, 0., 1.)); ro = .4 + .3 * g; }
void mats(float m, vec3 q, vec3 n, float cav, float edge, out vec3 a, out float me, out float ro, out vec3 em) {
  me = 0.; ro = .5; em = vec3(0); a = vec3(.5); float f = fbm(q * 6. + 2.), fine = noise(q * 42.), sc = scratch(q);
  if (m == BRASS || m == RIM || m == BRONZE) {
    float t = clamp(cav * 1.5 + smoothstep(.46, .72, f) * .55 - edge * .9, 0., 1.);
    vec3 clean = vec3(.89, .61, .25), old = m == BRONZE ? vec3(.12, .20, .15) : vec3(.20, .105, .035);
    a = mix(clean, old, t); a = mix(a, vec3(.98, .78, .42), edge * .7); me = mix(1., m == BRONZE ? .35 : .75, t); ro = mix(.19, .55, t) + .10 * fine - .05 * edge; }
  else if (m == RGOLD) { float t = clamp(cav * 1.35 + smoothstep(.50, .76, f) * .30 - edge * .9, 0., 1.); a = mix(vec3(.97, .66, .25), vec3(.24, .105, .022), t); a = mix(a, vec3(1., .86, .52), edge * .7); me = mix(1., .8, t); ro = mix(.17, .46, t) + .06 * fine; }
  else if (m == COPPER) { float t = clamp(cav * 1.4 + smoothstep(.48, .74, f) * .45 - edge * .9, 0., 1.); a = mix(vec3(.86, .40, .20), vec3(.17, .065, .035), t); a = mix(a, vec3(1., .66, .42), edge * .7); me = mix(1., .75, t); ro = mix(.22, .55, t) + .08 * fine; }
  else if (m == PLAT) { float t = clamp(cav * 1.25 + smoothstep(.55, .78, f) * .25 - edge * .8, 0., 1.); a = mix(vec3(.80, .93, .95), vec3(.09, .20, .23), t); a = mix(a, vec3(1.), edge * .6); me = mix(1., .8, t); ro = mix(.14, .42, t) + .05 * fine; }
  else if (m == DIAM) { a = vec3(.16, .52, .95); me = .5; ro = .03; em = vec3(.05, .42, .95) * pow(.5 + .5 * sin(dot(n, vec3(19., 13., 7.)) + 1.), 3.) + vec3(.004, .035, .11); }
  else if (m == TEAL) { a = mix(vec3(.015, .30, .27), vec3(.004, .09, .10), clamp(f * .8 + cav, 0., 1.)); ro = .12; em = vec3(.0, .055, .05) * (.5 + f); }
  else if (m == STEEL || m == SILVER) { float t = clamp(cav * 1.2 + smoothstep(.55, .75, f) * .35 - edge * .6, 0., 1.); a = mix(m == STEEL ? vec3(.80, .82, .85) : vec3(.90, .87, .80), vec3(.17, .15, .13), t); a = a * (.95 + .25 * sc) + .06; me = 1.; ro = mix(.21, .48, t) + .07 * fine; }
  else if (m == IRON) { float r = smoothstep(.50, .70, f + cav * .28 - edge * .2); a = mix(vec3(.34, .35, .37), vec3(.24, .09, .035), r * .85); a = mix(a, vec3(.55, .56, .58), edge * .65); me = mix(1., .1, r); ro = mix(.46, .9, r) - .12 * edge; }
  else if (m == WOOD || m == OAK) {
    float w = fbm(q * vec3(1.4, 4., 4.) + 5.), ring = sin((q.y * .8 + q.z * .55 + w * .55) * 62.) * .5 + .5, grain = fbm(q * vec3(4., 70., 70.)), pore = smoothstep(.60, .74, noise(q * vec3(6., 95., 95.)));
    vec3 lo = m == WOOD ? vec3(.055, .020, .008) : vec3(.17, .085, .032), hi = m == WOOD ? vec3(.23, .095, .036) : vec3(.44, .265, .12);
    a = mix(hi, lo, clamp(ring * .45 + (grain - .35) * 1.1, 0., 1.)); a *= 1. - .6 * pore; a *= mix(1., .25, clamp(cav * 1.3, 0., 1.)); a = mix(a, hi * 1.7, edge * .55); ro = .36 + .25 * grain + .2 * pore; }
  else if (m == RED) { a = mix(vec3(.36, .012, .015), vec3(.12, .004, .006), clamp(cav + f * .3, 0., 1.)); a = mix(a, vec3(.50, .10, .07), edge * .4); ro = .24 + .14 * fine; }
  else if (m == CLOTH) { a = mix(vec3(.63, .54, .39), vec3(.33, .24, .14), clamp(smoothstep(.44, .72, f) * .7 + cav, 0., 1.)); ro = .95; }
  else if (m == ROPE) { a = vec3(.42, .28, .13) * (.55 + .7 * (sin((q.x + q.y + q.z) * 95.) * .5 + .5)) * (1. - .6 * cav); ro = .95; }
  else if (m == GLASS) { a = vec3(.012, .055, .085); ro = .03; em = vec3(.004, .045, .07) * (.4 + .9 * max(-n.y, 0.)); }
  else if (m == FIRE) { a = vec3(.8, .3, .05); { float k = smoothstep(.17, .02, length(q)); em = mix(vec3(1.7, .33, .03), vec3(6., 3.3, 1.), k); } }
  else if (m == BUOM) { float w = sin(q.x * 190.) * sin(q.y * 190.) * .5 + .5; a = mix(vec3(.36, .135, .062), vec3(.17, .058, .028), clamp(smoothstep(.40, .75, f) * .8 + cav * .8, 0., 1.)); a *= .86 + .2 * w; a = mix(a, vec3(.46, .27, .16), .35 * smoothstep(.62, .8, noise(q * 5. + 9.))); ro = .95; }
  else if (m == TRE) { float s = noise(q * vec3(5., 70., 70.)); a = mix(vec3(.60, .42, .15), vec3(.34, .20, .06), clamp(s * .7 + cav, 0., 1.)); ro = .38; }
  else if (m == SANH) { float dr = smoothstep(.42, .60, fbm(vec3(q.x * 7., q.y * 7., 2.))); a = mix(vec3(.21, .085, .036), vec3(.055, .024, .014), dr); a = mix(a, vec3(.30, .17, .08), .5 * cav); ro = mix(.12, .34, 1. - dr); }
  else if (m == DAO) { float s = noise(q * 34.); a = mix(vec3(.52, .47, .38), vec3(.27, .24, .19), clamp(s * .55 + f * .4 + cav * .9, 0., 1.)); ro = .9; }
  else if (m >= 50.) { // gỗ sơn: lớp sơn mờ có vệt cọ, cạnh mòn lộ gỗ, khe ngấm màu nâu
    vec3 c = m == P_SKIN ? vec3(.47, .215, .108) : m == P_NAVY ? vec3(.012, .036, .078) : m == P_BLACK ? vec3(.030, .020, .017) : m == P_CREAM ? vec3(.74, .62, .43) : m == P_RED ? vec3(.255, .016, .016) : m == P_LEATHER ? vec3(.115, .040, .016) : vec3(.150, .066, .024);
    float grain = fbm(q * vec3(4., 60., 60.)), brush = fbm(q * vec3(30., 5., 9.)); a = c * (.80 + .42 * brush); if (m == P_SKIN) a = mix(a, vec3(.60, .17, .10), .35 * smoothstep(.35, .7, f));
    a = mix(a, a * vec3(.34, .24, .18), clamp(cav * 1.35, 0., 1.)); a = mix(a, vec3(.42, .24, .105) * (.6 + .8 * grain), smoothstep(.62, 1.05, edge * (.55 + .9 * f)) * (m == P_SKIN ? .12 : .5)); ro = .40 + .22 * grain; }
  else if (m == PEARL) { a = vec3(.02, .02, .035); ro = .09; em = (.5 + .5 * cos(5. * n.y + 2. * n.x + vec3(4., 2.2, .8))) * .035; }
  else if (m == NAVY) { a = mix(vec3(.022, .05, .15), vec3(.008, .016, .05), clamp(cav + f * .5, 0., 1.)); ro = .85; }
  else if (m == BLACK) { a = vec3(.018, .017, .019) * (.6 + f); ro = .9; }
  else if (m == BONE) { a = mix(vec3(.66, .56, .40), vec3(.20, .115, .05), clamp(cav * 1.5 + smoothstep(.45, .72, f) * .55, 0., 1.)); a *= 1. - .6 * smoothstep(.03, 0., abs(fbm(q * 5. + 4.) - .5)); ro = .52; }
  else if (m == LEATHER) { a = mix(vec3(.17, .055, .024), vec3(.05, .015, .008), clamp(cav + f * .6, 0., 1.)); a = mix(a, vec3(.36, .17, .085), edge * .7); ro = .42 + .2 * fine; }
  else if (m == DARK) { a = vec3(.006); ro = .95; }
  else if (m == INK) { a = vec3(.045, .022, .012); ro = .9; }
  else if (m == GHOST) { a = vec3(.10, .26, .24) * (.6 + f); ro = .8; em = vec3(.02, .15, .13) * (.45 + 1.3 * f); }
  else if (m == PAPER) { float s = smoothstep(.40, .74, fbm(q * 3.6)); a = mix(vec3(.66, .52, .31), vec3(.30, .17, .07), clamp(s * .8 + cav, 0., 1.)); a *= .88 + .24 * fine; ro = .92; }
  else if (m == SHELL) { a = mix(vec3(.60, .47, .42), vec3(.33, .20, .17), clamp(cav + f * .5, 0., 1.)); ro = .22; em = .012 * (.5 + .5 * cos(9. * f + vec3(0, 2, 4))); }
  else if (m == FELT) { a = vec3(.21, .017, .018) * (.6 + .7 * fine) * (1. - .6 * cav); ro = 1.; }
  else if (m == ROCK) { a = mix(vec3(.13, .12, .115), vec3(.035, .035, .04), clamp(f * 1.2 + cav, 0., 1.)); ro = .8; }
  else if (m == SAND) { a = vec3(.36, .24, .125) * (.7 + .5 * f); ro = .95; }
  else if (m == SKIN) { a = mix(vec3(.10, .035, .06), vec3(.025, .045, .055), smoothstep(.35, .65, f)); ro = (KIND == 4 ? 1. : .24) + .1 * fine; if (KIND == 4) a = mix(vec3(.20), vec3(.11), smoothstep(.35, .65, f)); }
  else if (m == KRAK) { // da Kraken: xanh đá sẫm loang, mụn sáng nhỏ, khe đen
    vec3 u = TWIST * q; float s = smoothstep(.34, .70, fbm(u * 2.2 + 3.)), w = smoothstep(.66, .84, noise(u * 21.)); a = mix(vec3(.024, .062, .074), vec3(.105, .185, .178), s); a = mix(a, vec3(.24, .29, .23), w * .30); a = mix(a, vec3(.085, .034, .036), smoothstep(.58, .74, fbm(u * 3.1 + 9.)) * .7);
    a *= 1. - .85 * cav; a = mix(a, vec3(.24, .34, .31), edge * .3); ro = .80 + .12 * fine; }
  else if (m == SUCK) { a = mix(vec3(.46, .20, .12), vec3(.12, .036, .028), clamp(cav * 1.2 + f * .35 - edge * .3, 0., 1.)); ro = .38; }
  else if (m == EYE) { float r = length(q.xy), st = noise(vec3(atan(q.y, q.x) * 9., r * 6., 1.)); a = vec3(.5, .2, .03); ro = .05; em = mix(vec3(2.3, .82, .08), vec3(.42, .05, .005), smoothstep(.015, .095, r)) * (.55 + .75 * st); }
  else if (m == SAPH) { a = mix(vec3(.02, .30, .62), vec3(.005, .10, .30), clamp(f * .8 + cav, 0., 1.)); ro = .14; em = vec3(.01, .16, .34) * (.6 + .8 * f); }
  else if (m == LEAF) { a = mix(vec3(.050, .165, .030), vec3(.012, .050, .012), clamp(f * .9 + cav, 0., 1.)); a = mix(a, vec3(.20, .34, .08), edge * .5); ro = .62; }
  else if (m == EGG) { a = mix(vec3(.80, .64, .47), vec3(.62, .42, .27), smoothstep(.45, .7, f)); a = mix(a, vec3(.30, .16, .09), smoothstep(.70, .76, noise(q * 19.)) * .7); ro = .46; }
  else if (m == PETAL) { a = mix(vec3(.62, .018, .045), vec3(.16, .002, .012), clamp(cav * 1.3 + f * .4, 0., 1.)); a = mix(a, vec3(.95, .20, .24), edge * .45); ro = .72; }
  else if (m == YOLK) { a = mix(vec3(.95, .42, .03), vec3(.80, .24, .01), f); ro = .10; em = vec3(.10, .035, .0); }
  else if (m == WHITE) { a = mix(vec3(.84, .84, .78), vec3(.62, .66, .62), clamp(f * .6 + cav, 0., 1.)); ro = .10; }
  else if (m == TOMA) { a = mix(vec3(.66, .030, .012), vec3(.36, .010, .006), clamp(cav + f * .5, 0., 1.)); a = mix(a, vec3(.80, .20, .03), smoothstep(.55, .8, fbm(q * 3. + 6.)) * .5); ro = .13; }
  else if (m == BOMB) { a = mix(vec3(.050, .052, .062), vec3(.016, .016, .020), clamp(cav + f * .6, 0., 1.)); a = mix(a, vec3(.20, .21, .25), edge * .6); me = .55; ro = .30 + .10 * fine; }
  else if (m == WALL) { a = mix(vec3(.30, .22, .15), vec3(.12, .08, .055), smoothstep(.4, .7, f)); ro = .9; }
  else if (m == GOLD) { a = KIND == 4 ? mix(vec3(1., .56, .13), vec3(.40, .17, .03), clamp(cav * .9 + f * .35 - edge * .3, 0., 1.)) : mix(vec3(1., .72, .28), vec3(.62, .33, .08), clamp(cav * .55 + f * .25, 0., 1.)); me = .62; ro = .30 + .12 * fine; }
  else if (m == FOG) { a = vec3(.72, .76, .80); ro = 1.; em = vec3(.03, .035, .04); }
  else if (m == SEA) { a = vec3(.004, .022, .028); ro = .07; }
  else if (m == LAMP) { a = vec3(.8, .4, .1); em = vec3(6., 2.6, .7); }
  else if (m == ENAMEL) { // nền: da đỏ (bẫy), gỗ óc chó (vũ khí), da xanh (trang bị), nỉ rêu (lá dùng một lần)
    if (KIND == 1) { mats_w(q, a, ro); }
    else if (KIND == 3) { a = vec3(.016, .092, .052) * (.62 + .75 * fine); ro = 1.; }
    else { a = mix(KIND == 0 ? vec3(.27, .012, .016) : vec3(.014, .070, .155), KIND == 0 ? vec3(.07, .003, .005) : vec3(.004, .017, .042), clamp(f * .8, 0., 1.)); ro = .5 + .2 * fine; }
    a *= 1. - .55 * cav; }
}

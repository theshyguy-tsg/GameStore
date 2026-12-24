/**
 * Thuyền trưởng kiểu quân cờ gỗ: thân gỗ tiện, sơn tay, cạnh mòn lộ gỗ, đế gỗ viền đồng.
 *   OUT=<thư mục> node tools/render3d/build.mjs captains [tên...]
 * Bộ phận chung (đế, thân, đầu, râu) nằm ở PARTS, mỗi người chỉ thêm món riêng.
 */
const PARTS = `void plate(inout H h, vec3 p) {}
float bez(vec3 p, vec3 a, vec3 b, vec3 c, float r0, float r1) { float d = 9.; vec3 u = a; for (int i = 1; i < 7; i++) { float t = float(i) / 6.; vec3 v = mix(mix(a, b, t), mix(b, c, t), t); d = min(d, cap(p, u, v, mix(r0, r1, t))); u = v; } return d; }
void stand(inout H h, vec3 p) {
  U(h, cyly(p - vec3(0, -.90, 0), .065, .56, .03), WOOD, p.yxz); U(h, tory(p - vec3(0, -.83, 0), .515, .022), BRASS, p); U(h, cyly(p - vec3(0, -.79, 0), .05, .47, .03), WOOD, p.yxz);
}
float torso(vec3 p) { float d = ell(p - vec3(0, -.52, 0), vec3(.42, .36, .30)); d = smin(d, ell(p - vec3(0, -.24, -.01), vec3(.46, .19, .26)), .16); return max(d, -.76 - p.y); }
// Dải dây quấn quanh thân: mặt phẳng nghiêng cắt lớp vỏ ngoài
float strap(vec3 p, vec3 dir, float at, float w, float out_) { float d = torso(p) - out_; return max(d, abs(dot(p, normalize(dir)) - at) - w); }
`;
const BART = `
  p = p * 1.02 + vec3(.02, -.145, 0); p = ry(p, 14.); stand(h, p);
  // khiên tròn sau lưng
  vec3 k = p - vec3(-.26, -.02, -.34); float kr = length(k.xy); { float pl = smoothstep(.012, .0, abs(fract(k.x * 5.2 + .5) - .5) / 5.2) * .016; U(h, (ext(kr - .56, k.z + .22 * kr * kr, .05, .03) + pl) * .8, P_OAK, k.yxz); } U(h, ext(abs(kr - .56) - .05, k.z + .22 * kr * kr - .01, .07, .03) * .85, IRON, k);
  { float a = atan(k.y, k.x), i = floor(a / (PI / 7.) + .5) * PI / 7.; U(h, sph(k - vec3(cos(i) * .56, sin(i) * .56, .02), .026), BRASS, k); }
  // thân áo: vạt navy, ngực hở
  float t = torso(p), v = abs(p.x - .01) - (.045 + .20 * smoothstep(-.62, -.12, p.y)); U(h, t, p.z > 0. && v < 0. ? P_SKIN : P_NAVY, p);
  U(h, max(max(t - .034, abs(v - .028) - .030), max(-p.z, p.y + .10)) * .8, P_NAVY, p); U(h, max(max(t - .044, abs(v - .006) - .010), max(-p.z, p.y + .10)) * .8, BRASS, p);
  for (int i = 0; i < 3; i++) { float y = -.30 - float(i) * .13; float x = .14 + .20 * smoothstep(-.62, -.12, y); vec3 b = vec3(x, y, 0.); b.z = .285 * sqrt(max(0., 1. - x * x / .2 - (y + .45) * (y + .45) / .28)); U(h, ell(p - b, vec3(.028, .028, .02)), BRASS, p - b); }
  // cổ áo dựng
  { vec3 c = p - vec3(0, -.07, -.03); float r = length(c.xz * vec2(1., 1.15)); float d = max(abs(r - .30 - .22 * c.y) - .022, abs(c.y) - .10); d = max(d, c.z - .13 + .25 * c.y); U(h, d * .8, P_NAVY, c); U(h, max(max(abs(r - .30 - .22 * .10) - .032, abs(c.y - .10) - .012), c.z - .11) * .8, BRASS, c); }
  // dây da chéo và thắt lưng
  U(h, strap(p, vec3(.62, .78, 0.), -.335, .058, .046) * .8, P_LEATHER, p); { vec3 b = rz(p - vec3(.045, -.465, .345), -38.); U(h, max(box(b, vec3(.085, .075, .02), .015), -box(b, vec3(.05, .042, .1), .01)), BRASS, b); }
  U(h, max(torso(p) - .05, abs(p.y + .655) - .052) * .85, P_LEATHER, p); { vec3 b = p - vec3(0, -.655, .305); U(h, max(box(b, vec3(.085, .07, .024), .015), -box(b, vec3(.05, .038, .1), .01)), BRASS, b); }
  // đầu
  vec3 e = p - vec3(0, .27, .03); float hd = smin(ell(e, vec3(.285, .30, .27)), ell(e - vec3(0, -.12, .06), vec3(.22, .19, .20)), .08);
  { vec3 c = e - vec3(.155, .0, .235); hd = max(hd, -cap(c, vec3(-.02, .06, 0), vec3(.03, -.06, .0), .011)); }
  U(h, hd, P_SKIN, e); U(h, ell(vec3(abs(e.x), e.yz) - vec3(.285, -.02, -.02), vec3(.045, .075, .05)), P_SKIN, e);
  U(h, ell(rx(e - vec3(0, -.01, .285), 18.), vec3(.058, .088, .068)), P_SKIN, e); U(h, ell(vec3(abs(e.x), e.yz) - vec3(.044, -.045, .275), vec3(.034, .032, .034)), P_SKIN, e);
  { vec3 s = vec3(abs(e.x), e.yz) - vec3(.112, .048, .232); U(h, ell(s, vec3(.054, .040, .035)), P_CREAM, e); U(h, ell(s - vec3(-.006, -.002, .027), vec3(.022, .026, .014)), P_BLACK, e); U(h, sph(s - vec3(-.012, .008, .040), .006), P_CREAM, e); }
  U(h, cap(vec3(abs(e.x), e.yz), vec3(.040, .072, .272), vec3(.168, .108, .236), .026), P_BLACK, e);
  // khăn đầu, nút buộc
  { float cut = .135 - e.y - .10 * e.z; float d = max(ell(e, vec3(.312, .325, .298)), cut); U(h, d * .9, P_RED, e); U(h, max(ell(e, vec3(.330, .340, .316)), abs(cut + .026) - .026) * .85, P_CREAM, e);
    vec3 n = e - vec3(-.315, .10, -.06); U(h, ell(n, vec3(.062, .055, .06)), P_RED, n); U(h, bez(n, vec3(0), vec3(-.10, .02, -.02), vec3(-.17, -.12, .0), .045, .022), P_RED, n); U(h, bez(n, vec3(0), vec3(-.05, -.10, -.02), vec3(-.07, -.23, .02), .045, .020), P_RED, n); }
  // râu: khối đẽo rãnh, ba bím vòng đồng, ria vểnh
  { vec3 b = e - vec3(0, -.20, .10); float g = .010 * sin(b.x * 62. + 5. * b.y); float d = ell(b, vec3(.262, .205, .195)) + g; d = max(d, e.y + .035 - .75 * abs(e.x) * abs(e.x) * 4.); U(h, d * .8, P_BLACK, b);
    for (int i = -1; i < 2; i++) { float x = float(i) * .135; vec3 a = vec3(x, -.33, .205 - abs(x) * .35); for (int j = 0; j < 4; j++) { float f = float(j), r = .056 - .006 * f; vec3 c = e - a - vec3(float(i) * .012 * f, -.066 * f, .020 * f * (i == 0 ? 1. : .5)); U(h, ell(c, vec3(r, .044, r)) + .004 * sin(c.x * 70. + c.y * 60.), P_BLACK, c); }
      vec3 c = e - a - vec3(float(i) * .045, -.262, .055 * (i == 0 ? 1. : .5)); U(h, tory(c, .026, .017), BRASS, c); U(h, ell(c - vec3(0, -.040, 0), vec3(.026, .040, .026)), P_BLACK, c); } }
  U(h, max(ell(e - vec3(0, -.135, .27), vec3(.105, .036, .05)), -9.), P_CREAM, e); U(h, max(ell(e - vec3(0, -.135, .27), vec3(.108, .005, .056)), -9.), P_BLACK, e);
  { vec3 m = vec3(abs(e.x), e.yz); U(h, bez(m, vec3(.012, -.082, .315), vec3(.13, -.075, .30), vec3(.235, -.028, .215), .044, .013), P_BLACK, m.yxz); }
  // tay phải áo khoác, cầm đao
  U(h, bez(p, vec3(.40, -.20, .0), vec3(.60, -.32, .02), vec3(.545, -.50, .20), .115, .095), P_NAVY, p); { vec3 w = p - vec3(.545, -.50, .21); U(h, sph(w, .112), P_LEATHER, w); U(h, torz(rx(w - vec3(0, .0, .03), -35.), .102, .018), BRASS, w); }
  { vec3 g = p - vec3(.560, -.475, .335); U(h, ell(g, vec3(.092, .080, .080)), P_SKIN, g); vec3 s = rz(g, 12.); s = ry(s, -10.); U(h, cap(s, vec3(0, -.14, 0), vec3(0, .12, 0), .030), P_LEATHER, s); U(h, sph(s - vec3(0, -.165, 0), .042), BRASS, s); U(h, cyly(s - vec3(0, .125, 0), .020, .105, .015), BRASS, s);
    float y = s.y - .13, c = -.10 * y + .34 * y * y, w = .060 * (1. - smoothstep(.42, .80, y)) + .003; U(h, max(ext(abs(s.x - c) - w, s.z, .017, .010), max(-y, y - .78)) * .62, STEEL, s.yxz); }
  // tay trái chống hông, giáp vai ghép tấm tàu
  U(h, bez(p, vec3(-.40, -.20, .0), vec3(-.70, -.42, .02), vec3(-.38, -.62, .24), .115, .085), P_NAVY, p); U(h, ell(p - vec3(-.355, -.625, .275), vec3(.082, .070, .070)), P_SKIN, p); U(h, torz(ry(p - vec3(-.42, -.60, .225), 40.), .085, .020), BRASS, p);
  { vec3 a = rz(p - vec3(-.475, -.145, .035), 24.); for (int j = 2; j >= 0; j--) { float f = float(j); vec3 c = a - vec3(-.035 * f, -.095 * f, 0.); float r = .268 - .030 * f; float d = ell(c, vec3(r, .215, r)); d = max(d, -ell(c, vec3(r - .035, .180, r - .035))); d = max(d, -.015 - c.y); U(h, d * .8, j == 0 ? STEEL : IRON, c); U(h, max(abs(ell(c, vec3(r, .215, r))) - .016, abs(c.y - .0) - .018) * .7, BRASS, c); }
    float an = atan(a.x, a.z), i = floor(an / (PI / 6.) + .5) * PI / 6.; U(h, sph(a - vec3(sin(i) * .245, .062, cos(i) * .245), .020), BRASS, a);
    float cr = min(seg(vec2(a.x + a.z * .2, a.y), vec2(-.10, .06), vec2(-.01, .125)), min(seg(vec2(a.x + a.z * .2, a.y), vec2(-.01, .125), vec2(.05, .085)), seg(vec2(a.x + a.z * .2, a.y), vec2(.05, .085), vec2(.13, .15)))); U(h, max(ell(a, vec3(.271, .218, .271)), cr - .010) * .7, FIRE, vec3(.115 + cr * 3., 0, 0)); }
`;
export const CAPTAINS = { iron_bart: `${PARTS}\nvoid scene(inout H h, vec3 p) { ${BART} }` };

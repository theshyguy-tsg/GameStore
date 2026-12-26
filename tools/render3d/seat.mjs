/**
 * Chiếc ủng hải tặc mời người ra khỏi phòng (features/kick-fx.js). Khung ghế ghép từ mảnh có sẵn ở tools/fx/seat_frames.py.
 *   node tools/render3d/build.mjs seat [tên...]   ghi vào web-preview/assets/games/loan-bien/seat/
 */
const P = (z = 0.2) => `vec3 o = p - vec3(0, 0, ${z.toFixed(2)}), q;`;
export const HELP = `void plate(inout H h, vec3 p) {}
float bez(vec3 p, vec3 a, vec3 b, vec3 c, float r0, float r1) { float d = 9.; vec3 u = a; for (int i = 1; i < 9; i++) { float t = float(i) / 8.; vec3 v = mix(mix(a, b, t), mix(b, c, t), t); d = min(d, cap(p, u, v, mix(r0, r1, t))); u = v; } return d; }`;
export const SEAT = {
  // Ủng cao cổ hải tặc, đế đinh, khóa đồng: mũi chỉ sang phải, đang đá tới
  boot: { w: 384, h: 384, code: `${P(0.1)} o = rz(o - vec3(-.06, .04, 0), 20.); o = ry(o, -16.);
    float shin = conx(rz(o - vec3(-.30, .34, 0), 90.), .52, .235, .315, .05); float ankle = ell(o - vec3(-.26, -.24, 0), vec3(.27, .27, .22)); float foot = ell(o - vec3(.20, -.44, 0), vec3(.56, .225, .225)); float toe = ell(o - vec3(.55, -.46, 0), vec3(.25, .185, .215));
    float d = smin(smin(shin, ankle, .16), smin(foot, toe, .10), .18); d = max(d, -.60 - o.y); d += .006 * sin(o.y * 30. + o.x * 6.) * smoothstep(-.1, -.3, o.y) * smoothstep(.3, -.2, o.x); U(h, d * .8, LEATHER, o);
    U(h, max(max(shin - .045, abs(o.y - .72) - .135), -9.) * .8, LEATHER, o); U(h, max(abs(shin - .035) - .02, abs(o.y - .87) - .022) * .7, BRASS, o); U(h, max(shin + .03, o.y - .90) + (o.y < .84 ? 9. : 0.), DARK, o);
    { vec2 f = o.xy - vec2(.20, -.612); float s = max(abs(f.x) - .60, abs(f.y) - .038); vec2 e = vec2(max(abs(f.x) - .34, 0.) / .24, o.z / .225); U(h, max(max(length(e) - 1., abs(f.y) - .042) * .2, -9.), WOOD, o.xzy); U(h, box(o - vec3(-.25, -.715, 0), vec3(.150, .085, .175), .03), WOOD, o.xzy); float i = clamp(floor(o.x / .13 + .5), -1., 5.); U(h, ell(o - vec3(i * .13, -.660, 0), vec3(.034, .034, .034)), STEEL, o); }
    U(h, max(d - .030, abs(dot(o.xy - vec2(-.18, -.20), normalize(vec2(.42, 1.)))) - .058) * .75, LEATHER, o * 1.7); { vec3 k = rz(o - vec3(-.10, -.225, .235), -22.); U(h, max(box(k, vec3(.125, .105, .028), .02), -box(k, vec3(.075, .058, .1), .012)), BRASS, k); U(h, cap(k, vec3(-.09, 0, .02), vec3(.06, 0, .03), .016), GOLD, k); }` },
};

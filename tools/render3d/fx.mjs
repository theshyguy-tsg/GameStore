/** Vật bay trong hiệu ứng trận của Loạn Biển: móc câu, lồng giam, Kraken. Nền trong, hệ số phóng riêng từng hình. */
const P = (z = 0.3) => `vec3 o = p - vec3(0, 0, ${z.toFixed(2)}), q;`;
import { SHIP } from './banners.mjs';
export const HELP = `void plate(inout H h, vec3 p) {}
${SHIP}`;
export const FX = {
  // Móc bốn ngạnh, mũi về bên phải; dây nối vào vòng bên trái do trò chơi vẽ
  hook: { w: 256, h: 256, code: `${P(0.1)} q = rx(o, 20.); U(h, cylx(q - vec3(-.12, 0, 0), .52, .075, .03), STEEL, q); U(h, torz(q - vec3(-.76, 0, 0), .13, .045), BRASS, q); U(h, torx(q - vec3(-.52, 0, 0), .08, .035), BRASS, q); U(h, torx(q - vec3(.3, 0, 0), .085, .04), BRASS, q);
    for (int i = 0; i < 4; i++) { vec3 k = rx(q, 90. * float(i) + 20.); vec3 a = k - vec3(.32, .30, 0); float d = max(torz(a, .30, .062), -a.x + .0); d = min(d, max(cap(k, vec3(.32, .60, 0), vec3(.04, .70, 0), .055), -9.)); U(h, d, STEEL, k);
      U(h, ext(poly3(k.xy, vec2(.12, .56), vec2(.20, .82), vec2(-.22, .74)), k.z, .055, .03), STEEL, k); }` },
  // Lồng sắt sập xuống
  cage: { w: 384, h: 384, code: `${P(0.0)} q = rx(o + vec3(0, .10, 0), 14.) * 1.16; float b = 9.; for (int i = 0; i < 10; i++) { float t = float(i) / 10. * 2. * PI + .31; b = min(b, cyly(q - vec3(cos(t) * .62, -.04, sin(t) * .62), .70, .034, .01)); }
    U(h, b, IRON, q); U(h, tory(q - vec3(0, .66, 0), .62, .062), IRON, q); U(h, tory(q + vec3(0, .04, 0), .62, .045), IRON, q); U(h, tory(q + vec3(0, .74, 0), .62, .075), IRON, q);
    float dm = max(abs(length(q - vec3(0, .30, 0)) - .72) - .03, .40 - q.y); float an = atan(q.z, q.x); float sl = abs(fract(an / PI * 3.) - .5) * length(q.xz); U(h, max(dm, sl - .05) * .7, IRON, q); U(h, sph(q - vec3(0, 1.0, 0), .085), BRASS, q);
    vec3 k = q - vec3(0, -.06, .70); U(h, box(k, vec3(.17, .15, .07), .04), BRASS, k); U(h, max(torz(k - vec3(0, .15, 0), .10, .032), -k.y + .1), SILVER, k); U(h, min(cylz(k - vec3(0, .02, .06), .02, .034, 0.), box(k - vec3(0, -.05, .06), vec3(.014, .05, .02), 0.)), DARK, k);` },
  // Đầu Kraken nhô lên khỏi nước: sọ dài ngả sau, mày gồ, mắt hổ phách, tám vòi toả ra cắm xuống sóng
  kraken: { w: 640, h: 560, code: `${P(-.12)} q = o; float sd = q.x > 0. ? 1. : -1.; vec3 a = q; a.x = abs(a.x);
    float d = ell(rx(q - vec3(0, .46, -.16), 16.), vec3(.37, .54, .38)); d = smin(d, ell(q - vec3(0, .06, .00), vec3(.42, .30, .38)), .20); d = smin(d, ell(q - vec3(0, -.26, .06), vec3(.36, .24, .34)), .16);
    d += .010 * sin((q.y - .35 * a.x + .04 * sin(q.x * 9.)) * 38.) * smoothstep(.20, .32, q.y) * smoothstep(.70, .42, q.y); d -= .030 * smoothstep(.30, .0, a.x) * smoothstep(.18, .40, q.y) * smoothstep(.95, .6, q.y);
    d = smin(d, cap(a, vec3(.03, .035, .43), vec3(.34, .205, .27), .078), .06); d = smin(d, cap(a, vec3(.02, .02, .42), vec3(.02, -.20, .36), .05), .09); d = smin(d, ell(a - vec3(.26, -.135, .28), vec3(.17, .075, .12)), .09);
    d = max(d, -ell(a - vec3(.215, .00, .46), vec3(.130, .085, .13)) * .8);
    vec3 lt = rz(a - vec3(.206, .052, .385), 27.); d = smin(d, ell(lt, vec3(.165, .052, .105)), .035); vec3 lb = rz(a - vec3(.215, -.095, .375), 14.); d = smin(d, ell(lb, vec3(.135, .036, .085)), .04);
    float su = 9.; vec3 sq = q; for (int i = 0; i < 3; i++) { float f = float(i), g = sd * (i == 1 ? -1. : 1.); vec3 b = vec3(.10 + .15 * f, -.26 + .02 * f, .30 - .14 * f), l = b; float ar = 9.; for (int j = 1; j < 8; j++) { float t = float(j) / 7.; vec3 e = b + vec3((.12 + .26 * f + .03 * g) * t + .05 * sin(t * 5. + f * 2. + g) * t, (.05 + .05 * f) * sin(t * 3.) - .72 * t * t, .30 * sin(t * 2.2) * (1. - .28 * f)); float r = mix(.165, .10, t); ar = min(ar, smin(ar, cap(a, l, e, r), .04));
        vec3 u = normalize(e - l), nn = normalize(vec3(-u.y, u.x, 0)); vec3 c = a - mix(l, e, .5) + nn * r * .26 - vec3(0, 0, r * 1.10); float z = r * .31; c = rx(ry(c, -12.), 14.); float k = torz(c, z, z * .42); if (k < su) { su = k; sq = c * 3.; } l = e; } d = smin(d, ar, .10); }
    U(h, d * .62, KRAK, q); U(h, su * .8, SUCK, sq);
    vec3 y = a - vec3(.212, -.018, .352); U(h, sph(y, .096), EYE, y); U(h, ell(rz(y - vec3(-.010, 0, .084), -10.), vec3(.012, .056, .03)), DARK, y);` },
  // Một vòi duỗi thẳng, gốc bên trái, ngọn bên phải, hai hàng giác bám ở mép dưới. Trò chơi cắt lát rồi uốn theo đường quất
  tentacle: { w: 1024, h: 208, code: `vec3 q = p; float t = clamp((q.x + 4.9) / 9.8, 0., 1.); float r = mix(.66, .035, pow(t, .78)); float d = max(length(q.yz * vec2(1., 1.08)) - r, abs(q.x) - 4.9); d += .010 * r * sin(q.x * 30. / (.35 + r)) * smoothstep(.1, -.5, q.y / max(r, .05)); U(h, d * .75, KRAK, p * .8);
    float s = 0.; for (int k = 0; k < 34; k++) { float u = float(k) / 33., x = -4.72 + 9.3 * (1. - pow(1. - u, 1.55)) , v = clamp((x + 4.9) / 9.8, 0., 1.), R = mix(.66, .035, pow(v, .78)); if (abs(q.x - x) > R) continue; for (int m = 0; m < 2; m++) { float w = m == 0 ? 1. : .62; vec3 c = q - vec3(x + (m == 0 ? 0. : R * .30), -R * (m == 0 ? .44 : .86), R * (m == 0 ? .82 : .40)); c = rx(c, m == 0 ? 30. : 66.); float z = R * .245 * w; U(h, ell(c, vec3(z, z, z * .5)) * .8, DARK, c * 2.); U(h, torz(c - vec3(0, 0, z * .30), z * .86, z * .36) * .8, SUCK, c * 3.); } }` },
  // Mìn biển đúng tranh lá: thùng gỗ đai sắt, ngạnh đồng, ngòi thừng đang cháy
  mine: { w: 320, h: 320, code: `${P(0.05)} q = rx(rz(o + vec3(.02, .16, 0), 9.), 20.) * 1.02; cask(h, q, .56, .56, OAK, IRON); U(h, max(length(q.xz) - .44, abs(q.y - .55) - .02), WOOD, q.xzy);
    for (int r = 0; r < 2; r++) for (int i = 0; i < 6; i++) { float k = float(i) * PI / 3. + float(r) * .52 + .2, y = r == 0 ? .10 : -.24; vec3 n = vec3(sin(k), r == 0 ? .16 : -.06, cos(k)), b = vec3(sin(k) * .55, y, cos(k) * .55); U(h, smin(cap(q, b, b + n * .10, .062), cap(q, b, b + n * .27, .026), .05), BRASS, q); }
    U(h, cyly(q - vec3(0, .62, 0), .07, .13, .02), BRASS, q); U(h, tory(q - vec3(0, .60, 0), .14, .035), BRASS, q); vec3 l = vec3(0, .66, 0); for (int i = 1; i < 8; i++) { float t = float(i) / 7.; vec3 e = vec3(.26 * t * t + .05 * sin(t * 5.), .66 + .36 * sin(t * 1.5), .05 * sin(t * 6.)); U(h, cap(q, l, e, .036), ROPE, q); l = e; } U(h, sph(q - l, .05), LAMP, q);` },
  // Con tàu của người vừa thua. Trò chơi bẻ đôi rồi cho chìm
  wreck: { w: 512, h: 448, code: `${P(0.0)} q = ry(o * 1.42 + vec3(.16, .98, 0), 10.); ship(h, q, .70, .55);` },
  // Vành bánh lái quay quanh ảnh thuyền trưởng khi tung kỹ năng: giữa rỗng để không che mặt
  helm: { w: 448, h: 448, code: `${P(0.0)} q = o; float a = atan(q.y, q.x); U(h, torz(q * vec3(1., 1., .72), .660, .062), WOOD, vec3(a * 3., length(q.xy) * 4., q.z)); U(h, torz(q - vec3(0, 0, .045), .660, .020), BRASS, q); U(h, torz(q, .590, .018), BRASS, q); U(h, torz(q, .728, .016), BRASS, q);
    for (int i = 0; i < 8; i++) { vec3 k = rz(q, 45. * float(i) + 22.5); U(h, box(k - vec3(.660, 0, .02), vec3(.085, .055, .068), .015), BRASS, k); vec3 e = k - vec3(.845, 0, 0); float t = clamp(e.x / .11 * .5 + .5, 0., 1.); U(h, (length(vec2(length(e.yz), max(abs(e.x) - .10, 0.))) - mix(.022, .046, sin(t * 2.6))) * .8, WOOD, e); U(h, sph(k - vec3(.965, 0, 0), .034), BRASS, k); U(h, sph(k - vec3(.660, 0, .092), .020), GOLD, k); }` },
  // Tấm ván vá mạn tàu khi hồi máu, cùng dáng với vạch máu trên ghế
  plank: { w: 192, h: 128, code: `${P(0.0)} q = rx(o, 8.); float s = poly8(q.xy, vec2(-1.12, .58), vec2(.62, .60), vec2(.80, .54), vec2(1.24, .06), vec2(1.24, -.06), vec2(.80, -.54), vec2(.62, -.60), vec2(-1.12, -.58)); s += .012 * noise(vec3(q.xy * 9., 1.)); float g = min(abs(q.y - .20), abs(q.y + .20)); U(h, ext(s, q.z + .02 * smoothstep(.03, .0, g), .13, .05) * .8, OAK, q); U(h, max(abs(s + .05) - .035, abs(q.z) - .155) * .8, WOOD, q.yxz); for (int i = 0; i < 4; i++) { vec3 b = q - vec3(i < 2 ? -.90 : .60, mod(float(i), 2.) < .5 ? .38 : -.38, .13); U(h, ell(b, vec3(.075, .075, .05)), IRON, b); }` },
};

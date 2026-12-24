/** Hình cho nhật ký trận và các nút trong bảng kéo của Loạn Biển: vật đứng riêng, không có đế, để 28 px vẫn nhận ra. */
import { ICONS } from './icons.mjs';

const P = (z = 0.3) => `vec3 o = p - vec3(0, 0, ${z.toFixed(2)}), q;`;
export const HELP = `void plate(inout H h, vec3 p) {}
float heart(vec2 p) { p = p / 1.36 + vec2(0, .53); p.x = abs(p.x); float d;
  if (p.y + p.x > 1.) d = length(p - vec2(.25, .75)) - .35355; else { vec2 a = p - vec2(0, 1), b = p - .5 * max(p.x + p.y, 0.); d = sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); } return d * 1.36; }`;
export const MARKS = {
  // ---------- việc trong nhật ký ----------
  shot: `${P(0.3)} vec3 b = o - vec3(.26, -.26, 0); U(h, sph(b, .48), IRON, b); U(h, torz(rx(b, 58.), .465, .035), BRASS, b);
    vec3 f = rz(o - vec3(.26, -.26, -.06), -45.); float t = clamp(-f.x / 1.3, 0., 1.); float w = .43 * (1. - t) + .07 * sin(f.x * 13.) * t; float k = abs(f.y + .05 * sin(f.x * 9.)); U(h, max(length(vec2(k, f.z * 1.3)) - w, f.x) * .55, FIRE, vec3(.045 + t * .15, k * .26, 0));`,
  dodge: `${P(0.2)} q = rx(ry(rz(o, 11.), -14.), 12.); U(h, torz(q, .54, .105), WOOD, q.yxz); U(h, torz(q - vec3(0, 0, .08), .54, .035), BRASS, q);
    float a = atan(q.y, q.x), i = floor(a / (PI / 4.) + .5) * PI / 4.; vec3 s = q; s.xy = mat2(cos(i), -sin(i), sin(i), cos(i)) * q.xy; U(h, cap(s, vec3(.1, 0, 0), vec3(.62, 0, 0), .048), OAK, s); U(h, ell(s - vec3(.79, 0, 0), vec3(.15, .072, .072)), WOOD, s);
    U(h, cylz(q, .11, .19, .04), WOOD, q); U(h, ell(q - vec3(0, 0, .11), vec3(.12, .12, .07)), BRASS, q);`,
  hurt: `${P(0.2)} float c = .11 * (abs(fract(o.y * 2.3 + .2) - .5) * 4. - 1.); float s = o.x > c ? 1. : -1.; q = o - vec3(s * .09, 0, 0); q = rz(q, s * 7.); float d = heart(q.xy); d = max(d, .075 - abs(o.x - c) * .72); U(h, ext(d, q.z, .24, .2) * .8, RED, q);`,
  heal: `${P(0.2)} float d = heart(o.xy); U(h, ext(d + .09, o.z, .24, .2) * .85, RED, o); U(h, ext(abs(d + .03) - .05, o.z, .13, .045) * .85, BRASS, o);
    vec2 a = abs(o.xy - vec2(0, .06)); float c = min(max(a.x - .27, a.y - .09), max(a.x - .09, a.y - .27)); U(h, ext(c, o.z - .25, .06, .03), BONE, o);`,
  duel: ICONS.twin_iron[1],
  shield: `${P(0.2)} q = rx(ry(o, -14.), 10.); float l = length(q.xy), z = q.z + .28 * l * l; U(h, ext(l - .74, z, .07, .03) * .8, WOOD, q); U(h, ext(abs(l - .74) - .075, z - .01, .1, .04) * .8, IRON, q);
    vec2 a = abs(q.xy); U(h, ext(max(min(a.x, a.y) - .07, l - .74), z - .06, .04, .02) * .8, IRON, q); U(h, ell(q - vec3(0, 0, .06), vec3(.24, .24, .2)), BRASS, q);
    float t = floor(atan(q.y, q.x) / (PI / 4.)) * PI / 4. + PI / 8.; U(h, sph(vec3(q.xy - vec2(cos(t), sin(t)) * .74, z - .1), .05) * .8, BRASS, q);`,
  steal: `${P(0.26)} q = rz(o - vec3(.05, 0, 0), -24.); U(h, cap(q, vec3(0, .3, 0), vec3(0, -.42, 0), .075), STEEL, q); U(h, torz(q - vec3(0, .43, 0), .13, .05), BRASS, q);
    vec3 a = q; a.x = abs(a.x); vec3 b = a - vec3(.29, -.34, 0); float d = max(torz(b, .29, .072), b.y); d = min(d, cap(a, vec3(.58, -.34, 0), vec3(.55, -.16, 0), .06)); U(h, d, STEEL, a); U(h, ext(poly3(a.xy, vec2(.4, -.14), vec2(.71, -.18), vec2(.52, .13)), a.z, .055, .03), STEEL, a);
    vec3 c = q - vec3(0, -.34, .29); U(h, max(torx(c, .29, .07), c.y), STEEL, c); vec3 r = q - vec3(0, .56, 0); r.x -= .1 * sin(r.y * 8.); U(h, cap(r, vec3(0), vec3(0, .32, 0), .06) * .7, ROPE, r);`,
  cards: `${P(0.2)} for (int i = 0; i < 3; i++) { float t = float(i) - 1.; q = rz(o - vec3(t * .3, -.05 - .07 * t * t, t * .11), -t * 17.); U(h, box(q, vec3(.35, .52, .035), .03), BONE, q); U(h, ext(bx2(q.xy, vec2(.3, .47), .04), q.z - .03, .02, .01), NAVY, q);
      U(h, ext(abs(bx2(q.xy, vec2(.25, .42), .03)) - .018, q.z - .045, .02, .01), BRASS, q); vec2 e = abs(q.xy); U(h, ext(min(poly3(e, vec2(0), vec2(.06, .06), vec2(0, .24)), poly3(e, vec2(0), vec2(.06, .06), vec2(.18, 0))), q.z - .045, .025, .01), BRASS, q); }`,
  sink: `${P(0.2)} float w = o.y + .42 + .05 * sin(o.x * 9. + o.z * 3.); q = rz(o - vec3(.02, -.1, 0), 34.); float s = poly6(q.xy, vec2(-.72, .1), vec2(-.5, -.3), vec2(.42, -.3), vec2(.72, .2), vec2(.5, .02), vec2(-.5, .02));
    U(h, ext(s, q.z, .2, .07), WOOD, q); U(h, box(q - vec3(0, .02, 0), vec3(.56, .035, .22), .02), BRASS, q); U(h, cap(q, vec3(-.18, 0, 0), vec3(-.18, .74, 0), .04), OAK, q.yxz); U(h, cap(q, vec3(.24, 0, 0), vec3(.24, .6, 0), .036), OAK, q.yxz);
    vec3 c = q - vec3(-.18, .42, .06); U(h, ext(max(bx2(c.xy, vec2(.2 + .05 * c.y, .22), .02), .06 - length(c.xy - vec2(.1, -.08))), c.z + 1.2 * c.x * c.x, .03, .02) * .7, CLOTH, c); c = q - vec3(.24, .34, .06); U(h, ext(bx2(c.xy, vec2(.15, .18), .02), c.z + 1.2 * c.x * c.x, .03, .02) * .7, CLOTH, c);
    U(h, max(w, max(length(vec3(o.x, o.y * 1.2 + .3, o.z)) - .86, abs(o.z) - .42)) * .7, SEA, o); U(h, ext(max(abs(w - .02) - .03, abs(o.x) - .7), o.z - .4, .05, .03) * .6, PEARL, o);`,
  storm: `${P(0.26)} o.y -= .22; float d = sph(o - vec3(-.02, .22, 0), .34); d = smin(d, sph(o - vec3(-.4, .04, .02), .25), .1); d = smin(d, sph(o - vec3(.38, .06, .03), .28), .1); d = smin(d, sph(o - vec3(.05, .0, .14), .27), .1); d = smin(d, cap(o, vec3(-.44, -.08, 0), vec3(.44, -.08, 0), .15), .08); U(h, d + .02 * (fbm(o * 8.) - .5), FOG, o);
    float b = poly7(o.xy, vec2(.0, -.1), vec2(.24, -.1), vec2(.12, -.42), vec2(.3, -.42), vec2(-.14, -1.06), vec2(-.02, -.58), vec2(-.2, -.58)); U(h, ext(b, o.z - .16, .07, .03), GOLD, o);`,
  kraken: `${P(0.22)} float d = 9., k = 0.; vec3 l = vec3(-.36, -.92, 0); for (int i = 1; i < 26; i++) { float t = float(i) / 25.; float a = -.5 + t * 7.6, r = .56 * (1. - t * .78); vec3 e = t < .3 ? vec3(-.36 - .16 * sin(t * 10.), -.92 + t * 3.1, 0) : vec3(.04 + r * cos(PI - (t - .3) * 8.6) * 1.05, .2 + r * sin(PI - (t - .3) * 8.6), .0); float n = cap(o, l, e, mix(.25, .06, t)); d = i == 1 ? n : smin(d, n, .05); 
      if (i % 2 == 0) { vec3 m = (l + e) * .5, g = normalize(cross(e - l, vec3(0, 0, 1))); vec3 c = o - m - vec3(0, 0, mix(.2, .05, t)) - g * mix(.09, .02, t); k = torz(c, mix(.075, .03, t), mix(.032, .014, t)); U(h, k * .8, SHELL, c); } l = e; } U(h, d * .8, SKIN, o);`,
  time: `${P(0.26)} q = rz(o, -12.); float l = length(q.xz), y = abs(q.y); U(h, cyly(vec3(q.x, y - .68, q.z), .06, .46, .03), WOOD, q.zyx); U(h, tory(vec3(q.x, y - .6, q.z), .4, .03), BRASS, q); float r = .07 + .31 * smoothstep(.02, .42, y); U(h, max(abs(l - r) - .02, y - .6) * .7, GLASS, q);
    U(h, max(l - r + .04, max(q.y + .24 + l * .5, -q.y - .6)) * .7, GOLD, q); U(h, max(l - r + .04, max(q.y - .3 + .3 * (.3 - l), -q.y)) * .7, GOLD, q); vec3 a = q; a.xz = abs(a.xz) - .3; U(h, cap(a, vec3(0, -.62, 0), vec3(0, .62, 0), .036), BRASS, a);`,
  coins: `${P(0.2)} for (int i = 0; i < 3; i++) { float t = float(i); q = rx(ry(o - vec3(i == 0 ? -.34 : i == 1 ? .36 : .02, i == 2 ? .3 : -.28 + .05 * t, .12 * t), 16. - 20. * t), 14. - 12. * t); float l = length(q.xy); U(h, cylz(q, .07, .46, .025), GOLD, q); U(h, torz(q - vec3(0, 0, .07), .4, .035), GOLD, q);
      vec2 e = abs(q.xy); U(h, ext(min(poly3(e, vec2(0), vec2(.08, .08), vec2(0, .28)), poly3(e, vec2(0), vec2(.08, .08), vec2(.28, 0))), q.z - .07, .03, .015), BRASS, q); }`,
  // ---------- nút trong bảng ----------
  eye: `${P(0.16)} vec2 a = abs(o.xy); float s = length(vec2(o.x, a.y + .52)) - 1.; U(h, ext(max(s + .16, -9.), o.z + .06, .08, .04), PEARL, o); U(h, max(sph(o + vec3(0, 0, .22), .58), s + .16), PEARL, o); U(h, ext(abs(s + .1) - .075, o.z, .14, .06), BRASS, o);
    vec3 e = o - vec3(0, 0, .3); U(h, ell(e, vec3(.3, .3, .12)), GLASS, e); U(h, torz(e, .3, .04), BRASS, e); U(h, ell(e - vec3(0, 0, .06), vec3(.13, .13, .1)), DARK, e); U(h, sph(e - vec3(-.1, .12, .11), .045), PEARL, e);
    float t = clamp(floor(o.x / .27 + .5), -2., 2.) * .27; vec2 c = vec2(t, sqrt(1. - t * t) - .52); U(h, cap(o, vec3(c, 0), vec3(c * vec2(1.22, 1.) + vec2(0, .24), 0), .045), BRASS, o);`,
  horn: `${P(0.3)} q = rz(o - vec3(-.04, -.05, 0), 26.); q = ry(q, -30.); float t = clamp((q.x + .7) / 1.4, 0., 1.), r = .09 + .1 * t + .36 * pow(t, 5.); U(h, max(max(length(q.yz) - r, abs(q.x) - .7), -(length(q.yz) - r + .045) - (q.x < .1 ? 9. : 0.)) * .7, BRASS, q); U(h, torx(q - vec3(.7, 0, 0), .53, .045), GOLD, q); U(h, torx(q + vec3(.2, 0, 0), .135, .03), GOLD, q);
    U(h, cylx(q - vec3(.3, 0, 0), .02, .19, 0.), DARK, q); U(h, ell(q + vec3(.76, 0, 0), vec3(.07, .15, .15)), WOOD, q); U(h, torz(q - vec3(-.18, -.24, 0), .15, .04), BRASS, q);`,
  expand: `${P(0.2)} vec3 a = vec3(abs(o.xy), o.z); vec2 d = a.xy - vec2(.76); float s = poly3(a.xy, vec2(.8, .8), vec2(.8, .28), vec2(.28, .8)); s = min(s, seg(a.xy, vec2(.2), vec2(.6)) - .085); U(h, ext(s, a.z, .11, .05), GOLD, a); U(h, sph(o, .1), BRASS, o);`,
  leave: `${P(0.16)} o.x += .14; U(h, ext(max(abs(bx2(o.xy, vec2(.47, .78), .04)) - .06, -o.y - .74), o.z, .13, .04), OAK, o.yxz); vec3 b = o - vec3(-.42, 0, .06); b = ry(b, 28.); b.x -= .36; float i = clamp(floor(b.x / .24 + .5), -1., 1.); U(h, box(b - vec3(i * .24, 0, 0), vec3(.115, .7, .045), .02), WOOD, b.yxz);
    vec3 c = b; c.y = abs(c.y) - .42; U(h, box(c - vec3(-.02, 0, .06), vec3(.33, .055, .02), .015), IRON, c); U(h, torz(b - vec3(.24, -.02, .1), .075, .03), BRASS, b);
    vec3 e = o - vec3(.62, -.12, .4); float s = min(bx2(e.xy + vec2(.2, 0), vec2(.24, .1), .02), poly3(e.xy, vec2(.0, .28), vec2(.36, 0), vec2(.0, -.28))); U(h, ext(s, e.z, .07, .04), RED, e);`,
  link: `${P(0.2)} q = rz(o, 42.); for (int i = 0; i < 2; i++) { float s = i == 0 ? 1. : -1.; vec3 a = q - vec3(s * .36, 0, 0); a = rx(a, s * 32.); a.x -= clamp(a.x, -.2, .2); U(h, torz(a, .25, .095), i == 0 ? BRASS : STEEL, q); }`,
};

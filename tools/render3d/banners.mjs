/** Cảnh rộng cho băng rôn sự kiện ở sảnh. Chữ nằm đè lên phía `align` của băng rôn nên phía đó để thoáng và tối. */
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

export const BANNERS = {
  // Đêm bão: xúc tu dâng quanh con thuyền, mắt thuỷ quái sáng sau màn mưa
  banner_sea_monsters: { expo: 1.05, code: `${SHIP}
#define MIST .34
#define NL 3
const vec3 MOON = normalize(vec3(.55, .62, -.35)), MOONC = vec3(.34, .60, .62) * 1.15;
${CAM('vec3(0., 1.35, 9.2)', 'vec3(0., 1.75, 0.)', '2.35')}
vec3 lamp(int i, out vec3 c) { if (i == 0) { c = vec3(2.2, 1.0, .28) * 1.6; return vec3(3.0, 1.55, .5); } c = vec3(1.6, .85, .12) * 2.2; return vec3(i == 1 ? 4.55 : 6.85, 3.5, -3.0); }
vec3 sky(vec3 d) { float c = fbm(vec3(d.xy * vec2(3., 6.), 2.)), y = max(d.y, 0.); vec3 s = mix(vec3(.022, .085, .095), vec3(.004, .013, .024), smoothstep(0., .42, y)); s += vec3(.035, .10, .10) * smoothstep(.42, .75, c) * (.4 + y); float m = dot(d, normalize(vec3(.40, .30, -1.))); s += vec3(.16, .40, .37) * pow(max(m, 0.), 34.) * (.5 + c);
  vec2 u = d.xy / -min(d.z, -.1); float x = u.x - .16 - .05 * (noise(vec3(u.y * 14., 1., 1.)) - .5) - .03 * (noise(vec3(u.y * 46., 2., 1.)) - .5); s += vec3(.7, 1.3, 1.25) * (.0011 / (abs(x) + .0010)) * smoothstep(.10, .16, u.y) * step(d.z, 0.) * smoothstep(.62, .40, u.y); return s; }
float tent(vec3 p, vec3 b, float len, float r0, float lean, float curl, float yaw, out vec3 q) {
  p -= b; p = ry(p, yaw); if (length(p - vec3(0, len * .4, 0)) > len * .9) { q = p; return length(p - vec3(0, len * .4, 0)) - len * .78; }
  float a = lean, best = 9.; vec2 c = vec2(0, -.6); float L = len / 18.; q = p;
  for (int i = 0; i < 18; i++) { float t = float(i) / 18.; a += curl * t * t * .32 - lean * .05; vec2 dr = vec2(sin(a), cos(a)); float s = clamp(dot(p.xy - c, dr), 0., L); vec2 m = c + dr * s; float r = r0 * pow(1. - (t + s / L / 18.), .75) + .015, k = length(vec3(p.xy - m, p.z)) - r;
    if (k < best) { best = k; q = vec3(float(i) * L + s, dot(p.xy - m, vec2(dr.y, -dr.x)), p.z) ; q.z = p.z; q.x += 0.; }
    c += dr * L; }
  return best; }
void tentacle(inout H h, vec3 p, vec3 b, float len, float r0, float lean, float curl, float yaw) { vec3 q; float d = tent(p, b, len, r0, lean, curl, yaw, q); if (d > .5) { U(h, d * .8, SKIN, q); return; }
  U(h, d * .8, SKIN, q); float r = r0 * pow(max(1. - q.x / len, 0.), .75) + .015, st = max(r * .85, .06); vec3 s = q; s.x = mod(q.x, st) - st * .5; s.z = abs(s.z) - r * .42; s.y -= r * .86 * sign(curl); U(h, (length(vec2(length(s.xz) - r * .20, s.y)) - r * .10) * .7, BONE, q); }
void scene(inout H h, vec3 p) {
  float w = waves(p.xz, 2.1) - .25; U(h, (p.y - w) * .55, SEA, p);
  ship(h, rz(ry(p - vec3(4.1, .55, .2), 14.), 9.) / 1.28, 1.28, 1.);
  vec3 k = (p - vec3(5.7, 1.5, -5.6)) / 1.25; float hd = ell(k, vec3(2.35, 2.75, 1.7)); vec3 e = vec3(abs(k.x) - .92, k.y - 1.62, k.z - 1.35); hd = smin(hd, ell(rz(e - vec3(0, .22, .06), -14.), vec3(.62, .20, .42)), .45); U(h, hd * 1.0, SKIN, k * .6); vec3 q = e - vec3(0, -.02, .12); if (hd < 1.) { U(h, ell(q, vec3(.29, .19, .24)) * .7, FIRE, vec3(.10 + length(q.xy) * .5, 0, 0)); U(h, ell(q - vec3(0, 0, .19), vec3(.035, .19, .12)) * .7, DARK, q); }
  tentacle(h, p, vec3(1.75, 0., .3), 4.7, .36, .30, -2.0, 12.); tentacle(h, p, vec3(6.75, 0., 1.2), 5.0, .42, -.35, 2.1, -14.); tentacle(h, p, vec3(2.9, 0., -2.6), 5.4, .36, -.30, 1.7, 0.); tentacle(h, p, vec3(8.6, 0., -1.6), 5.2, .40, .15, -1.9, 8.); tentacle(h, p, vec3(.2, 0., -2.2), 3.0, .24, .2, 2.4, 30.);
}` },
  // Hang kho báu: rương đầy vàng và tấm hải đồ dưới ánh đèn
  banner_hidden_chart: { expo: 1.15, code: `
#define MIST .16
#define NL 2
const vec3 MOON = normalize(vec3(.75, .55, .1)), MOONC = vec3(.10, .17, .28) * .8;
${CAM('vec3(.75, 1.75, 5.6)', 'vec3(.75, .82, 0.)', '2.2')}
vec3 lamp(int i, out vec3 c) { c = vec3(3.4, 1.65, .55) * (i == 0 ? 3.4 : 1.8); return i == 0 ? vec3(-1.15, 2.05, 1.2) : vec3(-4.9, 1.0, 1.4); }
vec3 sky(vec3 d) { return mix(vec3(.05, .10, .19), vec3(.015, .03, .07), smoothstep(0., .5, d.y)) * 1.1 + vec3(.10, .24, .42) * smoothstep(.35, .75, d.x) * smoothstep(.5, .0, d.y) * 1.5; }
float pile(vec2 p) { return .95 * exp(-dot(p - vec2(-4.1, -.9), p - vec2(-4.1, -.9)) * .55) + .55 * exp(-dot(p - vec2(-1.2, -1.0), p - vec2(-1.2, -1.0)) * .9) + .30 * exp(-dot(p - vec2(-3.0, 1.3), p - vec2(-3.0, 1.3)) * 1.1); }
void coins(inout H h, vec3 p, float base, float sz, float seed) { vec2 id = floor(p.xz / sz); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) { vec2 g = id + vec2(x, y) - step(fract(p.xz / sz), vec2(.5)); float r = hash(vec3(g, seed)), r2 = hash(vec3(g, seed + 5.)); vec2 c = (g + .5 + (vec2(r, r2) - .5) * .35) * sz; vec3 q = p - vec3(c.x, base + (r - .5) * .04, c.y); q = rz(rx(q, (r - .5) * 95.), (r2 - .5) * 95.); float d = cyly(q, sz * .10, sz * .56, .006); d = max(d, -(cyly(q - vec3(0, sz * .10, 0), .008, sz * .44, 0.))); U(h, d * .75, GOLD, q); } }
void scene(inout H h, vec3 p) {
  float pl = pile(p.xz), gr = .05 * fbm(vec3(p.xz * 1.6, 1.)); U(h, (p.y - gr) * .8, SAND, p); if (pl > .05) { float b = gr + pl * 1.0 - .06; if (p.y - b < .5) { U(h, (p.y - b) * .6, GOLD, p * 2.); coins(h, p, b + .03, .23, 1.); coins(h, p + vec3(.11, 0, .11), b + .06, .23, 9.); } else U(h, (p.y - b - .25) * .6, GOLD, p); }
  float cave = 5.6 - length(vec2(p.x * .52, p.y - .2)) + .9 * (fbm(p * .8) - .5) + .35 * fbm(p * 2.2); cave = min(cave, max(p.z + 5.5 + 1.1 * (fbm(p * .9) - .5), -(length((p.xy - vec2(7.6, 1.7)) / vec2(1.5, 1.7)) - 1.) * 1.2)); U(h, cave * .55, ROCK, p);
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
}` },
  // Cảng đêm: hai dãy nhà sáng đèn, dây đèn lồng, thuyền neo và pháo hoa trên mặt nước
  banner_silver_port: { expo: 1.0, code: `${SHIP}
#define MIST .26
#define NL 4
const vec3 MOON = normalize(vec3(-.3, .8, .55)), MOONC = vec3(.16, .20, .34) * 1.2;
${CAM('vec3(0., 1.5, 10.)', 'vec3(0., 2.35, 0.)', '2.35')}
vec3 lamp(int i, out vec3 c) { c = vec3(3.2, 1.45, .45) * 2.4; return vec3(i == 0 ? -8.2 : i == 1 ? -4.6 : i == 2 ? 4.6 : 8.2, 2.5, .3); }
float burst(vec2 u, vec2 c, float r, float s) { vec2 q = u - c; float l = length(q), a = atan(q.y, q.x) / (2. * PI) * 34. + s, id = floor(a); float k = hash(vec3(id, s, 3.)), rr = r * (.72 + .28 * k); float ray = pow(max(1. - abs(fract(a) - .5) * 2., 0.), 7.) ; float body = smoothstep(rr * .15, rr * .95, l) * smoothstep(rr * 1.03, rr * .97, l); float dot1 = .0009 / (pow(abs(l - rr), 2.) * 9. + .0004 + pow((abs(fract(a) - .5)) * l * .185, 2.) * 6.); return (ray * body * 1.1 + dot1 * .55); }
vec3 sky(vec3 d) { float y = max(d.y, 0.); vec3 s = mix(vec3(.075, .040, .075), vec3(.006, .010, .030), smoothstep(0., .38, y)); s += vec3(.06, .04, .07) * fbm(vec3(d.xy * vec2(3., 7.), 1.)) * (1. - y); float st = hash(floor(vec3(d.xy / max(-d.z, .2) * 420., 1.))); s += .5 * step(.9982, st) * smoothstep(.12, .3, y);
  vec2 u = d.xy / max(-d.z, .1); if (d.z < 0.) { s += vec3(1.9, 1.15, .42) * burst(u, vec2(-.56, .40), .17, 1.); s += vec3(.55, 1.5, 1.35) * burst(u, vec2(.60, .43), .15, 4.); s += vec3(1.9, .38, .42) * burst(u, vec2(.36, .33), .10, 8.); s += vec3(1.2, .8, 1.7) * burst(u, vec2(-.32, .36), .08, 12.); } return s; }
void house(inout H h, vec3 p, float k, float side) { // một dãy nhà, ô rộng 1.55
  float id = floor(p.x / 1.55), r = hash(vec3(id, side, 2.)), r2 = hash(vec3(id, side, 7.)); vec3 q = p - vec3((id + .5) * 1.55, 0, 0); float H0 = 1.15 + 1.25 * r; vec3 b = q - vec3(0, H0 * .5, 0); float w = .66; U(h, box(b, vec3(w, H0 * .5, .8), .02) * k, WALL, q); float rf = H0 + .75 + .3 * r2; vec2 a = vec2(abs(q.x), q.y); vec2 n = normalize(vec2(rf - H0, w + .14)); float dd = max(dot(a - vec2(0, rf), n), H0 - .05 - a.y); U(h, max(dd, abs(q.z) - .9) * k * .8, WOOD, q.yxz); U(h, max(dd + .10, abs(q.z) - .92) * k * .8, WALL, q);
  vec3 f = q; f.x = abs(f.x); vec3 t = b; t.z = abs(t.z) - .8; U(h, min(box(vec3(abs(b.x) - w, b.y, t.z), vec3(.045, H0 * .5, .03), .005), box(vec3(b.x, abs(b.y) - H0 * .24, t.z), vec3(w, .035, .03), .005)) * k, WOOD, b);
  vec3 v = q - vec3(0, .45, .8); v.x = abs(v.x) - .32; float row = clamp(floor(v.y / .62 + .5), 0., floor((H0 - .3) / .62)); v.y -= row * .62; float on = hash(vec3(id * 3. + row, side, step(0., q.x))); U(h, box(v, vec3(.13, .17, .025), .01) * k, on > .28 ? LAMP : DARK, vec3(0)); U(h, min(box(v, vec3(.012, .18, .04), 0.), box(v, vec3(.14, .012, .04), 0.)) * k, WOOD, v); }
void scene(inout H h, vec3 p) {
  U(h, (p.y - .10 * waves(p.xz * 1.6, 1.)) * .8, SEA, p);
  vec3 a = p; a.x = abs(a.x); float sd = sign(p.x); vec3 q = vec3(a.x - 2.7 - .25 * max(-a.z - 1., 0.) * 0., a.y - .5, a.z + 2.2); if (q.x > -1.5) { U(h, box(p - vec3(sd * 8.9, .1, -2.4), vec3(5.9, .42, 1.9), .04), ROCK, p); if (a.x > 2.9) house(h, vec3(a.x, p.y - .5, p.z + 2.6), .62, sd); else U(h, max(3.05 - a.x, .1), WALL, p); }
  { float z = p.z + 9.; if (z > 1.6) U(h, max(z - 1.2, .4), WALL, p); else house(h, vec3(p.x + 40., p.y - .1, z), .6, 5.); }
  vec3 s = a - vec3(3.1, 0., -.35); s.x -= clamp(floor(s.x / 1.3 + .5), 0., 5.) * 1.3; U(h, cyly(s, .85, .06, .02), OAK, s.yxz); 
  for (int i = 0; i < 2; i++) { float z0 = i == 0 ? .3 : -1.9, sp = 4.3; float x = p.x + (i == 0 ? 0. : 2.1); float u = fract(x / sp) - .5; float y = (i == 0 ? 3.72 : 3.45) + .62 * u * u * 4. * .75 - .15; vec3 r = vec3(0, p.y - y, p.z - z0); U(h, (length(r.yz) - .012) * .6, ROPE, p); float st = sp / 6.; vec3 l = vec3(mod(p.x + (i == 0 ? 0. : 2.1), st) - st * .5, p.y - y + .17, p.z - z0); U(h, ell(l, vec3(.115, .13, .115)) * .6, LAMP, l); vec3 c = l; c.y = abs(c.y) - .13; U(h, cyly(c, .018, .06, .005) * .6, BRASS, c); }
  ship(h, ry(p - vec3(-6.1, .42, 2.2), 12.) / 1.05, 1.05, .6); vec3 m = p - vec3(6.2, .42, 2.0); m.x = -m.x; ship(h, ry(m, 14.) / 1.1, 1.1, .6);
}` },
};
